import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {PDFDocument} from 'pdf-lib';
async function enterWalk(page){await expect(page.locator('main h1')).toBeVisible();if(await page.locator('#project-query').isVisible()){await page.getByRole('button',{name:'Open project',exact:true}).first().click();await page.getByRole('button',{name:'Open walk',exact:true}).first().click();}await expect(page.locator('.section-tabs')).toBeVisible();}
async function openSample(page){await page.goto('./');await enterWalk(page);}
test('offline session checks do not attempt a remote request',async({page})=>{
 await openSample(page);
 const result=await page.evaluate(async()=>{const cloud=await import('./cloud.js');let calls=0;Object.defineProperty(navigator,'onLine',{configurable:true,value:false});window.fetch=async()=>{calls++;throw Error('Unexpected offline request');};return {session:await cloud.cloudSession(),calls};});
 expect(result).toEqual({session:null,calls:0});await expect(page.locator('.section-tabs')).toBeVisible();
});
const selectTab=async(page,name)=>{await enterWalk(page);return page.locator('.section-tabs').getByRole('button',{name:name==='Media'?/^Media/:name,exact:true}).click();};
async function delayCapturePermission(page){
 await page.evaluate(()=>{
  window.captureTracks=[{readyState:'live',stop(){this.readyState='ended';}}];window.recorderStarts=0;
  // Provide the complete media surface so this permission fixture does not
  // depend on the host browser exposing real capture devices.
  Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:()=>new Promise(resolve=>{window.resolveCapturePermission=()=>resolve({getTracks:()=>window.captureTracks});})}});
  Object.defineProperty(window,'MediaRecorder',{configurable:true,value:class{static isTypeSupported(){return true;}constructor(){window.recorderStarts++;throw Error('A cancelled capture tried to start recording');}}});
 });
}
for(const kind of ['photo','video'])test(`closing ${kind} while permission is pending releases late tracks without changing another dialog`,async({page})=>{
 await openSample(page);await delayCapturePermission(page);
 await page.getByRole('button',{name:kind==='photo'?'Photo':'Video',exact:true}).click();
 await page.getByRole('button',{name:kind==='photo'?'Open camera':'Start recording',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>!!window.resolveCapturePermission)).toBeTruthy();
 await page.getByRole('dialog').getByRole('button',{name:'Close',exact:true}).click();
 await page.getByRole('button',{name:'Edit',exact:true}).click();
 await page.evaluate(()=>window.resolveCapturePermission());
 await expect.poll(()=>page.evaluate(()=>window.captureTracks.every(t=>t.readyState==='ended'))).toBeTruthy();
 expect(await page.evaluate(()=>window.recorderStarts)).toBe(0);
 await expect(page.getByRole('dialog',{name:'Edit site walk',exact:true})).toBeVisible();
 await page.getByRole('dialog').getByRole('button',{name:'Cancel',exact:true}).click();
 await expect(page.locator('.capture-actions [data-action=audio]')).toHaveText('Audio');
});
test('stopping audio during its permission request cancels without a recorder or saved media',async({page})=>{
 await openSample(page);await delayCapturePermission(page);
 await page.getByRole('button',{name:'Audio',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>!!window.resolveCapturePermission)).toBeTruthy();
 await page.locator('.capture-actions [data-action=audio]').click();
 await page.evaluate(()=>window.resolveCapturePermission());
 await expect.poll(()=>page.evaluate(()=>window.captureTracks.every(t=>t.readyState==='ended'))).toBeTruthy();
 expect(await page.evaluate(()=>window.recorderStarts)).toBe(0);
 await expect(page.locator('.capture-actions [data-action=audio]')).toHaveText('Audio');
 await selectTab(page,'Media');await expect(page.locator('.media-card')).toHaveCount(0);
});
test('denied camera and microphone permissions leave capture retry and upload available',async({page})=>{
 await openSample(page);await delayCapturePermission(page);
 await page.evaluate(()=>{Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>{throw new DOMException('Permission denied','NotAllowedError');}}});});
 await page.getByRole('button',{name:'Audio',exact:true}).click();await expect(page.locator('#toast')).toContainText('permission was denied');await expect(page.locator('.capture-actions [data-action=audio]')).toHaveText('Audio');
 await page.getByRole('button',{name:'Photo',exact:true}).click();await page.getByRole('button',{name:'Open camera',exact:true}).click();await expect(page.locator('#camera-status')).toContainText('Camera permission was denied');await expect(page.getByRole('button',{name:'Open camera',exact:true})).toBeEnabled();
 const picker=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Upload photo',exact:true}).click();await(await picker).setFiles('tests/fixtures/site-photo.png');await expect(page.locator('.media-card')).toHaveCount(1);
 await page.getByRole('button',{name:'Video',exact:true}).click();await page.getByRole('button',{name:'Start recording',exact:true}).click();await expect(page.getByRole('button',{name:'Start recording',exact:true})).toBeEnabled();await expect(page.getByRole('button',{name:'Upload existing video',exact:true})).toBeEnabled();await page.keyboard.press('Escape');
});
test('backgrounding while microphone permission is pending cancels late capture',async({page})=>{
 await openSample(page);await delayCapturePermission(page);await page.getByRole('button',{name:'Audio',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>!!window.resolveCapturePermission)).toBeTruthy();
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));window.resolveCapturePermission();});
 await expect.poll(()=>page.evaluate(()=>window.captureTracks.every(t=>t.readyState==='ended'))).toBeTruthy();expect(await page.evaluate(()=>window.recorderStarts)).toBe(0);await expect(page.locator('.capture-actions [data-action=audio]')).toHaveText('Audio');
});
test('recording recovery after a failed metadata save does not duplicate saved media',async({page,browserName})=>{
 test.skip(browserName==='webkit','Synthetic microphone devices are configured for Chromium; physical Safari capture remains a device gate.');
 await openSample(page);await page.getByRole('button',{name:'Audio',exact:true}).click();await expect(page.getByRole('button',{name:'Stop recording',exact:true})).toBeVisible();
 await expect.poll(()=>page.evaluate(async()=>{const {incompleteCaptures}=await import('./capture.js');return (await incompleteCaptures()).some(c=>c.chunks>0);})).toBeTruthy();
 await page.evaluate(()=>{const original=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(value,key){if(this.name==='data'&&key==='state'){IDBObjectStore.prototype.put=original;throw new DOMException('Synthetic metadata storage failure','QuotaExceededError');}return original.call(this,value,key);};});
 await page.getByRole('button',{name:'Stop recording',exact:true}).click();await expect(page.locator('.capture-actions [data-action=audio]')).toHaveText('Audio');await expect(page.getByRole('button',{name:'Retry save',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Retry save',exact:true}).click();await expect(page.locator('#save-label')).toHaveText('Saved on this device');
 await page.evaluate(async()=>{const app=await import('./app.js');await app.action('recover');});await page.locator('[data-recover]').click();await expect(page.getByRole('dialog')).not.toBeVisible();
 await selectTab(page,'Media');await expect(page.locator('.media-card')).toHaveCount(1);await expect.poll(()=>page.locator('audio').evaluate(a=>a.readyState)).toBeGreaterThan(0);
 expect(await page.evaluate(async()=>{const {incompleteCaptures}=await import('./capture.js');return (await incompleteCaptures()).length;})).toBe(0);
});
test('closing a photo while its save is pending keeps the photo without closing a later dialog',async({page,browserName})=>{
 test.skip(browserName!=='chromium','Synthetic camera capture is configured for Chromium.');
 await openSample(page);await page.getByRole('button',{name:'Photo',exact:true}).click();await page.getByRole('button',{name:'Open camera',exact:true}).click();await expect.poll(()=>page.locator('#camera-preview').evaluate(v=>v.videoWidth)).toBeGreaterThan(0);
 await page.evaluate(()=>{const original=Blob.prototype.arrayBuffer;Blob.prototype.arrayBuffer=function(){if(this.type==='image/jpeg'){Blob.prototype.arrayBuffer=original;return new Promise((resolve,reject)=>{window.releasePhotoSave=()=>original.call(this).then(resolve,reject);});}return original.call(this);};});
 await page.getByRole('button',{name:'Take photo',exact:true}).click();await expect.poll(()=>page.evaluate(()=>!!window.releasePhotoSave)).toBeTruthy();await page.getByRole('dialog').getByRole('button',{name:'Close',exact:true}).click();await page.getByRole('button',{name:'Edit',exact:true}).click();await page.evaluate(()=>window.releasePhotoSave());
 await expect.poll(()=>page.evaluate(async()=>{const {get}=await import('./storage.js');const state=await get('data','state');return state.projects.flatMap(p=>p.walks.flatMap(w=>w.media)).length;})).toBe(1);
 await expect(page.getByRole('dialog',{name:'Edit site walk',exact:true})).toBeVisible();await page.getByRole('dialog').getByRole('button',{name:'Cancel',exact:true}).click();await selectTab(page,'Media');await expect(page.locator('.media-card')).toHaveCount(1);await expect.poll(()=>page.locator('.media-card img').evaluate(i=>i.naturalWidth)).toBeGreaterThan(0);
});
async function draw(page,selector){const el=page.locator(selector);await el.scrollIntoViewIfNeeded();const r=await el.boundingBox();await page.mouse.move(r.x+r.width*.2,r.y+r.height*.2);await page.mouse.down();await page.mouse.move(r.x+r.width*.5,r.y+r.height*.3,{steps:10});await page.mouse.up();}
test('complete field record, PDF sheets, backup, restore and offline persistence',async({page,context})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await openSample(page);await expect(page.getByRole('heading',{name:'Initial site walkthrough',exact:true})).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();
 await page.getByRole('button',{name:'Add note',exact:true}).click();await page.getByLabel('Note title',{exact:true}).fill('Coordination notes');await page.getByLabel('Typed field notes',{exact:true}).fill('Check conduit clearance before close-up.');await draw(page,'#note-canvas');
 await selectTab(page,'Drawings');
 const chooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Upload drawing',exact:true}).click();await(await chooser).setFiles('tests/fixtures/two-sheets.pdf');
 await expect(page.locator('#pdf-page option')).toHaveCount(2);await expect(page.locator('#sheet-status')).toContainText('Sheet 1');await draw(page,'#ink-canvas');await expect(page.locator('#sheet-status')).toContainText('1 strokes');await page.getByRole('combobox',{name:'Page',exact:true}).selectOption('2');await expect(page.locator('#sheet-status')).toContainText('Sheet 2 · 0 strokes');await page.getByRole('button',{name:'Rectangle',exact:true}).click();await draw(page,'#ink-canvas');
 await page.getByRole('button',{name:'Pin observation',exact:true}).click();await page.locator('#ink-canvas').click({position:{x:80,y:70}});await page.getByLabel('Title',{exact:true}).fill('Resolve duct conflict');await page.getByLabel('Location',{exact:true}).fill('Level 1 corridor');await page.getByRole('button',{name:'Save observation',exact:true}).click();await expect(page.getByRole('button',{name:'Observation: Resolve duct conflict'})).toBeVisible();
 await selectTab(page,'Findings');await expect(page.getByRole('heading',{name:'Resolve duct conflict'})).toBeVisible();await page.getByLabel('Status for Resolve duct conflict').selectOption('in-progress');
 await selectTab(page,'Checklist');await page.getByRole('button',{name:'Add checklist',exact:true}).click();await page.getByRole('button',{name:'Add to walk',exact:true}).click();await page.locator('[data-check-status]').first().selectOption('pass');
 await selectTab(page,'Media');const photoChooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Upload media',exact:true}).click();await(await photoChooser).setFiles('tests/fixtures/site-photo.png');await expect(page.locator('.media-card')).toHaveCount(1);await page.getByLabel('Caption for site-photo.png').fill('Corridor before close-up');await page.getByLabel('Caption for site-photo.png').blur();
 await selectTab(page,'Report');const reportDownload=page.waitForEvent('download');await page.getByRole('button',{name:'Download PDF',exact:true}).click();const report=await reportDownload;await report.saveAs(test.info().outputPath("walk-report.pdf"));const pdf=await PDFDocument.load(await readFile(await report.path()));expect(pdf.getPageCount()).toBeGreaterThan(1);
 const backupDownload=page.waitForEvent('download');await page.getByRole('button',{name:'Export',exact:true}).click();const backup=await backupDownload;const backupPath=await backup.path(),data=JSON.parse(await readFile(backupPath,'utf8'));expect(data.files).toBeTruthy();expect(data.state.projects[0].walks[0].issues[0].title).toBe('Resolve duct conflict');
 await page.reload();await selectTab(page,'Notebook');await expect(page.getByLabel('Typed field notes',{exact:true})).toHaveValue('Check conduit clearance before close-up.');
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;});const sessionReady=page.waitForResponse(response=>new URL(response.url()).pathname.endsWith('/api/session'));await page.reload();await sessionReady;await context.setOffline(true);await page.reload();await enterWalk(page);await expect(page.getByRole('heading',{name:'Initial site walkthrough',exact:true})).toBeVisible();await selectTab(page,'Drawings');await expect(page.locator('#pdf-page option')).toHaveCount(2);await context.setOffline(false);
 if(await page.getByRole('button',{name:'Menu',exact:true}).isVisible())await page.getByRole('button',{name:'Menu',exact:true}).click();await page.getByRole('button',{name:'Help & device storage',exact:true}).click();const restoreChooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Restore backup',exact:true}).click();await(await restoreChooser).setFiles(backupPath);await expect(page.locator('.project-switch')).toContainText('(restored)');await expect(page.locator('#sheet-status')).toContainText('Sheet');await selectTab(page,'Findings');await expect(page.getByRole('heading',{name:'Resolve duct conflict'})).toBeVisible();
 expect(errors).toEqual([]);await selectTab(page,'Overview');await page.screenshot({path:test.info().outputPath("overview.png"),fullPage:true});
});
test('live photo, audio and video capture using synthetic devices',async({page,browserName})=>{
 test.skip(browserName!=='chromium','Synthetic camera/microphone capture uses Chromium test devices; physical iOS remains required.');await openSample(page);await page.getByRole('button',{name:'Photo',exact:true}).click();await page.getByRole('button',{name:'Open camera',exact:true}).click();await expect.poll(()=>page.locator('#camera-preview').evaluate(v=>v.videoWidth)).toBeGreaterThan(0);await page.getByRole('button',{name:'Take photo',exact:true}).click();await expect(page.locator('.media-card')).toHaveCount(1);
 await page.locator('.capture-bar').getByRole('button',{name:'Audio',exact:true}).click();await expect(page.locator('#record-strip')).toBeVisible();await expect.poll(()=>page.locator('#record-time').innerText()).toMatch(/00:0[2-9]/);await page.getByRole('button',{name:'Pause / resume',exact:true}).click();await page.getByRole('button',{name:'Pause / resume',exact:true}).click();await page.getByRole('button',{name:'Stop recording',exact:true}).click();await expect(page.locator('.media-card')).toHaveCount(2);await expect.poll(()=>page.locator('audio').evaluate(a=>a.readyState)).toBeGreaterThan(0);
 await page.getByRole('button',{name:'Video',exact:true}).click();await page.getByRole('button',{name:'Start recording',exact:true}).click();await expect.poll(()=>page.locator('#record-time').innerText()).toMatch(/00:0[2-9]/);await page.getByRole('button',{name:'Stop & save',exact:true}).click();await expect(page.locator('.media-card')).toHaveCount(3);await expect.poll(()=>page.locator('.media-card video').evaluate(v=>v.readyState)).toBeGreaterThan(0);
});

test('interrupted recordings retain chunks and recover after reload',async({page,browserName})=>{
 test.skip(browserName!=='chromium','Uses synthetic microphone');await openSample(page);await page.locator('.capture-bar').getByRole('button',{name:'Audio',exact:true}).click();
 await expect.poll(()=>page.evaluate(async()=>{const {incompleteCaptures}=await import('./capture.js');return (await incompleteCaptures())[0]?.chunks||0;})).toBeGreaterThan(0);
 await page.reload();await expect(page.locator('.page-heading')).toBeVisible();
 await page.evaluate(async()=>{const app=await import('./app.js');await app.action('recover');});
 await page.locator('[data-recover]').click();await expect(page.getByRole('dialog')).not.toBeVisible();await selectTab(page,'Media');await expect(page.locator('.media-card')).toHaveCount(1);await expect.poll(()=>page.locator('audio').evaluate(a=>a.readyState)).toBeGreaterThan(0);
 await expect.poll(()=>page.evaluate(async()=>{const {incompleteCaptures}=await import('./capture.js');return (await incompleteCaptures()).length;})).toBe(0);
});
test('private remote backup restores originals and detects another device conflict',async({page,context})=>{
 await openSample(page);const email=`qa-${crypto.randomUUID()}@example.invalid`,password='Acceptance-only-password-2026';
 await page.evaluate(async({email,password,invite})=>{const cloud=await import('./cloud.js');await cloud.signUp('Acceptance',email,password,invite);const app=await import('./app.js');await app.action('new-note');}, {email,password,invite:process.env.FIELDWALK_TEST_INVITE||'fieldwalk-test-invitation'});
 await page.getByLabel('Typed field notes',{exact:true}).fill('Private backup round trip');await page.getByLabel('Typed field notes',{exact:true}).blur();
 await selectTab(page,'Media');const chooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Upload media',exact:true}).click();await(await chooser).setFiles('tests/fixtures/site-photo.png');await expect(page.locator('.media-card')).toHaveCount(1);
 const first=await page.evaluate(async()=>{const c=await import('./cloud.js'),s=await import('./storage.js');return c.backupNow(await s.get('data','state'));});expect(first.revision).toBe(1);
 const second=await context.browser().newContext({baseURL:new URL('./',page.url()).href});const other=await second.newPage();await other.goto('./');
 await other.evaluate(async({email,password})=>{const c=await import('./cloud.js'),app=await import('./app.js');await c.signIn(email,password);await c.restoreCloud(app.restoreBackup);await app.navigate('notes');},{email,password});
 await expect(other.getByLabel('Typed field notes',{exact:true})).toHaveValue('Private backup round trip');
 await other.evaluate(async()=>{const c=await import('./cloud.js'),s=await import('./storage.js');await c.backupNow(await s.get('data','state'));});
 const conflict=await page.evaluate(async()=>{try{const c=await import('./cloud.js'),s=await import('./storage.js');await c.backupNow(await s.get('data','state'));return 0;}catch(e){return e.status;}});expect(conflict).toBe(409);
 await other.evaluate(async password=>{const c=await import('./cloud.js');await c.deleteAccount(password);},password);await second.close();
});
