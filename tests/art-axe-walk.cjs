'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {root,swScript,makeHost,actor,artImages,transformPoint,equip,simulation,plain,webpDimensions}=require('./art-foundation.cjs');
const eq=(a,b,label)=>assert.deepEqual(plain(a),plain(b),label);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);
(async()=>{
 const h=makeHost(),m=h.art.manifest,asset=m.assets.AxeWalk,clip=m.clips.Axe.walk;
 const bytes=fs.readFileSync(path.join(root,asset.src));
 eq(webpDimensions(bytes),{width:448,height:928},'Actual packed image dimensions');
 eq(crypto.createHash('sha256').update(bytes).digest('hex'),'9d5de01d5e6ba87d52c1cea9510b9edef9077205b7e787c3eb0e31950baef3ff','Exact reviewed packed asset');
 eq(clip.frames.length,8,'Eight directions');
 assert.ok(swScript.includes('./'+asset.src),'Actual WebP cached');
 await h.finishAll();
 // Both revised assets must derive from the same approved broadaxe sheet.
 const base=m.assets.Axe, review=JSON.parse(fs.readFileSync(path.join(root,'assets/art-foundation/broadaxe-review.json'),'utf8'));
 eq(webpDimensions(fs.readFileSync(path.join(root,base.src))),{width:448,height:232},'Matching base atlas dimensions');
 eq(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,base.src))).digest('hex'),'3fb38899ed9498936c7f334fcb262bf38465f951730e20928e35e81077bf921c','Exact matching base atlas');
 eq(review.source_sha256,'a4b7821133b1d1a8d8bba7c434d0fe0ced251bd85b76bc390ffe9e9337f6c80e','Approved sheet provenance');
 eq(clip.referenceHeight,102,'Constant body scale');
 for(let d=0;d<8;d++){
   const pose=base.frames[d],choice=asset.frames[clip.frames[d][review.idle_frame_choices[d]]];
   eq([pose.sw,pose.sh,pose.footX,pose.footY,pose.bodyHeight],[choice.sw,choice.sh,choice.footX,choice.footY,clip.referenceHeight],'Base uses identical crop, pivot and scale to selected walk pose');
   h.ctx.clearCalls();
   eq(h.art.drawHero(h.ctx,actor({weapon:'Axe',animation:{state:'idle',phase:0,facing:Math.PI/2+d*Math.PI/4}})),true,'Matching base pose draws');
   const c=artImages(h.ctx).at(-1),z=m.logicalHeight/pose.bodyHeight;
   const p=transformPoint(c.matrix,c.args[5]+pose.footX*z,c.args[6]+pose.footY*z);near(p.x,123);near(p.y,234);
 }
 const used=new Set();
 for(let i=0;i<8;i++)for(let j=0;j<4;j++){
   const idx=clip.frames[i][j],frame=asset.frames[idx];used.add(idx);
   eq(frame.direction,m.directions[i],'Correct row');
   h.ctx.clearCalls();
   eq(h.art.drawHero(h.ctx,actor({weapon:'Axe',animation:{state:'walk',phase:(j+.1)/4,facing:Math.PI/2+i*Math.PI/4}})),true,'Real walk frame draws');
   const call=artImages(h.ctx).at(-1),z=m.logicalHeight/clip.referenceHeight;
   assert.ok(call.args[0].src.endsWith(asset.src));
   eq(call.args.slice(1,5),[frame.sx,frame.sy,frame.sw,frame.sh],'Real crop selected');
   const p=transformPoint(call.matrix,call.args[5]+frame.footX*z,call.args[6]+frame.footY*z);
   near(p.x,123);near(p.y,234);
 }
 eq(used.size,32,'All actual frames exercised');
 const failure=makeHost();const load=failure.art.selectWeapon('Axe');
 failure.images.forEach((image,i)=>failure.finish(i,{error:image.src.endsWith(asset.src)}));await load;
 eq(failure.art.status().animations.walk,'error','Walk failure exposed');
 eq(failure.art.drawHero(failure.ctx,actor({weapon:'Axe',animation:{state:'walk',phase:.5}})),true,'Failed walk retains Axe base');
 assert.ok(artImages(failure.ctx).at(-1).args[0].src.endsWith(m.assets.Axe.src));
 const game=makeHost({withGame:true,observeArt:true});
 equip(game,'Warrior',1);await game.finishAll();
 game.run("start(false);en=[];delay=99;joy={x:1,y:0};loop(1016);");
 eq(game.artOptions.at(-1).animation.state,'walk','Actual movement selects authored walk');
 assert.ok(artImages(game.ctx).some(c=>c.args[0].src.endsWith(asset.src)));
 const before=simulation(game),rng=game.randomCalls,writes=game.writes.length;
 game.run('draw();draw()');
 eq(simulation(game),before,'Drawing leaves simulation unchanged');eq(game.randomCalls,rng);eq(game.writes.length,writes);
 console.log({suite:'art-axe-walk',actualFrames:used.size,assetBytes:bytes.length,decodedBytes:asset.width*asset.height*4});
})().catch(e=>{console.error(e);process.exitCode=1;});
