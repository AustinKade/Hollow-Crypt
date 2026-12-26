'use strict';
// Real Chromium smoke test, not a physical iPhone benchmark.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),http=require('node:http');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_CORE_PATH||'playwright-core');
const out=path.resolve(__dirname,'../dist/warrior-qa'),htmlPath=path.join(out,'index.html');
const bytes=fs.readFileSync(htmlPath);
let checks=0,entries=0,inspected=0;
function ok(value,label){assert.ok(value,label);checks++;}
function eq(a,b,label){assert.deepEqual(a,b,label);checks++;}
(async()=>{
 const server=http.createServer((req,res)=>{if(req.url==='/favicon.ico'){res.writeHead(204);return res.end();}if(req.url!=='/'&&req.url!=='/index.html'){res.writeHead(404);return res.end();}res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':bytes.length});res.end(bytes);});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await context.addInitScript(()=>{
   globalThis.__storageCalls=[];globalThis.__originalGet=Storage.prototype.getItem;
   if(location.protocol==='http:')localStorage.setItem('hollowCryptStandalone','PRODUCTION_SENTINEL');
   for(const method of ['getItem','setItem','removeItem','clear']){
    const orig=Storage.prototype[method];Storage.prototype[method]=function(...args){globalThis.__storageCalls.push([method,...args]);throw Error('QA touched browser persistence');};
   }
  });
  const page=await context.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('request',r=>{const url=r.url();if(/^https?:/.test(url)&&!url.startsWith(base+'/'))external.push(url);});
  await page.goto(base+'/',{waitUntil:'load'});
  await page.locator('#qaPanel').waitFor();
  eq(await page.title(),'The Hollow Crypt — v0.6.6-art.3-warrior-qa.1','QA version');
  eq(await page.evaluate(()=>d.deepest),5,'All floors unlocked');
  eq(await page.evaluate(()=>SAVE_KEY),'hollowCryptWarriorQA066Art3','Dedicated namespace');
  eq(await page.evaluate(()=>Object.keys(HollowCryptQASources).length),12,'All assets embedded');
  await page.locator('#qaMetricsCheck').check();
  const weapons=['Sword','Axe','Mace'];
  for(let w=0;w<weapons.length;w++){
   const weapon=weapons[w];
   await page.locator('[data-qa-weapon="'+w+'"]').click();
   await page.waitForFunction(weapon=>{const s=artRenderer.status();return s.selected===weapon&&s.loaded===4&&!s.pending&&!s.degraded;},weapon,{timeout:15000});
   eq(await page.evaluate(()=>equippedArtWeapon()),weapon,'Actual equipment '+weapon);
   await page.locator('#qaInspector summary').click();
   await page.waitForFunction(()=>document.getElementById('qaInspectorLabel').textContent.includes('atlas #'));
   const result=await page.evaluate(async()=>{
    let count=0;const mismatches=[];
    for(const state of qaStates)for(let dir=0;dir<8;dir++){
     const info=qaClipInfo(equippedArtWeapon(),state,0,dir);
     for(let j=0;j<info.count;j++){
      qa.state=state;qa.direction=dir;qa.phase=j;
      const painted=await qaRefreshInspector();
      const label=$('qaInspectorLabel').textContent;
      const exact=qaClipInfo(equippedArtWeapon(),state,(j+.1)/info.count,dir);
      if(!painted||!label.endsWith('atlas #'+exact.index))mismatches.push([state,dir,j,label]);
      count++;
     }
    }
    return {count,mismatches};
   });
   eq(result.mismatches,[],'Real canvas frame inspector '+weapon);eq(result.count,88,'All 88 '+weapon+' poses');inspected+=result.count;
   await page.locator('#qaInspector summary').click();
   for(let floor=1;floor<=5;floor++)for(const kind of ['dungeon','arena']){
    await page.locator('#qaFloor').selectOption(String(floor));
    await page.locator(kind==='arena'?'#qaArena':'#qaDungeon').click();
    await page.waitForFunction(()=>mode==='battle');
    const state=await page.evaluate(()=>({weapon:equippedArtWeapon(),depth,dungeon,gate:floorGate.state,boss:floorGate.boss.encounter.def.id,inside:!!arenaView(),valid:fits(p.x,p.y,12),resolve:combatResource,seed:dungeonSeed,art:artRenderer.status().selected}));
    eq(state.weapon,weapon,'Weapon selection retained');eq(state.depth,floor,'Requested floor');eq(state.dungeon,true,'Real dungeon');eq(state.gate,kind==='arena'?'locked':'sealed','Gate state');eq(state.inside,kind==='arena','Correct arena placement');ok(state.valid,'Player placement collision-safe');ok(state.resolve>=95,'QA Resolve available');eq(state.art,weapon,'Correct loaded artwork');ok(typeof state.boss==='string'&&state.boss.length,'Real boss definition');
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    entries++;
    if(w===2&&floor===5&&kind==='arena'){
     await page.waitForFunction(()=>$('qaMetrics').textContent.includes('FPS'),null,{timeout:10000});
     ok(await page.locator('#qaMetrics').isVisible(),'Performance readout visible');
     await page.screenshot({path:path.join(out,'warrior-mace-floor5-browser.png')});
    }
    await page.locator('#pause').click();
    await page.locator('#qaLeave').click();
    await page.locator('#qaPanel').waitFor();
    eq(await page.evaluate(()=>mode),'camp','Explicit QA exit');
   }
  }
  // Actual UI pause/resume and metrics toggle in survival mode.
  await page.locator('#qaSurvival').click();await page.waitForFunction(()=>mode==='battle');
  await page.keyboard.down('ArrowRight');await page.waitForTimeout(180);await page.keyboard.up('ArrowRight');
  await page.locator('#pause').click();await page.locator('#qaPauseMetrics').click();eq(await page.locator('#qaMetrics').isVisible(),false,'Diagnostics can be turned off');
  const frozen=await page.evaluate(()=>clock);await page.waitForTimeout(120);eq(await page.evaluate(()=>clock),frozen,'Pause freezes simulation');
  await page.locator('#resume').click();await page.waitForFunction(t=>clock>t,frozen);
  await page.locator('#pause').click();await page.locator('#qaLeave').click();await page.locator('#qaPanel').waitFor();
  eq(await page.evaluate(()=>__storageCalls),[],'No browser storage reads or writes');
  eq(await page.evaluate(()=>__originalGet.call(localStorage,'hollowCryptStandalone')),'PRODUCTION_SENTINEL','Production save untouched');
  ok(await page.evaluate(()=>qaStore.has(SAVE_KEY)),'QA save exists only in memory');
  await page.reload();await page.locator('#qaPanel').waitFor();eq(await page.evaluate(()=>equippedArtWeapon()),'Sword','Reload starts a fresh QA session');
  eq(await page.evaluate(()=>__storageCalls),[],'Reload still avoids persistence');
  eq(await page.evaluate(()=>__originalGet.call(localStorage,'hollowCryptStandalone')),'PRODUCTION_SENTINEL','Reload preserves production save');
  // Confirm a standalone local file opens in an ordinary desktop browser.
  await page.goto(pathToFileURL(htmlPath).href,{waitUntil:'load'});await page.locator('#qaPanel').waitFor();
  await page.waitForFunction(()=>artRenderer.status().loaded===4&&!artRenderer.status().degraded);
  eq(await page.evaluate(()=>__storageCalls),[],'Local file uses no browser persistence');
  await page.locator('#qaSurvival').click();await page.waitForFunction(()=>mode==='battle');
  eq(await page.evaluate(()=>equippedArtWeapon()),'Sword','Local file is playable');
  eq(errors,[],'No uncaught page errors');eq(external,[],'No external network dependencies');
  const report={browser:'Headless Chromium / mobile-size viewport, not physical iPhone',checks,entries,inspected,source:'0.6.6-art.3-dev.9',status:'pass'};
  fs.writeFileSync(path.join(out,'browser-verification.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));await context.close();
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
