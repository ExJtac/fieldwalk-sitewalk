import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {indexedDB} from 'fake-indexeddb';
import {setTimeout as delay} from 'node:timers/promises';
const dom=new JSDOM(readFileSync('dist/index.html','utf8'),{url:'https://fieldwalk.test'});
Object.assign(globalThis,{window:dom.window,document:dom.window.document,indexedDB,FormData:dom.window.FormData});
Object.defineProperty(globalThis,'navigator',{value:{onLine:true,storage:{estimate:async()=>({usage:0,quota:1000000})}},configurable:true});
globalThis.Image=class{constructor(){this.naturalWidth=1400;this.naturalHeight=900;}async decode(){}};
globalThis.FileReader=class{async readAsDataURL(b){try{this.result=`data:${b.type};base64,${Buffer.from(await b.arrayBuffer()).toString('base64')}`;this.onload();}catch(e){this.error=e;this.onerror();}}};
const context={clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},drawImage(){},save(){},restore(){},strokeRect(){},fillText(){}};
dom.window.HTMLCanvasElement.prototype.getContext=()=>Object.create(context);
dom.window.HTMLCanvasElement.prototype.setPointerCapture=()=>{};
dom.window.HTMLCanvasElement.prototype.getBoundingClientRect=()=>({left:0,top:0,width:1000,height:700});
dom.window.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
dom.window.HTMLDialogElement.prototype.close=function(){this.open=false;};
const app=await import('../dist/app.js');
const storage=await import('../dist/storage.js');
dom.window.scrollTo=()=>{};
async function settled(){await delay(30);}
async function snapshot(){await settled();return storage.get('data','state');}
function setInput(selector,value){const el=document.querySelector(selector);el.value=value;el.dispatchEvent(new dom.window.Event('input',{bubbles:true}));}
function stroke(selector){const c=document.querySelector(selector);c.onpointerdown({isPrimary:true,button:0,pointerId:1,clientX:100,clientY:100,preventDefault(){}});c.onpointermove({pointerId:1,clientX:300,clientY:200});c.onpointerup({pointerId:1});}
await test('solo walk: notes, ink, drawings, media, backup, and isolation',async t=>{
 await t.test('creates an isolated sample workspace',async()=>{const s=await snapshot();assert.equal(s.projects.length,1);assert.equal(s.projects[0].walks[0].drawings.length,1);assert.equal(s.projects[0].walks[0].notes.length,0);});
 await t.test('persists typing and handwriting; undo persists',async()=>{await app.action('new-note');setInput('#note-title','Field verification');setInput('#note-text','Inspect conduit route\nConfirm clearance');stroke('#note-canvas');let s=await snapshot();const n=s.projects[0].walks[0].notes[0];assert.equal(n.text,'Inspect conduit route\nConfirm clearance');assert.equal(n.strokes.length,1);await app.navigate('overview');await app.navigate('notes');assert.equal(document.querySelector('#note-title').value,'Field verification');await app.action('undo');s=await snapshot();assert.equal(s.projects[0].walks[0].notes[0].strokes.length,0);stroke('#note-canvas');});
 await t.test('keeps drawing marks separate from notebook ink',async()=>{await app.navigate('drawings');stroke('#ink-canvas');const s=await snapshot(),w=s.projects[0].walks[0];assert.equal(w.drawings[0].markup[1].length,1);assert.equal(w.notes[0].strokes.length,1);await app.action('undo');const after=await snapshot();assert.equal(after.projects[0].walks[0].drawings[0].markup[1].length,0);assert.equal(after.projects[0].walks[0].notes[0].strokes.length,1);});
 await t.test('restores a binary backup without overwriting current work',async()=>{const s=await snapshot();const incoming=structuredClone(s);const w=incoming.projects[0].walks[0];w.media.push({id:'audio-1',fileId:'blob-1',name:'test.webm',type:'audio',date:new Date().toISOString(),caption:'QA recording'});const backup={format:'fieldwalk-backup',version:1,state:incoming,files:{'blob-1':'data:audio/webm;base64,AQIDBAU='}};await app.restoreBackup(new File([JSON.stringify(backup)],'backup.json'));const after=await snapshot();assert.equal(after.projects.length,2);assert.notEqual(after.projects[0].id,after.projects[1].id);assert.equal(after.projects[0].walks[0].media.length,0);const m=after.projects[1].walks[0].media[0];const b=await storage.get('files',m.fileId);assert.deepEqual([...new Uint8Array(await b.arrayBuffer())],[1,2,3,4,5]);assert.notEqual(m.fileId,'blob-1');await app.navigate('media');assert.match(document.querySelector('.media-card').textContent,/test.webm/);});
 await t.test('rejects corrupt backups atomically',async()=>{const before=await snapshot();const invalid={format:'fieldwalk-backup',version:1,state:before,files:{}};await assert.rejects(()=>app.restoreBackup(new File([JSON.stringify(invalid)],'broken.json')),/Missing or invalid backup file/);const after=await snapshot();assert.deepEqual(after,before);});
 await t.test('completes and reopens the current walk',async()=>{await app.action('finish');await document.querySelector('#modal form').onsubmit({preventDefault(){},target:document.querySelector('#modal form'),submitter:document.querySelector('#modal [type=submit]')});assert.equal((await snapshot()).projects[1].walks[0].status,'complete');await app.action('finish');assert.equal((await snapshot()).projects[1].walks[0].status,'active');await app.navigate('report');assert.match(document.querySelector('.report-sheet').textContent,/QA recording/);});
 await t.test('rejects invalid coordinates before restore',()=>{assert.throws(()=>app.validateStrokes([{color:'#ef664e',width:3,points:[[NaN,0]]}]),/Invalid handwriting/);assert.throws(()=>app.validateStrokes([{color:'javascript:bad',width:3,points:[[0,0]]}]),/Invalid handwriting/);});
});
