'use strict';
const assert=require('node:assert/strict');
const {makeHost,plain}=require('./art-foundation.cjs');
let checks=0;
const eq=(a,b,label)=>{assert.deepEqual(plain(a),plain(b),label);checks++};
const ok=(v,label)=>{assert.ok(v,label);checks++};
const h=makeHost({withGame:true});
const run=s=>h.run(s);
const item=(cls,base,id,extra={})=>({id,slot:'Weapon',cls,base,rarity:2,level:5,attrs:{dmg:8},...extra});
const bow=item('Rogue',3,'test-bow',{weaponFamilyVersion:1,weaponFamily:'bow'});
const legacy=[
 ['Warrior',0,'Sword','sword'],['Warrior',1,'Axe','axe'],['Warrior',2,'Mace','mace'],
 ['Rogue',0,'Dagger','dagger'],['Rogue',1,'Short sword','short-sword'],['Rogue',2,'Dagger','dagger'],
 ['Mage',0,'Staff','staff'],['Mage',1,'Wand','wand'],['Mage',2,'Staff','staff']
];
for(const [cls,base,name,id] of legacy){
 const it=item(cls,base,'old-'+cls.toLowerCase()+'-'+base);
 run('globalThis.fixture='+JSON.stringify(it)+';d.cls='+JSON.stringify(cls)+';d.equipment[d.cls].Weapon=fixture;');
 eq(run('weaponFamily(fixture)'),id,'Legacy identifier');
 eq(run('weaponName(fixture)'),name,'Legacy name');
 eq(run('equippedArtWeapon()'),name,'Renderer uses same family');
 eq(run('weaponProfile()===WEAPON_PROFILES[weaponName(fixture)]'),true,'Combat uses same family');
 ok(run('itemName(fixture).endsWith('+JSON.stringify(name)+')'),'Inventory uses same family');
 eq(run('JSON.stringify(valid(JSON.parse(serializeCombatSave(d))).equipment[d.cls].Weapon)'),JSON.stringify(it),'Legacy record stays byte-equivalent after JSON roundtrip');
}
run('d.cls="Rogue";d.equipment.Rogue.Weapon='+JSON.stringify(bow)+';');
eq(run('weaponFamily(d.equipment.Rogue.Weapon)'),'bow','Explicit Bow identity');
eq(run('equippedArtWeapon()'),'Bow','Art identity');
ok(run('itemName(d.equipment.Rogue.Weapon).endsWith("Bow")'),'Inventory name');
eq(run('stats().range'),144,'Provisional physical range');
eq(run('weaponProfile().projectile'),440,'Projectile velocity');
ok(run('Math.abs(stats().rate-.4/.7)<1e-8'),'Provisional cadence');
eq(run('JSON.stringify(valid(JSON.parse(serializeCombatSave(d))).equipment.Rogue.Weapon)'),JSON.stringify(bow),'New Bow round trips without changing ownership');
run('save()');const saved=h.values.get('hollowCryptStandalone'),snapshot=run('serializeCombatSave(d)');
for(const bad of [
 {...bow,base:2},{...bow,cls:'Mage'},{...bow,weaponFamily:'grimoire'},
 {...bow,weaponFamily:'__proto__'},{...bow,weaponFamilyVersion:2},
 {...bow,weaponFamilyVersion:undefined},{...bow,weaponFamily:undefined},
 {...bow,weaponFamily:undefined,weaponFamilyVersion:undefined},
 {...bow,named:'marrowfang'}, {...bow,slot:'Helmet'}
]){
 run('globalThis.bad='+JSON.stringify(bad)+';globalThis.badSave=JSON.parse(serializeCombatSave(d));badSave.inventory=[bad];delete badSave.equipment.Rogue.Weapon;');
 eq(run('importSaveText(JSON.stringify(badSave))'),false,'Malformed or future identity rejected');
 eq(h.values.get('hollowCryptStandalone'),saved,'Failed import preserves stored bytes');
 eq(run('serializeCombatSave(d)'),snapshot,'Failed import preserves live equipment');
}
const legacyNamed=item('Rogue',0,'named-old',{named:'marrowfang',rarity:2});
// Named definitions are authoritative, not affected by random roll outcomes.
const loot=run("(()=>{d.cls='Rogue';const items=Array.from({length:2000},()=>rollItem(5,0,false));const rogue=items.filter(it=>it.cls==='Rogue'&&it.slot==='Weapon');const mage=items.filter(it=>it.cls==='Mage'&&it.slot==='Weapon');const named=Object.values(NAMED_GEAR).map(def=>rollNamedItem(def,5));for(const it of items.concat(named)){validateWeaponIdentity(it);validateExpandedItem(it);}return {rogue:[...new Set(rogue.map(weaponFamily))].sort(),mage:[...new Set(mage.map(weaponFamily))].sort(),bows:rogue.filter(it=>weaponFamily(it)==='bow').length,named:named.map(it=>[it.named,it.base,weaponFamily(it),Object.hasOwn(it,'weaponFamily')])};})()");
eq(loot.rogue,['bow','dagger','short-sword'],'All three new Rogue loot outcomes');
eq(loot.mage,['staff','wand'],'Mage unchanged; Grimoire not introduced');
ok(loot.bows>0,'Actual loot generation produces Bow');
ok(loot.named.every(q=>q[3]===false),'Named roll clears incidental family fields');
eq(loot.named.find(q=>q[0]==='marrowfang').slice(1,3),[0,'dagger'],'Named Rogue dagger preserved');
// Full actual auto-attack loop: a distant target takes no damage at release,
// then receives one physical impact with the usual Momentum award.
run('d.cls="Rogue";d.equipment.Rogue.Weapon='+JSON.stringify(bow)+';start(false);combatResource=0;at=0;en=[{n:"Rat",x:p.x+100,y:p.y,r:10,hp:10000,max:10000,baseHP:10000,color:"#999",dmg:0,speed:0,stun:100,hit:100,windup:0,active:true,kind:"lunge"}];');
run('loop(1016)');
eq(run('shots.length'),1,'Real auto attack launches one arrow');
eq(run('shots[0].kind'),'bow','Physical projectile distinct from Mage shots');
eq(run('en[0].hp'),10000,'No immediate melee damage');
ok(run('combatResource<1'),'No Momentum on release');
eq(run('artMotion.attack.facing'),0,'Release locks facing');
eq(run('shots[0].dx'),1,'Fixed horizontal trajectory');
eq(run('shots[0].dy'),0,'No homing');
const beforePause=run('JSON.stringify(shots)');run('paused=true;loop(1100);paused=false;');
eq(run('JSON.stringify(shots)'),beforePause,'Pause does not move arrows');
for(let i=2;i<=19;i++)run('loop('+(1000+i*16)+')');
ok(run('en[0].hp<10000'),'Real projectile lands after travel');
eq(run('shots.length'),0,'Arrow consumed at impact');
eq(run('en[0].x'),280,'No melee knockback');
ok(run('combatResource>=4&&combatResource<5'),'One Momentum award plus passive regeneration');
eq(run('dealt'),run('10000-en[0].hp'),'One damage application');
// Direct controlled scenarios use real collision/strike code, with a simple
// synthetic room to isolate terrain, range and target behavior.
const target='({n:"Rat",x:200,y:200,r:10,hp:10000,max:10000,baseHP:10000,color:"#999",dmg:0,speed:0,stun:0,hit:100,windup:0,active:true,kind:"lunge"})';
function setup(){
 run('dungeon=true;floor=[{x:0,y:0,w:360,h:520}];floorGate={state:"open",arena:{obstacles:[]},rect:{x:145,y:170,w:10,h:60},boss:null};props=[];p.x=100;p.y=200;en=['+target+'];shots=[];combatResource=0;fx=[];');
}
setup();
eq(run('launchBowShot(en[0],12)'),true,'Clear line permits arrow');
run('en[0].y=260;tickBowShot(shots[0],.4)');
eq(run('en[0].hp'),10000,'Moving off heading evades arrow');eq(run('shots[0].t'),0,'Miss expires');eq(run('combatResource'),0,'Miss grants no resource');
setup();run('launchBowShot(en[0],12);en[0].hp=0;tickBowShot(shots[0],.4)');
eq(run('combatResource'),0,'Dead target grants no resource');
setup();run('floorGate.state="sealed";');
eq(run('launchBowShot(en[0],12)'),false,'Closed gate blocks launch');eq(run('bowTarget(stats().range)===undefined'),true,'Gate blocks acquisition');
setup();run('launchBowShot(en[0],12);floorGate.state="sealed";tickBowShot(shots[0],.4);');
eq(run('en[0].hp'),10000,'Newly closed gate intercepts flying arrow');eq(run('shots[0].t'),0,'Gate consumes arrow');eq(run('combatResource'),0,'Gate grants no resource');
setup();run('launchBowShot(en[0],12);floorGate.arena.obstacles.push({x:145,y:170,w:10,h:60});tickBowShot(shots[0],.4);');
eq(run('en[0].hp'),10000,'Solid obstacle blocks travel');eq(run('combatResource'),0,'Obstacle grants no resource');
setup();run('floorGate.state="sealed";floorGate.rect={x:300,y:300,w:10,h:10};en[0].n="King";floorGate.boss=en[0];');
eq(run('bowTarget(stats().range)===undefined'),true,'Sealed boss never acquired');
eq(run('launchBowShot(en[0],12)'),false,'Sealed boss never launched at');
setup();run('launchBowShot(en[0],12);en[0].n="King";floorGate.boss=en[0];floorGate.state="sealed";floorGate.rect={x:300,y:300,w:10,h:10};tickBowShot(shots[0],.4);');
eq(run('en[0].hp'),10000,'Sealed boss cannot be hit after release');eq(run('combatResource'),0,'Sealed boss grants no resource');
setup();run('en[0].x=270;');
eq(run('launchBowShot(en[0],12)'),false,'Out-of-range target rejected');
setup();run('en[0].active=false;');
eq(run('launchBowShot(en[0],12)'),false,'Inactive target rejected');
setup();run('launchBowShot(en[0],12);en.unshift({...en[0],x:155});tickBowShot(shots[0],.3);');
ok(run('en[0].hp<10000'),'First valid intervening enemy absorbs arrow');eq(run('en[1].hp'),10000,'No piercing');eq(run('combatResource'),4,'One impact awards Momentum');
const hitHp=run('en[0].hp');run('tickBowShot(shots[0],.3);');eq(run('en[0].hp'),hitHp,'Consumed arrow cannot damage twice');eq(run('combatResource'),4,'Consumed arrow cannot grant more Momentum');
setup();run('en=[];props=[{x:145,y:200,r:10,hp:2,kind:"crate",g:0}];launchBowShot(props[0],12);tickBowShot(shots[0],.2);');
eq(run('props[0].hp'),1,'Physical arrow damages breakable prop');eq(run('combatResource'),0,'Prop grants no Momentum');
setup();run('launchBowShot(en[0],12);d.equipment.Rogue.Weapon='+JSON.stringify(item('Rogue',0,'old-dagger'))+';tickBowShot(shots[0],.4);');
eq(run('shots[0].t'),0,'Invalidated weapon cancels in-flight arrow');eq(run('en[0].hp'),10000,'No damage attributed to another family');
console.log({suite:'rogue-bow-candidate',checks,lootBowCount:loot.bows});
