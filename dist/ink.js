import {drawStrokes} from './strokes.js';
export function ink(canvas,strokes,onchange,{color='#ef664e',width=3,enabled=true,onPin=null}={}){
 const ctx=canvas.getContext('2d');let active=null,activePointer=null,tool='pen';
 function draw(){ctx.clearRect(0,0,canvas.width,canvas.height);drawStrokes(ctx,canvas.width,canvas.height,[...strokes,...(active?[active]:[])]);}
 const point=e=>{const r=canvas.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))];};
 canvas.onpointerdown=e=>{if(!enabled||active||tool==='pan'||!e.isPrimary||e.button>0)return;e.preventDefault();const p=point(e);if(tool==='pin'){onPin?.(p);return;}if(tool==='text'){const text=window.prompt('Annotation text');if(text?.trim()){strokes.push({color,width:4,tool:'text',text:text.trim().slice(0,500),points:[p]});draw();onchange(strokes);}return;}canvas.setPointerCapture(e.pointerId);activePointer=e.pointerId;active={color,width:tool==='highlight'?18:width,tool,points:[p]};draw();};
 canvas.onpointermove=e=>{if(!active||e.pointerId!==activePointer)return;const events=e.getCoalescedEvents?.();for(const p of events?.length?events:[e]){if(tool==='rect'||tool==='arrow')active.points=[active.points[0],point(p)];else active.points.push(point(p));}draw();};
 const end=e=>{if(active&&(!e||e.pointerId===activePointer)){strokes.push(active);active=null;activePointer=null;draw();onchange(strokes);}};canvas.onpointerup=end;canvas.onpointercancel=end;canvas.onlostpointercapture=end;
 draw();return {isDrawing:()=>active!==null,tool(v){end();tool=v;canvas.style.touchAction=v==='pan'?'auto':'none';canvas.style.pointerEvents=v==='pan'?'none':'auto';},color(v){color=v;},width(v){width=v;},undo(){end();strokes.pop();draw();onchange(strokes);},draw};
}
