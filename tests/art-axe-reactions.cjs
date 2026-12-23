'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {root,swScript,makeHost,actor,artImages,transformPoint,equip,simulation,plain,webpDimensions}=require('./art-foundation.cjs');
let checks=0;const eq=(a,b,label)=>{assert.deepEqual(plain(a),plain(b),label);checks++};const ok=(v,label)=>{assert.ok(v,label);checks++};const near=(a,b,label)=>ok(Math.abs(a-b)<1e-7,label);
(async()=>{
 const h=makeHost(),m=h.art.manifest,asset=m.assets.AxeReactions,bytes=fs.readFileSync(path.join(root,asset.src));
 eq(webpDimensions(bytes),{width:512,height:512},'Physical atlas dimensions');
 eq(crypto.createHash('sha256').update(bytes).digest('hex'),'769798c2953942a09969e0228d6343adb25f135ac1dae2dc681ce6f3f8199f8a','Reviewed bytes unchanged');
 ok(swScript.includes('./'+asset.src),'Offline asset path');
 const loading=h.art.selectWeapon('Axe');h.images.forEach((image,i)=>h.finish(i));await loading;
 eq(h.art.status().requested,4,'Only Axe group requested');
 eq(h.art.status().degraded,false,'Complete Axe clips available');
 const used=new Set();
 for(const state of ['guard','hit']){
   const clip=m.clips.Axe[state];eq(clip.referenceHeight,102,'Same body scale');eq(clip.loop,false,'Single pose');
   for(let d=0;d<8;d++){
     const [idx]=clip.frames[d];eq(clip.frames[d].length,1,'One authored pose');used.add(idx);const f=asset.frames[idx];eq(f.direction,m.directions[d],'Correct facing');
     h.ctx.clearCalls();ok(h.art.drawHero(h.ctx,actor({weapon:'Axe',animation:{state,phase:.3,facing:Math.PI/2+d*Math.PI/4}})),'Draws authored reaction');
     const c=artImages(h.ctx).at(-1),scale=m.logicalHeight/clip.referenceHeight;
     ok(c.args[0].src.endsWith(asset.src),'Exact reaction atlas selected');eq(c.args.slice(1,5),[f.sx,f.sy,f.sw,f.sh],'Correct crop');
     const p=transformPoint(c.matrix,c.args[5]+f.footX*scale,c.args[6]+f.footY*scale);near(p.x,123,'Ground x');near(p.y,234,'Ground y');
   }
 }
 eq(used.size,16,'Every distinct reaction frame used');
 const fail=makeHost(),pending=fail.art.selectWeapon('Axe');fail.images.forEach((image,i)=>fail.finish(i,{error:image.src.endsWith(asset.src)}));await pending;
 eq(fail.art.status().animations.guard,'error','Reaction failure disclosed');eq(fail.art.status().animations.hit,'error','Shared sheet error disclosed');eq(fail.art.status().animations.attack,'ready','Attack remains ready');
 ok(fail.art.drawHero(fail.ctx,actor({weapon:'Axe',animation:{state:'hit',phase:0,facing:0}})),'Procedural reaction fallback draws');ok(artImages(fail.ctx).at(-1).args[0].src.endsWith(m.assets.Axe.src),'Matching broadaxe fallback');
 const g=makeHost({withGame:true,observeArt:true});equip(g,'Warrior',1);await g.finishAll();
 g.run('start(false);en=[];delay=99;combatResource=0;combatAction();draw()');
 eq(g.artOptions.at(-1).animation.state,'idle','Rejected Guard does not animate');
 g.ctx.clearCalls();g.run('combatResource=100;combatAction();draw()');eq(g.artOptions.at(-1).animation.state,'guard','Actual Guard selects pose');ok(g.run('guardTime>0&&combatResource<100'),'Existing Guard cost applied');ok(artImages(g.ctx).some(c=>c.args[0].src.endsWith(asset.src)),'Real Guard draws authored atlas');
 g.run('guardTime=0;draw()');eq(g.artOptions.at(-1).animation.state,'idle','Guard expiration returns to idle');
 const hp=g.run('p.hp');g.ctx.clearCalls();g.run("globalThis.landed=enemyHit({n:'Rat',hp:10,max:10,dmg:10,x:p.x+10,y:p.y,mods:[]},{...stats(),dodge:0});draw()");
 eq(g.run('landed'),true,'Real damage event');ok(g.run('p.hp')<hp,'HP actually lost');eq(g.artOptions.at(-1).animation.state,'hit','Real hit selects recoil');ok(artImages(g.ctx).some(c=>c.args[0].src.endsWith(asset.src)),'Real recoil draws authored atlas');
 const snapshot=simulation(g),rng=g.randomCalls,writes=g.writes.length;g.run('draw();draw()');eq(simulation(g),snapshot,'Draw does not alter simulation');eq(g.randomCalls,rng,'No RNG side effect');eq(g.writes.length,writes,'No save side effect');
 g.run("resetArtAnimation();globalThis.dodged=enemyHit({n:'Rat',hp:10,max:10,dmg:10,x:p.x+10,y:p.y,mods:[]},{...stats(),dodge:1});draw()");eq(g.run('dodged'),false,'Guaranteed dodge');eq(g.artOptions.at(-1).animation.state,'idle','Dodged attack does not fabricate recoil');
 console.log({suite:'art-axe-reactions',checks,actualFrames:used.size,assetBytes:bytes.length,decodedBytes:asset.width*asset.height*4});
})().catch(e=>{console.error(e);process.exitCode=1});
