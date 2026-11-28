import {execFileSync,spawn} from 'node:child_process';
const envText=execFileSync('ssh',['-o','BatchMode=yes','ohthatscheap','cat /etc/fieldwalk/app.env'],{encoding:'utf8'});
const invite=envText.split('\n').find(l=>l.startsWith('REGISTRATION_TOKEN='))?.split('=')[1];
if(!invite)throw Error('Deployment invitation is not configured');
const p=spawn('npx',['playwright','test','--project=desktop-chromium','--project=phone-chromium'],{stdio:'inherit',env:{...process.env,FIELDWALK_BASE_URL:'https://cas-tx.com/Sitewalk/',FIELDWALK_TEST_INVITE:invite}});p.on('exit',code=>process.exit(code||0));
