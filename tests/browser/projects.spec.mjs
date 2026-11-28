import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
const state=page=>page.evaluate(async()=>{const s=await import('./storage.js');return s.get('data','state');});
async function createProject(page,name='Westside Renovation'){
 await page.getByRole('button',{name:'New project',exact:true}).click();
 await page.getByLabel('Project name',{exact:true}).fill(name);await page.getByLabel('Site location',{exact:true}).fill('Austin · Building B');
 await page.getByRole('dialog').getByRole('button',{name:'Create project',exact:true}).click();await expect(page.getByRole('heading',{name,exact:true})).toBeVisible();
}
async function startWalk(page,name){await page.locator('.heading-actions').getByRole('button',{name:'Start site walk',exact:true}).click();await page.getByLabel('Walk name',{exact:true}).fill(name);await page.getByRole('dialog').getByRole('button',{name:'Start walk',exact:true}).click();await expect(page.getByRole('heading',{name,exact:true})).toBeVisible();}
async function backToProject(page){await page.locator('.breadcrumb [data-view=project]').click();}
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
 await startWalk(page,'Final inspection');await page.getByRole('button',{name:'Finish walk',exact:true}).click();await backToProject(page);
 await expect(page.locator('.project-walk-row')).toHaveCount(2);await page.getByRole('button',{name:'Completed',exact:true}).click();await expect(page.locator('.project-walk-row')).toHaveCount(1);await expect(page.locator('.project-walk-row')).toContainText('Final inspection');
 await page.getByRole('button',{name:'All walks',exact:true}).click();await page.getByLabel('Search site walks',{exact:true}).fill('Level 2');await expect(page.locator('.project-walk-row')).toHaveCount(1);await page.getByLabel('Search site walks',{exact:true}).fill('');
 await page.getByRole('button',{name:'Archive Level 2 inspection',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Cancel',exact:true}).click();await expect(page.locator('.project-walk-row')).toHaveCount(2);
 await page.getByRole('button',{name:'Archive Level 2 inspection',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Archive walk',exact:true}).click();await expect(page.locator('.project-walk-row')).toHaveCount(1);
 await page.getByRole('button',{name:'Archived',exact:true}).click();await page.getByRole('button',{name:'Restore walk',exact:true}).click();await expect(page.locator('.project-walk-row')).toHaveCount(2);
 await page.locator('.project-walk-row').filter({hasText:'Level 2 inspection'}).getByRole('button',{name:'Open walk',exact:true}).click();await page.locator('.section-tabs').getByRole('button',{name:'Notebook',exact:true}).click();await expect(page.getByLabel('Typed field notes',{exact:true})).toHaveValue('Keep this original visit record.');await backToProject(page);
 await page.getByRole('button',{name:'Edit project',exact:true}).click();await page.getByLabel('Project name',{exact:true}).fill('Westside Office Renovation');await page.getByRole('button',{name:'Save project',exact:true}).click();await expect(page.getByRole('heading',{name:'Westside Office Renovation',exact:true})).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await page.screenshot({path:`test-results/${test.info().project.name}-project-detail.png`,fullPage:true});
 await page.getByRole('button',{name:'Archive project',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Archive project',exact:true}).click();await expect(page.getByRole('heading',{name:'Projects',exact:true})).toBeVisible();await page.getByRole('button',{name:'Archived',exact:true}).click();await page.getByLabel('Search projects',{exact:true}).fill('building b');await expect(page.locator('.project-card')).toHaveCount(1);await page.getByRole('button',{name:'Open project',exact:true}).click();await page.getByRole('button',{name:'Restore project',exact:true}).click();
 await page.locator('.breadcrumb [data-view=projects]').click();await page.getByLabel('Search projects',{exact:true}).fill('westside');await expect(page.locator('.project-card')).toHaveCount(1);await page.getByLabel('Sort projects',{exact:true}).selectOption('name');await expect(page.locator('.project-card')).toContainText('2 site walks');await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await page.screenshot({path:`test-results/${test.info().project.name}-projects.png`,fullPage:true});
 expect(errors).toEqual([]);
});
test('empty projects and archived projects survive backup and additive restore',async({page})=>{
 await page.goto('./');await createProject(page,'Future phase');await page.getByRole('button',{name:'Archive project',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Archive project',exact:true}).click();
 if(await page.getByRole('button',{name:'Menu',exact:true}).isVisible())await page.getByRole('button',{name:'Menu',exact:true}).click();await page.getByRole('button',{name:'Help & device storage',exact:true}).click();
 const event=page.waitForEvent('download');await page.getByRole('button',{name:'Download backup',exact:true}).click();const download=await event,path=await download.path();const backup=JSON.parse(await readFile(path,'utf8'));expect(backup.state.projects.find(p=>p.name==='Future phase')).toMatchObject({archived:true,walks:[]});
 const chooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Restore backup',exact:true}).click();await(await chooser).setFiles(path);await expect(page.getByRole('dialog')).not.toBeVisible();
 const restored=await state(page);expect(restored.projects.find(p=>p.name==='Future phase (restored)')).toMatchObject({archived:true,walks:[]});await page.reload();await page.getByRole('button',{name:'Archived',exact:true}).click();await page.getByLabel('Search projects',{exact:true}).fill('Future phase');await expect(page.locator('.project-card')).toHaveCount(2);
});
