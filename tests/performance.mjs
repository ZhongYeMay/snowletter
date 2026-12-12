import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';

const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH
});
const origin=process.env.PERF_ORIGIN || 'http://localhost:3000/';
const result=[];
try {
  for(const mode of ['desktop','mobile-throttled']){
    for(let sample=0;sample<3;sample++){
      const mobile=mode==='mobile-throttled';
      const context=await browser.newContext({
        viewport:mobile?{width:390,height:844}:{width:1920,height:1080},
        isMobile:mobile,locale:'zh-CN',serviceWorkers:'block'
      });
      const page=await context.newPage();
      if(mobile){
        const cdp=await context.newCDPSession(page);
        await cdp.send('Network.enable');
        await cdp.send('Network.emulateNetworkConditions',{
          offline:false,latency:150,downloadThroughput:200000,uploadThroughput:95000
        });
        await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
      }
      await page.addInitScript(()=>{
        window.lcp=0;
        window.cls=0;
        new PerformanceObserver(entries=>{
          for(const entry of entries.getEntries())window.lcp=entry.startTime;
        }).observe({type:'largest-contentful-paint',buffered:true});
        new PerformanceObserver(entries=>{
          for(const entry of entries.getEntries())if(!entry.hadRecentInput)window.cls+=entry.value;
        }).observe({type:'layout-shift',buffered:true});
      });
      await page.goto(origin,{waitUntil:'networkidle'});
      await page.getByText('距离平安夜还有').waitFor();
      await page.waitForFunction(()=>window.lcp>0 && performance.getEntriesByName('first-contentful-paint').length>0);
      const entry=await page.evaluate(()=>({
        lcpMs:Math.round(window.lcp),
        cls:Number(window.cls.toFixed(4)),
        fcpMs:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime||0)
      }));
      result.push({mode,...entry});
      await context.close();
    }
  }
} finally {
  await browser.close();
}
await mkdir('artifacts',{recursive:true});
await writeFile('artifacts/performance.json',JSON.stringify(result,null,2));
console.log(result);
