'use strict';
// Selective loading contract for the art.2 memory experiment.
// The test deliberately uses a browser-like Image mock and does not imply
// physical-device FPS, garbage-collection, or memory measurements.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'art-renderer.js'), 'utf8');
const manifestSource = fs.readFileSync(path.join(root, 'art-animation-manifest.js'), 'utf8');
const game = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
let checks=0, scenarios=0;
function eq(actual,expected,message){assert.deepEqual(actual,expected,message);checks++;}
function ok(actual,message){assert.ok(actual,message);checks++;}
async function test(label,run){try{await run();scenarios++;}catch(e){e.message=label+': '+e.message;throw e;}}
function host(){
  const images=[],timers=new Map();
  let id=0;
  class ImageMock {
    constructor(){this.naturalWidth=0;this.naturalHeight=0;images.push(this);}
    set src(value){this._src=value;}
    get src(){return this._src;}
  }
  const sandbox={console,Promise,Image:ImageMock,setTimeout(fn){const k=++id;timers.set(k,fn);return k;},
    clearTimeout(k){timers.delete(k);},document:{currentScript:{src:'https://example.test/art-renderer.js'}}};
  sandbox.globalThis=sandbox;
  vm.runInNewContext(manifestSource,sandbox,{filename:'art-animation-manifest.js'});
  vm.runInNewContext(source,sandbox,{filename:'art-renderer.js'});
  const art=sandbox.HollowCryptArt;
  function finish(name,failed=false){
    const a=art.manifest.assets[name];
    const image=images.find(im=>im.src.endsWith(a.src));
    ok(image,'Asset was requested: '+name);
    const callback=failed?image.onerror:image.onload;
    ok(typeof callback==='function','Asset still awaits completion: '+name);
    image.naturalWidth=a.width;image.naturalHeight=a.height;
    callback.call(image);
  }
  const ctx={globalAlpha:1,save(){},restore(){},translate(){},beginPath(){},ellipse(){},fill(){},
    drawImage(image){ctx.lastImage=image;},lastImage:null};
  function actor(overrides){return {cls:'Warrior',weapon:'Sword',x:24,y:34,
    facing:Math.PI/2,time:0,moving:false,...overrides};}
  return {art,images,timers,finish,ctx,actor};
}
(async()=>{
  await test('Sword initializes three atlases, not five',async()=>{
    const h=host(),promise=h.art.loadWeapon('Sword');
    eq(h.images.length,3,'Sword pose, walk and attack requested');
    eq(h.art.status().assets.Axe,'idle','Axe remains deferred');
    eq(h.art.status().assets.SwordReactions,'idle','Reactions remain deferred');
    for(const n of ['Sword','SwordWalk','SwordAttack'])h.finish(n);
    await promise;
    eq(h.art.status().loaded,3,'Three images loaded');
    eq(h.art.status().pending,0,'No other requests started');
    ok(h.art.drawHero(h.ctx,h.actor()),'Sword still draws');
    eq(h.timers.size,0,'Timers cleaned up');
  });
  await test('First guard defers reaction image while remaining playable',async()=>{
    const h=host(),p=h.art.loadWeapon('Sword');
    for(const n of ['Sword','SwordWalk','SwordAttack'])h.finish(n);
    await p;
    const options=h.actor({animation:{state:'guard',phase:0,facing:Math.PI/2}});
    ok(h.art.drawHero(h.ctx,options),'Fallback pose draws on first guard');
    eq(h.images.length,4,'Guard requests one optional reactions atlas');
    eq(h.art.status().assets.SwordReactions,'loading','Reactions loading independently');
    h.finish('SwordReactions');
    eq(h.art.status().animations.guard,'ready','Guard clip becomes ready');
    ok(h.art.drawHero(h.ctx,options),'Authored guard draws after completion');
    ok(h.ctx.lastImage.src.endsWith(h.art.manifest.assets.SwordReactions.src),
      'Draw uses reactions atlas once ready');
  });
  await test('Axe switches without eager Sword downloads',async()=>{
    const h=host(),p=h.art.loadWeapon('Axe');
    eq(h.images.length,1,'Only Axe image requested');
    h.finish('Axe');await p;
    eq(h.art.status().assets.Sword,'idle','Sword remains deferred');
    ok(h.art.drawHero(h.ctx,h.actor({weapon:'Axe'})),'Axe draws after readiness');
    eq(h.art.drawHero(h.ctx,h.actor({cls:'Mage'})),false,'Other classes stay classic');
    eq(h.art.drawHero(h.ctx,h.actor({weapon:'Mace'})),false,'Unsupported weapon stays classic');
    const again=h.art.loadWeapon('Axe');await again;
    eq(h.images.length,1,'Repeated selection never duplicates image requests');
  });
  await test('Full preload after selective request reuses in-flight assets',async()=>{
    const h=host(),partial=h.art.loadWeapon('Sword'),full=h.art.load();
    eq(h.images.length,5,'Full load completes all declared assets');
    h.images.forEach(image=>{
      const name=Object.keys(h.art.manifest.assets).find(k=>image.src.endsWith(h.art.manifest.assets[k].src));
      h.finish(name);
    });
    await Promise.all([partial,full]);
    eq(h.art.status().loaded,5,'All images ready');
    ok(full===h.art.load(),'Full preload has stable cached promise');
    eq(h.images.length,5,'No duplicate requests');
  });
  await test('Unsupported class is free of downloads',async()=>{
    const h=host();await h.art.loadWeapon(null);
    eq(h.images.length,0,'No Warrior art for unsupported class');
    eq(h.art.status().state,'idle','Loading has not started');
    eq(h.art.drawHero(h.ctx,h.actor({cls:'Rogue'})),false,'Classic remains available');
  });
  await test('Failed selective image leaves classic fallback intact',async()=>{
    const h=host(),p=h.art.loadWeapon('Axe');h.finish('Axe',true);await p;
    eq(h.art.status().state,'error','Failure reported');
    eq(h.art.status().errors.length,1,'Failed atlas identified');
    eq(h.art.drawHero(h.ctx,h.actor({weapon:'Axe'})),false,'Renderer yields to classic');
    eq(h.timers.size,0,'Failed timeout cleared');
  });
  await test('Game wires demand loading on startup, visual toggle and identity changes',async()=>{
    ok(game.includes('artRenderer.loadWeapon(weapon)'), 'Initial game prefetches selected weapon');
    ok(/function syncArtIdentity\(\).*?preloadArt\(\)/.test(game),'Class or weapon changes request art');
    ok(/select.onchange =.*?preloadArt\(\)/.test(game),'Switching visual style to Art requests art');
    ok(game.includes('drawArtHero(context, actor)')||game.includes('function drawArtHero(context, actor)'),
      'Original animation adapter remains');
  });
  console.log({suite:'art-on-demand',scenarios,checks});
})().catch(e=>{console.error(e);process.exitCode=1;});
