'use strict';
// Builds a one-file, offline QA derivative of the unmodified game sources.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.resolve(root,'dist/warrior-qa');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
function replaceOnce(s,old,next){assert.ok(s.includes(old)&&s.indexOf(old)===s.lastIndexOf(old),'Expected unique build anchor: '+old.slice(0,100));return s.replace(old,next);}
const version='0.6.6-art.3-warrior-qa.1',sourceVersion='0.6.6-art.3-dev.9';
assert.equal(JSON.parse(read('version.json')).version,sourceVersion,'Pin approved source version');
const manifest=require('../art-renderer.js').manifest;
const images={};for(const a of Object.values(manifest.assets)){
 assert.match(a.src,/^assets\/art-foundation\/warrior-[a-z-]+\.(webp|png)$/);
 const data=fs.readFileSync(path.join(root,a.src));
 images[a.src]='data:image/'+(a.src.endsWith('.webp')?'webp':'png')+';base64,'+data.toString('base64');
}
assert.equal(Object.keys(images).length,12);
let renderer=read('art-renderer.js');
renderer=replaceOnce(renderer,"  function resolveSource(base, relative) {\n    return base ? base.replace(/\\/?$/, '/') + relative : relative;\n  }","  function resolveSource(base, relative) {\n    if (!Object.hasOwn(root.HollowCryptQASources,relative)) throw Error('Missing bundled QA asset');\n    return root.HollowCryptQASources[relative];\n  }");
const inline=code=>'<script>'+code.replace(/<\/script/gi,'<\\/script')+'</script>';
let html=read('index.html').replaceAll(sourceVersion,version);
html=replaceOnce(html,'<link rel="manifest" href="manifest.webmanifest">','');
html=replaceOnce(html,'ART FOUNDATION · v'+version,'ISOLATED WARRIOR QA · v'+version);
html=replaceOnce(html,'<script src="./art-animation-manifest.js"></script>',inline(read('art-animation-manifest.js')));
html=replaceOnce(html,'<script src="./art-renderer.js"></script>',inline('globalThis.HollowCryptQASources=Object.freeze('+JSON.stringify(images)+');')+inline(renderer));
html=replaceOnce(html,'<div id="overlay">','<pre id="qaMetrics" hidden></pre><div id="overlay">');
html=replaceOnce(html,'<button id="retreat">Return to camp</button>','<button id="retreat">Return to camp</button><button id="qaLeave">Leave test (QA)</button><button id="qaPauseMetrics">Show QA diagnostics</button>');
const css='#overlay{z-index:10}#qaPanel{border:1px solid #76654e;border-radius:12px;padding:12px;margin:0 0 16px;background:#242932}#qaPanel h2{font-size:21px;color:#edd19c}.qaRow{display:flex;gap:8px}.qaRow button{flex:1;min-width:0;padding:10px;min-height:44px}.qaRow button[aria-pressed=true]{background:#76562d;border-color:#e5c28b}.qaCheck{display:block;padding:8px 0}.qaCheck input{margin-right:8px}#qaInspector{margin:8px 0;border-top:1px solid #514a40;padding-top:10px}#qaInspectorCanvas{width:280px;max-width:100%;height:auto;margin:auto;border-radius:6px}#qaInspectorLabel,#qaError{font-size:12px;overflow-wrap:anywhere}#qaMetrics{position:absolute;top:38%;right:8px;margin:0;background:#11151ddd;color:#f0d5a4;font:11px/1.35 ui-monospace,monospace;padding:6px;max-width:92%;white-space:pre-wrap;border-radius:5px;pointer-events:none;z-index:3}#qaMetrics[hidden]{display:none}';
html=replaceOnce(html,'</style>',css+'</style>');
// The last script is the original game, all preceding scripts are bundled assets.
const tail=html.lastIndexOf('<script>');assert.ok(tail>=0);
const prefix=html.slice(0,tail+8);let game=html.slice(tail+8,html.lastIndexOf('</script>'));
assert.ok(game.includes("const SAVE_KEY = 'hollowCryptStandalone';"));
game=game.replaceAll('localStorage','qaStorage');
game=replaceOnce(game,"const SAVE_KEY = 'hollowCryptStandalone';",String.raw`// QA-only storage. Never touches browser persistence, even if served on the production origin.
const SAVE_KEY = 'hollowCryptWarriorQA066Art3';
const qaStore=new Map();
const qaAllowed=new Set([SAVE_KEY,SAVE_KEY+'Backup066',SAVE_KEY+'Recovery066']);
const qaStorage=Object.freeze({
 getItem(key){if(!qaAllowed.has(key))throw Error('Outside QA namespace');return qaStore.has(key)?qaStore.get(key):null},
 setItem(key,value){if(!qaAllowed.has(key))throw Error('Outside QA namespace');qaStore.set(key,String(value))},
 removeItem(key){if(!qaAllowed.has(key))throw Error('Outside QA namespace');qaStore.delete(key)}
});`);
game=replaceOnce(game,"if(campView==='settings')wireSaveControls();preloadArt()}","if(campView==='settings')wireSaveControls();preloadArt();qaRenderCamp()}");
game=replaceOnce(game,'if(dungeon)dungeonSpawn();else spawn();last=performance.now();','if(dungeon)dungeonSpawn(qa.seed);else spawn();last=performance.now();');
game=replaceOnce(game,'draw();hud();raf=requestAnimationFrame(loop)}','qaTimedDraw(now);hud();raf=requestAnimationFrame(loop)}');
game=replaceOnce(game,"$('resume').onclick=()=>{paused=false;","$('resume').onclick=()=>{qaResetPerf();paused=false;");
const end=game.indexOf('async function checkUpdate(manual=false)');
assert.ok(end>0&&game.slice(end).includes("camp();if('serviceWorker'in navigator"));
game=game.slice(0,end)+"async function checkUpdate(manual=false){if(manual&&$('updateStatus'))$('updateStatus').textContent='Standalone QA copy. No network updates.';}\n"+read('scripts/warrior-qa-runtime.js')+'\nqaBoot();\n';
assert.ok(!game.includes('localStorage')&&!game.includes('hollowCryptStandalone')&&!game.includes('serviceWorker.register'));
new Function(game);new Function(renderer);
html=prefix+game+'</script></body></html>\n';
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'index.html'),html);
fs.copyFileSync(path.join(root,'QA-WARRIOR-PLAYTEST.md'),path.join(out,'README.md'));
fs.writeFileSync(path.join(out,'build-info.json'),JSON.stringify({version,sourceVersion,sourceCommit:'24b3920fceef38a9ed40b5e28664d076fce88d0b',assets:Object.keys(images),storage:'memory-only',bytes:Buffer.byteLength(html)},null,2)+'\n');
console.log('Standalone QA HTML',Buffer.byteLength(html),'bytes; 12 embedded atlases; no production persistence or service worker.');
