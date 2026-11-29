import {defineConfig,devices} from '@playwright/test';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
// Keep logs, downloads, screenshots and the test database outside the checkout.
const runDir=process.env.FIELDWALK_TEST_OUTPUT ||= join(process.env.RUNNER_TEMP||tmpdir(),`sitewalk-browser-${process.pid}`);
const port=process.env.FIELDWALK_TEST_PORT||'4177';
const origin=`http://127.0.0.1:${port}`;
export default defineConfig({
 testDir:'tests/browser',fullyParallel:false,workers:1,timeout:60000,expect:{timeout:15000},
 outputDir:join(runDir,'results'),reporter:[['list'],['json',{outputFile:join(runDir,'results.json')}]],
 use:{baseURL:process.env.FIELDWALK_BASE_URL||origin,trace:'retain-on-failure',screenshot:'only-on-failure'},
 webServer:process.env.FIELDWALK_BASE_URL?undefined:{command:'node server/index.mjs',env:{REGISTRATION_TOKEN:'fieldwalk-test-invitation',PORT:port,APP_ORIGIN:origin,DATA_DIR:join(runDir,'server')},url:origin+'/api/health',reuseExistingServer:false},
 projects:[
  {name:'desktop-chromium',use:{...devices['Desktop Chrome'],viewport:{width:1440,height:1000},launchOptions:{args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}}},
  {name:'phone-chromium',use:{...devices['Pixel 7'],launchOptions:{args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}}},
  {name:'phone-webkit',use:{...devices['iPhone 13']}},
  {name:'tablet-chromium',use:{...devices['Pixel 7'],viewport:{width:1024,height:768},launchOptions:{args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}}},
  {name:'tablet-webkit',use:{...devices['iPad Pro 11']}},
 ]
});
