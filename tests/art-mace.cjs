'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {root,swScript,makeHost,actor,artImages,transformPoint,equip,simulation,plain,webpDimensions}=require('./art-foundation.cjs');
let checks=0;const eq=(a,b,label)=>{assert.deepEqual(plain(a),plain(b),label);checks++};const ok=(v,label)=>{assert.ok(v,label);checks++};const near=(a,b)=>ok(Math.abs(a-b)<1e-7,'Ground pivot unchanged');
(async()=>{
 const h=makeHost(),m=h.art.manifest;
 const review=JSON.parse(fs.readFileSync(path.join(root,'assets/art-foundation/mace-walk-attack-review.json'),'utf8'));
 const nw=JSON.parse(fs.readFileSync(path.join(root,'assets/art-foundation/mace-nw-walk-review.json'),'utf8'));
 const expected={Mace:review.baseCandidate.sha256,MaceWalk:nw.sha256,MaceAttack:review.reviews.attack.sha256,MaceReactions:'44fd644afeec9d215506f0ee1d9624d2c5514a172a38e65d72d9e791d84d1f11'};
 eq(nw.prior_sha256,review.reviews.walk.sha256,'Prior walk provenance');
 eq(m.assets.MaceWalk.frames.slice(0,28),review.assets.MaceWalk.frames,'All original accepted frame geometry preserved');
 eq(m.clips.Mace.walk.frames[3],[28,29,30,31],'New NW frames registered without reindexing original frames');
 for(const [key,hash] of Object.entries(expected)){
  const asset=m.assets[key],bytes=fs.readFileSync(path.join(root,asset.src));eq(webpDimensions(bytes),{width:asset.width,height:asset.height},'Physical dimensions');eq(crypto.createHash('sha256').update(bytes).digest('hex'),hash,'Physical asset integrity');ok(swScript.includes('./'+asset.src),'Offline path');
 }
 const loading=h.art.selectWeapon('Mace');h.images.forEach((image,i)=>h.finish(i));await loading;
 eq(h.art.status().requested,4,'Only Mace group');eq(h.art.status().animations.attack,'ready','Attack loaded');eq(h.art.status().animations.guard,'ready','Authored Guard ready');eq(h.art.status().animations.hit,'ready','Authored hit ready');
 eq(h.art.status().degraded,false,'Complete basic Mace clips available');
 const totals={};for(const state of ['walk','attack']){
  const clip=m.clips.Mace[state],asset=m.assets[clip.asset],used=new Set();
  for(let d=0;d<8;d++){
   const row=clip.frames[d],facing=Math.PI/2+d*Math.PI/4;
   eq(row.length,4,'Four distinct directional poses');
   for(let j=0;j<4;j++){
    const idx=row[j],f=asset.frames[idx];used.add(idx);eq(f.direction,m.directions[d],'Matching facing');
    h.ctx.clearCalls();ok(h.art.drawHero(h.ctx,actor({weapon:'Mace',animation:{state,phase:(j+.1)/4,facing}})),'Authored Mace draws');
    const c=artImages(h.ctx).at(-1),z=m.logicalHeight/clip.referenceHeight;ok(c.args[0].src.endsWith(asset.src),'Correct atlas');eq(c.args.slice(1,5),[f.sx,f.sy,f.sw,f.sh],'Correct crop');const p=transformPoint(c.matrix,c.args[5]+f.footX*z,c.args[6]+f.footY*z);near(p.x,123);near(p.y,234);
   }
  }
  totals[state]=used.size;
 }
 eq(totals,{walk:32,attack:32},'Every distinct frame in all eight directions used');
 for(const state of ['guard','hit']){h.ctx.clearCalls();ok(h.art.drawHero(h.ctx,actor({weapon:'Mace',animation:{state,phase:.2,facing:0}})),'Authored reaction draws');ok(artImages(h.ctx).at(-1).args[0].src.endsWith(m.assets.MaceReactions.src),'Reaction uses Mace atlas');}
 const malformed=JSON.parse(JSON.stringify(require('../art-animation-manifest.js')));
 malformed.clips.Mace.walk.frames[3]=[];
 const invalid=makeHost({manifestOverride:malformed});
 eq(invalid.art.manifest.clips.Mace.walk,undefined,'Incomplete NW metadata now fails validation');
 const walkFail=makeHost(),walkLoad=walkFail.art.selectWeapon('Mace');
 walkFail.images.forEach((image,i)=>walkFail.finish(i,{error:image.src.endsWith('warrior-mace-walk.webp')}));await walkLoad;
 eq(walkFail.art.status().animations.walk,'error','Walk load failure disclosed');
 ok(walkFail.art.drawHero(walkFail.ctx,actor({weapon:'Mace',animation:{state:'walk',phase:.2,facing:-3*Math.PI/4}})),'NW retains safe matching base fallback');
 ok(artImages(walkFail.ctx).at(-1).args[0].src.endsWith(m.assets.Mace.src),'Failure never substitutes another weapon');
 const fail=makeHost(),p=fail.art.selectWeapon('Mace');fail.images.forEach((image,i)=>fail.finish(i,{error:image.src.endsWith('warrior-mace-attack.webp')}));await p;
 eq(fail.art.status().animations.attack,'error','Failure disclosed');ok(fail.art.drawHero(fail.ctx,actor({weapon:'Mace',animation:{state:'attack',phase:.2,facing:0}})),'Attack failure falls back');ok(artImages(fail.ctx).at(-1).args[0].src.endsWith(m.assets.Mace.src),'Fallback family unchanged');
 const anim=makeHost({withGame:true,observeArt:true}),classic=makeHost({withGame:true,observeArt:true});
 for(const g of [anim,classic]){equip(g,'Warrior',2);if(g===classic)g.run('artEnabled=false');await g.finishAll();g.run("start(false);en=[{n:'Rat',x:200,y:245,r:10,hp:10000,max:10000,baseHP:10000,color:'#999',dmg:10,speed:0,stun:100,hit:100,windup:0,active:true,kind:'lunge'}];at=0;loop(1016);");}
 eq(simulation(anim),simulation(classic),'Mace art and classic combat identical');eq(anim.randomCalls,classic.randomCalls,'Same RNG');eq(anim.writes,classic.writes,'Same saves');ok(anim.run('en[0].hp<10000'),'Real contact damage');eq(anim.run('artMotion.attack.duration'),.34,'Existing Mace timing');eq(anim.artOptions.at(-1).animation.state,'attack','Real attack selects new clip');ok(artImages(anim.ctx).some(c=>c.args[0].src.endsWith(m.assets.MaceAttack.src)),'Combat uses new attack atlas');
 console.log({suite:'art-mace',checks,frames:totals});
})().catch(e=>{console.error(e);process.exitCode=1});
