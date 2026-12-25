'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {root,swScript,makeHost,actor,artImages,transformPoint,equip,simulation,plain,webpDimensions}=require('./art-foundation.cjs');
let checks=0;
const eq=(a,b,label)=>{assert.deepEqual(plain(a),plain(b),label);checks++};
const ok=(v,label)=>{assert.ok(v,label);checks++};
const near=(a,b,label)=>ok(Math.abs(a-b)<1e-7,label);
(async()=>{
 const h=makeHost(),m=h.art.manifest,asset=m.assets.MaceReactions,bytes=fs.readFileSync(path.join(root,asset.src));
 eq(webpDimensions(bytes),{width:512,height:512},'Actual atlas dimensions');
 eq(crypto.createHash('sha256').update(bytes).digest('hex'),'44fd644afeec9d215506f0ee1d9624d2c5514a172a38e65d72d9e791d84d1f11','Exact reviewed atlas bytes');
 ok(swScript.includes('./'+asset.src),'Offline cache path');
 const loading=h.art.selectWeapon('Mace');h.images.forEach((image,i)=>h.finish(i));await loading;
 eq(h.art.status().requested,4,'Only selected Mace group');
 eq(h.art.status().degraded,false,'Full basic clips available');
 const used=new Set();
 for(const state of ['guard','hit']){
   const clip=m.clips.Mace[state];eq(clip.referenceHeight,m.clips.Mace.walk.referenceHeight,'Shared body scale');eq(clip.loop,false,'Reaction is a single pose');
   for(let d=0;d<8;d++){
     const [idx]=clip.frames[d];eq(clip.frames[d].length,1,'One pose per direction');used.add(idx);const f=asset.frames[idx];eq(f.direction,m.directions[d],'Correct facing');
     h.ctx.clearCalls();ok(h.art.drawHero(h.ctx,actor({weapon:'Mace',animation:{state,phase:.3,facing:Math.PI/2+d*Math.PI/4}})),'Authored Mace reaction draws');
     const c=artImages(h.ctx);eq(c.length,1,'One sprite draw');ok(c[0].args[0].src.endsWith(asset.src),'Exact reaction atlas');eq(c[0].args.slice(1,5),[f.sx,f.sy,f.sw,f.sh],'Correct crop');
     const z=m.logicalHeight/clip.referenceHeight,pivot=transformPoint(c[0].matrix,c[0].args[5]+f.footX*z,c[0].args[6]+f.footY*z);near(pivot.x,123,'Ground x');near(pivot.y,234,'Ground y');
   }
 }
 eq(used.size,16,'Every reaction frame used');
 const fail=makeHost(),pending=fail.art.selectWeapon('Mace');fail.images.forEach((image,i)=>fail.finish(i,{error:image.src.endsWith(asset.src)}));await pending;
 eq(fail.art.status().animations.guard,'error','Shared reaction failure disclosed');eq(fail.art.status().animations.hit,'error','Recoil failure disclosed');eq(fail.art.status().animations.attack,'ready','Attack independent');
 for(const state of ['guard','hit']){fail.ctx.clearCalls();ok(fail.art.drawHero(fail.ctx,actor({weapon:'Mace',animation:{state,phase:0,facing:0}})),'Matching fallback draws');eq(artImages(fail.ctx).length,1,'One fallback draw');ok(artImages(fail.ctx)[0].args[0].src.endsWith(m.assets.Mace.src),'No incorrect weapon fallback');}
 const g=makeHost({withGame:true,observeArt:true});equip(g,'Warrior',2);await g.finishAll();
 g.run('start(false);en=[];delay=0;combatResource=0;combatAction();draw()');
 eq(g.artOptions.at(-1).animation.state,'idle','Unaffordable Guard does not animate');
 g.ctx.clearCalls();g.run('combatResource=100;combatAction();draw()');
 eq(g.artOptions.at(-1).animation.state,'guard','Actual Guard selects pose');ok(g.run('guardTime>0&&combatResource<100'),'Existing Guard cost retained');ok(artImages(g.ctx).some(c=>c.args[0].src.endsWith(asset.src)),'Real Guard draws reaction atlas');
 g.run('guardTime=0;draw()');eq(g.artOptions.at(-1).animation.state,'idle','Guard expiration returns to idle');
 const hp=g.run('p.hp');g.ctx.clearCalls();g.run("globalThis.landed=enemyHit({n:'Rat',hp:10,max:10,dmg:10,x:p.x+10,y:p.y,mods:[]},{...stats(),dodge:0});draw()");
 eq(g.run('landed'),true,'Real damage event');ok(g.run('p.hp')<hp,'HP actually lost');eq(g.artOptions.at(-1).animation.state,'hit','Actual HP loss selects recoil');ok(artImages(g.ctx).some(c=>c.args[0].src.endsWith(asset.src)),'Real recoil draws reaction atlas');eq(g.run('artMotion.hit.duration'),.18,'Existing visual duration retained');
 const snapshot=simulation(g),rng=g.randomCalls,writes=g.writes.length;g.run('draw();draw()');eq(simulation(g),snapshot,'Draw preserves simulation');eq(g.randomCalls,rng,'No RNG side effects');eq(g.writes.length,writes,'No save side effects');
 g.run("resetArtAnimation();globalThis.dodged=enemyHit({n:'Rat',hp:10,max:10,dmg:10,x:p.x+10,y:p.y,mods:[]},{...stats(),dodge:1});draw()");eq(g.run('dodged'),false,'Guaranteed dodge');eq(g.artOptions.at(-1).animation.state,'idle','Dodged hit does not invent recoil');
 console.log({suite:'art-mace-reactions',checks,actualFrames:used.size,assetBytes:bytes.length,decodedBytes:asset.width*asset.height*4});
})().catch(e=>{console.error(e);process.exitCode=1});
