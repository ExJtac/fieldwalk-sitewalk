import test from 'node:test';
import assert from 'node:assert/strict';
import {ink} from '../dist/ink.js';
test('a second touch cannot replace, move or finish an active pen stroke',()=>{
 const ctx={clearRect(){},save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}};
 const canvas={getContext:()=>ctx,getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),setPointerCapture(){},style:{}};
 const strokes=[];let saves=0;ink(canvas,strokes,()=>saves++);
 const event=(pointerId,x,y,pointerType='pen')=>({pointerId,pointerType,clientX:x,clientY:y,isPrimary:true,button:0,preventDefault(){}});
 canvas.onpointerdown(event(1,10,10));canvas.onpointerdown(event(2,90,90,'touch'));canvas.onpointermove(event(2,95,95,'touch'));canvas.onpointerup(event(2,95,95,'touch'));
 assert.equal(saves,0);canvas.onpointermove(event(1,30,40));canvas.onpointerup(event(1,30,40));
 assert.equal(saves,1);assert.equal(strokes.length,1);assert.deepEqual(strokes[0].points,[[.1,.1],[.3,.4]]);
});
