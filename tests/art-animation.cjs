'use strict';
// Authored animation and production-event contracts, using the real game script.
// These checks make no visual-quality or device-performance claims.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const {root,html,swScript,animationManifestScript,MAIN,plain,makeHost,artImages,actor,equip,
  simulation,webpDimensions,transformPoint,manifestImages}=require('./art-foundation.cjs');
let scenarios=0,checks=0;
const testFilter=process.argv[2]?new RegExp(process.argv[2]):null;
function eq(actual,expected,label){assert.deepEqual(plain(actual),plain(expected),label);checks++;}
function ok(value,label){assert.ok(value,label);checks++;}
function near(actual,expected,label){ok(Math.abs(actual-expected)<1e-8,label+': '+actual+' vs '+expected);}
async function test(name,run){if(testFilter&&!testFilter.test(name))return;try{await run();scenarios++;}catch(error){error.message=name+': '+error.message;throw error;}}
function imageIndex(host,key){const asset=host.art.manifest.assets[key];assert.ok(asset,'Manifest asset '+key);return host.images.findIndex(image=>image.src.endsWith(asset.src));}
function finishAsset(host,key,options){host.finish(imageIndex(host,key),options);}
async function settle(host,failed=[]){const done=host.art.load();host.images.forEach((image,i)=>host.finish(i,{error:failed.some(key=>image.src.endsWith(host.art.manifest.assets[key].src))}));await done;await Promise.resolve();}
function drawFrame(host,state,phase=0,direction=0,extra={}){
  host.ctx.clearCalls();
  const options=actor({...extra,animation:{state,phase,facing:Math.PI/2+direction*Math.PI/4}});
  const drawn=host.art.drawHero(host.ctx,options);
  return {drawn,call:artImages(host.ctx).at(-1),options};
}
function frameFor(manifest,state,direction,step){const clip=manifest.clips.Sword[state];return manifest.assets[clip.asset].frames[clip.frames[direction][step]];}
function sameCrop(call,frame,label){eq(call.args.slice(1,5),[frame.sx,frame.sy,frame.sw,frame.sh],label);}
function latest(host){const options=host.artOptions.at(-1);assert.ok(options?.animation,'Production adapter must supply animation state');return options.animation;}
function dummyEnemy(x,y){return {n:'Rat',x,y,r:10,hp:100000,max:100000,baseHP:100000,color:'#999',dmg:10,speed:0,stun:100,hit:100,windup:0,active:true,kind:'lunge'};}
function startStill(host){host.run('start(false);en=['+JSON.stringify(dummyEnemy(320,380))+'];draw();');}
function prepareMelee(host){host.run('start(false);en=['+JSON.stringify(dummyEnemy(200,245))+'];at=0;draw();');}
function imageDimensions(bytes){
  if(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return {width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)};
  return webpDimensions(bytes);
}

(async()=>{
  await test('Authored manifests, script order, crops and actual assets agree',async()=>{
    ok(animationManifestScript.length>0,'Separate animation manifest exists');
    const h=makeHost(),m=h.art.manifest;
    const manifestTag=html.indexOf('<script src="./art-animation-manifest.js"'),rendererTag=html.indexOf('<script src="./art-renderer.js"');
    ok(manifestTag>=0&&manifestTag<rendererTag,'Animation metadata loads before the renderer');
    ok(swScript.includes('./art-animation-manifest.js'),'Offline cache includes animation metadata');
    for(const state of ['walk','attack','guard','hit']){
      const clip=m.clips?.Sword?.[state];ok(clip,'Authored '+state+' clip exists');
      const asset=m.assets[clip.asset];ok(asset,'Clip refers to a declared asset');
      ok(Number.isFinite(clip.referenceHeight)&&clip.referenceHeight>0,'Stable physical reference height');
      eq(clip.frames.length,8,state+' covers all eight facings');
      clip.frames.forEach((sequence,direction)=>{
        ok(sequence.length>=(state==='walk'||state==='attack'?2:1),state+' has actual source frames');
        eq(new Set(sequence).size,sequence.length,state+' sequence does not repeat a single cell as fake animation');
        sequence.forEach(index=>{
          const frame=asset.frames[index];ok(frame,state+' frame index exists');
          eq(frame.direction,m.directions[direction],state+' direction is consistent');
          ok(frame.sx>=0&&frame.sy>=0&&frame.sw>0&&frame.sh>0&&frame.sx+frame.sw<=asset.width&&frame.sy+frame.sh<=asset.height,'Crop fits actual atlas');
          ok(frame.footX>=0&&frame.footX<=frame.sw&&frame.footY>=0&&frame.footY<=frame.sh,'Frame foot anchor is inside its crop');
        });
      });
    }
    for(const asset of manifestImages(m)){
      eq(imageDimensions(fs.readFileSync(path.join(root,asset.src))),{width:asset.width,height:asset.height},asset.id+' physical image dimensions');
      ok(swScript.includes('./'+asset.src),asset.id+' exact offline path');
    }
    eq(m.clips.Sword.walk.loop,true,'Walk wraps');eq(m.clips.Sword.attack.loop,false,'Attack holds its final recovery frame');
    ok(Object.isFrozen(m.clips.Sword.walk.frames[0]),'Animation frame sequences are immutable');
  });

  await test('Every authored source frame preserves its physical pivot and constant scale',async()=>{
    const h=makeHost();await h.finishAll();const m=h.art.manifest;
    for(const state of ['walk','attack','guard','hit'])for(let direction=0;direction<8;direction++){
      const clip=m.clips.Sword[state],sequence=clip.frames[direction];
      for(let step=0;step<sequence.length;step++){
        h.ctx.setTransform(1.5,0,0,1.5,31,-27);h.ctx.globalAlpha=.7;h.ctx.imageSmoothingEnabled=true;
        const before=h.ctx.snapshot(),frame=frameFor(m,state,direction,step),phase=(step+.1)/sequence.length;
        const {drawn,call}=drawFrame(h,state,phase,direction,{moving:true,time:.178,attack:.5,guard:true});
        eq(drawn,true,state+' frame draws');sameCrop(call,frame,state+' chooses source frame '+step);
        const scale=m.logicalHeight/clip.referenceHeight;
        near(call.args[7]/frame.sw,scale,'Width uses clip reference scale');near(call.args[8]/frame.sh,scale,'Height uses clip reference scale');
        const actual=transformPoint(call.matrix,call.args[5]+frame.footX*scale,call.args[6]+frame.footY*scale),expected=transformPoint(before.matrix,123,234);
        near(actual.x,expected.x,'Authored foot x stays fixed');near(actual.y,expected.y,'Authored foot y stays fixed without procedural bob');
        eq(h.ctx.snapshot(),before,'Authored rendering restores Canvas state');eq(h.ctx.depth(),0,'Authored rendering balances Canvas stack');
      }
    }
    eq(h.randomCalls,0,'Authored frame selection uses no RNG');eq(h.writes.length,0,'Authored frame selection writes no saves');
  });

  await test('Loop boundaries, action completion and repeat draws are deterministic',async()=>{
    const h=makeHost();await h.finishAll();const m=h.art.manifest;
    sameCrop(drawFrame(h,'walk',0).call,frameFor(m,'walk',0,0),'Walking starts at first source frame');
    sameCrop(drawFrame(h,'walk',1).call,frameFor(m,'walk',0,0),'Walking wraps after one distance cycle');
    sameCrop(drawFrame(h,'attack',1).call,frameFor(m,'attack',0,m.clips.Sword.attack.frames[0].length-1),'Attack completes without wrapping to contact');
    const first=drawFrame(h,'attack',.4,3,{time:12}),again=drawFrame(h,'attack',.4,3,{time:999});
    eq(first.call.args.slice(1),again.call.args.slice(1),'Elapsed wall time cannot advance a root-controlled authored phase');
    eq(first.call.matrix,again.call.matrix,'Repeat authored phase does not accumulate offsets');
    const options=Object.freeze(actor({animation:Object.freeze({state:'walk',phase:.3,facing:0})})),before=JSON.stringify(options);
    eq(h.art.drawHero(h.ctx,options),true,'Frozen actor and animation inputs render');eq(JSON.stringify(options),before,'Renderer does not mutate animation inputs');
    for(const state of ['unknown','__proto__','constructor']){
      const result=drawFrame(h,state,.4);eq(result.drawn,true,'Unknown state uses supported pose fallback');
      ok(result.call.args[0].src.endsWith(m.assets.Sword.src),'Unknown state cannot select inherited or unrelated metadata');
    }
  });

  await test('Optional assets load independently and unavailable clips retain usable art',async()=>{
    const h=makeHost();const done=h.art.load(),m=h.art.manifest;
    finishAsset(h,'Sword');eq(h.art.ready,true,'Base Sword becomes usable while optional requests are pending');
    ok(h.art.status().pending>0,'Pending optional requests remain visible');
    let result=drawFrame(h,'walk',.5);eq(result.drawn,true,'Pending animation uses a ready pose');ok(result.call.args[0].src.endsWith(m.assets.Sword.src),'Fallback uses Sword pose');
    const attackAsset=m.clips.Sword.attack.asset,walkAsset=m.clips.Sword.walk.asset;
    finishAsset(h,attackAsset);finishAsset(h,walkAsset,{error:true});
    result=drawFrame(h,'attack',.5);eq(result.drawn,true,'Ready attack works before unrelated assets finish');ok(result.call.args[0].src.endsWith(m.assets[attackAsset].src),'Ready authored attack is selected');
    result=drawFrame(h,'walk',.5);ok(result.call.args[0].src.endsWith(m.assets.Sword.src),'Failed walk independently falls back to pose');
    h.images.forEach((image,i)=>{if(image.onload)h.finish(i);});await done;
    eq(h.art.status().state,'ready','Optional failure does not disable other art');eq(h.art.status().degraded,true,'Partial failure is reported');eq(h.art.status().pending,0,'All attempts settled');
    eq(h.art.status().animations.walk,'error','Failed walk status is explicit');eq(h.art.status().animations.attack,'ready','Attack status remains independent');
    result=drawFrame(h,'walk',.5,0,{weapon:'Axe'});eq(result.drawn,true,'Axe remains supported');ok(result.call.args[0].src.endsWith(m.assets.Axe.src),'Sword clips do not replace Axe artwork');
  });

  await test('A ready requested clip can survive failed base art; missing metadata still uses poses',async()=>{
    const h=makeHost();await settle(h,['Sword']);const m=h.art.manifest;
    const action=drawFrame(h,'attack',.5);eq(action.drawn,true,'Requested authored clip does not require the failed base pose');
    ok(action.call.args[0].src.endsWith(m.assets[m.clips.Sword.attack.asset].src),'Correct ready clip draws');
    eq(drawFrame(h,'idle').drawn,false,'Unavailable idle falls back to the classic game renderer');
    eq(drawFrame(h,'walk',.5,0,{weapon:'Axe'}).drawn,true,'Independent Axe survives Sword base failure');
    const absent=makeHost({withAnimationManifest:false});await absent.finishAll();
    const fallback=drawFrame(absent,'walk',.5);eq(fallback.drawn,true,'Absent optional metadata preserves existing Sword pose');
    ok(fallback.call.args[0].src.endsWith(absent.art.manifest.assets.Sword.src),'Missing metadata cannot select a nonexistent frame');
    eq(absent.art.status().animations.walk,'unavailable','Missing clip is distinguished from network failure');
  });

  await test('Production walking follows committed distance and freezes without motion',async()=>{
    const fast=makeHost({withGame:true,observeArt:true}),slow=makeHost({withGame:true,observeArt:true});await fast.finishAll();await slow.finishAll();startStill(fast);startStill(slow);
    fast.run('joy={x:1,y:0};loop(1020);');slow.run('joy={x:.5,y:0};loop(1020);loop(1040);');
    eq(latest(fast).state,'walk','Actual movement selects walking');eq(latest(slow).state,'walk','Slow movement selects walking');
    near(fast.run('p.x'),slow.run('p.x'),'Test compares equal committed distance');
    near(latest(fast).phase,latest(slow).phase,'Equal distance has equal gait phase despite different elapsed time');
    const paused=plain(latest(fast));fast.run('pause();loop(9000);draw();draw();');
    eq(latest(fast),paused,'Pause and repeated drawing hold authored phase and direction');
    const blocked=makeHost({withGame:true,observeArt:true});await blocked.finishAll();blocked.run('start(false);p.x=24;en=['+JSON.stringify(dummyEnemy(320,380))+'];draw();keys.a=true;loop(1020);');
    eq(blocked.run('p.x'),24,'Survival boundary prevents displacement');eq(latest(blocked).state,'idle','Held movement into a wall cannot animate walking');
  });

  await test('Real immediate melee events restart animation before the previous action ends',async()=>{
    const h=makeHost({withGame:true,observeArt:true});await h.finishAll();prepareMelee(h);
    const initialHP=h.run('en[0].hp');h.run('loop(1016);');const first=plain(latest(h));
    ok(h.run('en[0].hp')<initialHP,'Damage still occurs in the first eligible combat step');eq(first.state,'attack','Accepted real melee starts authored attack');
    near(first.phase,0,'Damage event begins at the authored contact/recovery start');
    h.run('clock+=.05;draw();');ok(latest(h).phase>first.phase,'Existing attack visibly progresses');
    const hp=h.run('en[0].hp');h.run('at=0;loop(1032);');
    ok(h.run('en[0].hp')<hp,'Second actual strike damages immediately');eq(latest(h).state,'attack','Second strike remains an attack');
    near(latest(h).phase,0,'New attack restarts rather than inheriting the older swing phase');
    ok(h.run('fx.filter(f=>Number.isFinite(f.angle)).length')>=2,'Restart occurs while overlapping old swing effects still exist');
  });

  await test('Class, weapon and new-run transitions discard stale action state',async()=>{
    const h=makeHost({withGame:true,observeArt:true});await h.finishAll();prepareMelee(h);h.run('loop(1016);');eq(latest(h).state,'attack','Fixture has an active melee animation');
    equip(h,'Warrior',1);h.run('draw();');eq(latest(h).state,'idle','Weapon switch clears the previous action');
    equip(h,'Warrior',0);h.run('draw();');eq(latest(h).state,'idle','Returning to Sword does not resurrect an old action');
    h.run('at=0;loop(1032);');eq(latest(h).state,'attack','Fixture starts another actual attack');
    equip(h,'Rogue',0);h.run('draw();');equip(h,'Warrior',0);h.run('draw();');eq(latest(h).state,'idle','Class round-trip clears stale Warrior actions');
    h.run('at=0;loop(1048);start(false);draw();');eq(latest(h).state,'idle','A fresh run cannot inherit an attack from the previous run');
  });

  await test('Actual Guard and HP-loss state drive reactions without changing combat',async()=>{
    const h=makeHost({withGame:true,observeArt:true});await h.finishAll();startStill(h);
    h.run('combatResource=0;combatAction();draw();');eq(latest(h).state,'idle','Unaffordable Guard does not invent a guard animation');
    h.run('combatResource=100;combatAction();draw();');eq(latest(h).state,'guard','Successful Guard follows actual guardTime');
    ok(h.run('guardTime>0&&combatResource<100'),'Guard consumes the established resource');
    h.run('guardTime=0;draw();');eq(latest(h).state,'idle','Expired Guard leaves its pose');
    const directHP=h.run('p.hp');
    h.run("globalThis.acceptedHit=enemyHit({n:'Rat',hp:10,max:10,dmg:10,x:p.x+10,y:p.y,mods:[]},{...stats(),dodge:0});draw();");
    eq(h.run('acceptedHit'),true,'Direct hit really lands');ok(h.run('p.hp')<directHP,'Direct hit subtracts actual HP');
    eq(latest(h).state,'hit','Successful enemyHit immediately selects recoil');
    h.run("resetArtAnimation();globalThis.beforeDodge=p.hp;globalThis.dodgedHit=enemyHit({n:'Rat',hp:10,dmg:10,mods:[]},{...stats(),dodge:1});draw();");
    eq(h.run('dodgedHit'),false,'Guaranteed dodge rejects damage');eq(h.run('p.hp'),h.run('beforeDodge'),'Dodge loses no HP');eq(latest(h).state,'idle','Dodge does not fabricate a hit pose');
    h.run("d.cls='Mage';resetArtAnimation();barrierHP=100;barrierTime=2;globalThis.beforeAbsorb=p.hp;globalThis.absorbedHit=enemyHit({n:'Rat',hp:10,dmg:10,mods:[]},{...stats(),dodge:0});draw();");
    eq(h.run('absorbedHit'),false,'Full Ward absorption rejects HP damage');eq(h.run('p.hp'),h.run('beforeAbsorb'),'Absorption loses no HP');eq(latest(h).state,'idle','Absorbed damage does not create a hit event');
    h.run("d.cls='Warrior';");
    h.run('start(true);dungeonSpawn(12345);draw();playerBurn=.5;playerBurnTick=.001;at=999;');
    const hp=h.run('p.hp');h.run('loop(1016);');ok(h.run('p.hp')<hp,'Existing burn path subtracts HP');eq(latest(h).state,'hit','HP loss outside enemyHit still produces a hit reaction');
    h.run("resetArtAnimation();playerBurn=0;enemyHazards=[{x:p.x,y:p.y,r:30,t:.001,damage:30,color:'#ff0000'}];");
    const beforeHazard=h.run('p.hp');h.run('loop(1032);');ok(h.run('p.hp')<beforeHazard,'Existing delayed hazard applies damage');eq(latest(h).state,'hit','Delayed hazard triggers the other direct HP-loss hook');
  });

  await test('Reaction priority is visual; specials keep their established effects and timing',async()=>{
    const h=makeHost({withGame:true,observeArt:true});await h.finishAll();prepareMelee(h);
    h.run('combatResource=100;combatAction();loop(1016);');eq(latest(h).state,'attack','Actual melee temporarily takes priority over Guard');
    h.run("enemyHit({n:'Rat',hp:10,dmg:10,mods:[]},{...stats(),dodge:0});draw();");eq(latest(h).state,'hit','Actual damage temporarily takes priority over melee');
    h.run('clock+=ART_HIT_SECONDS+.001;draw();');eq(latest(h).state,'attack','The uncompleted action resumes after recoil');
    h.run('clock+=ART_ATTACK_SECONDS;draw();');eq(latest(h).state,'guard','Existing Guard remains after action presentation completes');
    for(const [ability,kind] of [[0,'spin'],[1,'bash'],[2,'earth']]){
      h.run('start(false);d.ability.Warrior='+ability+';special();draw();');
      ok(h.run('casts.some(q=>q.kind==='+JSON.stringify(kind)+')'),'Accepted '+kind+' keeps its existing cast type');
      ok(h.run('cd>0'),kind+' starts its established cooldown immediately');
      eq(latest(h).state,'idle',kind+' is not misrepresented as a basic sword slash');
    }
    h.run('start(false);d.ability.Warrior=3;special();draw();');eq(latest(h).state,'guard','Bulwark uses actual Guard state');ok(h.run('guardTime>0&&cd>0'),'Bulwark keeps its guard and cooldown effects');
  });

  await test('Optional cache failures cannot prevent a usable core update',async()=>{
    async function install({failCore=false,failArt=false}={}){
      const handlers={},core=[],optional=[];let activated=0,waiting;
      const context=vm.createContext({Promise,URL,Request:class{constructor(url,options){this.url=url;this.options=options;}},
        self:{addEventListener(name,handler){handlers[name]=handler;},skipWaiting(){activated++;},clients:{claim(){}}},
        caches:{open:async()=>({addAll:async requests=>{core.push(...requests.map(r=>r.url));if(failCore)throw Error('Core cache failure');},
          add:async request=>{optional.push(request.url);if(failArt)throw Error('Optional atlas unavailable');}})}});
      vm.runInContext(swScript,context);handlers.install({waitUntil(promise){waiting=promise;}});
      let error=null;try{await waiting;}catch(e){error=e;}
      return {core,optional,activated,error,declared:plain(vm.runInContext('ART_FILES',context))};
    }
    const failedArt=await install({failArt:true});eq(failedArt.error,null,'All optional artwork may fail without rejecting core installation');
    eq(failedArt.activated,1,'Successfully cached core can activate');eq(failedArt.optional,failedArt.declared,'Every optional asset is attempted independently');
    ok(failedArt.core.includes('./index.html')&&!failedArt.core.some(url=>failedArt.declared.includes(url)),'Required core cache is separate from art requests');
    const failedCore=await install({failCore:true});ok(failedCore.error,'Required core failure still rejects the update');eq(failedCore.activated,0,'Broken core cannot activate');eq(failedCore.optional.length,0,'Optional cache does not bypass failed core installation');
  });

  await test('Authored rendering leaves production state, RNG, save bytes and physics unchanged',async()=>{
    const animated=makeHost({withGame:true,observeArt:true}),classic=makeHost({withGame:true,observeArt:true});await animated.finishAll();await classic.finishAll();classic.run('artEnabled=false;');
    for(const h of [animated,classic]){prepareMelee(h);h.run('loop(1016);combatResource=100;combatAction();loop(1032);');}
    eq(simulation(animated),simulation(classic),'Combat and movement match with authored art enabled or disabled');
    eq(animated.randomCalls,classic.randomCalls,'Animation does not shift RNG sequence');eq(animated.writes,classic.writes,'Animation does not change save writes');
    const before=simulation(animated),raw=animated.values.get(MAIN),writes=animated.writes.length,rng=animated.randomCalls;
    animated.ctx.clearCalls();animated.run('draw();draw();');
    ok(artImages(animated.ctx).some(call=>!call.args[0].src.endsWith(animated.art.manifest.assets.Sword.src)),'Check actually renders an authored animation asset');
    eq(simulation(animated),before,'Repeated authored draw preserves authoritative game state');eq(animated.values.get(MAIN),raw,'Stored save bytes stay identical');
    eq(animated.writes.length,writes,'Repeated authored draw does not save');eq(animated.randomCalls,rng,'Repeated authored draw consumes no RNG');
  });

  console.log({suite:'art-animation',...(testFilter?{filter:testFilter.source}:{}),scenarios,checks});
})().catch(error=>{console.error(error);process.exitCode=1;});
