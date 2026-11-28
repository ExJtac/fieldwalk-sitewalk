import {readFile,writeFile,readdir,copyFile,cp} from 'node:fs/promises';
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
await build({entryPoints:{native:'src/native.js',report:'src/report.js',validation:'server/schema.mjs'},outdir:'dist',bundle:true,format:'esm',platform:'browser',minify:true,external:['./storage.js','./strokes.js','./vendor/pdf.mjs']});
await cp('node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2','dist/dm-sans.woff2');
await cp('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2','dist/manrope.woff2');
for(const f of ['pdf.mjs','pdf.worker.mjs'])await copyFile(`node_modules/pdfjs-dist/legacy/build/${f}`,`dist/vendor/${f}`);
for(const f of ['cmaps','standard_fonts','wasm'])await cp(`node_modules/pdfjs-dist/${f}`,`dist/vendor/${f}`,{recursive:true});
await copyFile('node_modules/pdfjs-dist/LICENSE','dist/vendor/PDFJS-LICENSE');
for(const font of ['dm-sans','manrope'])await copyFile(`node_modules/@fontsource-variable/${font}/LICENSE`,`dist/vendor/${font}-LICENSE`);
async function files(dir){const result=[];for(const e of await readdir(dir,{withFileTypes:true}))e.isDirectory()?result.push(...await files(`${dir}/${e.name}`)):result.push(`${dir}/${e.name}`);return result;}
const paths=(await files('dist')).filter(p=>p!=='dist/sw.js').sort();const hash=createHash('sha256');for(const p of paths)hash.update(await readFile(p));
await writeFile('dist/sw.js',`const CACHE='fieldwalk-${hash.digest('hex').slice(0,12)}';\nconst ASSETS=${JSON.stringify(['./',...paths.map(p=>'./'+p.slice(5))])};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('fieldwalk-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope)||e.request.url.startsWith(new URL('api/',self.registration.scope).href))return;e.respondWith(caches.match(e.request).then(cached=>cached||fetch(e.request)).catch(()=>e.request.mode==='navigate'?caches.match('./index.html'):Response.error()));});
`);
console.log(`Prepared ${paths.length} offline assets. Native projects: run npm run native:sync after web changes.`);
