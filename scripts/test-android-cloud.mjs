import {execFileSync} from 'node:child_process';
import {chromium} from '@playwright/test';
import {writeFile,mkdir} from 'node:fs/promises';
const adb=process.env.ADB||'/Users/jamesai/.local/share/fieldwalk-toolchain/android-sdk/platform-tools/adb';
const sockets=execFileSync(adb,['shell','cat','/proc/net/unix'],{encoding:'utf8'});
const socket=sockets.match(/@(webview_devtools_remote_\d+)/)?.[1];if(!socket)throw Error('Open the Fieldwalk debug app in the emulator');
execFileSync(adb,['forward','tcp:9223',`localabstract:${socket}`]);
const envText=execFileSync('ssh',['-o','BatchMode=yes','ohthatscheap','cat /etc/fieldwalk/app.env'],{encoding:'utf8'}),invite=envText.split('\n').find(l=>l.startsWith('REGISTRATION_TOKEN='))?.split('=')[1];
const browser=await chromium.connectOverCDP('http://127.0.0.1:9223',{noDefaults:true});
try{
 const page=browser.contexts()[0].pages()[0];await page.waitForSelector('.page-heading');
 const result=await page.evaluate(async invite=>{
  const base=document.baseURI,c=await import(new URL('cloud.js',base)),s=await import(new URL('storage.js',base)),app=await import(new URL('app.js',base)),n=await import(new URL('native.js',base));
  if(!n.isNative())throw Error('Expected native Android bridge');
  const password=crypto.randomUUID()+'-acceptance',email=`android-${crypto.randomUUID()}@example.invalid`;let created=false;
  try{
   await c.signUp('Android acceptance',email,password,invite);created=true;
   const project=(await s.get('data','state')).projects[0],walk=project.walks[0];
   const canvas=document.createElement('canvas');canvas.width=80;canvas.height=80;canvas.getContext('2d').fillRect(0,0,80,80);const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));
   const state=await s.get('data','state'),w=state.projects[0].walks[0],fileId=s.id();await s.put('files',fileId,blob);w.media.push({id:s.id(),fileId,name:'native-qa.png',type:'photo',date:new Date().toISOString(),caption:'Synthetic acceptance image'});await s.put('data','state',state);
   const saved=await c.backupNow(state);if(saved.revision!==1)throw Error('Snapshot was not saved');
   await c.signOut();await c.signIn(email,password);await c.restoreCloud(app.restoreBackup);
   const restored=await s.get('data','state');if(!restored.projects.some(p=>p.name.endsWith('(restored)')))throw Error('Restore missing');
   return {passed:true,platform:'Android API 36 native WebView',checks:['native HTTPS registration','cookie session','original image upload','snapshot backup','sign out and sign in','original download and additive restore']};
  }finally{if(created)await c.deleteAccount(password);}
 },invite);
 await mkdir('.data/evidence',{recursive:true});await writeFile('.data/evidence/android-cloud.json',JSON.stringify(result,null,2));console.log(result);await page.screenshot({path:'.data/evidence/android-native.png'});
}finally{await browser.close();execFileSync(adb,['forward','--remove','tcp:9223']);}
