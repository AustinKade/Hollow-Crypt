'use strict';
// Synthetic metadata tests use the actual renderer/loader, not fabricated
// production art. Axe now has authored walk/attack and directional reaction candidates.
const assert=require('node:assert/strict');
const {makeHost,actor,artImages,equip,plain,simulation,transformPoint}=require('./art-foundation.cjs');
const source=require('../art-animation-manifest.js');
let checks=0;
const eq=(a,b,label)=>{assert.deepEqual(plain(a),plain(b),label);checks++;};
const ok=(a,label)=>{assert.ok(a,label);checks++;};
const near=(a,b,label)=>ok(Math.abs(a-b)<1e-8,label);
const cloned=()=>JSON.parse(JSON.stringify(source));
function fixture(){
  const data=cloned();
  data.clips.Axe={};
  delete data.assets.AxeWalk;
  delete data.assets.AxeAttack;
  delete data.assets.AxeReactions;
  for(const [kind,suffix] of [['walk','Walk'],['attack','Attack'],['guard','Reactions'],['hit','Reactions']]){
    const key='Axe'+suffix, sourceKey='Sword'+suffix;
    const original=JSON.parse(JSON.stringify(data.assets[sourceKey]));
    const slug='warrior-axe-'+suffix.toLowerCase();
    if(!data.assets[key])data.assets[key]={...original,id:slug,src:'assets/art-foundation/'+slug+'.png'};
    data.clips.Axe[kind]={...JSON.parse(JSON.stringify(data.clips.Sword[kind])),asset:key};
  }
  return data;
}
async function settle(h,p){h.images.forEach((image,i)=>{if(image.onload)h.finish(i)});await p;}
function draw(h,weapon,state,phase,dir,extra={}){
  h.ctx.clearCalls();
  const result=h.art.drawHero(h.ctx,actor({weapon,animation:{state,phase,facing:dir},...extra}));
  return {result,call:artImages(h.ctx).at(-1)};
}
(async()=>{
  const h=makeHost({manifestOverride:fixture()});
  eq(h.art.manifest.clips.Axe.walk.asset,'AxeWalk','Independent Axe metadata registered');
  await settle(h,h.art.selectWeapon('Axe'));
  eq(h.images.length,4,'Axe loads only its four registered atlases');
  eq(h.art.status().selected,'Axe','Active selection tracked');
  eq(h.art.status().assets.Sword,'idle','Sword not loaded');
  eq(h.art.status().animations.walk,'ready','Active Axe clip readiness exposed');
  for(const state of ['walk','attack','guard','hit']){
    const clip=h.art.manifest.clips.Axe[state],asset=h.art.manifest.assets[clip.asset];
    for(let dir=0;dir<8;dir++)for(let i=0;i<clip.frames[dir].length;i++){
      const frame=asset.frames[clip.frames[dir][i]],phase=(i+.1)/clip.frames[dir].length;
      const {result,call}=draw(h,'Axe',state,phase,Math.PI/2+dir*Math.PI/4);
      eq(result,true,'Authored fixture clip renders');
      ok(call.args[0].src.endsWith(asset.src),'Selected correct weapon-local sheet');
      eq(call.args.slice(1,5),[frame.sx,frame.sy,frame.sw,frame.sh],'Correct directional frame');
      const scale=h.art.manifest.logicalHeight/clip.referenceHeight;
      const foot=transformPoint(call.matrix,call.args[5]+frame.footX*scale,call.args[6]+frame.footY*scale);
      near(foot.x,123,'Authored Axe keeps original x');near(foot.y,234,'Authored Axe keeps original y');
    }
  }
  await settle(h,h.art.selectWeapon('Sword'));
  eq(h.art.status().assets.AxeWalk,'idle','Switch releases Axe optional art');
  eq(h.art.status().animationsByWeapon.Sword.walk,'ready','Sword still works');
  eq(draw(h,'Sword','attack',.3,0).result,true,'Sword unaffected');
  for(const mutate of [
    d=>{d.clips.Axe.attack.asset='SwordAttack'},
    d=>{d.assets.AxeAttack.src='https://example.invalid/axe.png'},
    d=>{d.assets.AxeAttack.frames[0].footX=-1},
    d=>{d.clips.Axe.attack.frames[0]=[0,0,0,0]},
    d=>{d.clips.Axe.attack.frames[0]=[4,5,6,7]},
    d=>{d.assets.AxeAttack.width=4097}
  ]){
    const data=fixture();mutate(data);
    const bad=makeHost({manifestOverride:data});
    eq(bad.art.manifest.clips.Axe.attack,undefined,'Reject malformed or cross-weapon attack metadata');
    ok(bad.art.manifest.clips.Sword.attack,'Bad Axe data does not invalidate Sword');
    await settle(bad,bad.art.selectWeapon('Axe'));
    const pose=draw(bad,'Axe','attack',.2,0);
    eq(pose.result,true,'Missing clip still renders supported pose');
    ok(pose.call.args[0].src.endsWith('warrior-axe.webp'),'Fallback is Axe, never Sword');
  }
  // Force a real optional asset failure to exercise the procedural attack fallback.
  const base=makeHost();const baseLoad=base.art.selectWeapon('Axe');
  base.images.forEach((image,i)=>base.finish(i,{error:image.src.endsWith('warrior-axe-attack.webp')||image.src.endsWith('warrior-axe-reactions.webp')}));await baseLoad;
  eq(base.art.status().animations.attack,'error','Actual attack atlas failure exposed');
  const contact=draw(base,'Axe','attack',0,0).call;
  const heavy=draw(base,'Axe','attack',.22,0).call;
  const recovered=draw(base,'Axe','attack',1,0).call;
  ok(contact.args[0].src.endsWith('warrior-axe.webp'),'Attack failure draws revised broadaxe pose');
  ok(Math.abs(heavy.matrix[1])>Math.abs(contact.matrix[1]),'Early follow-through has greater weight');
  near(recovered.matrix[1],0,'Recovery settles to ready');
  const first=draw(base,'Axe','walk',.25,0,{time:10}).call;
  const repeat=draw(base,'Axe','walk',.25,0,{time:999}).call;
  eq(first.matrix,repeat.matrix,'Distance phase, not wall clock, drives Axe gait');
  const hit=draw(base,'Axe','hit',0,0).call;
  ok(hit.matrix[1]<0,'Hit recoils away from facing');
  // Real combat keeps immediate damage and unchanged cooldown; compare art
  // enabled/disabled with identical state, gear, movement and RNG.
  const animated=makeHost({withGame:true,observeArt:true}),classic=makeHost({withGame:true,observeArt:true});
  for(const host of [animated,classic]){equip(host,'Warrior',1);if(host===classic)host.run('artEnabled=false');await host.finishAll();
    host.run("start(false);en=[{n:'Rat',x:200,y:245,r:10,hp:10000,max:10000,baseHP:10000,color:'#999',dmg:10,speed:0,stun:100,hit:100,windup:0,active:true,kind:'lunge'}];at=0;loop(1016);");}
  eq(simulation(animated),simulation(classic),'Axe presentation never changes actual combat');
  eq(animated.writes,classic.writes,'No different save writes');
  eq(animated.randomCalls,classic.randomCalls,'No RNG changes');
  ok(animated.run('en[0].hp<10000'),'Damage is applied on first eligible simulation step');
  eq(animated.run('artMotion.attack.duration'),.38,'Axe visual recovery duration recorded at contact');
  eq(animated.artOptions.at(-1).animation.state,'attack','Actual melee drives animation');
  animated.run('clock+=.30;draw()');
  eq(animated.artOptions.at(-1).animation.state,'attack','Heavier Axe clip outlasts Sword clip');
  animated.run('clock+=.09;draw()');
  eq(animated.artOptions.at(-1).animation.state,'idle','Axe returns to idle');
  animated.run('recordArtAttack(0);clock+=.20;recordArtAttack(Math.PI);draw()');
  eq(animated.artOptions.at(-1).animation.phase,0,'New swing restarts immediately');
  eq(animated.artOptions.at(-1).animation.facing,Math.PI,'New facing locks at contact');
  console.log({suite:'art-weapon-clips',checks});
})().catch(error=>{console.error(error);process.exitCode=1});
