import {execFileSync} from 'node:child_process';
import {chromium} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
const adb=process.env.ADB||'/Users/jamesai/.local/share/fieldwalk-toolchain/android-sdk/platform-tools/adb';
const socket=execFileSync(adb,['shell','cat','/proc/net/unix'],{encoding:'utf8'}).match(/@(webview_devtools_remote_\d+)/)?.[1];if(!socket)throw Error('Open Fieldwalk debug app first');
execFileSync(adb,['forward','tcp:9223',`localabstract:${socket}`]);const browser=await chromium.connectOverCDP('http://127.0.0.1:9223',{noDefaults:true});
try{const page=browser.contexts()[0].pages()[0];await page.evaluate(async()=>{const app=await import(new URL('app.js',document.baseURI));window.__shareResult='pending';app.action('download-report').then(()=>window.__shareResult='shared').catch(e=>window.__shareResult=e.message);});
 let xml='';for(let attempt=0;attempt<8;attempt++){execFileSync(adb,['shell','uiautomator','dump','/data/local/tmp/fieldwalk-share.xml'],{stdio:'ignore',timeout:10000});xml=execFileSync(adb,['shell','cat','/data/local/tmp/fieldwalk-share.xml'],{encoding:'utf8'});if(xml.includes('android.intentresolver'))break;await new Promise(r=>setTimeout(r,500));}
 if(!xml.includes('android.intentresolver'))throw Error('Android share sheet was not displayed');
 await writeFile('.data/evidence/android-share.xml',xml);await writeFile('.data/evidence/android-share.png',execFileSync(adb,['exec-out','screencap','-p']));console.log('PASS: generated PDF opens Android system share sheet');execFileSync(adb,['shell','input','keyevent','4']);
}finally{await browser.close();execFileSync(adb,['forward','--remove','tcp:9223']);}
