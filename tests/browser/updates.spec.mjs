import {test, expect} from '@playwright/test';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname, resolve} from 'node:path';
import AxeBuilder from '@axe-core/playwright';
// Serve two real app generations through an isolated server. No fake lifecycle
// events: install, waiting, activation, fetch and offline recovery use the browser.
let server, origin, generation, failInstall, legacy;
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json','.wasm':'application/wasm','.woff2':'font/woff2','.png':'image/png'};
test.beforeEach(async()=>{
 generation='a';failInstall=false;legacy=false;
 server=createServer(async(req,res)=>{
  const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/Sitewalk\//,'')||'index.html';
  res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type',types[extname(path)]||'application/octet-stream');
  try{
   if(path.startsWith('api/')){res.writeHead(401,{'Content-Type':'application/json'});res.end('{}');return;}
   if(path==='update-probe.mjs'){if(failInstall){res.writeHead(503);res.end();return;}res.end(`export default '${generation}';`);return;}
   if(legacy&&generation==='a'&&path==='index.html'){res.end('<!doctype html><html><body><label>Unfinished legacy draft<textarea></textarea></label><script type="module">navigator.serviceWorker.register("./sw.js")</script></body></html>');return;}
   if(path==='sw.js'){
    let source;
    if(legacy&&generation==='a')source=`const CACHE='fieldwalk-update-a';const ASSETS=['./','./index.html','./update-probe.mjs'];self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('fetch',e=>e.respondWith(caches.match(e.request).then(c=>c||fetch(e.request))));`;
    else source=(await readFile('dist/sw.js','utf8')).replace(/const CACHE='[^']+';/,`const CACHE='fieldwalk-update-${generation}';`).replace('const ASSETS=[','const ASSETS=["./update-probe.mjs",');
    res.end(source);return;
   }
   const file=resolve('dist',path);if(!file.startsWith(resolve('dist')+'/'))throw Error('Path');
   res.end(await readFile(file));
  }catch{res.writeHead(404);res.end();}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));origin=`http://127.0.0.1:${server.address().port}/Sitewalk/`;
});
test.afterEach(async()=>{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));});
async function ready(page){await page.goto(origin);await page.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}));});}
async function next(page){generation='b';await page.evaluate(async()=>{await(await navigator.serviceWorker.getRegistration()).update();});await expect.poll(()=>page.evaluate(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting)).toBe(true);await expect(page.locator('[data-update]')).toBeVisible();}
async function note(page){await page.getByRole('button',{name:'Open project',exact:true}).click();await page.getByRole('button',{name:'Open walk',exact:true}).click();await page.getByRole('button',{name:'Add note',exact:true}).click();await page.getByLabel('Typed field notes',{exact:true}).fill('Keep this inspection record.');await expect(page.locator('#save-label')).toHaveText('Saved on this device');}
async function update(page){await page.locator('[data-update]').click();await expect(page.locator('.app-update')).toBeHidden();await expect(page.getByLabel('Typed field notes',{exact:true})).toHaveValue('Keep this inspection record.');}
const probe=page=>page.evaluate(async()=> (await import('./update-probe.mjs')).default);
async function originals(page){return page.evaluate(async()=>{const {entries}=await import('./storage.js');return Promise.all((await entries('files')).map(async([key,blob])=>({key,type:blob.type,bytes:Array.from(new Uint8Array(await blob.arrayBuffer()))})));});}
test('updating one tab retains notes, ink and originals while another tab keeps its draft and old code',async({page,context,browserName})=>{
 await ready(page);await note(page);
 const canvas=page.locator('#note-canvas');await canvas.scrollIntoViewIfNeeded();const box=await canvas.boundingBox();await page.mouse.move(box.x+30,box.y+30);await page.mouse.down();await page.mouse.move(box.x+100,box.y+60);await page.mouse.up();await expect(page.locator('#save-label')).toHaveText('Saved on this device');
 // A real upload passes through original storage and metadata before updating.
 const picker=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Photo',exact:true}).click();await page.getByRole('button',{name:'Upload photo',exact:true}).click();await(await picker).setFiles('tests/fixtures/site-photo.png');await expect(page.locator('.media-card')).toHaveCount(1);await page.locator('.section-tabs').getByRole('button',{name:'Notebook',exact:true}).click();
 const before=await originals(page);expect(before).toHaveLength(1);
 const other=await context.newPage();await other.goto(origin);await other.getByRole('button',{name:'New project',exact:true}).click();await other.getByRole('dialog').locator('input').first().fill('Draft remains open');await other.evaluate(()=>window.documentToken='original');
 await next(page);
 expect((await page.locator('[data-update]').boundingBox()).height).toBeGreaterThanOrEqual(44);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const audit=await new AxeBuilder({page}).include('.app-update').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(audit.violations).toEqual([]);
 await page.screenshot({path:test.info().outputPath('update-notice.png'),fullPage:true});
 await update(page);
 await expect(other.getByRole('dialog').locator('input').first()).toHaveValue('Draft remains open');expect(await other.evaluate(()=>window.documentToken)).toBe('original');
 // Suspending the worker must not erase old-tab ownership.
 if(browserName==='chromium'){const cdp=await context.newCDPSession(page);await cdp.send('ServiceWorker.enable');await cdp.send('ServiceWorker.stopAllWorkers');await cdp.detach();}
 expect(await probe(other)).toBe('a');expect(await probe(page)).toBe('b');expect(await other.evaluate(async()=> (await import('./update-probe.mjs?fresh=1')).default)).toBe('a');expect(await originals(page)).toEqual(before);
 const strokes=await page.evaluate(async()=>{const {get}=await import('./storage.js');return (await get('data','state')).projects[0].walks[0].notes[0].strokes;});expect(strokes).toHaveLength(1);
 await context.setOffline(true);await page.reload();await expect(page.getByRole('heading',{name:'Projects',exact:true})).toBeVisible();expect(await originals(page)).toEqual(before);await context.setOffline(false);
});
test('failed saves block updating until retry preserves the edited note',async({page})=>{
 await ready(page);await note(page);await next(page);
 await page.evaluate(()=>{const put=IDBObjectStore.prototype.put;window.failSave=true;IDBObjectStore.prototype.put=function(value,key){if(window.failSave&&this.name==='data'&&key==='state')throw new DOMException('Test quota','QuotaExceededError');return put.call(this,value,key);};});
 await page.getByLabel('Typed field notes',{exact:true}).fill('Unsaved inspection details');await expect(page.getByRole('button',{name:'Retry save',exact:true})).toBeVisible();await page.locator('[data-update]').click();await expect(page.locator('.app-update')).toContainText('unsaved work');await expect(page.getByLabel('Typed field notes',{exact:true})).toHaveValue('Unsaved inspection details');
 await page.evaluate(()=>window.failSave=false);await page.getByRole('button',{name:'Retry save',exact:true}).click();await expect(page.locator('#save-label')).toHaveText('Saved on this device');await page.locator('[data-update]').click();await expect(page.locator('.app-update')).toBeHidden();await expect(page.getByLabel('Typed field notes',{exact:true})).toHaveValue('Unsaved inspection details');
});
test('an original still being imported blocks updating until its record is saved',async({page})=>{
 await ready(page);await note(page);await next(page);await page.locator('[data-later]').click();
 await page.evaluate(()=>{const read=Blob.prototype.arrayBuffer;Blob.prototype.arrayBuffer=function(){if(this.type==='image/png'){Blob.prototype.arrayBuffer=read;return new Promise((resolve,reject)=>{window.finishImport=()=>read.call(this).then(resolve,reject);});}return read.call(this);};});
 const picker=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Photo',exact:true}).click();await page.getByRole('button',{name:'Upload photo',exact:true}).click();await(await picker).setFiles('tests/fixtures/site-photo.png');await expect.poll(()=>page.evaluate(()=>!!window.finishImport)).toBe(true);
 // Bring back the offered update without touching the active import.
 await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await page.locator('[data-update]').click();await expect(page.locator('.app-update')).toContainText('still saving or loading');await page.evaluate(()=>window.finishImport());await expect(page.locator('.media-card')).toHaveCount(1);const before=await originals(page);await page.locator('[data-update]').click();await expect(page.locator('.app-update')).toBeHidden();await expect(page.locator('.media-card')).toHaveCount(1);expect(await originals(page)).toEqual(before);
});
test('legacy tabs can keep unfinished work while a separate page loads the new app',async({page,context})=>{
 legacy=true;await ready(page);await page.getByRole('textbox').fill('Legacy draft must survive');
 generation='b';const newer=await context.newPage();await newer.goto(origin+'update.html');await expect(newer.getByRole('button',{name:'Load latest SiteWalk here'})).toBeEnabled();await newer.getByRole('button',{name:'Load latest SiteWalk here'}).click();await expect(newer.getByRole('heading',{name:'Projects',exact:true})).toBeVisible();await expect(page.getByRole('textbox')).toHaveValue('Legacy draft must survive');expect(await probe(page)).toBe('a');expect(await probe(newer)).toBe('b');
});
test('a failed update install leaves saved work usable offline and can be retried',async({page,context})=>{
 await ready(page);await note(page);failInstall=true;generation='b';await page.evaluate(async()=>{await(await navigator.serviceWorker.getRegistration()).update();});
 await expect.poll(()=>page.evaluate(async()=>!(await navigator.serviceWorker.getRegistration()).installing)).toBe(true);expect(await page.evaluate(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting)).toBe(false);
 await context.setOffline(true);await page.reload();await expect(page.getByRole('heading',{name:'Projects',exact:true})).toBeVisible();await context.setOffline(false);failInstall=false;await page.getByRole('button',{name:'Resume walk',exact:true}).click();await page.locator('.section-tabs').getByRole('button',{name:'Notebook',exact:true}).click();await next(page);await update(page);
});
test('active recording blocks update, then the saved audio survives reloading',async({page,browserName})=>{
 test.skip(browserName!=='chromium','Synthetic microphone devices are configured for Chromium; physical capture remains a device gate.');
 await ready(page);await note(page);await page.getByRole('button',{name:'Audio',exact:true}).click();await expect(page.getByRole('button',{name:'Stop recording',exact:true})).toBeVisible();await next(page);await page.locator('[data-update]').click();await expect(page.locator('.app-update')).toContainText('Stop and save your recording');await page.locator('[data-later]').click();await expect.poll(()=>page.evaluate(async()=>{const {incompleteCaptures}=await import('./capture.js');return (await incompleteCaptures()).some(c=>c.chunks>0);})).toBe(true);await page.getByRole('button',{name:'Stop recording',exact:true}).click();await expect(page.locator('.capture-actions [data-action=audio]')).toHaveText('Audio');await page.locator('.section-tabs').getByRole('button',{name:/^Media/}).click();await expect(page.locator('audio')).toBeVisible();await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await page.locator('[data-update]').click();await expect(page.locator('.app-update')).toBeHidden();await expect.poll(()=>page.locator('audio').evaluate(a=>a.readyState)).toBeGreaterThan(0);
});
