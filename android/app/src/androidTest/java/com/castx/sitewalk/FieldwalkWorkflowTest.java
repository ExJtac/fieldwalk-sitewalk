package com.castx.sitewalk;

import android.Manifest;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.rule.GrantPermissionRule;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.Rule;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

@RunWith(AndroidJUnit4.class)
public class FieldwalkWorkflowTest {
 @Rule public GrantPermissionRule permissions=GrantPermissionRule.grant(Manifest.permission.CAMERA,Manifest.permission.RECORD_AUDIO);
 private String eval(ActivityScenario<MainActivity> scenario,String js)throws Exception{CountDownLatch latch=new CountDownLatch(1);AtomicReference<String> result=new AtomicReference<>();scenario.onActivity(a->a.getBridge().getWebView().evaluateJavascript(js,r->{result.set(r);latch.countDown();}));assertTrue("JavaScript callback timed out",latch.await(10,TimeUnit.SECONDS));return result.get();}
 private String until(ActivityScenario<MainActivity> s,String expression,String expected)throws Exception{String value="";long end=System.currentTimeMillis()+30000;while(System.currentTimeMillis()<end){value=eval(s,expression);if(value!=null&&value.contains(expected))return value;Thread.sleep(200);}fail("Timed out waiting for "+expected+": "+value);return value;}
 @Test public void pendingCaptureCancelsBeforeNativeRecording()throws Exception{
  try(ActivityScenario<MainActivity> scenario=ActivityScenario.launch(MainActivity.class)){
   until(scenario,"document.body.innerText","Projects");
   eval(scenario,"window.__pendingCapture='pending';(async()=>{const app=await import(new URL('./app.js',document.baseURI).href);const original=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);let release,stopped=false;try{navigator.mediaDevices.getUserMedia=()=>new Promise(resolve=>release=()=>resolve({getTracks:()=>[{stop(){stopped=true;}}]}));const pending=app.action('audio');for(let i=0;i<100&&!release;i++)await new Promise(r=>setTimeout(r,100));if(!release)throw Error('Permission request did not begin');await app.action('audio');release();await pending;if(!stopped)throw Error('Late capture tracks were not stopped');if(document.querySelector('.capture-actions [data-action=audio]')?.textContent.trim()!=='Audio')await app.navigate('overview');if(document.querySelector('.capture-actions [data-action=audio]')?.textContent.trim()!=='Audio')throw Error('Capture control did not reset');window.__pendingCapture='native-pending-capture-passed';}finally{navigator.mediaDevices.getUserMedia=original;}})().catch(e=>window.__pendingCapture='ERROR: '+e.message);");
   until(scenario,"window.__pendingCapture","native-pending-capture-passed");
  }
 }
 @Test public void nativeProjectWorkflow()throws Exception{
  try(ActivityScenario<MainActivity> scenario=ActivityScenario.launch(MainActivity.class)){
   until(scenario,"document.body.innerText","Projects");
   eval(scenario,"window.__projectTest='pending';(async()=>{\nconst waitFor = async (check, message) => { for(let i=0;i<100;i++){if(await check())return;await new Promise(r=>setTimeout(r,100));}throw Error(message);};\nconst projectApp = await import(new URL('app.js',document.baseURI).href);\nconst projectStore = await import(new URL('storage.js',document.baseURI).href);\nconst selected = async()=>{const s=await projectStore.get('data','state');return s.projects.find(p=>p.id===s.selected);};\nawait projectApp.action('new-project');\ndocument.querySelector('#modal [name=name]').value='Native workflow '+crypto.randomUUID().slice(0,8);\ndocument.querySelector('#modal form').requestSubmit();\nawait waitFor(()=>!document.querySelector('#modal').open,'Project did not save');\nif((await selected()).walks.length!==0)throw Error('Project created a phantom walk');\nawait projectApp.action('new-walk');document.querySelector('#modal [data-close-dialog]').click();\nif(document.querySelector('#modal').open||(await selected()).walks.length)throw Error('Cancel created a walk');\nawait projectApp.action('new-walk');document.querySelector('#modal [name=name]').value='Native visit';document.querySelector('#modal form').requestSubmit();\nawait waitFor(()=>!document.querySelector('#modal').open,'Walk did not save');\nawait projectApp.navigate('projects');document.querySelector('[data-action^=\"resume-walk:\"]').click();\nawait waitFor(()=>document.querySelector('h1')?.textContent==='Native visit','Resume opened the wrong visit');\nawait projectApp.action('finish');document.querySelector('#modal [data-cancel-dialog]').click();\nif((await selected()).walks[0].status!=='active')throw Error('Cancel completed the walk');\nawait projectApp.action('finish');document.querySelector('#modal form').requestSubmit();\nawait waitFor(()=>!document.querySelector('#modal').open&&!!document.querySelector('.report-sheet'),'Completion report missing');\nif((await selected()).walks[0].status!=='complete')throw Error('Completed status not persisted');\nawait projectApp.action('finish');\nif((await selected()).walks[0].status!=='active')throw Error('Reopen failed');\nwindow.__projectTest='native-project-workflow-passed';})().catch(e=>window.__projectTest='ERROR: '+e.message);");
   until(scenario,"window.__projectTest","native-project-workflow-passed");
  }
 }
 @Test public void nativePersistenceAndRecording()throws Exception{
  try(ActivityScenario<MainActivity> scenario=ActivityScenario.launch(MainActivity.class)){
   until(scenario,"document.body.innerText","Projects");
   eval(scenario,"window.__fieldwalkTest='starting'; (async()=>{const app=await import(new URL('./app.js',document.baseURI).href);await app.action('new-note');const title=document.querySelector('#note-title');title.value='Native emulator note';title.dispatchEvent(new Event('input',{bubbles:true}));const text=document.querySelector('#note-text');text.value='Native device persistence verification';text.dispatchEvent(new Event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,500));const native=await import(new URL('./native.js',document.baseURI).href);if(!native.isNative())throw Error('Native bridge not detected');let copy;for(let attempt=0;attempt<100;attempt++){copy=await native.nativeReadState();if(copy?.projects.some(p=>p.walks.some(w=>w.notes.some(n=>n.text==='Native device persistence verification'))))break;await new Promise(r=>setTimeout(r,100));}if(!copy?.projects.some(p=>p.walks.some(w=>w.notes.some(n=>n.text==='Native device persistence verification'))))throw Error('Native state mirror not saved');const original=new Blob(['binary native fixture'],{type:'audio/webm'});await native.nativeWriteBlob('native-test-file',original);const restored=await native.nativeReadBlob('native-test-file');if(await restored.text()!=='binary native fixture')throw Error('Native original file mismatch');window.__fieldwalkTest='native-persistence-passed';})().catch(e=>window.__fieldwalkTest='ERROR: '+e.message);");
   until(scenario,"window.__fieldwalkTest","native-persistence-passed");
   eval(scenario,"window.__fieldwalkTest='recording'; (async()=>{const app=await import(new URL('./app.js',document.baseURI).href);await app.action('audio');await new Promise(r=>setTimeout(r,3500));await app.action('audio');const {get}=await import(new URL('./storage.js',document.baseURI).href);let media=[];for(let attempt=0;attempt<150;attempt++){const s=await get('data','state'),p=s.projects.find(p=>p.id===s.selected),w=p.walks.find(w=>w.id===p.selectedWalk);media=w.media.filter(m=>m.type==='audio');if(media.length)break;await new Promise(r=>setTimeout(r,100));}if(!media.length)throw Error('No native audio saved');const blob=await get('files',media.at(-1).fileId);if(blob.size<100)throw Error('Native audio empty');await app.navigate('media');window.__fieldwalkTest='native-recording-passed';})().catch(e=>window.__fieldwalkTest='ERROR: '+e.message);");
   until(scenario,"window.__fieldwalkTest","native-recording-passed");
   until(scenario,"(document.querySelector('audio')?.readyState||0)>0","true");
   until(scenario,"document.querySelector('.capture-actions [data-action=audio]')?.textContent.trim()","Audio");
   eval(scenario,"window.__backgroundReady='starting';(async()=>{const app=await import(new URL('./app.js',document.baseURI).href);await app.action('audio');window.__backgroundReady='recording';})().catch(e=>window.__backgroundReady='ERROR: '+e.message)");
   until(scenario,"window.__backgroundReady","recording");
   Thread.sleep(2500);
   scenario.moveToState(androidx.lifecycle.Lifecycle.State.CREATED);
   Thread.sleep(1500);
   scenario.moveToState(androidx.lifecycle.Lifecycle.State.RESUMED);
   eval(scenario,"window.__backgroundTest='pending'; (async()=>{const s=await import(new URL('./storage.js',document.baseURI).href);for(let attempt=0;attempt<150;attempt++){const state=await s.get('data','state');if(state.projects.flatMap(p=>p.walks.flatMap(w=>w.media)).filter(m=>m.type==='audio').length>=2){window.__backgroundTest='background-saved';return;}await new Promise(r=>setTimeout(r,100));}window.__backgroundTest='missing';})().catch(e=>window.__backgroundTest=e.message)");
   until(scenario,"window.__backgroundTest","background-saved");
   scenario.recreate();until(scenario,"document.body.innerText","Projects");
   eval(scenario,"import(new URL('./app.js',document.baseURI).href).then(app=>app.navigate('notes'))");until(scenario,"document.querySelector('#note-text')?.value","Native device persistence verification");
  }
 }
}
