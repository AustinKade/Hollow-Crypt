// Included only by the standalone Warrior QA builder. Not production gameplay.
const QA_VERSION='0.6.6-art.3-warrior-qa.1';
const qa={floor:1,seed:12445,metrics:false,intervals:[],draws:[],lastFrame:null,lastText:0,direction:0,state:'idle',phase:0,error:'',inspectorToken:0};
const qaWeapons=['Sword','Axe','Mace'];
const qaDirections=['S','SW','W','NW','N','NE','E','SE'];
const qaStates=['idle','walk','attack','guard','hit'];
function qaResetPerf(){qa.intervals=[];qa.draws=[];qa.lastFrame=null;qa.lastText=0;}
function qaStats(values){
 if(!values.length)return {mean:0,p95:0};
 const sorted=values.slice().sort((a,b)=>a-b);
 return {mean:values.reduce((a,b)=>a+b,0)/values.length,p95:sorted[Math.ceil(sorted.length*.95)-1]};
}
function qaSetMetrics(on){
 qa.metrics=!!on;qaResetPerf();
 $('qaMetrics').hidden=!qa.metrics;
 $('qaMetrics').textContent='Collecting frames...';
 $('qaPauseMetrics').textContent=qa.metrics?'Hide QA diagnostics':'Show QA diagnostics';
 const check=$('qaMetricsCheck');if(check)check.checked=qa.metrics;
}
function qaClipInfo(weapon,state,phase,direction){
 const m=artRenderer?.manifest,clip=m?.clips?.[weapon]?.[state];
 if(!clip||!clip.frames[direction]?.length)return null;
 const sequence=clip.frames[direction],p0=Number.isFinite(phase)?phase:0;
 const p1=clip.loop?((p0%1)+1)%1:Math.max(0,Math.min(1,p0));
 const ordinal=Math.min(sequence.length-1,Math.floor(p1*sequence.length));
 return {asset:clip.asset,index:sequence[ordinal],ordinal:ordinal+1,count:sequence.length};
}
function qaTimedDraw(now){
 if(!qa.metrics){draw();return;}
 const begin=performance.now();draw();const duration=performance.now()-begin;
 if(qa.lastFrame!==null){const dt=now-qa.lastFrame;if(dt>0&&dt<=250){qa.intervals.push(dt);qa.draws.push(duration);if(qa.intervals.length>120){qa.intervals.shift();qa.draws.shift();}}else qaResetPerf();}
 qa.lastFrame=now;
 if(now-qa.lastText<250)return;qa.lastText=now;
 const f=qaStats(qa.intervals),dr=qaStats(qa.draws),weapon=equippedArtWeapon(),a=artAnimationFor(p),direction=artRenderer?.directionForFacing(a.facing)||0,info=qaClipInfo(weapon,a.state,a.phase,direction);
 const available=info&&artEnabled&&!artDrawFailed&&artRenderer.status().assets[info.asset]==='ready';
 const locationText=dungeon?'F'+depth+(floorGate?.state==='locked'?' arena':' dungeon'):'Survival';
 $('qaMetrics').textContent=locationText+' | '+weapon+'\n'+(f.mean?(1000/f.mean).toFixed(1)+' FPS · '+f.mean.toFixed(1)+' ms avg': 'Collecting frames...')+'\nFrame p95 '+f.p95.toFixed(1)+' ms · Draw '+dr.mean.toFixed(1)+' ms\n'+a.state+' '+qaDirections[direction]+(available?' · '+info.ordinal+'/'+info.count+' (#'+info.index+')':' · fallback/classic');
}
function qaSetWeapon(index){
 if(mode!=='camp'||!Number.isInteger(index)||index<0||index>=qaWeapons.length)return false;
 d.cls='Warrior';d.deepest=5;
 // A standardized QA-only weapon affix loadout, not a reward or balance change.
 const id='qa-warrior-'+index;
 d.inventory=d.inventory.filter(item=>item.id!==id);
 d.claimStash=d.claimStash.filter(item=>item.id!==id);
 d.equipment.Warrior.Weapon={id,slot:'Weapon',cls:'Warrior',base:index,rarity:2,level:12,attrs:{dmg:20,hp:80,armor:8}};
 resetArtAnimation();save();return !saveBlocked;
}
function qaSetFloor(value){const n=Number(value);if(!Number.isInteger(n)||n<1||n>5)return false;qa.floor=n;qa.seed=12345+n*100;selectedDepth=n;return true;}
function qaEnterArena(){
 const g=floorGate;if(!dungeon||!g?.boss)return false;
 // Skip clearance for this QA scenario only; no strike, kill or reward calls.
 for(const enemy of g.required)enemy.hp=0;
 updateGate();if(g.state!=='open')return false;
 const q=g.arena.entrance,room=g.arena.room;let spot=null;
 for(let forward=32;forward<=Math.min(room.w,room.h)/2;forward+=12){
   for(const lateral of [0,18,-18,36,-36,54,-54]){
     const target={x:q.x+g.ux*forward-g.uy*lateral,y:q.y+g.uy*forward+g.ux*lateral};
     if(bossSafePlacement(g.arena,target,12,[g.boss])){spot=target;break;}
   }
   if(spot)break;
 }
 if(!spot)return false;
 p.x=spot.x;p.y=spot.y;updateGate();
 if(g.state!=='locked')return false;
 resetArtAnimation();visionDirty=true;updateVision();return true;
}
function qaLaunch(kind){
 if(mode!=='camp'||!['survival','dungeon','arena'].includes(kind))return false;
 const index=qaWeapons.indexOf(equippedArtWeapon());if(!qaSetWeapon(index<0?0:index))return false;
 qaSetFloor(qa.floor);qa.error='';qaResetPerf();
 if(start(kind!=='survival')===false||mode!=='battle')return false;
 if(kind==='arena'&&!qaEnterArena()){
   qa.error='Could not safely enter this generated arena. Try another floor.';camp();return false;
 }
 // Explicit test convenience: start with full Resolve to exercise Guard immediately.
 combatResource=100;hudLast=-Infinity;draw();hud();
 return true;
}
function qaRefreshInspector(){
 const canvas=$('qaInspectorCanvas'),label=$('qaInspectorLabel');
 if(!canvas||!label||mode!=='camp'||campView!=='hub')return Promise.resolve(false);
 const token=++qa.inspectorToken,weapon=equippedArtWeapon(),state=qa.state,direction=qa.direction;
 if(!qaWeapons.includes(weapon)||d.cls!=='Warrior'){label.textContent='Select a Warrior weapon.';return Promise.resolve(false);}
 const info=qaClipInfo(weapon,state,0,direction);
 const max=info?.count||1;qa.phase=Math.max(0,Math.min(max-1,qa.phase));
 const phase=(qa.phase+.1)/max;
 $('qaInspectorPrev').disabled=max===1;$('qaInspectorNext').disabled=max===1;
 label.textContent='Loading '+weapon+' artwork...';
 const ready=preloadArt();
 return Promise.resolve(ready).then(()=>{
   if(token!==qa.inspectorToken||canvas!==$('qaInspectorCanvas')||mode!=='camp')return false;
   const ctx=canvas.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#272c34';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.setTransform(2.6,0,0,2.6,0,0);
   const facing=Math.PI/2+direction*Math.PI/4;
   const current=qaClipInfo(weapon,state,phase,direction);
   const ok=artRenderer?.drawHero(ctx,{x:canvas.width/5.2,y:(canvas.height-12)/2.6,cls:'Warrior',weapon,facing,time:0,animation:{state,phase,facing}});
   const exact=current&&artRenderer.status().assets[current.asset]==='ready';
   label.textContent=weapon+' · '+state+' · '+qaDirections[direction]+(exact?' · frame '+current.ordinal+'/'+current.count+' · atlas #'+current.index:ok?' · fallback pose':' · unavailable');
   return !!ok;
 });
}
function qaRenderCamp(){
 if(campView==='settings'){
   for(const id of ['export','import','file','recoveryExport','backupExport','replacedExport','restoreBackup']){const el=$(id);if(el){el.disabled=true;el.onclick=null;el.onchange=null;}}
   const message=$('msg');if(message)message.textContent='QA only: progress stays in memory until reload. Save transfer is disabled.';
 }
 if(campView!=='hub')return;
 const root=document.createElement('section');root.id='qaPanel';
 root.innerHTML='<h2>Warrior QA</h2><p><small>Isolated session · all floors · no production saves</small></p>'+
 '<div class="qaRow">'+qaWeapons.map((w,i)=>'<button type="button" data-qa-weapon="'+i+'" aria-pressed="'+(d.cls==='Warrior'&&equippedArtWeapon()===w)+'">'+w+'</button>').join('')+'</div>'+
 '<label for="qaFloor">Test floor</label><select id="qaFloor" class="wide">'+DEPTH_NAMES.map((n,i)=>'<option value="'+(i+1)+'"'+(qa.floor===i+1?' selected':'')+'>Floor '+(i+1)+' – '+n+'</option>').join('')+'</select>'+
 '<div class="qaRow"><button id="qaDungeon">Enter dungeon</button><button id="qaArena">Boss arena</button></div><button id="qaSurvival" class="wide">Survival test</button>'+
 '<label class="qaCheck"><input type="checkbox" id="qaMetricsCheck"'+(qa.metrics?' checked':'')+'> Show FPS and animation frame</label>'+
 '<details id="qaInspector"><summary>Inspect sprite frames</summary><label for="qaInspectorState">Animation</label><select id="qaInspectorState" class="wide">'+qaStates.map(s=>'<option value="'+s+'"'+(qa.state===s?' selected':'')+'>'+s+'</option>').join('')+'</select>'+
 '<label for="qaInspectorDir">Facing</label><select id="qaInspectorDir" class="wide">'+qaDirections.map((v,i)=>'<option value="'+i+'"'+(qa.direction===i?' selected':'')+'>'+v+'</option>').join('')+'</select>'+
 '<canvas id="qaInspectorCanvas" width="280" height="170"></canvas><p id="qaInspectorLabel" role="status"></p><div class="qaRow"><button id="qaInspectorPrev">Previous</button><button id="qaInspectorNext">Next</button></div></details>'+
 '<p id="qaError" role="status"></p><small>Equal test weapon affixes; starting Resolve 100. Boss shortcut skips floor clearance for testing.</small>';
 $('camp').prepend(root);
 $('qaError').textContent=qa.error;
 root.querySelectorAll('[data-qa-weapon]').forEach(b=>b.onclick=()=>{if(qaSetWeapon(Number(b.dataset.qaWeapon)))camp();});
 $('qaFloor').onchange=e=>qaSetFloor(e.target.value);
 $('qaDungeon').onclick=()=>qaLaunch('dungeon');$('qaArena').onclick=()=>qaLaunch('arena');$('qaSurvival').onclick=()=>qaLaunch('survival');
 $('qaMetricsCheck').onchange=e=>qaSetMetrics(e.target.checked);
 $('qaInspector').ontoggle=()=>{if($('qaInspector')?.open)qaRefreshInspector();};
 $('qaInspectorState').onchange=e=>{qa.state=e.target.value;qa.phase=0;qaRefreshInspector();};
 $('qaInspectorDir').onchange=e=>{qa.direction=Number(e.target.value);qa.phase=0;qaRefreshInspector();};
 function step(n){const count=qaClipInfo(equippedArtWeapon(),qa.state,0,qa.direction)?.count||1;qa.phase=(qa.phase+n+count)%count;qaRefreshInspector();}
 $('qaInspectorPrev').onclick=()=>step(-1);$('qaInspectorNext').onclick=()=>step(1);
}
function qaBoot(){
 $('qaPauseMetrics').onclick=()=>qaSetMetrics(!qa.metrics);
 $('qaLeave').onclick=()=>{if(mode==='battle'&&paused){qaResetPerf();camp();}};
 qaSetFloor(1);qaSetWeapon(0);camp();qaSetMetrics(false);
}
