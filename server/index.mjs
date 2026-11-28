import {createApp} from './app.mjs';
const port=Number(process.env.PORT||4175),origin=process.env.APP_ORIGIN||`http://localhost:${port}`;
const server=createApp({dataDir:process.env.DATA_DIR||'.data',origin,basePath:process.env.BASE_PATH||'',registrationToken:process.env.REGISTRATION_TOKEN||'',secure:origin.startsWith('https:'),trustProxy:process.env.TRUST_PROXY==='1'});
const http=server.app.listen(port,'127.0.0.1',()=>console.log(`Fieldwalk listening on http://127.0.0.1:${port}`));
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>http.close(()=>{server.close();process.exit(0);}));
