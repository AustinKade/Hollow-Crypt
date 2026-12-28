'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {root,swScript,makeHost,actor,artImages,transformPoint,equip,simulation,plain,webpDimensions}=require('./art-foundation.cjs');
let checks=0;
function eq(a,b,m){assert.deepEqual(plain(a),plain(b),m);checks++}
function ok(v,m){assert.ok(v,m);checks++}
(async()=>{
 const h=makeHost(),m=h.art.manifest,a=m.assets.Dagger,b=fs.readFileSync(path.join(root,a.src));
 eq(webpDimensions(b),{width:512,height:256},'Real atlas dimensions');
 eq(crypto.createHash('sha256').update(b).digest('hex'),'240cffd40039b1ba1df5b6e0f16d9d14b48c52d27129b3c2861475da4002db70','Exact reviewed asset');
 ok(swScript.includes('./'+a.src),'Offline path');
 const load=h.art.selectWeapon('Dagger');eq(h.images.length,2,'No other weapon requested');h.images.forEach((image,i)=>h.finish(i));await load;
 eq(h.art.status().residentBytes,(512*256+512*1024)*4,'Selected base and attack only');eq(h.art.status().degraded,true,'Incomplete artwork explicitly disclosed');
 for(let d=0;d<8;d++){
   const f=a.frames[d],facing=Math.PI/2+d*Math.PI/4;
   eq(f.direction,m.directions[d],'Correct direction');
   h.ctx.clearCalls();ok(h.art.drawHero(h.ctx,actor({cls:'Rogue',weapon:'Dagger',animation:{state:'idle',phase:0,facing}})),'Ready draws');
   const c=artImages(h.ctx);eq(c.length,1,'One hero sprite');eq(c[0].args.slice(1,5),[f.sx,f.sy,f.sw,f.sh],'Correct crop');
   const z=m.logicalHeight/f.bodyHeight,p=transformPoint(c[0].matrix,c[0].args[5]+f.footX*z,c[0].args[6]+f.footY*z);
   ok(Math.abs(p.x-123)<1e-7&&Math.abs(p.y-234)<1e-7,'Stable ground pivot');
   h.ctx.clearCalls();eq(h.art.drawHero(h.ctx,actor({cls:'Warrior',weapon:'Dagger',facing})),false,'Wrong class rejected');eq(artImages(h.ctx).length,0,'No cross-class draw');
 }
 for(const state of ['walk','attack','hit','evade']){
   h.ctx.clearCalls();ok(h.art.drawHero(h.ctx,actor({cls:'Rogue',weapon:'Dagger',animation:{state,phase:.4,facing:state==='attack'?-Math.PI/4:0}})),'Temporary fallback '+state);
   eq(artImages(h.ctx).length,1,'Single ready pose');ok(artImages(h.ctx)[0].args[0].src.endsWith(a.src),'Same asset');
 }
 const g=makeHost({withGame:true,observeArt:true}),classic=makeHost({withGame:true,observeArt:true});
 for(const host of [g,classic]){
   equip(host,'Rogue',2);if(host===classic)host.run('artEnabled=false');await host.finishAll();
   host.run('start(false);en=[];delay=99;joy={x:1,y:0};loop(1016)');
 }
 eq(g.run('equippedArtWeapon()'),'Dagger','Legacy base 2 still Dagger');eq(g.art.status().selected,'Dagger','Actual equipment selects art');
 ok(artImages(g.ctx).some(c=>c.args[0].src.endsWith(a.src)),'Actual movement draws Dagger');
 eq(simulation(g),simulation(classic),'Motion preserves simulation');eq(g.randomCalls,classic.randomCalls,'Same RNG');eq(g.writes,classic.writes,'Same saves');
 const bad=makeHost(),pending=bad.art.selectWeapon('Dagger');bad.images.forEach((image,i)=>bad.finish(i,{error:image.src.endsWith(a.src)}));await pending;
 eq(bad.art.drawHero(bad.ctx,actor({cls:'Rogue',weapon:'Dagger'})),false,'Failed base returns Classic fallback');
 console.log({suite:'art-rogue-dagger',checks,readyPoses:8});
})().catch(e=>{console.error(e);process.exitCode=1});
