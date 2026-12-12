import {defineConfig, devices} from '@playwright/test';
export default defineConfig({
 testDir:'./tests',
 testMatch:'**/*.spec.ts',
 timeout:45000,
 reporter:[['list'],['html',{open:'never'}]],
 use:{baseURL:'http://localhost:3102',locale:'zh-CN',launchOptions:process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:undefined,screenshot:'only-on-failure'},
 projects:[{name:'chromium',use:{...devices['Desktop Chrome'],viewport:{width:1920,height:1080},locale:'zh-CN'}}],
 webServer:{command:'PORT=3102 DB_DIR=memory:// INSECURE_HTTP=1 npm start',url:'http://localhost:3102/api/time',timeout:60000,reuseExistingServer:false}
});
