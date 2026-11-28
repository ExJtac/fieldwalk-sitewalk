import {PDFDocument,StandardFonts,rgb} from 'pdf-lib';
import {createCanvas} from '@napi-rs/canvas';
import {writeFile} from 'node:fs/promises';
const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica);for(let i=1;i<=2;i++){const p=pdf.addPage([900,600]);p.drawText(`TEST DRAWING A-10${i} - PAGE ${i}`,{x:60,y:540,font,size:24});p.drawRectangle({x:60,y:100,width:750,height:380,borderWidth:3,borderColor:rgb(.25,.35,.25),color:rgb(.97,.98,.96)});}await writeFile('tests/fixtures/two-sheets.pdf',await pdf.save());
const c=createCanvas(800,500),ctx=c.getContext('2d');ctx.fillStyle='#e3eacb';ctx.fillRect(0,0,800,500);ctx.fillStyle='#33482a';ctx.font='40px sans-serif';ctx.fillText('SITE PHOTO TEST FIXTURE',60,250);await writeFile('tests/fixtures/site-photo.png',c.toBuffer('image/png'));
