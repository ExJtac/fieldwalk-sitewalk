import {createCanvas,loadImage} from '@napi-rs/canvas';
import {readFile,writeFile,readdir} from 'node:fs/promises';
const image=await loadImage(await readFile('dist/icon.svg'));
async function png(path,size,round=false){const c=createCanvas(size,size),ctx=c.getContext('2d');ctx.fillStyle='#25322c';ctx.fillRect(0,0,size,size);ctx.drawImage(image,0,0,size,size);await writeFile(path,c.toBuffer('image/png'));}
await png('dist/icon-192.png',192);
await png('dist/icon-512.png',512);
await png('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png',1024);
for(const [density,size]of [['mdpi',48],['hdpi',72],['xhdpi',96],['xxhdpi',144],['xxxhdpi',192]]){for(const name of ['ic_launcher.png','ic_launcher_round.png'])await png(`android/app/src/main/res/mipmap-${density}/${name}`,size);await png(`android/app/src/main/res/mipmap-${density}/ic_launcher_foreground.png`,Math.round(size*2.25));}
console.log('Native app icons generated.');
