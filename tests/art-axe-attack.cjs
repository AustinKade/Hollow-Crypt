'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {root,swScript,makeHost,actor,artImages,transformPoint,equip,simulation,plain,webpDimensions}=require('./art-foundation.cjs');
let checks=0;
const eq=(a,b,label)=>{assert.deepEqual(plain(a),plain(b),label);checks++};
const ok=(v,label)=>{assert.ok(v,label);checks++};
const near=(a,b,label)=>ok(Math.abs(a-b)<1e-7,label);
(async()=>{
 const h=makeHost(),m=h.art.manifest,clip=m.clips.Axe.attack,asset=m.assets.AxeAttack;
 const bytes=fs.readFileSync(path.join(root,asset.src));
 eq(webpDimensions(bytes),{width:512,height:1024},'Actual atlas dimensions');
 eq(crypto.createHash('sha256').update(bytes).digest('hex'),'6b21be37421e7ebb9d67cfb4eba48e6ed3f347f0b64f6c41c82b76373a597cd2','Reviewed file integrity');
 eq(clip.referenceHeight,m.clips.Axe.walk.referenceHeight,'Shared body scale');
 eq(clip.loop,false,'Attack does not loop');
 ok(swScript.includes('./'+asset.src),'Offline cache includes actual attack sheet');
 const p=h.art.selectWeapon('Axe');
 h.images.forEach((image,i)=>h.finish(i));await p;
 eq(h.art.status().requested,3,'Selected group contains three atlases');
 eq(h.art.status().animations.attack,'ready','Attack atlas ready');
 eq(h.art.status().animations.guard,'unavailable','Guard remains a pose fallback');
 eq(h.art.status().animations.hit,'unavailable','Hit remains a pose fallback');
 const used=new Set();
 for(let d=0;d<8;d++){
   eq(clip.frames[d].length,4,'Four distinct phases per direction');
   for(let j=0;j<4;j++){
     const idx=clip.frames[d][j],f=asset.frames[idx];used.add(idx);
     eq(f.direction,m.directions[d],'Correct directional crop');
     h.ctx.clearCalls();
     eq(h.art.drawHero(h.ctx,actor({weapon:'Axe',animation:{state:'attack',phase:(j+.1)/4,facing:Math.PI/2+d*Math.PI/4}})),true,'Authored attack draws');
     const call=artImages(h.ctx).at(-1),scale=m.logicalHeight/clip.referenceHeight;
     ok(call.args[0].src.endsWith(asset.src),'Attack draws exact atlas');
     eq(call.args.slice(1,5),[f.sx,f.sy,f.sw,f.sh],'Correct phase selected');
     const pivot=transformPoint(call.matrix,call.args[5]+f.footX*scale,call.args[6]+f.footY*scale);
     near(pivot.x,123,'Ground x');near(pivot.y,234,'Ground y');
   }
 }
 eq(used.size,32,'Every attack frame exercised');
 for(const state of ['guard','hit']){
   h.ctx.clearCalls();
   eq(h.art.drawHero(h.ctx,actor({weapon:'Axe',animation:{state,phase:.1,facing:0}})),true,'Reaction fallback draws');
   ok(artImages(h.ctx).at(-1).args[0].src.endsWith(m.assets.Axe.src),'Revised double-sided pose remains available');
 }
 const g=makeHost({withGame:true,observeArt:true});
 equip(g,'Warrior',1);await g.finishAll();
 g.run("start(false);en=[{n:'Rat',x:200,y:245,r:10,hp:10000,max:10000,baseHP:10000,color:'#999',dmg:10,speed:0,stun:100,hit:100,windup:0,active:true,kind:'lunge'}];at=0;loop(1016);");
 eq(g.artOptions.at(-1).animation.state,'attack','Real melee selects authored attack');
 ok(g.run('en[0].hp<10000'),'Damage occurs at existing contact event');
 eq(g.run('artMotion.attack.duration'),.38,'Existing visual timing retained');
 ok(artImages(g.ctx).some(c=>c.args[0].src.endsWith(asset.src)),'Actual combat draws new atlas');
 const before=simulation(g),rng=g.randomCalls,writes=g.writes.length;g.run('draw();draw()');
 eq(simulation(g),before,'Repeated drawing leaves simulation unchanged');eq(g.randomCalls,rng,'No RNG change');eq(g.writes.length,writes,'No save writes');
 g.run('recordArtAttack(0);clock+=.2;recordArtAttack(Math.PI);draw()');
 eq(g.artOptions.at(-1).animation.phase,0,'New strike restarts animation');eq(g.artOptions.at(-1).animation.facing,Math.PI,'New strike locks facing');
 console.log({suite:'art-axe-attack',checks,actualFrames:used.size,assetBytes:bytes.length,decodedBytes:asset.width*asset.height*4});
})().catch(e=>{console.error(e);process.exitCode=1});
