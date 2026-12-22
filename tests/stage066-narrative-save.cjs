'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, 'Expected the release inline script.');
const script = scriptMatch[1];
const MAIN = 'hollowCryptStandalone', BACKUP = MAIN + 'Backup066', RECOVERY = MAIN + 'Recovery066';
const SEED = 'crypt.outer.seed_order', TABLE = 'crypt.outer.empty_places', KING = 'boss.hollow_king.observation';
const clone = value => JSON.parse(JSON.stringify(value));
const encoded = value => JSON.stringify(value, null, 2);
let checks = 0, scenarios = 0;
function eq(a,b,label){assert.deepEqual(a,b,label);checks++}
function ok(a,label){assert.ok(a,label);checks++}
function test(name,run){try{run();scenarios++}catch(e){e.message=name+': '+e.message;throw e}}

function fixture(overrides = {}) {
  const slots = ['Weapon','Off-hand','Helmet','Chestplate','Gloves','Boots','Ring','Amulet'];
  const equipment = {Warrior:{},Rogue:{},Mage:{}};
  slots.forEach((slot,i) => {equipment.Warrior[slot] = {
    id:'saved-slot-'+i, slot, cls:i>=6?'All':'Warrior', rarity:2, level:5, base:0,
    attrs:i===0?{dmg:8}:i===1?{armor:4}:{hp:5}, locked:i===1, enhancement:i===0?5:1
  }});
  return Object.assign({
    gold:54321,cls:'Warrior',best:10,runs:17,wins:8,deepest:5,
    up:{Warrior:[3,2,1,0,4],Rogue:[1,0,0,0,0],Mage:[0,0,2,0,0]},
    ability:{Warrior:0,Rogue:0,Mage:0},combatAbility:{Warrior:3,Rogue:3,Mage:3},
    progress:{
      Warrior:{xp:4800,ranks:[2,1,0,0,0,0,0,0,0]},
      Rogue:{xp:3200,ranks:[2,1,0,0,0,0,0,0,0]},
      Mage:{xp:6100,ranks:[2,1,0,0,0,0,0,0,0]}
    },
    inventory:[{id:'saved-kingsfall',slot:'Weapon',cls:'Warrior',rarity:4,level:5,base:0,
      attrs:{dmg:12},named:'kingsfall',enhancement:5,locked:true}],
    equipment,materials:{shards:234,essence:77},
    claimStash:[{id:'saved-claim',slot:'Helmet',cls:'Warrior',rarity:2,level:5,base:0,
      attrs:{hp:4},set:'Ironbound',enhancement:1}],
    namedPity:{hollow_king:9,bone_architect:4},
    bestiary:{schemaVersion:2,species:{},modifiers:{},
      bosses:{hollow_king:{discovered:true,encounters:5,kills:3}}}
  },overrides);
}

function storageHost(initial = {}) {
  const values = new Map(Object.entries(initial)), operations = [], readFaults = new Map(), writeFaults = new Map();
  function throwFault(faults,key){
    const f=faults.get(key)||faults.get('*');
    if(!f||f.remaining<=0)return;
    f.remaining--;
    const e=new Error('Injected storage '+f.name+' for '+key);e.name=f.name;throw e;
  }
  const host={
    values,operations,readFaults,writeFaults,
    failRead(key,name='SecurityError',remaining=Infinity){readFaults.set(key,{name,remaining})},
    failWrite(key,name='QuotaExceededError',remaining=Infinity){writeFaults.set(key,{name,remaining})},
    main(){return values.has(MAIN)?values.get(MAIN):null},
    writes(key){return operations.filter(o=>o.kind==='write'&&o.ok&&(!key||o.key===key))},
    resetOperations(){operations.length=0}
  };
  host.localStorage={
    getItem(key){
      key=String(key);const op={kind:'read',key,ok:false};operations.push(op);
      throwFault(readFaults,key);op.ok=true;return values.has(key)?values.get(key):null;
    },
    setItem(key,value){
      key=String(key);value=String(value);const op={kind:'write',key,value,ok:false};operations.push(op);
      throwFault(writeFaults,key);values.set(key,value);op.ok=true;
    },
    removeItem(key){key=String(key);throwFault(writeFaults,key);operations.push({kind:'remove',key,ok:true});values.delete(key)}
  };
  return host;
}

function environment(host){
  const elements=new Map();
  host.elements=elements;
  const ctx=new Proxy({},{
    get:(o,k)=>k==='measureText'?()=>({width:30}):k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{},
    set:()=>true
  });
  function element(id){
    if(!elements.has(id))elements.set(id,{
      style:{},dataset:{},value:'',hidden:false,disabled:false,innerHTML:'',textContent:'',
      width:360,height:640,clientWidth:360,clientHeight:640,
      classList:{add(){},remove(){},toggle(){}},addEventListener(){},removeEventListener(){},
      querySelectorAll(){return []},querySelector(){return null},getContext(){return ctx},
      getBoundingClientRect(){return {width:360,height:640,left:0,top:0}},
      hasPointerCapture(){return false},setPointerCapture(){},releasePointerCapture(){},
      focus(){},setAttribute(){},appendChild(){},remove(){},click(){}
    });
    return elements.get(id);
  }
  host.element=element;
  return {
    document:{getElementById:element,querySelectorAll(){return []},querySelector(){return null},
      addEventListener(){},createElement(tag){return element('created-'+tag+'-'+elements.size)},
      hidden:false,body:{appendChild(){}}},
    window:{addEventListener(){},removeEventListener(){},scrollTo(){},devicePixelRatio:1,innerWidth:360,innerHeight:640},
    navigator:{},location:{protocol:'http:',reload(){host.reloads=(host.reloads||0)+1}},localStorage:host.localStorage,
    performance:{now:()=>1000},requestAnimationFrame:()=>1,cancelAnimationFrame(){},
    setInterval(){},setTimeout(){},clearTimeout(){},innerWidth:360,innerHeight:640,devicePixelRatio:1,
    confirm:(...args)=>host.confirm?host.confirm(...args):true,alert(){},Blob:class{constructor(parts){this.parts=parts}},
    URL:{createObjectURL:()=> 'blob:save-test',revokeObjectURL(){}}
  };
}

const bootstrap='const {document,window,navigator,location,localStorage,performance,requestAnimationFrame,'+
  'cancelAnimationFrame,setInterval,setTimeout,clearTimeout,innerWidth,innerHeight,devicePixelRatio,'+
  'confirm,alert,Blob,URL}=__environment(__host);';

// Stringified into the same lexical scope as the real game, never called in this module.
function exportsForHarness(){
  return {
    get data(){return d},get blocked(){return saveBlocked},get error(){return saveError},
    get storage(){return storage},get mode(){return mode},setMode(value){mode=value},
    statusMessage(){return saveStatusMessage()},
    save,importSaveText,recoverySaveText,restoreSaveBackup,retrySave,valid,serializeCombatSave,discoverLore,readLore,
    settings(){campView='settings';camp()},returnToCamp(){camp();return campView},get view(){return campView},
    freshNarrative,narrativeStatus,initNarrative,backfillNarrative,unlockNarrative,markNarrativeRead,discoveredNarrative,
    startDungeon(){return start(true)},
    survivalKing(){dungeon=false;const e={n:'King',hp:0,max:460,x:0,y:0,r:24};recordBestiaryKill(e);return e},
    legacyRoundTrip(raw){
      // v0.6.5 validator/serializer path, using shared core helpers on the canonical valid fixture.
      // This checks older-reader extension preservation, not a complete old-browser test.
      let v=JSON.parse(raw);
      if(!v||!C[v.cls]||!Number.isSafeInteger(v.gold)||v.gold<0)throw Error('Invalid save');
      for(const k of Object.keys(C)){
        if(!Array.isArray(v.up?.[k])||v.up[k].length!==5||v.up[k].some(n=>!Number.isInteger(n)||n<0||n>20)||
          !Number.isInteger(v.ability?.[k])||v.ability[k]<0||v.ability[k]>=C[k].abilities.length)throw Error('Invalid upgrades');
      }
      for(const k of ['best','runs','wins'])if(!Number.isSafeInteger(v[k])||v[k]<0)throw Error('Invalid statistics');
      for(const k of Object.keys(C))if(v.combatAbility?.[k]===3&&v.ability[k]===0)v.ability[k]=3;
      delete v.combatAbility;
      v=initBestiary(initDepth(initGear(initProgress(v))));
      const copy={...v,ability:{...v.ability}},extra={};delete copy.combatAbility;
      for(const k of Object.keys(C))if(copy.ability[k]===3){extra[k]=3;copy.ability[k]=0}
      if(Object.keys(extra).length)copy.combatAbility=extra;
      return JSON.stringify(copy);
    }
  };
}
function boot(host=storageHost()){
  return new Function('__host','__environment',bootstrap+'\n'+script+'\nreturn ('+exportsForHarness.toString()+')();')(host,environment);
}
function core(data){
  return Object.fromEntries(['gold','cls','best','runs','wins','up','ability','deepest','progress',
    'inventory','equipment','materials','claimStash','namedPity'].map(k=>[k,clone(data[k])]));
}
function expectedCore(value){
  const v=clone(value);
  for(const k of ['Warrior','Rogue','Mage'])if(v.combatAbility?.[k]===3&&v.ability[k]===0)v.ability[k]=3;
  return core(v);
}
function discoveryIds(api,value){
  return api.discoveredNarrative(value).map(e=>typeof e==='string'?e:e.id).sort();
}

test('old saves preserve characters, all eight slots, and exact original backup',()=>{
  const original=fixture(),raw=encoded(original),host=storageHost({[MAIN]:raw}),api=boot(host);
  eq(core(api.data),expectedCore(original),'Preserve existing progression and equipment fields.');
  eq(Object.keys(api.data.equipment.Warrior).length,8,'Retain all eight occupied slots.');
  eq(api.data.equipment.Warrior['Off-hand'].id,'saved-slot-1','Off-hand is not replaced with Legs.');
  eq(api.narrativeStatus(api.data),'supported','Missing narrative gets supported defaults.');
  eq(api.data.narrative.storyAnchors,{},'Old progression does not resolve story anchors.');
  eq(api.data.narrative.sundering.state,'unavailable','Migration remains unavailable.');
  ok(discoveryIds(api,api.data).includes(KING),'Known King history may backfill a general observation.');
  ok(!discoveryIds(api,api.data).includes(SEED),'Floor progress cannot fabricate environmental discoveries.');
  eq(api.save(),true,'Commit a valid upgraded save.');
  eq(host.values.get(BACKUP),raw,'Back up original bytes including formatting.');
  const firstMain=host.operations.findIndex(o=>o.kind==='write'&&o.key===MAIN&&o.ok);
  const firstBackup=host.operations.findIndex(o=>o.kind==='write'&&o.key===BACKUP&&o.ok);
  ok(firstBackup>=0&&firstBackup<firstMain,'Backup must be durable before the primary upgrade.');
  const wire=JSON.parse(host.main());
  eq(wire.ability,{Warrior:0,Rogue:0,Mage:0},'Retain the older-reader ability bridge.');
  eq(wire.combatAbility,{Warrior:3,Rogue:3,Mage:3},'Keep fourth abilities recoverable.');
  api.data.gold+=19;eq(api.save(),true,'Subsequent normal save succeeds.');
  eq(host.values.get(BACKUP),raw,'Routine saves do not replace the original backup.');
  eq(host.writes(BACKUP).length,1,'Write the original backup once.');
  const expected=expectedCore(original);expected.gold+=19;
  eq(core(boot(host).data),expected,'Reload retains upgraded equipment and progression.');
});

test('absent storage differs from malformed existing bytes',()=>{
  const host=storageHost(),api=boot(host);
  eq(api.blocked,false,'A genuinely absent save allows a new game.');
  eq(api.save(),true,'A new game can save.');
  eq(host.values.has(BACKUP),false,'No nonexistent original is backed up.');
  eq(api.narrativeStatus(boot(host).data),'supported','Fresh narrative survives restart.');
});

test('discovery and read state are separate, idempotent, and durable',()=>{
  const host=storageHost(),api=boot(host),before=core(api.data);
  eq(api.markNarrativeRead(api.data,SEED),false,'Reading an undiscovered clue does not unlock it.');
  eq(api.unlockNarrative(api.data,SEED,'environment'),true,'First legitimate discovery changes state.');
  eq(api.data.narrative.discoveries[SEED].read,false,'New discoveries start unread.');
  const first=clone(api.data.narrative);
  eq(api.unlockNarrative(api.data,SEED,'environment'),false,'Repeated delivery is idempotent.');
  eq(api.data.narrative,first,'Repeated delivery preserves source and unread state.');
  eq(discoveryIds(api,api.data),[SEED],'Return only discovered journal entries.');
  eq(api.unlockNarrative(api.data,'crypt.future.unwritten','environment'),false,'Unknown IDs cannot unlock.');
  eq(api.markNarrativeRead(api.data,TABLE),false,'Another undiscovered clue stays hidden.');
  eq(api.markNarrativeRead(api.data,SEED),true,'A discovered entry can be marked read.');
  eq(api.markNarrativeRead(api.data,SEED),false,'Repeated read is idempotent.');
  eq(core(api.data),before,'Discovery grants no currency, gear, floors, or combat power.');
  eq(api.save(),true,'Persist the discovery/read state.');
  const next=boot(host);
  eq(discoveryIds(next,next.data),[SEED],'Restart does not expose other entries.');
  eq(next.data.narrative.discoveries[SEED].read,true,'Read state persists.');
});

test('fresh narrative instances do not share mutable data',()=>{
  const api=boot(),a=api.freshNarrative(),b=api.freshNarrative();
  a.discoveries[SEED]={read:false,source:'environment'};
  eq(b.discoveries,{},'Fresh games have independent discovery collections.');
  eq(b.storyAnchors,{},'Fresh games have independent anchor collections.');
});

test('backfill interprets only supported evidence and never completes anchors',()=>{
  const api=boot();
  for(const version of [1,3,99]){
    const v=fixture({bestiary:{schemaVersion:version,species:{},modifiers:{},
      bosses:{hollow_king:{discovered:true,encounters:7,kills:7}}}});
    api.initNarrative(v);api.backfillNarrative(v);
    eq(discoveryIds(api,v),[],'Do not interpret bestiary schema '+version+'.');
    eq(v.narrative.storyAnchors,{},'Unsupported evidence cannot complete anchors.');
  }
  const none=fixture({bestiary:{schemaVersion:2,species:{},modifiers:{},bosses:{}}});
  api.initNarrative(none);api.backfillNarrative(none);
  eq(discoveryIds(api,none),[],'Floor 5 and win counters alone do not prove boss discoveries.');
  const supported=fixture();api.initNarrative(supported);api.backfillNarrative(supported);
  eq(discoveryIds(api,supported),[KING],'Supported King evidence unlocks only its observation.');
  const after=clone(supported.narrative);api.backfillNarrative(supported);
  eq(supported.narrative,after,'Backfill is repeatable without rewriting history.');
  eq(supported.narrative.storyAnchors,{},'A general observation is not an anchor.');
  eq(supported.narrative.sundering.state,'unavailable','Backfill never begins migration.');
});

test('Survival King kills cannot resolve a dungeon anchor',()=>{
  const api=boot();api.survivalKing();
  ok(api.data.bestiary.bosses.hollow_king.kills>=1,'Retain the genuine combat research.');
  eq(api.data.narrative.storyAnchors,{},'Survival cannot establish a dungeon resolution.');
  eq(api.data.narrative.sundering.state,'unavailable','Survival cannot trigger Sundering.');
  ok(!discoveryIds(api,api.data).includes(SEED),'A King kill does not discover an environmental clue.');
});

test('future and malformed optional narrative remain opaque while core saves work',()=>{
  const cases=[
    {status:'future',value:{schemaVersion:99,mysteries:['keep',{number:7}],discoveries:{future:'opaque'}}},
    {status:'invalid',value:{schemaVersion:1,discoveries:[],bossObservations:{},storyAnchors:{},sundering:{state:'unavailable'}}},
    {status:'invalid',value:null},
    {status:'invalid',value:'<future-narrative>keep me</future-narrative>'}
  ];
  for(const item of cases){
    const original=fixture({narrative:item.value}),host=storageHost({[MAIN]:encoded(original)}),api=boot(host);
    eq(core(api.data),expectedCore(original),'Optional narrative damage cannot discard core progress.');
    eq(api.narrativeStatus(api.data),item.status,'Expose optional narrative compatibility status.');
    eq(api.data.narrative,item.value,'Loading retains opaque narrative.');
    eq(api.unlockNarrative(api.data,SEED,'environment'),false,'Opaque narrative is read-only.');
    eq(api.markNarrativeRead(api.data,SEED),false,'Read actions cannot normalize it.');
    api.backfillNarrative(api.data);
    eq(api.data.narrative,item.value,'Backfill does not rewrite opaque data.');
    eq(discoveryIds(api,api.data),[],'Do not expose uninterpretable entries.');
    api.data.gold++;eq(api.save(),true,'A valid core can retain its opaque extension.');
    eq(JSON.parse(host.main()).narrative,item.value,'Saving preserves unknown narrative data.');
    ok(typeof api.statusMessage()==='string'&&api.statusMessage().length>0,'Show a compatibility warning.');
    eq(boot(host).data.gold,original.gold+1,'Unrelated core progress remains durable.');
  }
});

test('corrupt whole saves remain quarantined and exportable byte for byte',()=>{
  for(const raw of ['{broken-json','','null','[]',encoded(fixture({gold:-1})),
    encoded(fixture({progress:[]})),encoded(fixture({progress:null})),encoded(fixture({cls:['Warrior']}))]){
    const host=storageHost({[MAIN]:raw}),api=boot(host),fallback=clone(api.data);
    eq(api.blocked,true,'Block existing invalid data, including an empty stored string.');
    ok(typeof api.error==='string'&&api.error.length>0,'Expose the load failure.');
    eq(api.recoverySaveText(),raw,'Recovery export keeps exact original bytes.');
    eq(api.save(),false,'Fallback state cannot overwrite the source.');
    eq(api.retrySave(),false,'Retry cannot silently replace corrupt data.');
    api.startDungeon();eq(api.mode,'camp','A blocked save cannot start a mutating run.');
    eq(api.data,fallback,'Blocked start leaves fallback state unchanged.');
    eq(host.main(),raw,'Blocked operations leave primary bytes unchanged.');
    eq(host.writes(MAIN).length,0,'No primary write is made during quarantine.');
  }
});

test('absent legacy progress migrates while present invalid progress does not',()=>{
  const old=fixture();delete old.progress;
  const raw=encoded(old),host=storageHost({[MAIN]:raw}),api=boot(host);
  const defaults=Object.fromEntries(['Warrior','Rogue','Mage'].map(name=>[name,{xp:0,ranks:Array(9).fill(0)}]));
  eq(api.blocked,false,'A genuinely absent legacy progress field remains supported.');
  eq(api.data.progress,defaults,'Missing legacy progress receives explicit defaults.');
  eq(api.data.gold,old.gold,'Defaults do not reset unrelated legacy progress.');
  eq(api.save(),true,'The legacy default migration can be persisted.');
  eq(host.values.get(BACKUP),raw,'Retain exact source bytes before adding defaults.');
  eq(boot(host).data.progress,defaults,'Defaulted class progression survives serialization.');
  const imported=fixture({gold:22199});delete imported.progress;
  eq(api.importSaveText(encoded(imported)),true,'An explicit older import may omit progress.');
  eq(api.data.progress,defaults,'Older imports receive the same valid progress structure.');
  eq(api.data.gold,22199,'The intended older imported game remains intact.');
});

test('read denial cannot overwrite an unknown existing game with fresh defaults',()=>{
  const raw=encoded(fixture({gold:12345})),host=storageHost({[MAIN]:raw});
  host.failRead(MAIN);const api=boot(host);
  eq(api.blocked,true,'Unreadable primary is blocked.');
  eq(api.save(),false,'Unknown contents cannot be overwritten.');
  eq(host.main(),raw,'Read denial leaves storage untouched.');
  const newer=encoded(fixture({gold:76543}));host.values.set(MAIN,newer);host.readFaults.clear();
  api.retrySave();
  eq(api.data.gold,76543,'Retry reloads actual stored data before writing.');
  eq(api.blocked,false,'Valid readable data can recover.');
  eq(JSON.parse(host.main()).gold,76543,'Retry never writes fresh fallback over real data.');
});

test('backup read or write failure prevents the first primary upgrade',()=>{
  for(const kind of ['read','write']){
    const raw=encoded(fixture()),host=storageHost({[MAIN]:raw}),api=boot(host);host.resetOperations();
    if(kind==='read')host.failRead(BACKUP);else host.failWrite(BACKUP);
    eq(api.save(),false,'Backup '+kind+' failure refuses the upgrade.');
    eq(api.storage,false,'Persistence status reports failure.');
    eq(host.main(),raw,'Refused upgrade preserves original bytes.');
    eq(host.writes(MAIN).length,0,'Do not write primary before a safe backup.');
    host.readFaults.clear();host.writeFaults.clear();
    eq(api.retrySave(),true,'Retry succeeds once storage recovers.');
    eq(host.values.get(BACKUP),raw,'Retry preserves the exact source backup.');
    eq(api.narrativeStatus(boot(host).data),'supported','The retried upgrade is readable.');
  }
});

test('main quota failure keeps the old save and supports an idempotent retry',()=>{
  const raw=encoded(fixture()),host=storageHost({[MAIN]:raw}),api=boot(host);
  api.data.gold+=25;host.failWrite(MAIN);
  eq(api.save(),false,'Quota failure returns false.');eq(api.storage,false,'Report failed storage.');
  ok(api.error.length>0,'Display the save failure.');
  eq(host.main(),raw,'Failed setItem keeps the previous durable game.');
  eq(host.values.get(BACKUP),raw,'A failed upgrade leaves the original recoverable.');
  host.writeFaults.clear();eq(api.retrySave(),true,'Retry commits current progress once.');
  eq(boot(host).data.gold,54346,'Retain precisely the attempted progress.');
  eq(host.writes(BACKUP).length,1,'Retry never replaces the original backup.');
});

test('stale tabs cannot overwrite newer primary data',()=>{
  const raw=encoded(fixture()),host=storageHost({[MAIN]:raw}),api=boot(host);api.data.gold+=20;
  const newer=encoded(fixture({gold:88888}));host.values.set(MAIN,newer);host.resetOperations();
  eq(api.save(),false,'Detect changed primary before saving.');
  eq(host.main(),newer,'The newer save survives.');
  eq(host.writes(MAIN).length,0,'Stale detection precedes a primary write.');
  ok(api.error.length>0,'Expose a recoverable stale-tab error.');
});

test('invalid and storage-failed imports preserve live and durable state',()=>{
  const raw=encoded(fixture()),host=storageHost({[MAIN]:raw}),api=boot(host),before=clone(api.data);
  for(const text of ['not JSON',encoded(fixture({gold:-2})),encoded(fixture({cls:'Unknown'})),
    encoded(fixture({progress:[]})),encoded(fixture({progress:null})),encoded(fixture({cls:['Warrior']}))]){
    eq(api.importSaveText(text),false,'Reject invalid input.');
    eq(api.data,before,'Validation failure preserves live state.');
    eq(host.main(),raw,'Validation failure preserves durable state.');
  }
  const candidate=encoded(fixture({gold:22222,cls:'Mage'}));host.failWrite(MAIN);
  eq(api.importSaveText(candidate),false,'Reject import when its primary write fails.');
  eq(api.data,before,'A failed write does not install the candidate.');
  eq(host.main(),raw,'A failed import preserves the durable game.');
  host.writeFaults.clear();eq(api.importSaveText(candidate),true,'Valid import succeeds after recovery.');
  eq(api.data.gold,22222,'Install the intended imported game.');eq(api.data.cls,'Mage','Retain selected class.');
  eq(api.data.ability,{Warrior:3,Rogue:3,Mage:3},'Preserve imported fourth abilities.');
  eq(boot(host).data.gold,22222,'The imported game survives reload.');
});

test('camp-only imports keep a separate exact copy of displaced progress',()=>{
  const raw=encoded(fixture()),host=storageHost({[MAIN]:raw}),api=boot(host);
  eq(api.save(),true,'Establish a supported save and immutable source.');
  api.data.gold=60000;eq(api.save(),true,'Establish later progress differing from the source.');
  const current=host.main(),candidate=encoded(fixture({gold:33333}));
  api.setMode('battle');eq(api.importSaveText(candidate),false,'Cannot swap saves during an expedition.');
  eq(host.main(),current,'Battle refusal preserves durable data.');api.setMode('camp');
  host.failWrite(RECOVERY);const before=clone(api.data);
  eq(api.importSaveText(candidate),false,'Failure to protect displaced progress refuses import.');
  eq(api.data,before,'Recovery write failure preserves live progress.');
  eq(host.main(),current,'Recovery write failure preserves primary.');
  eq(host.values.get(BACKUP),raw,'The immutable pre-upgrade source remains.');
  host.writeFaults.clear();eq(api.importSaveText(candidate),true,'Import can retry once recovery storage works.');
  eq(host.values.get(BACKUP),raw,'Later import does not replace the original backup.');
  eq(host.values.get(RECOVERY),current,'Displaced primary remains recoverable byte for byte.');
});

test('explicit valid import can recover quarantine without discarding original bytes',()=>{
  const damaged='{"gold":12,"incomplete":',host=storageHost({[MAIN]:damaged}),api=boot(host),candidate=fixture({gold:40404});
  eq(api.importSaveText(encoded(candidate)),true,'Explicit validated import can recover quarantine.');
  eq(api.blocked,false,'Successful import clears quarantine.');
  eq(core(api.data),expectedCore(candidate),'Import the complete intended character state.');
  eq(host.values.get(BACKUP),damaged,'Keep damaged source for recovery.');
  eq(JSON.parse(host.main()).gold,40404,'Imported primary is durable.');
});

test('restoration validates backups and protects immutable and displaced sources',()=>{
  const backup=encoded(fixture({gold:13579})),damaged='{"truncated":',host=storageHost({[MAIN]:damaged,[BACKUP]:backup}),api=boot(host);
  eq(api.restoreSaveBackup(),true,'A valid protected backup can recover a blocked source.');
  eq(api.blocked,false,'Successful restore clears quarantine.');eq(api.data.gold,13579,'Restore intended source.');
  eq(api.data.ability,{Warrior:3,Rogue:3,Mage:3},'Restore fourth abilities.');
  eq(host.values.get(BACKUP),backup,'Keep immutable original bytes.');
  eq(host.values.get(RECOVERY),damaged,'Keep displaced damaged bytes separately.');
  eq(boot(host).data.gold,13579,'Restored save survives reload.');
  for(const invalid of ['{invalid',encoded(fixture({gold:-4}))]){
    const badHost=storageHost({[MAIN]:damaged,[BACKUP]:invalid}),badApi=boot(badHost),before=clone(badApi.data);
    eq(badApi.restoreSaveBackup(),false,'Never install an invalid backup.');
    eq(badApi.data,before,'Failed restoration preserves live state.');
    eq(badHost.main(),damaged,'Failed restoration preserves damaged primary.');
    eq(badHost.values.get(BACKUP),invalid,'Failed restoration does not erase its source.');
  }
});

test('a restore write failure never installs its candidate',()=>{
  const current=encoded(fixture({gold:10001})),backup=encoded(fixture({gold:20002}));
  const host=storageHost({[MAIN]:current,[BACKUP]:backup}),api=boot(host),before=clone(api.data);host.failWrite(MAIN);
  eq(api.restoreSaveBackup(),false,'Primary persistence failure rejects restore.');
  eq(api.data,before,'Do not mutate live state on failed restore.');
  eq(host.main(),current,'Keep current durable progress.');
  eq(host.values.get(BACKUP),backup,'Keep the immutable source.');
});

test('frozen older-reader round trip preserves unknown narrative and fourth abilities',()=>{
  const api=boot(),payload={schemaVersion:77,discoveries:{'future.chapter':{read:true,source:'unrecognized'}},
    futureHistory:['unchanged',{branch:'later'}]},original=fixture({narrative:payload});
  const oldWire=api.legacyRoundTrip(encoded(original));
  eq(JSON.parse(oldWire).narrative,payload,'Older validator/serializer does not strip an unknown extension.');
  const host=storageHost({[MAIN]:oldWire}),next=boot(host);
  eq(core(next.data),expectedCore(original),'Returning to the newer reader preserves combat progression.');
  eq(next.data.narrative,payload,'Unknown narrative survives the whole reader round trip.');
  eq(next.narrativeStatus(next.data),'future','The foundation still treats future narrative as opaque.');
});

test('transactional discovery and reading roll back in-memory state on write failure',()=>{
  const host=storageHost(),api=boot(host);
  eq(api.save(),true,'Establish a durable fresh game.');
  const original=host.main(),before=clone(api.data.narrative);
  host.failWrite(MAIN);
  eq(api.discoverLore(SEED,'environment'),false,'An uncommitted discovery reports failure.');
  eq(api.data.narrative,before,'A failed discovery does not mutate live narrative.');
  eq(host.main(),original,'A failed discovery does not mutate durable narrative.');
  host.writeFaults.clear();
  eq(api.discoverLore(SEED,'environment'),true,'The discovery can be retried successfully.');
  const discovered=host.main(),unread=clone(api.data.narrative);
  host.failWrite(MAIN);
  eq(api.readLore(SEED),false,'An uncommitted read action reports failure.');
  eq(api.data.narrative,unread,'Failed read action leaves its unread state intact.');
  eq(host.main(),discovered,'Failed read action preserves durable data.');
  host.writeFaults.clear();
  eq(api.readLore(SEED),true,'The read action can safely retry.');
  const writes=host.writes(MAIN).length;
  eq(api.discoverLore(SEED,'environment'),false,'An existing discovery does not commit twice.');
  eq(api.readLore(SEED),false,'An already-read entry does not commit twice.');
  eq(host.writes(MAIN).length,writes,'Duplicate narrative events cause no redundant save.');
  eq(boot(host).data.narrative.discoveries[SEED].read,true,'Transactional read survives restart.');
});

test('a second primary check catches changes while a backup is being written',()=>{
  const original=encoded(fixture()),newer=encoded(fixture({gold:70707}));
  const host=storageHost({[MAIN]:original}),api=boot(host),setItem=host.localStorage.setItem;
  host.localStorage.setItem=(key,value)=>{
    setItem(key,value);
    if(key===BACKUP)host.values.set(MAIN,newer);
  };
  eq(api.save(),false,'An intervening primary change aborts the pending save.');
  eq(host.main(),newer,'The new primary is not overwritten after backup work.');
  eq(host.writes(MAIN).length,0,'The stale candidate never reaches a primary write.');
  eq(host.values.get(BACKUP),original,'The previously read original remains recoverable.');
});

test('a conflict discovered while entering a run returns directly to recovery',()=>{
  const raw=encoded(fixture()),newer=encoded(fixture({gold:88000}));
  const host=storageHost({[MAIN]:raw}),api=boot(host),runs=api.data.runs;
  host.values.set(MAIN,newer);
  eq(api.startDungeon(),false,'Run entry stops when its initial save detects a conflict.');
  eq(api.mode,'camp','No encounter starts after the conflict.');
  eq(api.view,'settings','Recovery controls are shown immediately.');
  eq(api.data.runs,runs,'A rejected run does not increment the session run count.');
  eq(host.main(),newer,'The newer primary remains intact.');
});

test('blocked battle and result transitions show recovery and render its controls',()=>{
  const host=storageHost({[MAIN]:encoded(fixture())}),api=boot(host);
  api.startDungeon();
  eq(api.mode,'battle','Begin an ordinary encounter.');
  const newer=encoded(fixture({gold:89000}));host.values.set(MAIN,newer);
  eq(api.save(),false,'Detect an external save change during the encounter.');
  eq(api.returnToCamp(),'settings','Battle cleanup does not override the recovery destination.');
  api.setMode('result');
  eq(api.returnToCamp(),'settings','Result cleanup does not override recovery either.');
  eq(host.main(),newer,'Recovery navigation never overwrites the changed primary.');
  const ids=new Set([...host.element('camp').innerHTML.matchAll(/\bid=["']([^"']+)["']/g)].map(m=>m[1]));
  for(const id of ['saveStatus','export','import','file','retrySave','recoveryExport','backupExport','replacedExport','restoreBackup','msg'])
    ok(ids.has(id),'The actual Settings markup contains '+id+'.');
});

test('Update and Restart does not reload after a failed save',()=>{
  const host=storageHost({[MAIN]:encoded(fixture())}),api=boot(host);api.settings();
  host.failWrite(MAIN);
  host.element('applyUpdate').onclick();
  eq(host.reloads||0,0,'Failed persistence prevents restart.');
  ok(host.element('updateStatus').textContent.includes('Save unsuccessful'),'The blocked restart explains how to recover.');
  host.writeFaults.clear();
  host.element('applyUpdate').onclick();
  eq(host.reloads,1,'A successful save permits restart.');
});

function deferred(){
  let resolve,reject;
  const promise=new Promise((a,b)=>{resolve=a;reject=b});
  return {promise,resolve,reject};
}
function fileEvent(promise){
  return {target:{value:'selected.json',files:[{text:()=>promise}]}};
}
async function asyncTest(name,run){
  try{await run();scenarios++}catch(e){e.message=name+': '+e.message;throw e}
}

async function verifyAsyncImports(){
  await asyncTest('an older pending file import cannot replace a newer selection',async()=>{
    const raw=encoded(fixture()),host=storageHost({[MAIN]:raw}),api=boot(host);
    api.settings();
    const a=deferred(),b=deferred(),onchange=host.element('file').onchange;
    const olderEvent=fileEvent(a.promise),newerEvent=fileEvent(b.promise);
    const older=onchange(olderEvent),newer=onchange(newerEvent);
    eq(olderEvent.target.value,'','Clear the selected filename immediately so the same file can retry.');
    eq(newerEvent.target.value,'','Every new selection is cleared before its asynchronous read settles.');
    b.resolve(encoded(fixture({gold:20202})));await newer;
    eq(api.data.gold,20202,'The newer selection is imported.');
    const accepted=host.main();
    a.resolve(encoded(fixture({gold:10101})));await older;
    eq(api.data.gold,20202,'Late completion cannot replace the newer session.');
    eq(host.main(),accepted,'Late completion cannot replace the newer durable save.');
    eq(host.values.get(BACKUP),raw,'The first source remains protected.');
  });
  await asyncTest('unsaved session changes invalidate an in-flight file import',async()=>{
    const raw=encoded(fixture()),host=storageHost({[MAIN]:raw}),api=boot(host);
    api.settings();const read=deferred();
    const pending=host.element('file').onchange(fileEvent(read.promise));
    api.data.gold+=7;
    read.resolve(encoded(fixture({gold:30303})));await pending;
    eq(api.data.gold,54328,'A changed live session is not replaced by stale selected data.');
    eq(host.main(),raw,'Cancelled import makes no primary write.');
    ok(host.element('msg').textContent.length>0,'The user is told to select the file again.');
  });
  await asyncTest('leaving camp while a file opens prevents import',async()=>{
    const raw=encoded(fixture()),host=storageHost({[MAIN]:raw}),api=boot(host);
    api.settings();const before=clone(api.data),read=deferred();
    const pending=host.element('file').onchange(fileEvent(read.promise));
    api.setMode('battle');
    read.resolve(encoded(fixture({gold:40404})));await pending;
    eq(api.data,before,'An active encounter is not replaced by a pending import.');
    eq(host.main(),raw,'The pending file never writes during battle.');
  });
  await asyncTest('file read errors preserve both the session and durable source',async()=>{
    const raw=encoded(fixture()),host=storageHost({[MAIN]:raw}),api=boot(host);
    api.settings();const before=clone(api.data),read=deferred();
    const pending=host.element('file').onchange(fileEvent(read.promise));
    read.reject(new Error('File unavailable'));await pending;
    eq(api.data,before,'File read failure preserves the session.');
    eq(host.main(),raw,'File read failure preserves durable storage.');
    ok(host.element('msg').textContent.length>0,'File read failure has a visible message.');
  });
  console.log({checks,scenarios,suite:'v0.6.6 narrative and transactional save compatibility'});
}
verifyAsyncImports().catch(error=>{console.error(error);process.exitCode=1});

