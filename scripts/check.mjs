import {readdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
for(const dir of ['dist','server','scripts'])for(const name of await readdir(dir)){if(!/\.(m?js)$/.test(name))continue;const r=spawnSync(process.execPath,['--check',`${dir}/${name}`],{stdio:'inherit'});if(r.status)process.exit(r.status);}console.log('All application modules passed syntax checks.');
