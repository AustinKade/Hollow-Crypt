'use strict';
// Full game render contract: one authored hero per canvas frame.
// This tests draw calls, not semantic recognition of weapon shapes inside PNG/WebP.
const assert=require('node:assert/strict');
const {makeHost,artImages,equip,simulation,plain}=require('./art-foundation.cjs');
let checks=0,frames=0;
function eq(actual,expected,label){assert.deepEqual(plain(actual),plain(expected),label);checks++}
function ok(v,label){assert.ok(v,label);checks++}
(async()=>{
  const h=makeHost({withGame:true,observeArt:true});
  equip(h,'Warrior',2);await h.finishAll();
  const m=h.art.manifest,clip=m.clips.Mace.attack,asset=m.assets[clip.asset];
  for(const dungeon of [false,true]){
    h.run(dungeon?'start(true);dungeonSpawn(12345);en=[];':'start(false);en=[];');
    for(let d=0;d<8;d++)for(let phase=0;phase<4;phase++){
      const angle=Math.PI/2+d*Math.PI/4;
      h.run(`clock=10;resetArtAnimation();p.dir=${angle};recordArtAttack(${angle});clock+=.34*${(phase+.1)/4};fx=[{x:p.x,y:p.y,r:30,angle:${angle},color:'#c5cbd0',t:.15}];`);
      const snapshot=simulation(h),rng=h.randomCalls,writes=h.writes.length;
      for(let repeat=0;repeat<2;repeat++){
        h.ctx.clearCalls();
        h.run('draw()');
        const draws=artImages(h.ctx),state=h.artOptions.at(-1);
        const f=asset.frames[clip.frames[d][phase]];
        eq(state.animation.state,'attack','Actual adapter uses attack state');
        eq(draws.length,1,'Exactly one authored player draw per frame');
        ok(draws[0].args[0].src.endsWith(asset.src),'No base or other weapon atlas is drawn');
        eq(draws[0].args.slice(1,5),[f.sx,f.sy,f.sw,f.sh],'Exact selected directional phase');
        const i=h.ctx.calls.indexOf(draws[0]);
        const size=h.run('[cv.width,cv.height]');
        const clear=h.ctx.calls.slice(0,i).find(c=>c.name==='fillRect'&&c.fillStyle==='#171b22'&&c.args[0]===0&&c.args[1]===0&&c.args[2]===size[0]&&c.args[3]===size[1]&&c.matrix.join(',')==='1,0,0,1,0,0');
        ok(clear,'Opaque canvas clear before hero prevents previous-pose accumulation');
        eq(h.ctx.depth(),0,'Balanced canvas stack');
        frames++;
      }
      eq(simulation(h),snapshot,'Draw does not change simulation');
      eq(h.randomCalls,rng,'Draw does not consume RNG');
      eq(h.writes.length,writes,'Draw does not save');
    }
  }
  const fail=makeHost({withGame:true,observeArt:true});equip(fail,'Warrior',2);
  const load=fail.run('preloadArt()');fail.images.forEach((im,i)=>{if(im.onload)fail.finish(i,{error:im.src.endsWith('warrior-mace-attack.webp')})});await load;
  fail.run('start(false);en=[];clock=10;recordArtAttack(0);draw()');fail.ctx.clearCalls();fail.run('draw()');
  const fallback=artImages(fail.ctx);
  eq(fallback.length,1,'Missing attack art draws only one fallback pose');
  ok(fallback[0].args[0].src.endsWith(m.assets.Mace.src),'Fallback remains Mace');
  console.log({suite:'art-mace-render-integrity',checks,frames});
})().catch(e=>{console.error(e);process.exitCode=1});
