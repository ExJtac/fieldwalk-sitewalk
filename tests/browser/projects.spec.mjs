import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
const state=page=>page.evaluate(async()=>{const s=await import('./storage.js');return s.get('data','state');});
async function createProject(page,name='Westside Renovation'){
 await page.getByRole('button',{name:'New project',exact:true}).click();
 await page.getByLabel('Project name',{exact:true}).fill(name);await page.getByLabel('Site location',{exact:true}).fill('Austin · Building B');
 await page.getByRole('dialog').getByRole('button',{name:'Create project',exact:true}).click();await expect(page.getByRole('heading',{name,exact:true})).toBeVisible();
}
async function startWalk(page,name){await page.locator('.heading-actions').getByRole('button',{name:'Start site walk',exact:true}).click();await page.getByLabel('Walk name',{exact:true}).fill(name);await page.getByRole('dialog').getByRole('button',{name:'Start walk',exact:true}).click();await expect(page.getByRole('heading',{name,exact:true})).toBeVisible();}
async function backToProject(page){await page.locator('.breadcrumb [data-view=project]').click();}
async function navigationWorkspace(page){
 await page.goto('./');await expect(page.getByRole('heading',{name:'Projects',exact:true})).toBeVisible();
 await page.evaluate(async()=>{
  const storage=await import('./storage.js'),state=await storage.get('data','state');
  const walks=Array.from({length:25},(_,i)=>({id:crypto.randomUUID(),name:`Visit ${String(i+1).padStart(2,'0')}`,date:new Date(Date.UTC(2026,0,i+1)).toISOString(),status:i%2?'complete':'active',archived:i===24,notes:[],drawings:[],media:[],issues:[],checklists:[]}));
  const project={id:crypto.randomUUID(),name:'North Campus',location:'Austin',walks,selectedWalk:walks[0].id};
  state.projects=[project,{id:crypto.randomUUID(),name:'Archived Campus',location:'Dallas',archived:true,walks:[]}];state.selected=project.id;await storage.put('data','state',state);
 });await page.reload();await expect(page.getByRole('heading',{name:'Projects',exact:true})).toBeVisible();
}
test('clearing searches preserves status filters and keeps resume guidance in sync',async({page})=>{
 await navigationWorkspace(page);await expect(page.getByRole('region',{name:'Continue your work'})).toBeVisible();
 await page.getByRole('button',{name:'Archived',exact:true}).click();await page.getByLabel('Search projects',{exact:true}).fill('missing');await page.getByRole('button',{name:'Clear search',exact:true}).click();
 await expect(page.getByRole('button',{name:'Archived',exact:true})).toHaveAttribute('aria-pressed','true');await expect(page.locator('.project-card h2')).toHaveText('Archived Campus');await expect(page.getByLabel('Search projects',{exact:true})).toBeFocused();
 await page.getByRole('button',{name:'Active',exact:true}).click();await page.getByLabel('Search projects',{exact:true}).fill('North');await expect(page.getByRole('region',{name:'Continue your work'})).toHaveCount(0);
 await page.getByRole('button',{name:'Clear project search',exact:true}).click();await expect(page.getByRole('region',{name:'Continue your work'})).toBeVisible();
 await page.getByRole('button',{name:'Open project',exact:true}).click();await page.getByRole('button',{name:'Completed',exact:true}).click();await page.getByLabel('Search site walks',{exact:true}).fill('missing');await page.getByRole('button',{name:'Clear search',exact:true}).click();
 await expect(page.getByRole('button',{name:'Completed',exact:true})).toHaveAttribute('aria-pressed','true');await expect(page.locator('.project-walk-row')).toHaveCount(12);await expect(page.getByLabel('Search site walks',{exact:true})).toBeFocused();
 await page.getByLabel('Search site walks',{exact:true}).fill('24');await page.getByRole('button',{name:'Clear walk search',exact:true}).click();await expect(page.locator('.project-walk-row')).toHaveCount(12);
});
test('walk sorting covers all visits and stays selected when returning from a walk',async({page})=>{
 await navigationWorkspace(page);await page.getByRole('button',{name:'Open project',exact:true}).click();await expect(page.locator('.project-walk-row h3').first()).toHaveText('Visit 24');
 await page.getByLabel('Sort site walks',{exact:true}).selectOption('oldest');await expect(page.locator('.project-walk-row h3').first()).toHaveText('Visit 01');
 await page.getByRole('button',{name:'Next walks',exact:true}).click();await expect(page.locator('.project-walk-row h3').first()).toHaveText('Visit 21');
 await page.getByLabel('Sort site walks',{exact:true}).selectOption('name');await expect(page.locator('.project-walk-row h3').first()).toHaveText('Visit 01');await expect(page.locator('#workspace-result-count')).toContainText('Showing 1–20');
 await page.getByLabel('Search site walks',{exact:true}).fill('Visit 02');await page.getByRole('button',{name:'Open walk',exact:true}).click();await backToProject(page);await expect(page.getByLabel('Sort site walks',{exact:true})).toHaveValue('name');await expect(page.getByLabel('Search site walks',{exact:true})).toHaveValue('Visit 02');
 const originalViewport=page.viewportSize();
 for(const viewport of [{width:320,height:740},{width:768,height:1024},{width:1024,height:768}]){
  await page.setViewportSize(viewport);await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  const clear=page.getByRole('button',{name:'Clear walk search',exact:true});await clear.scrollIntoViewIfNeeded();const box=await clear.boundingBox();expect(box.height).toBeGreaterThanOrEqual(44);expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(viewport.width+1);
 }
 await page.setViewportSize(originalViewport);
 await page.screenshot({path:test.info().outputPath('visit-controls.png'),fullPage:true});
});
test('recent walk navigation keeps the current visit reachable without listing the entire project',async({page})=>{
 await navigationWorkspace(page);await page.getByRole('button',{name:'Continue walk',exact:true}).click();
 if(await page.getByRole('button',{name:'Menu',exact:true}).isVisible())await page.getByRole('button',{name:'Menu',exact:true}).click();
 const recent=page.getByRole('navigation',{name:'Recent site walks',exact:true});await expect(recent.locator('[data-walk]')).toHaveCount(6);await expect(recent.locator('[aria-current="page"]')).toContainText('Visit 01');await expect(recent).not.toContainText('Visit 25');
 const axe=await new AxeBuilder({page}).include('#workspace-navigation').withRules(['color-contrast']).analyze();expect(axe.violations).toEqual([]);
 const all=page.getByRole('button',{name:'All site walks (24)',exact:true});await all.scrollIntoViewIfNeeded();expect((await all.boundingBox()).height).toBeGreaterThanOrEqual(44);await all.click();await expect(page.getByRole('heading',{name:'North Campus',exact:true})).toBeVisible();await expect(page.locator('#workspace-result-count')).toContainText('24 walks');
});
test('unsaved notes survive navigation and can retry after storage pressure clears',async({page})=>{
 await page.goto('./');await createProject(page,'Recovery project');await startWalk(page,'Recovery visit');await page.getByRole('button',{name:'Add note',exact:true}).click();await expect(page.getByLabel('Typed field notes',{exact:true})).toBeVisible();
 await page.evaluate(()=>{window.failSaves=true;const original=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(value,key){if(window.failSaves&&this.name==='data'&&key==='state')throw new DOMException('Synthetic full storage','QuotaExceededError');return original.call(this,value,key);};});
 await page.getByLabel('Typed field notes',{exact:true}).fill('Keep these field details until storage is available.');await expect(page.getByRole('button',{name:'Retry save',exact:true})).toBeVisible();
 const stored=await state(page);expect(stored.projects.find(p=>p.id===stored.selected).walks[0].notes[0].text).toBe('');
 expect(await page.evaluate(()=>{const event=new Event('beforeunload',{cancelable:true});window.dispatchEvent(event);return event.defaultPrevented;})).toBe(true);
 await page.locator('.section-tabs').getByRole('button',{name:'Overview',exact:true}).click();await page.locator('.section-tabs').getByRole('button',{name:'Notebook',exact:true}).click();await expect(page.getByLabel('Typed field notes',{exact:true})).toHaveValue('Keep these field details until storage is available.');
 await page.evaluate(()=>window.failSaves=false);await page.getByRole('button',{name:'Retry save',exact:true}).click();await expect(page.locator('#save-label')).toHaveText('Saved on this device');await expect(page.getByRole('button',{name:'Retry save',exact:true})).toHaveCount(0);
 expect(await page.evaluate(()=>{const event=new Event('beforeunload',{cancelable:true});window.dispatchEvent(event);return event.defaultPrevented;})).toBe(false);
 await page.reload();await page.getByRole('button',{name:'Continue walk',exact:true}).click();await page.locator('.section-tabs').getByRole('button',{name:'Notebook',exact:true}).click();await expect(page.getByLabel('Typed field notes',{exact:true})).toHaveValue('Keep these field details until storage is available.');
});
test('project and walk screens expose accessible names, structure and contrast',async({page})=>{
 test.setTimeout(120000);
 const audit=async name=>{const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();expect.soft(result.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,reason:n.failureSummary}))})),name).toEqual([]);};
 await page.goto('./');await expect(page.getByRole('heading',{name:'Projects',exact:true})).toBeVisible();await audit('Projects');
 await page.getByRole('button',{name:'New project',exact:true}).click();await audit('New project dialog');await page.keyboard.press('Escape');
 await createProject(page,'Accessible project');await audit('Project details');await startWalk(page,'Accessible walk');await audit('Walk overview');
 await page.getByRole('button',{name:'Add note',exact:true}).click();await expect(page.getByLabel('Typed field notes',{exact:true})).toBeVisible();await audit('Notebook');
 for(const name of ['Drawings','Media','Findings','Checklist','Report']){await page.locator('.section-tabs').getByRole('button',{name:name==='Media'?/^Media/:name,exact:true}).click();await audit(name);}
 await page.getByRole('button',{name:'Finish walk',exact:true}).click();await audit('Finish review');
});
test('large workspaces page projects and visits while search and filters cover all records',async({page})=>{
 await page.goto('./');await expect(page.getByRole('heading',{name:'Projects',exact:true})).toBeVisible();
 await page.evaluate(async()=>{
  const storage=await import('./storage.js'),state=await storage.get('data','state');
  state.projects=Array.from({length:125},(_,i)=>{
   const walks=Array.from({length:i===124?65:2},(_,j)=>({id:crypto.randomUUID(),name:`Visit ${String(j+1).padStart(3,'0')}`,date:new Date(2026,0,j+1).toISOString(),status:j%2?'complete':'active',archived:j>=60,notes:Array.from({length:20},(_,n)=>({id:crypto.randomUUID(),title:`Field note ${n+1}`,text:'Synthetic inspection details for large-workspace acceptance. '.repeat(4),strokes:[],date:'2026-01-01T12:00:00Z'})),drawings:[],media:[],issues:[],checklists:[]}));
   return {id:crypto.randomUUID(),name:`Job ${String(i).padStart(3,'0')}`,location:'Synthetic test site',archived:i<5,walks,selectedWalk:walks[0].id};
  });state.selected=state.projects.at(-1).id;await storage.put('data','state',state);
 });
 await page.reload();await expect(page.locator('.project-card')).toHaveCount(24);await expect(page.locator('#workspace-result-count')).toContainText('120 projects');
 await page.getByRole('button',{name:'Next projects',exact:true}).click();await expect(page.locator('#workspace-result-count')).toContainText('Showing 25–48');await expect(page.locator('#workspace-result-count')).toBeFocused();
 await page.getByLabel('Search projects',{exact:true}).fill('Job 124');await expect(page.locator('.project-card')).toHaveCount(1);await expect(page.getByRole('navigation',{name:'Project pages',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Open project',exact:true}).click();await expect(page.locator('.project-walk-row')).toHaveCount(20);await expect(page.locator('#workspace-result-count')).toContainText('60 walks');
 await page.getByRole('button',{name:'Next walks',exact:true}).click();await expect(page.locator('#workspace-result-count')).toContainText('Showing 21–40');
 await page.getByLabel('Search site walks',{exact:true}).fill('Visit 001');await expect(page.locator('.project-walk-row')).toHaveCount(1);await page.getByRole('button',{name:'Open walk',exact:true}).click();await expect(page.getByRole('heading',{name:'Visit 001',exact:true})).toBeVisible();
 await backToProject(page);await page.getByLabel('Search site walks',{exact:true}).fill('Visit 065');await expect(page.locator('.project-walk-row')).toHaveCount(0);
 await page.getByRole('button',{name:'Archived',exact:true}).click();await expect(page.getByRole('button',{name:'Archived',exact:true})).toBeFocused();await expect(page.locator('.project-walk-row')).toHaveCount(1);
 await page.getByRole('button',{name:'Restore walk',exact:true}).click();await expect(page.locator('.project-walk-row')).toHaveCount(1);await expect(page.getByRole('button',{name:'Open walk',exact:true})).toBeVisible();
 await page.getByLabel('Search site walks',{exact:true}).fill('');await expect(page.locator('.project-walk-row')).toHaveCount(20);await expect(page.locator('#workspace-result-count')).toContainText('61 walks');
});
test('X, Cancel and Escape dismiss required forms without creating records or validating',async({page})=>{
 await page.goto('./');await expect(page.getByRole('heading',{name:'Projects',exact:true})).toBeVisible();const before=await state(page);
 await page.evaluate(()=>{window.invalidEvents=0;document.addEventListener('invalid',()=>window.invalidEvents++,true);});
 await page.getByRole('button',{name:'New project',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Close',exact:true}).click();await expect(page.getByRole('dialog')).not.toBeVisible();expect(await page.evaluate(()=>window.invalidEvents)).toBe(0);expect(await state(page)).toEqual(before);
 await createProject(page);const created=await state(page);expect(created.projects.find(p=>p.id===created.selected).walks).toHaveLength(0);
 for(const exit of ['Close','Cancel','Escape']){
  await page.locator('.heading-actions').getByRole('button',{name:'Start site walk',exact:true}).click();
  if(exit==='Escape')await page.keyboard.press('Escape');else await page.getByRole('dialog').getByRole('button',{name:exit,exact:true}).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();expect(await state(page)).toEqual(created);
 }
 expect(await page.evaluate(()=>window.invalidEvents)).toBe(0);
 await page.locator('.heading-actions').getByRole('button',{name:'Start site walk',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Start walk',exact:true}).click();await expect(page.getByRole('dialog')).toBeVisible();expect(await page.evaluate(()=>window.invalidEvents)).toBeGreaterThan(0);expect(await state(page)).toEqual(created);
 await page.getByLabel('Walk name',{exact:true}).fill('Retry after storage failure');
 await page.evaluate(()=>{const original=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(value,key){if(this.name==='data'&&key==='state'){IDBObjectStore.prototype.put=original;throw new DOMException('Test storage pressure','QuotaExceededError');}return original.call(this,value,key);};});
 await page.getByRole('dialog').getByRole('button',{name:'Start walk',exact:true}).click();await expect(page.getByRole('dialog')).toBeVisible();await expect(page.locator('#toast')).toContainText('Storage may be full');expect(await state(page)).toEqual(created);
 await page.getByRole('dialog').getByRole('button',{name:'Start walk',exact:true}).click();await expect(page.getByRole('heading',{name:'Retry after storage failure',exact:true})).toBeVisible();const saved=await state(page);expect(saved.projects.find(p=>p.id===saved.selected).walks).toHaveLength(1);
});
test('projects organize independent walks, search, status, archive and recovery',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('./');await createProject(page);
 await startWalk(page,'Level 2 inspection');await page.getByRole('button',{name:'Add note',exact:true}).click();await page.getByLabel('Typed field notes',{exact:true}).fill('Keep this original visit record.');await page.getByLabel('Typed field notes',{exact:true}).blur();await backToProject(page);
 await startWalk(page,'Final inspection');await page.getByRole('button',{name:'Finish walk',exact:true}).click();await page.getByRole('button',{name:'Complete walk',exact:true}).click();await backToProject(page);
 await expect(page.locator('.project-walk-row')).toHaveCount(2);await page.getByRole('button',{name:'Completed',exact:true}).click();await expect(page.locator('.project-walk-row')).toHaveCount(1);await expect(page.locator('.project-walk-row')).toContainText('Final inspection');
 await page.getByRole('button',{name:'All walks',exact:true}).click();await page.getByLabel('Search site walks',{exact:true}).fill('Level 2');await expect(page.locator('.project-walk-row')).toHaveCount(1);await page.getByLabel('Search site walks',{exact:true}).fill('');
 await page.getByRole('button',{name:'Archive Level 2 inspection',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Cancel',exact:true}).click();await expect(page.locator('.project-walk-row')).toHaveCount(2);
 await page.getByRole('button',{name:'Archive Level 2 inspection',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Archive walk',exact:true}).click();await expect(page.locator('.project-walk-row')).toHaveCount(1);
 await page.getByRole('button',{name:'Archived',exact:true}).click();await page.getByRole('button',{name:'Restore walk',exact:true}).click();await expect(page.locator('.project-walk-row')).toHaveCount(2);
 await page.locator('.project-walk-row').filter({hasText:'Level 2 inspection'}).getByRole('button',{name:'Open walk',exact:true}).click();await page.locator('.section-tabs').getByRole('button',{name:'Notebook',exact:true}).click();await expect(page.getByLabel('Typed field notes',{exact:true})).toHaveValue('Keep this original visit record.');await backToProject(page);
 await page.getByRole('button',{name:'Edit project',exact:true}).click();await page.getByLabel('Project name',{exact:true}).fill('Westside Office Renovation');await page.getByRole('button',{name:'Save project',exact:true}).click();await expect(page.getByRole('heading',{name:'Westside Office Renovation',exact:true})).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await page.screenshot({path:test.info().outputPath("project-detail.png"),fullPage:true});
 await page.getByRole('button',{name:'Archive project',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Archive project',exact:true}).click();await expect(page.getByRole('heading',{name:'Projects',exact:true})).toBeVisible();await page.getByRole('button',{name:'Archived',exact:true}).click();await page.getByLabel('Search projects',{exact:true}).fill('building b');await expect(page.locator('.project-card')).toHaveCount(1);await page.getByRole('button',{name:'Open project',exact:true}).click();await page.getByRole('button',{name:'Restore project',exact:true}).click();
 await page.locator('.breadcrumb [data-view=projects]').click();await page.getByLabel('Search projects',{exact:true}).fill('westside');await expect(page.locator('.project-card')).toHaveCount(1);await page.getByLabel('Sort projects',{exact:true}).selectOption('name');await expect(page.locator('.project-card')).toContainText('2 site walks');await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await page.screenshot({path:test.info().outputPath("projects.png"),fullPage:true});
 expect(errors).toEqual([]);
});
test('empty projects and archived projects survive backup and additive restore',async({page})=>{
 await page.goto('./');await createProject(page,'Future phase');await page.getByRole('button',{name:'Archive project',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Archive project',exact:true}).click();
 if(await page.getByRole('button',{name:'Menu',exact:true}).isVisible())await page.getByRole('button',{name:'Menu',exact:true}).click();await page.getByRole('button',{name:'Help & device storage',exact:true}).click();
 const event=page.waitForEvent('download');await page.getByRole('button',{name:'Download backup',exact:true}).click();const download=await event,path=await download.path();const backup=JSON.parse(await readFile(path,'utf8'));expect(backup.state.projects.find(p=>p.name==='Future phase')).toMatchObject({archived:true,walks:[]});
 const chooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Restore backup',exact:true}).click();await(await chooser).setFiles(path);await expect(page.getByRole('dialog')).not.toBeVisible();
 const restored=await state(page);expect(restored.projects.find(p=>p.name==='Future phase (restored)')).toMatchObject({archived:true,walks:[]});await page.reload();await page.getByRole('button',{name:'Archived',exact:true}).click();await page.getByLabel('Search projects',{exact:true}).fill('Future phase');await expect(page.locator('.project-card')).toHaveCount(2);
});

test('resume a visit, reuse drawing originals and keep visit annotations isolated',async({page})=>{
 await page.goto('./');await createProject(page,'North Campus');await startWalk(page,'Rough-in');
 const chooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Upload drawings',exact:true}).click();await(await chooser).setFiles('tests/fixtures/two-sheets.pdf');await expect(page.locator('#pdf-page option')).toHaveCount(2);
 const canvas=page.locator('#ink-canvas');await canvas.scrollIntoViewIfNeeded();const r=await canvas.boundingBox();await page.mouse.move(r.x+50,r.y+50);await page.mouse.down();await page.mouse.move(r.x+120,r.y+90);await page.mouse.up();await expect(page.locator('#sheet-status')).toContainText('1 strokes');
 await backToProject(page);await page.locator('.heading-actions').getByRole('button',{name:'Start site walk',exact:true}).click();await page.getByLabel('Walk name',{exact:true}).fill('Return inspection');await page.getByLabel('Drawings for this visit',{exact:true}).selectOption({label:'Reuse from Rough-in (1)'});await page.getByRole('dialog').getByRole('button',{name:'Start walk',exact:true}).click();
 await page.locator('.section-tabs').getByRole('button',{name:'Drawings',exact:true}).click();await expect(page.locator('#pdf-page option')).toHaveCount(2);await expect(page.locator('#sheet-status')).toContainText('0 strokes');
 const saved=await state(page),project=saved.projects.find(p=>p.name==='North Campus'),first=project.walks.find(w=>w.name==='Rough-in'),second=project.walks.find(w=>w.name==='Return inspection');expect(first.drawings[0].fileId).toBe(second.drawings[0].fileId);expect(first.drawings[0].id).not.toBe(second.drawings[0].id);expect(first.drawings[0].markup['1']).toHaveLength(1);expect(second.drawings[0].markup).toEqual({});expect(second.notes).toHaveLength(0);
 await page.locator('.breadcrumb [data-view=projects]').click();await expect(page.getByRole('region',{name:'Continue your work'})).toContainText('Return inspection');await page.reload();await page.getByRole('button',{name:'Continue walk',exact:true}).click();await expect(page.getByRole('heading',{name:'Return inspection',exact:true})).toBeVisible();
 await backToProject(page);await page.getByRole('button',{name:'Archive Return inspection',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Archive walk',exact:true}).click();await page.locator('.breadcrumb [data-view=projects]').click();await expect(page.getByRole('region',{name:'Continue your work'})).toContainText('Rough-in');await expect(page.getByRole('region',{name:'Continue your work'})).not.toContainText('Return inspection');
});

test('finish review preserves open work and handles cancellation and storage failures',async({page})=>{
 await page.goto('./');await createProject(page,'Review test');await startWalk(page,'Safety review');
 await page.locator('.section-tabs').getByRole('button',{name:'Findings',exact:true}).click();await page.getByRole('button',{name:'Add observation',exact:true}).click();await page.getByLabel('Title',{exact:true}).fill('Guardrail follow-up');await page.getByRole('button',{name:'Save observation',exact:true}).click();
 await page.locator('.section-tabs').getByRole('button',{name:'Checklist',exact:true}).click();await page.getByRole('button',{name:'Add checklist',exact:true}).click();await page.getByRole('button',{name:'Add to walk',exact:true}).click();await page.locator('[data-check-status]').first().selectOption('fail');
 const before=await state(page);
 for(const exit of ['Close','Keep walking','Escape']){await page.getByRole('button',{name:'Finish walk',exact:true}).click();await expect(page.getByRole('dialog')).toContainText('Open findings');await expect(page.getByRole('dialog').locator('[data-review-view=issues] strong')).toHaveText('1');if(exit==='Escape')await page.keyboard.press('Escape');else await page.getByRole('dialog').getByRole('button',{name:exit,exact:true}).click();expect(await state(page)).toEqual(before);}
 await page.getByRole('button',{name:'Finish walk',exact:true}).click();await page.getByRole('dialog').locator('[data-review-view=issues]').click();await expect(page.getByRole('heading',{name:'Guardrail follow-up'})).toBeVisible();
 await page.getByRole('button',{name:'Finish walk',exact:true}).click();await page.evaluate(()=>{const original=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(value,key){if(this.name==='data'&&key==='state'){IDBObjectStore.prototype.put=original;throw new DOMException('Fixture pressure','QuotaExceededError');}return original.call(this,value,key);};});await page.getByRole('button',{name:'Complete walk',exact:true}).click();await expect(page.getByRole('dialog')).toBeVisible();await expect(page.locator('#save-label')).toContainText('Save failed');expect(await state(page)).toEqual(before);
 await page.getByRole('button',{name:'Complete walk',exact:true}).click();await expect(page.locator('.report-sheet')).toBeVisible();const after=await state(page),w=after.projects.find(p=>p.id===after.selected).walks[0];expect(w.status).toBe('complete');expect(w.issues[0].status).toBe('open');expect(w.checklists[0].items[0].status).toBe('fail');await expect(page.locator('#save-label')).toHaveText('Saved on this device');
 await backToProject(page);await page.getByRole('button',{name:'View report',exact:true}).click();await expect(page.locator('.report-sheet')).toBeVisible();await page.getByRole('button',{name:'Reopen walk',exact:true}).click();await expect(page.getByRole('button',{name:'Finish walk',exact:true})).toBeVisible();
});

test('activity opens the exact note and the menu supports dismissal and keyboard focus',async({page})=>{
 await page.goto('./');await createProject(page,'Navigation test');await startWalk(page,'Walk navigation');
 for(const [index,title] of ['First note','Second note'].entries()){await page.getByRole('button',{name:'Add note',exact:true}).click();await expect(page.getByLabel('Note title',{exact:true})).toHaveValue('Field note '+(index+1));await page.getByLabel('Note title',{exact:true}).fill(title);await page.getByLabel('Typed field notes',{exact:true}).fill(title+' details');await page.getByLabel('Typed field notes',{exact:true}).blur();}
 await page.locator('.section-tabs').getByRole('button',{name:'Overview',exact:true}).click();await page.locator('.activity-item').filter({hasText:'First note'}).click();await expect(page.getByLabel('Note title',{exact:true})).toHaveValue('First note');await expect(page.getByLabel('Typed field notes',{exact:true})).toHaveValue('First note details');
 await page.setViewportSize({width:390,height:844});const menu=page.locator('[data-action=menu]');await menu.click();await expect(menu).toHaveAttribute('aria-expanded','true');await expect(page.locator('.main-shell')).toHaveJSProperty('inert',true);await expect(page.getByRole('button',{name:'Close menu',exact:true})).toBeFocused();await page.keyboard.press('Escape');await expect(menu).toBeFocused();await expect(menu).toHaveAttribute('aria-expanded','false');
 await menu.click();await page.getByRole('button',{name:'Close menu',exact:true}).click();await expect(page.locator('.main-shell')).toHaveJSProperty('inert',false);
 await menu.click();await page.locator('.nav-scrim').click({position:{x:380,y:300}});await expect(menu).toHaveAttribute('aria-expanded','false');
 await menu.click();await page.getByRole('button',{name:'All projects',exact:true}).click();await expect(page.getByRole('heading',{name:'Projects',exact:true})).toBeVisible();await expect(page.locator('.main-shell')).toHaveJSProperty('inert',false);
 await page.getByLabel('Search projects',{exact:true}).fill('no match exists');await page.getByRole('button',{name:'Clear search',exact:true}).click();await expect(page.getByLabel('Search projects',{exact:true})).toHaveValue('');await expect(page.locator('.project-card')).toHaveCount(2);
});

test('long names, narrow phones and landscape keep project and walk controls reachable',async({page})=>{
 await page.goto('./');await createProject(page,'North Campus mechanical and electrical coordination — Building B');await startWalk(page,'Above-ceiling inspection and follow-up with all trades — Level 2');
 for(const viewport of [{width:320,height:740},{width:390,height:844},{width:844,height:390},{width:768,height:1024},{width:1024,height:768}]){
  await page.setViewportSize(viewport);await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  for(const label of ['Overview','Drawings','Notebook','Findings','Checklist','Report']){const tab=page.locator('.section-tabs').getByRole('button',{name:label,exact:true});await expect(tab).toBeVisible();const box=await tab.boundingBox();expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(viewport.width+1);expect(box.height).toBeGreaterThanOrEqual(44);}
  await page.locator('.section-tabs').getByRole('button',{name:'Report',exact:true}).click();await expect(page.locator('.report-sheet')).toBeVisible();await page.locator('.section-tabs').getByRole('button',{name:'Overview',exact:true}).click();
 }
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:test.info().outputPath('polished-phone-walk.png'),fullPage:true});await backToProject(page);await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await page.screenshot({path:test.info().outputPath('polished-phone-project.png'),fullPage:true});
});
