'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {root,swScript,makeHost,actor,artImages,transformPoint,equip,simulation,plain,webpDimensions}=require('./art-foundation.cjs');
let checks=0;
function eq(a,b,m){assert.deepEqual(plain(a),plain(b),m);checks++}
function ok(v,m){assert.ok(v,m);checks++}
(async()=>{
 const h=makeHost(),m=h.art.manifest,a=m.assets.DaggerAttack,clip=m.clips.Dagger.attack,b=fs.readFileSync(path.join(root,a.src));
 eq(webpDimensions(b),{width:512,height:1024},'Actual atlas dimensions');
 eq(crypto.createHash('sha256').update(b).digest('hex'),'367b4bd3c9e245d6236e2f3665f2c5d6572e796d7779b368e3541c0ccd7d27e7','Exact reviewed bytes');
 ok(swScript.includes('./'+a.src),'Offline cache path');
 eq(clip.frames.map(x=>x.length),[4,4,4,4,4,0,4,0],'Explicit six-direction coverage');
 eq(clip.referenceHeight,102,'Matches base body scale');eq(clip.loop,false,'Non-looping');
 const load=h.art.selectWeapon('Dagger');h.images.forEach((im,i)=>h.finish(i));await load;
 eq(h.art.status().requested,2,'Only Dagger group requested');
 eq(h.art.status().animations.attack,'partial','Incomplete attack honestly disclosed');
 const used=new Set();
 for(let d=0;d<8;d++)for(let j=0;j<4;j++){
   h.ctx.clearCalls();const facing=Math.PI/2+d*Math.PI/4,phase=(j+.1)/4;
   ok(h.art.drawHero(h.ctx,actor({cls:'Rogue',weapon:'Dagger',animation:{state:'attack',phase,facing}})),'Attack or matching fallback draws');
   const calls=artImages(h.ctx);eq(calls.length,1,'One hero draw');
   if(d===5||d===7){ok(calls[0].args[0].src.endsWith(m.assets.Dagger.src),'No wrong-direction substitution');const f=m.assets.Dagger.frames[d];eq(calls[0].args.slice(1,5),[f.sx,f.sy,f.sw,f.sh],'Correct fallback direction');continue;}
   const index=clip.frames[d][j],f=a.frames[index];used.add(index);
   eq(f.direction,m.directions[d],'Authored direction');
   ok(calls[0].args[0].src.endsWith(a.src),'Attack atlas');
   eq(calls[0].args.slice(1,5),[f.sx,f.sy,f.sw,f.sh],'Exact frame crop');
   const z=m.logicalHeight/clip.referenceHeight,p=transformPoint(calls[0].matrix,calls[0].args[5]+f.footX*z,calls[0].args[6]+f.footY*z);
   ok(Math.abs(p.x-123)<1e-7&&Math.abs(p.y-234)<1e-7,'Stable foot pivot');
 }
 eq(used.size,24,'Every actual frame exercised');
 const prior=JSON.parse(fs.readFileSync(path.join(root,'assets/art-foundation/rogue-dagger-attack-review.json'),'utf8'));
 const revision=JSON.parse(fs.readFileSync(path.join(root,'assets/art-foundation/rogue-dagger-attack-east-review.json'),'utf8'));
 eq(revision.prior_sha256,prior.sha256,'Prior atlas provenance');
 eq(a.frames.slice(0,20),prior.asset.frames,'All original accepted geometry retained');
 eq(clip.frames[6],[20,21,22,23],'East appended without changing original frame indices');
 for(const mutate of [
   m=>delete m.clips.Dagger.attack.partialDirections,
   m=>m.clips.Dagger.attack.frames[2]=[],
   m=>m.clips.Dagger.attack.frames[6]=[],
   m=>m.clips.Dagger.attack.partialDirections=['NE','E','SE'],
   m=>m.clips.Dagger.attack.frames[5]=[0,1,2,3],
   m=>m.clips.Dagger.attack.frames[0]=[0,0,2,3],
   m=>m.clips.Dagger.attack.frames[3]=[4,5,6,7],
   m=>m.assets.DaggerAttack.src='assets/art-foundation/warrior-sword-attack.png'
 ]){
   const data=JSON.parse(JSON.stringify(require('../art-animation-manifest.js')));mutate(data);
   eq(makeHost({manifestOverride:data}).art.manifest.clips.Dagger.attack,undefined,'Malformed or cross-weapon metadata rejected');
 }
 const failure=makeHost(),p=failure.art.selectWeapon('Dagger');failure.images.forEach((im,i)=>failure.finish(i,{error:im.src.endsWith(a.src)}));await p;
 eq(failure.art.status().animations.attack,'error','Attack failure disclosed');
 ok(failure.art.drawHero(failure.ctx,actor({cls:'Rogue',weapon:'Dagger',animation:{state:'attack',phase:.2,facing:Math.PI/2}})),'Matching fallback survives failure');
 ok(artImages(failure.ctx).at(-1).args[0].src.endsWith(m.assets.Dagger.src),'Fallback atlas');
 const g=makeHost({withGame:true,observeArt:true}),classic=makeHost({withGame:true,observeArt:true});
 for(const host of [g,classic]){
   equip(host,'Rogue',0);if(host===classic)host.run('artEnabled=false');await host.finishAll();
   host.run('start(false);combatResource=0;at=0;en=[{n:"Rat",x:p.x,y:p.y+25,r:10,hp:10000,max:10000,baseHP:10000,color:"#999",dmg:0,speed:0,stun:100,hit:100,windup:0,active:true,kind:"lunge"}];loop(1016)');
 }
 ok(g.run('en[0].hp<10000'),'Existing immediate damage event');
 eq(g.run('artMotion.attack.duration'),.20,'Existing attack presentation timing');
 eq(g.artOptions.at(-1).animation.state,'attack','Actual combat uses attack state');
 ok(artImages(g.ctx).some(c=>c.args[0].src.endsWith(a.src)),'Actual south attack draws authored frame');
 eq(simulation(g),simulation(classic),'Art and classic simulation identical');eq(g.randomCalls,classic.randomCalls,'RNG unchanged');eq(g.writes,classic.writes,'Saves unchanged');
 g.ctx.clearCalls();
 g.run('clock=12;recordArtAttack(0);draw()');
 eq(g.artOptions.at(-1).animation.facing,0,'East strike locks facing');
 const east=a.frames[20],draw=artImages(g.ctx).filter(c=>c.args[0].src.endsWith(a.src));
 eq(draw.length,1,'One east attack draw in actual game');
 eq(draw[0].args.slice(1,5),[east.sx,east.sy,east.sw,east.sh],'Actual game selects east contact frame');
 console.log({suite:'art-rogue-dagger-attack',checks,authoredFrames:used.size,directions:6});
})().catch(e=>{console.error(e);process.exitCode=1});
