import {id,put,get,entries,remove} from './storage.js';
import {onInactive} from './native.js';
export class CaptureSession {
 constructor({type,walkId,projectId,onStatus,onReady,onError}) {
  Object.assign(this,{type,walkId,projectId,onStatus,onReady,onError});
  this.id=id();this.chunkCount=0;this.pending=Promise.resolve();this.stopping=false;this.status='idle';
 }
 notify(status){this.status=status;this.onStatus?.(status);}
 releaseResources(){
  this.stream?.getTracks().forEach(track=>track.stop());
  this.wake?.release().catch(()=>{});this.wake=null;
  Promise.resolve(this.listener?.remove()).catch(()=>{});this.listener=null;
  document.removeEventListener('visibilitychange',this.visibility);
 }
 async start(){
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('Live recording is unavailable in this browser. Use upload instead.');
  this.notify('starting');
  const inactive=()=>{if(this.stopping)return;this.onError?.(Error(this.status==='starting'?'Capture cancelled when the app left the foreground.':'Recording stopped when the app left the foreground. Captured content is being saved.'));this.stop();};
  this.visibility=()=>{if(document.hidden)inactive();};document.addEventListener('visibilitychange',this.visibility);
  try {
   const listener=await onInactive(inactive);
   if(this.stopping){await listener.remove();return null;}this.listener=listener;
   this.stream=await navigator.mediaDevices.getUserMedia(this.type==='video'?{video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:true}:{audio:true});
   if(this.stopping||document.hidden){this.stream.getTracks().forEach(track=>track.stop());this.stop();return null;}
   const candidates=this.type==='video'?['video/webm;codecs=vp8,opus','video/mp4','video/webm']:['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'];
   const mimeType=candidates.find(type=>MediaRecorder.isTypeSupported(type));
   this.recorder=new MediaRecorder(this.stream,mimeType?{mimeType}:undefined);
   this.meta={id:this.id,type:this.type,walkId:this.walkId,projectId:this.projectId,mime:this.recorder.mimeType,date:new Date().toISOString(),chunks:0};
   await put('captures',this.id,this.meta);
   if(this.stopping){await clearCapture(this.id);return null;}
   this.recorder.ondataavailable=event=>{
    if(!event.data.size)return;
    this.totalBytes=(this.totalBytes||0)+event.data.size;
    const index=this.chunkCount++;
    this.pending=this.pending.then(async()=>{await put('captures',`${this.id}:${index}`,event.data);this.meta.chunks=index+1;await put('captures',this.id,{...this.meta});}).catch(error=>{this.failure=error;this.onError?.(Error('Recording storage failed. Stop and export your work.'));this.stop();});
    if(this.totalBytes>250*1024**2){this.onError?.(Error('This recording reached 250 MB and is being saved. Start another recording to continue.'));this.stop();}
   };
   this.recorder.onstop=()=>this.finish();
   this.recorder.onerror=()=>{this.onError?.(Error('Recording interrupted. Recovering captured audio or video.'));this.stop();};
   this.recorder.start(2000);this.started=Date.now();this.pausedMs=0;this.notify('recording');
   // A delayed wake-lock request must not hold up cancellation or survive a stop.
   navigator.wakeLock?.request('screen').then(wake=>{if(this.stopping)wake.release().catch(()=>{});else this.wake=wake;}).catch(()=>{});
   return this.stream;
  } catch(error) {
   this.releaseResources();if(this.status!=='stopped')this.notify('stopped');
   if(this.stopping)return null;throw error;
  }
 }
 pause(){
  if(this.stopping||!this.recorder)return;
  if(this.recorder.state==='recording'){this.recorder.pause();this.pauseStarted=Date.now();this.notify('paused');}
  else if(this.recorder.state==='paused'){this.recorder.resume();this.pausedMs+=Date.now()-this.pauseStarted;this.notify('recording');}
 }
 elapsed(){const end=this.stoppedAt||(this.status==='paused'?this.pauseStarted:Date.now());return this.started?Math.max(0,Math.floor((end-this.started-this.pausedMs)/1000)):0;}
 stop(){
  if(this.stopping||this.status==='stopped')return;
  this.stoppedAt=this.status==='paused'?this.pauseStarted:Date.now();this.stopping=true;
  if(this.recorder&&this.recorder.state!=='inactive'){this.recorder.stop();return;}
  this.releaseResources();this.notify('stopped');
 }
 async finish(){
  this.stoppedAt??=Date.now();this.stopping=true;this.releaseResources();this.notify('saving');
  try{await this.pending;const blob=await recoverBlob(this.meta);if(!blob.size)throw Error('No recording data was captured.');await this.onReady(blob,{...this.meta,duration:this.elapsed(),recovered:!!this.failure});await clearCapture(this.id);}
  catch(error){this.onError?.(error);}finally{this.notify('stopped');}
 }
}
export async function incompleteCaptures(){return (await entries('captures')).filter(([key,value])=>!key.includes(':')&&value?.id).map(([,v])=>v);}
export async function recoverBlob(meta){const chunks=[];for(let i=0;i<meta.chunks;i++){const part=await get('captures',`${meta.id}:${i}`);if(part)chunks.push(part);}return new Blob(chunks,{type:meta.mime});}
export async function clearCapture(id){const keys=(await entries('captures')).map(([key])=>key).filter(k=>k===id||k.startsWith(id+':'));await remove('captures',keys);}
