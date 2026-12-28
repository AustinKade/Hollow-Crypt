'use strict';
// Canvas-contract and real-game integration checks. These do not measure browser
// performance or substitute for checking the artwork on an actual device.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const gameScript = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const animationManifestPath=path.join(root,'art-animation-manifest.js');
const animationManifestScript=fs.existsSync(animationManifestPath)?fs.readFileSync(animationManifestPath,'utf8'):'';
const artScript = fs.readFileSync(path.join(root, 'art-renderer.js'), 'utf8');
const swScript = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const MAIN = 'hollowCryptStandalone';
const plain = value => value && typeof value === 'object' ? JSON.parse(JSON.stringify(value)) : value;
let checks = 0, scenarios = 0;
function eq(actual, expected, label) { assert.deepEqual(plain(actual), plain(expected), label); checks++; }
function ok(value, label) { assert.ok(value, label); checks++; }
function near(actual, expected, label) { ok(Math.abs(actual - expected) < 1e-8, label + ': ' + actual + ' vs ' + expected); }
async function test(name, run) { try { await run(); scenarios++; } catch (error) { error.message = name + ': ' + error.message; throw error; } }

function multiply(a, b) {
  return [a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],
    a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
}
function transformPoint(m, x, y) { return {x:m[0]*x+m[2]*y+m[4],y:m[1]*x+m[3]*y+m[5]}; }
function manifestImages(manifest){
  const images=new Map();
  function visit(value){
    if(!value||typeof value!=='object')return;
    if(typeof value.src==='string'&&Number.isFinite(value.width)&&Number.isFinite(value.height))images.set(value.src,value);
    Object.values(value).forEach(visit);
  }
  visit(manifest);return [...images.values()];
}
function canvasContext() {
  let state = {matrix:[1,0,0,1,0,0],clips:[],globalAlpha:1,imageSmoothingEnabled:true,
    fillStyle:'#000',strokeStyle:'#000',lineWidth:1,shadowBlur:0,lineDash:[]};
  let currentPath = [], stack = [];
  const calls = [];
  const copy = () => ({...state,matrix:state.matrix.slice(),clips:state.clips.slice(),lineDash:state.lineDash.slice()});
  const record = (name, args) => calls.push({name,args:[...args],matrix:state.matrix.slice(),
    clips:state.clips.slice(),alpha:state.globalAlpha,smoothing:state.imageSmoothingEnabled,fillStyle:state.fillStyle});
  const api = {
    calls, failImages:0,
    snapshot:copy, depth:()=>stack.length, clearCalls(){calls.length=0;},
    save(){record('save',arguments);stack.push(copy());},
    restore(){record('restore',arguments);if(!stack.length)throw Error('Canvas restore without save');state=stack.pop();},
    setTransform(...args){state.matrix=args.length===6?args.slice():[1,0,0,1,0,0];record('setTransform',args);},
    resetTransform(){state.matrix=[1,0,0,1,0,0];record('resetTransform',arguments);},
    translate(x,y){state.matrix=multiply(state.matrix,[1,0,0,1,x,y]);record('translate',arguments);},
    scale(x,y){state.matrix=multiply(state.matrix,[x,0,0,y,0,0]);record('scale',arguments);},
    rotate(a){state.matrix=multiply(state.matrix,[Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0]);record('rotate',arguments);},
    beginPath(){currentPath=[];record('beginPath',arguments);},
    rect(...args){currentPath.push({kind:'rect',args});record('rect',args);},
    clip(path){state.clips.push(path?.rectangles ? plain(path.rectangles) : plain(currentPath));record('clip',arguments);},
    setLineDash(values){state.lineDash=[...values];record('setLineDash',arguments);},
    getLineDash(){return state.lineDash.slice();},
    drawImage(image,...args){record('drawImage',[image,...args]);if(image?._artImage&&api.failImages){api.failImages--;throw Error('Injected drawImage failure');}},
    measureText(){return {width:30};},
    createRadialGradient(){return {addColorStop(){}};},
    createLinearGradient(){return {addColorStop(){}};}
  };
  return new Proxy(api, {
    get(target,key){if(key in target)return target[key];if(key in state)return state[key];return (...args)=>record(key,args);},
    set(target,key,value){if(key in target)target[key]=value;else state[key]=value;return true;}
  });
}

function makeHost({withArt=true,withGame=false,withImage=true,observeArt=false,withAnimationManifest=true,manifestOverride=null}={}) {
  const host = {images:[],timers:new Map(),values:new Map(),writes:[],randomCalls:0,contexts:[],elements:new Map(),artOptions:[]};
  let timerId=0, seed=123456789;
  const math = Object.create(Math);
  math.random=()=>{host.randomCalls++;seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  function newContext(){const c=canvasContext();host.contexts.push(c);return c;}
  host.ctx=newContext();
  function element(id,context=host.ctx){
    if(!host.elements.has(id))host.elements.set(id,{
      id,style:{},dataset:{},value:'',hidden:false,disabled:false,innerHTML:'',textContent:'',
      width:360,height:640,clientWidth:360,clientHeight:640,
      classList:{add(){},remove(){},toggle(){}},addEventListener(){},removeEventListener(){},
      querySelectorAll(){return [];},querySelector(){return null;},getContext(){return context;},
      getBoundingClientRect(){return {width:360,height:640,left:0,top:0};},
      hasPointerCapture(){return false;},setPointerCapture(){},releasePointerCapture(){},
      focus(){},setAttribute(){},appendChild(){},remove(){},click(){}
    });
    return host.elements.get(id);
  }
  host.element=element;
  const document={getElementById:element,querySelectorAll(){return [];},querySelector(){return null;},
    addEventListener(){},hidden:false,body:{appendChild(){}},
    currentScript:{src:'https://example.test/hollow/art-renderer.js'},
    createElement(tag){return element('created-'+tag+'-'+host.elements.size,tag==='canvas'?newContext():host.ctx);}
  };
  class ImageMock {
    constructor(){this._artImage=true;this.naturalWidth=0;this.naturalHeight=0;host.images.push(this);}
    set src(value){this._src=value;}
    get src(){return this._src;}
  }
  class FixedDate extends Date { constructor(...args){super(...(args.length?args:[1700000000000]));} static now(){return 1700000000000;} }
  const sandbox={document,console,Math:math,Date:FixedDate,Promise,
    navigator:{},location:{protocol:'http:',reload(){}},
    localStorage:{getItem(key){return host.values.has(key)?host.values.get(key):null;},
      setItem(key,value){host.values.set(key,String(value));host.writes.push({key,value:String(value)});},
      removeItem(key){host.values.delete(key);host.writes.push({key,remove:true});}},
    performance:{now:()=>1000},requestAnimationFrame:()=>1,cancelAnimationFrame(){},setInterval(){},
    setTimeout(fn,delay){const id=++timerId;host.timers.set(id,{fn,delay});return id;},
    clearTimeout(id){host.timers.delete(id);},innerWidth:360,innerHeight:640,devicePixelRatio:1,
    addEventListener(){},removeEventListener(){},scrollTo(){},confirm:()=>true,alert(){},
    Blob:class{constructor(parts){this.parts=parts;}},URL:{createObjectURL:()=> 'blob:art-test',revokeObjectURL(){}},
    Path2D:class{constructor(){this.rectangles=[];}rect(...args){this.rectangles.push({kind:'rect',args});}}
  };
  if(withImage)sandbox.Image=ImageMock;
  sandbox.window=sandbox;
  const context=vm.createContext(sandbox);
  host.run=code=>vm.runInContext(code,context);
  if(withArt&&manifestOverride)host.run('globalThis.HollowCryptArtAnimationManifest='+JSON.stringify(manifestOverride)+';');
  else if(withArt&&withAnimationManifest&&animationManifestScript)host.run(animationManifestScript);
  if(withArt)host.run(artScript);
  host.art=sandbox.HollowCryptArt;
  if(observeArt){
    const observed=Object.create(host.art);
    Object.defineProperty(observed,'drawHero',{value(ctx,options){host.artOptions.push(plain(options));return host.art.drawHero(ctx,options);}});
    sandbox.HollowCryptArt=observed;
  }
  host.finish=(index,{error=false,width,height}={})=>{
    const image=host.images[index];
    assert.ok(image,'Expected pending image '+index);
    const asset=manifestImages(host.art.manifest).find(a=>image.src.endsWith(a.src));
    image.naturalWidth=width??asset?.width??1774;image.naturalHeight=height??asset?.height??887;
    const callback=error?image.onerror:image.onload;
    if(callback)callback.call(image);
  };
  host.finishAll=async()=>{const done=withGame?host.run('preloadArt()'):host.art.load();host.images.forEach((image,i)=>{if(image.onload)host.finish(i)});await done;await Promise.resolve();};
  host.fireTimers=()=>{for(const [id,timer] of [...host.timers]){host.timers.delete(id);timer.fn();}};
  if(withGame)host.run(gameScript);
  return host;
}

function artImages(ctx){return ctx.calls.filter(c=>c.name==='drawImage'&&c.args[0]?._artImage);}
function actor(overrides={}){return {x:123,y:234,cls:'Warrior',weapon:'Sword',facing:Math.PI/2,
  moving:false,time:0,attack:0,guard:false,invulnerable:false,...overrides};}
function webpDimensions(buffer){
  assert.equal(buffer.toString('ascii',0,4),'RIFF');assert.equal(buffer.toString('ascii',8,12),'WEBP');
  for(let offset=12;offset+8<=buffer.length;){
    const tag=buffer.toString('ascii',offset,offset+4),size=buffer.readUInt32LE(offset+4),data=offset+8;
    if(tag==='VP8X')return {width:1+buffer.readUIntLE(data+4,3),height:1+buffer.readUIntLE(data+7,3)};
    if(tag==='VP8L'){const bits=buffer.readUInt32LE(data+1);return {width:1+(bits&0x3fff),height:1+((bits>>>14)&0x3fff)};}
    if(tag==='VP8 ')return {width:buffer.readUInt16LE(data+6)&0x3fff,height:buffer.readUInt16LE(data+8)&0x3fff};
    offset=data+size+(size%2);
  }
  throw Error('Unsupported WebP header');
}
function equip(host,cls,base){
  host.run(`d.cls=${JSON.stringify(cls)};${base===null?'delete d.equipment[d.cls].Weapon;':
    'd.equipment[d.cls].Weapon='+JSON.stringify({id:'art-test-weapon',slot:'Weapon',cls,base,rarity:2,level:4,attrs:{dmg:8}})+';'}`);
}
function simulation(host){return host.run(`JSON.stringify({data:serializeCombatSave(d),p,
  enemies:en.map(e=>({n:e.n,x:e.x,y:e.y,hp:e.hp,max:e.max,stun:e.stun,active:e.active,attack:e.attack,
    encounter:e.encounter?{state:e.encounter.state,phase:e.encounter.phase}:null})),
  floor,depth,dungeon,dungeonSeed,combatResource,guardTime,inv,clock,elapsed,at,cd,
  coins,shots:shots.map(q=>({x:q.x,y:q.y,t:q.t,damage:q.damage})),particles,kills,dealt,taken})`);}

async function runFoundationTests(){
  await test('Manifest, assets, script order and offline files agree',async()=>{
    const h=makeHost(),m=h.art.manifest;
    eq(m.directions,['S','SW','W','NW','N','NE','E','SE'],'Atlas direction contract');
    ok(Object.isFrozen(m)&&Object.isFrozen(m.assets)&&Object.isFrozen(m.assets.Sword.frames[0]),'Manifest is deeply frozen');
    const external=html.indexOf('<script src="./art-renderer.js"'),inline=html.indexOf('<script>');
    ok(external>=0&&external<inline,'Renderer loads before the production inline script');
    ok(swScript.includes('./art-renderer.js'),'Offline cache includes the module');
    for(const weapon of ['Sword','Axe','Mace','Dagger']){
      const asset=m.assets[weapon];
      const bytes=fs.readFileSync(path.join(root,asset.src));
      eq(webpDimensions(bytes),{width:asset.width,height:asset.height},weapon+' dimensions match the actual asset');
      ok(swScript.includes('./'+asset.src),weapon+' exact asset path is cached offline');
      eq(asset.frames.length,8,weapon+' has all directions');
      asset.frames.forEach((frame,i)=>{
        eq(frame.direction,m.directions[i],weapon+' frame order '+i);
        ok(frame.sx>=0&&frame.sy>=0&&frame.sw>0&&frame.sh>0&&frame.sx+frame.sw<=asset.width&&frame.sy+frame.sh<=asset.height,weapon+' crop stays in image '+i);
        ok(frame.footX>=0&&frame.footX<=frame.sw&&frame.footY>=0&&frame.footY<=frame.sh&&frame.bodyHeight>0,weapon+' pivot is within crop '+i);
      });
    }
  });

  await test('Loading is cached, asynchronous and independent for usable assets',async()=>{
    const h=makeHost(),total=manifestImages(h.art.manifest).length;
    const initial=h.art.status();eq({state:initial.state,ready:initial.ready,loaded:initial.loaded,total:initial.total,pending:initial.pending,errors:initial.errors},
      {state:'idle',ready:false,loaded:0,total,pending:0,errors:[]},'Initial status');
    const first=h.art.load();ok(first===h.art.load()&&first===h.art.preload,'One cached load promise');
    eq(h.images.length,total,'Exactly one request for each declared atlas');eq(h.art.status().state,'loading','Loading status');
    ok(h.images.every(i=>manifestImages(h.art.manifest).some(a=>i.src==='https://example.test/hollow/'+a.src)),'URLs use module directory');
    eq(h.art.drawHero(h.ctx,actor()),false,'Pending load uses classic fallback');
    h.finish(0);eq(h.art.ready,true,'A completed supported image is immediately usable');
    eq(h.art.status().pending,total-1,'Other requests stay independently pending');
    eq(h.art.drawHero(h.ctx,actor()),true,'Ready Sword does not wait for unrelated assets');
    eq(h.art.drawHero(h.ctx,actor({weapon:'Axe'})),false,'Pending Axe still uses classic fallback');
    h.images.forEach((_,i)=>h.finish(i));eq((await first).state,'ready','Declared images complete');eq(h.art.ready,true,'Ready getter');
    eq(h.timers.size,0,'Completed loads clear timeout handles');
    eq(h.art.drawHero(h.ctx,actor()),true,'Loaded supported actor draws');
    eq(h.randomCalls,0,'Loader and drawing do not consume RNG');eq(h.writes.length,0,'Loader and drawing do not write saves');
    const status=h.art.status();status.errors.push('external');eq(h.art.status().errors,[],'Status errors cannot mutate internal state');
  });

  await test('Eight directions, wrapping and boundary selection',async()=>{
    const {art}=makeHost(),angles=[Math.PI/2,3*Math.PI/4,Math.PI,-3*Math.PI/4,-Math.PI/2,-Math.PI/4,0,Math.PI/4];
    angles.forEach((angle,i)=>{
      eq(art.directionForFacing(angle),i,'Direction '+i);
      eq(art.directionForFacing(angle+4*Math.PI),i,'Positive wrapping '+i);
      eq(art.directionForFacing(angle-4*Math.PI),i,'Negative wrapping '+i);
      eq(art.directionForFacing(angle-Math.PI/8+1e-6),i,'Lower sector interior '+i);
      eq(art.directionForFacing(angle+Math.PI/8-1e-6),i,'Upper sector interior '+i);
    });
    for(const bad of [undefined,null,NaN,Infinity,-Infinity,'0'])eq(art.directionForFacing(bad),0,'Invalid angle fallback');
  });

  await test('All supported weapons keep the physical foot pivot in every direction',async()=>{
    const h=makeHost();h.art.load();await h.finishAll();
    for(const weapon of ['Sword','Axe','Mace','Dagger'])for(let direction=0;direction<8;direction++){
      const frame=h.art.manifest.assets[weapon].frames[direction],options=Object.freeze(actor({weapon,cls:weapon==='Dagger'?'Rogue':'Warrior',facing:Math.PI/2+direction*Math.PI/4}));
      h.ctx.setTransform(1.5,0,0,1.5,-47,23);h.ctx.globalAlpha=.7;h.ctx.imageSmoothingEnabled=true;
      const before=h.ctx.snapshot(),input=JSON.stringify(options);h.ctx.clearCalls();
      eq(h.art.drawHero(h.ctx,options),true,weapon+' direction '+direction+' draws');
      const images=artImages(h.ctx);eq(images.length,1,'One cropped atlas draw');
      const draw=images[0],a=draw.args;
      eq(a.slice(1,5),[frame.sx,frame.sy,frame.sw,frame.sh],'Correct source frame');
      const foot=transformPoint(draw.matrix,a[5]+frame.footX*a[7]/frame.sw,a[6]+frame.footY*a[8]/frame.sh);
      const expected=transformPoint(before.matrix,options.x,options.y);
      near(foot.x,expected.x,'Foot x follows original world/camera transform');near(foot.y,expected.y,'Foot y follows original world/camera transform');
      eq(draw.smoothing,false,'Pixel art sampling is confined to its draw');
      eq(h.ctx.snapshot(),before,'Canvas state restored');eq(h.ctx.depth(),0,'Canvas stack balanced');
      eq(JSON.stringify(options),input,'Actor options stay immutable');
    }
    eq(h.randomCalls,0,'Directions and poses consume no random numbers');eq(h.writes.length,0,'Directions and poses do not write storage');
  });

  await test('Unsupported actors and invalid input fall back without drawing',async()=>{
    const h=makeHost();h.art.load();await h.finishAll();h.ctx.clearCalls();
    for(const options of [actor({cls:'Rogue'}),actor({cls:'Mage'}),actor({weapon:'Warhammer'}),actor({weapon:'Dagger'}),
      actor({weapon:undefined}),actor({weapon:'__proto__'}),actor({weapon:'constructor'}),actor({cls:['Warrior']}),
      actor({x:NaN}),actor({y:Infinity}),null])eq(h.art.drawHero(h.ctx,options),false,'Unsupported actor');
    eq(h.ctx.calls.length,0,'Fallback leaves Canvas untouched');
    eq(h.art.drawHero(null,actor()),false,'Missing context fallback');
    eq(h.art.drawHero({},actor()),false,'Incomplete context fallback');
  });

  await test('Load errors, invalid dimensions, absent Image and timeouts resolve safely',async()=>{
    const partial=makeHost({withAnimationManifest:false});const p=partial.art.load();partial.finish(1,{error:true});partial.finish(2,{error:true});partial.finish(3,{error:true});partial.finish(0);await p;
    const state=partial.art.status();eq({state:state.state,ready:state.ready,loaded:state.loaded,total:state.total,errors:state.errors},
      {state:'ready',ready:true,loaded:1,total:4,errors:['warrior-axe','warrior-mace','rogue-dagger']},'One failed atlas leaves usable art available');
    eq(state.assets.Axe,'error','Failed weapon is reported independently');eq(state.degraded,true,'Partial availability is disclosed');
    eq(partial.art.drawHero(partial.ctx,actor()),true,'Loaded Sword survives failed Axe');
    eq(partial.art.drawHero(partial.ctx,actor({weapon:'Axe'})),false,'Failed Axe still requests classic fallback');
    const wrong=makeHost({withAnimationManifest:false});const w=wrong.art.load();wrong.finish(1,{width:1});wrong.finish(2,{error:true});wrong.finish(3,{error:true});wrong.finish(0,{error:true});await w;
    eq(wrong.art.status().errors,['warrior-sword','warrior-axe','warrior-mace','rogue-dagger'],'Dimension errors are deterministic regardless of completion order');
    const absent=makeHost({withImage:false,withAnimationManifest:false});eq((await absent.art.load()).state,'error','Missing image API resolves to failure');
    const throwing=makeHost({withAnimationManifest:false});eq((await throwing.art.load({imageFactory(){throw Error('No image');}})).state,'error','Throwing factory resolves to failure');
    const timeout=makeHost({withAnimationManifest:false});const t=timeout.art.load({timeoutMs:20});const late=timeout.images.map(i=>i.onload);timeout.fireTimers();
    eq((await t).state,'error','Timeout resolves without hanging');eq(timeout.timers.size,0,'Timeout handles cleared');
    timeout.images.forEach((im,i)=>{im.naturalWidth=1774;im.naturalHeight=887;late[i]();});
    eq(timeout.art.status().loaded,0,'Late success cannot revive timed-out assets');
    ok(timeout.art.load()===t,'Failed requests are not repeated every draw');
    for(const h of [partial,wrong,absent,throwing,timeout]){eq(h.writes.length,0,'Load failure never writes storage');eq(h.randomCalls,0,'Load failure never changes RNG');}
  });

  await test('Draw failure and animated poses restore Canvas state',async()=>{
    const h=makeHost();h.art.load();await h.finishAll();h.ctx.setTransform(2,0,0,2,10,20);h.ctx.globalAlpha=.6;
    const before=h.ctx.snapshot();h.ctx.failImages=1;
    eq(h.art.drawHero(h.ctx,actor({moving:true,time:.15,attack:.5,guard:true,invulnerable:true})),false,'Thrown image draw requests classic fallback');
    eq(h.ctx.snapshot(),before,'Failure restores transform, alpha and sampling');eq(h.ctx.depth(),0,'Failure restores stack');
    h.ctx.clearCalls();
    eq(h.art.drawHero(h.ctx,actor({moving:true,time:.15,attack:.5,guard:true,invulnerable:true})),true,'Next valid draw can succeed');
    eq(h.ctx.snapshot(),before,'Movement, attack, guard and invulnerability are presentation-only state');
    const draw=artImages(h.ctx)[0];ok(draw.alpha<before.globalAlpha,'Invulnerability modulates draw alpha');
  });

  await test('Production bootstrap and gameplay work before art loads or without the module',async()=>{
    for(const withArt of [false,true]){
      const h=makeHost({withArt,withGame:true});
      eq(h.run('mode'),'camp','Bootstraps to camp without ready assets');
      h.run('start(false)');h.ctx.clearCalls();const before=simulation(h),writes=h.writes.length,rng=h.randomCalls;
      h.run('draw()');eq(artImages(h.ctx).length,0,'Pending/absent module uses classic hero');
      ok(h.ctx.calls.some(c=>c.name==='fillRect'),'Classic path paints');eq(simulation(h),before,'Fallback draw preserves simulation');
      eq(h.writes.length,writes,'Fallback draw does not save');eq(h.randomCalls,rng,'Fallback draw does not change RNG');eq(h.ctx.depth(),0,'Fallback draw balances Canvas');
      if(withArt){h.images.forEach((_,i)=>h.finish(i,{error:true}));await h.run('preloadArt()');h.run('draw()');
        eq(h.run('artStatusText()'),'Art could not load. Classic visuals remain active.','Failed loading is explained');}
    }
  });

  await test('Production equipment selects supported assets and classic fallbacks',async()=>{
    const h=makeHost({withGame:true});await h.finishAll();h.run('start(false)');
    for(const [cls,base,weapon,supported] of [['Warrior',null,'Sword',true],['Warrior',0,'Sword',true],
      ['Warrior',1,'Axe',true],['Warrior',2,'Mace',true],['Rogue',0,'Dagger',true],
      ['Rogue',1,'Short sword',false],['Mage',0,'Staff',false],['Mage',1,'Wand',false],['Mage',null,null,false]]){
      equip(h,cls,base);await h.finishAll();eq(h.run('equippedArtWeapon()'),weapon,'Actual equipment mapping '+cls+' '+base);
      h.ctx.clearCalls();h.run('draw()');const images=artImages(h.ctx);eq(images.length,supported?1:0,'Production render selection '+cls+' '+base);
      if(supported)ok(images[0].args[0].src.endsWith(h.art.manifest.assets[weapon].src),'Correct weapon image used');
      eq(h.ctx.depth(),0,'Production render balances Canvas');
    }
    equip(h,'Warrior',0);h.run("d.equipment.Warrior.Weapon.named='kingsfall';");
    eq(h.run('equippedArtWeapon()'),'Sword','Named equipment uses its underlying actual weapon family');
  });

  await test('Production art selection leaves save bytes, RNG and simulation unchanged',async()=>{
    const h=makeHost({withGame:true});await h.finishAll();h.run('start(true);dungeonSpawn(12345);save();');
    const before=simulation(h),raw=h.values.get(MAIN),writes=h.writes.length,rng=h.randomCalls;
    h.run('draw();draw();');
    eq(simulation(h),before,'Art draw does not mutate real save or combat state');eq(h.values.get(MAIN),raw,'Stored save bytes unchanged');
    eq(h.writes.length,writes,'Art frame does not write storage');eq(h.randomCalls,rng,'Art frame does not consume simulation randomness');
    h.run('wireArtSettings()');const select=h.element('visualStyle');select.value='classic';select.onchange();h.ctx.clearCalls();h.run('draw()');
    eq(artImages(h.ctx).length,0,'Classic selected via actual Settings handler');
    eq(h.run('artEnabled'),false,'Visual switch controls only session state');eq(simulation(h),before,'Classic toggle leaves simulation unchanged');
    select.value='art';select.onchange();await h.finishAll();h.ctx.clearCalls();h.run('draw()');eq(artImages(h.ctx).length,1,'Art selected via actual Settings handler');
    eq(h.values.get(MAIN),raw,'Toggles preserve exact stored save');eq(h.writes.length,writes,'Toggles do not save');
    eq(h.randomCalls,rng,'Toggles do not consume RNG');
    ok(!h.run('serializeCombatSave(d)').includes('artEnabled')&&!h.run('serializeCombatSave(d)').includes('visualStyle'),'Visual preference is not persisted');
    const fresh=makeHost({withGame:true});eq(fresh.run('artEnabled'),true,'New session uses the art default');
  });

  await test('Production adapter passes real motion, combat facing and effect signals',async()=>{
    const h=makeHost({withGame:true,observeArt:true});await h.finishAll();h.run('start(false);clock=1;p.dir=0;facing=Math.PI;fx=[];draw();');
    let options=h.artOptions.at(-1);eq(options.moving,false,'First frame is stationary');eq(options.facing,0,'Zero-valued actual combat facing is retained');
    h.run('{const step=beginArtStep();clock+=.016;trackArtMovement(step);draw();}');eq(h.artOptions.at(-1).moving,false,'Clock progression alone is not walking');
    h.run('{const step=beginArtStep();clock+=.016;p.x+=2;trackArtMovement(step);draw();}');eq(h.artOptions.at(-1).moving,true,'Committed world displacement marks walking');
    h.run('draw();');eq(h.artOptions.at(-1).moving,true,'Repeat render retains the last committed movement state');
    h.run('p.dir=-Math.PI/4;guardTime=.8;inv=.2;recordArtAttack(p.dir);clock+=ART_ATTACK_SECONDS/2;draw();');
    options=h.artOptions.at(-1);near(options.facing,-Math.PI/4,'Uses actor combat orientation');near(options.attack,.5,'Uses committed melee event lifetime');
    eq(options.guard,true,'Guard state passed');eq(options.invulnerable,true,'Invulnerability state passed');
    eq({x:options.x,y:options.y},h.run('({x:p.x,y:p.y})'),'Rendering uses original world coordinates');
    h.run('clock+=ART_ATTACK_SECONDS;fx=[{x:p.x+100,y:p.y,angle:0,t:.11}];guardTime=0;inv=0;p.dir=NaN;facing=1.2;draw();');
    options=h.artOptions.at(-1);eq(options.attack,0,'Unrelated remote effect does not trigger hero attack');
    eq(options.guard,false,'Expired guard clears');eq(options.invulnerable,false,'Expired invulnerability clears');
    near(options.facing,1.2,'Invalid actor facing uses current simulation facing');
  });

  await test('Asynchronous preload updates status without replacing Settings or its import controls',async()=>{
    const h=makeHost({withGame:true});h.run("campView='settings';camp();");
    const panel=h.element('camp'),input=h.element('file'),originalHandler=input.onchange;
    let body=panel.innerHTML,replacements=0;
    Object.defineProperty(panel,'innerHTML',{get(){return body;},set(value){body=value;replacements++;}});
    input.value='retained-selection.json';h.element('msg').textContent='Existing save message';
    const writes=h.writes.length;await h.finishAll();
    eq(replacements,0,'Preload completion does not rebuild Settings DOM');
    ok(input.onchange===originalHandler,'Save import keeps its existing asynchronous handler');
    eq(input.value,'retained-selection.json','Selected import input is untouched');
    eq(h.element('msg').textContent,'Existing save message','Save feedback is not overwritten');
    eq(h.element('artStatus').textContent,h.run('artStatusText()'),'Only art status is refreshed to the current availability');
    ok(!h.element('artStatus').textContent.startsWith('Loading Warrior'),'Completed availability replaces the pending message');
    eq(h.writes.length,writes,'Preload completion does not save');
  });

  await test('Production movement, collision and combat are equal with art on and off',async()=>{
    const enabled=makeHost({withGame:true}),disabled=makeHost({withGame:true});await enabled.finishAll();await disabled.finishAll();
    disabled.run('artEnabled=false;');
    const exercise=`start(true);dungeonSpawn(12345);moveWorld(p,-160,0,12);draw();moveWorld(p,0,-160,12);draw();
      globalThis.collisionResult={x:p.x,y:p.y,fits:!!fits(p.x,p.y,12)};
      en=[{n:'Rat',x:p.x+10,y:p.y,r:8,hp:500,max:500,stun:0,active:true}];
      strike(en[0],12,stats());draw();globalThis.hitResult={hp:en[0].hp,resource:combatResource};
      en=[];keys.ArrowRight=true;loop(1016);loop(1032);loop(1048);keys={};`;
    enabled.run(exercise);disabled.run(exercise);
    eq(enabled.run('collisionResult'),disabled.run('collisionResult'),'Actual dungeon collision result identical');
    eq(enabled.run('collisionResult.fits'),true,'Player remains within collision-valid floor');
    eq(enabled.run('hitResult'),disabled.run('hitResult'),'Actual strike damage and combat resource identical');
    ok(enabled.run('hitResult.hp<500&&hitResult.resource>0'),'Combat assertion exercises real damage and resource gain');
    eq(simulation(enabled),simulation(disabled),'Production simulation matches after movement, rendering and combat');
    eq(enabled.randomCalls,disabled.randomCalls,'Enabled art does not shift gameplay RNG sequence');
    eq(enabled.writes,disabled.writes,'Enabled art does not change persistence writes');
    ok(artImages(enabled.ctx).length>0&&artImages(disabled.ctx).length===0,'Comparison actually exercises different visual paths');
  });

  await test('Floor clipping is scoped while actor exploration clipping stays active',async()=>{
    const h=makeHost({withGame:true});await h.finishAll();h.run('start(true);dungeonSpawn(12345);');h.ctx.clearCalls();h.run('draw()');
    const image=artImages(h.ctx)[0];ok(image,'Real dungeon hero uses artwork');
    const clips=h.ctx.calls.filter(c=>c.name==='clip');ok(clips.some(c=>c.clips.length>=2),'Scenery applies explored and floor clips');
    eq(image.clips.length,1,'Hero retains explored clip but not scenery floor clip');
    const fogAfter=h.ctx.calls.slice(h.ctx.calls.indexOf(image)+1).some(c=>c.name==='fillRect'&&c.clips.length===1&&['#080b12c9','#080b12'].includes(c.fillStyle));
    ok(fogAfter,'Fog still paints after actors within exploration clipping');eq(h.ctx.depth(),0,'Dungeon clip scopes are balanced');
    eq(h.ctx.snapshot().clips,[],'Dungeon clip does not leak into later screens');
  });

  await test('Production draw failure uses classic fallback without corrupting the camera',async()=>{
    const h=makeHost({withGame:true});await h.finishAll();h.run('start(true);dungeonSpawn(12345);');
    const before=simulation(h);h.ctx.clearCalls();h.ctx.failImages=1;h.run('draw()');
    const image=artImages(h.ctx)[0],position=h.ctx.calls.indexOf(image);
    ok(position>=0,'Injected failure reached the hero atlas draw');
    const after=h.ctx.calls.slice(position+1);ok(after.some(c=>c.name==='fillRect'),'Classic rendering continues after image failure');
    eq(h.ctx.depth(),0,'Draw failure leaves Canvas stack balanced');eq(h.ctx.snapshot().clips,[],'Draw failure does not leave clipping behind');
    eq(simulation(h),before,'Draw failure leaves game state intact');
  });

  console.log({suite:'art-foundation',scenarios,checks});
}

// Shared, deterministic Canvas/game harness for the additive animation suite.
// Requiring this file does not run the foundation checks a second time.
module.exports={root,html,gameScript,artScript,animationManifestScript,swScript,MAIN,plain,makeHost,canvasContext,
  artImages,actor,equip,simulation,webpDimensions,transformPoint,manifestImages};
if(require.main===module)runFoundationTests().catch(error=>{console.error(error);process.exitCode=1;});
