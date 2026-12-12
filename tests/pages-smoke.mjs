import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';

const site='https://zhongyemay.github.io/snowletter/';
const api='https://mdmjrxdsuuieltsaujky.supabase.co/functions/v1/snowletter-pages/api';
const fixture=process.env.PAGES_FIXTURE==='1';
const proxyUrl=process.env.HTTPS_PROXY && new URL(process.env.HTTPS_PROXY);
const proxy=proxyUrl?{server:proxyUrl.origin,...(proxyUrl.username?{
  username:decodeURIComponent(proxyUrl.username),password:decodeURIComponent(proxyUrl.password)
}:{})}:undefined;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,proxy});
const mime={'.html':'text/html','.webp':'image/webp','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml',
  '.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const dist=resolve('dist');
const owner=await browser.newContext({viewport:{width:1920,height:1080},locale:'zh-CN',reducedMotion:'reduce',serviceWorkers:fixture?'block':'allow'});
const guest=await browser.newContext({viewport:{width:390,height:844},locale:'zh-CN',reducedMotion:'reduce',isMobile:true,hasTouch:true,serviceWorkers:fixture?'block':'allow'});
if (fixture) {
  for(const ctx of [owner,guest]){
    await ctx.route(url=>url.href.startsWith(site),async route=>{
      const relative=new URL(route.request().url()).pathname.slice('/snowletter/'.length);
      const path=resolve(dist,relative||'index.html');
      if(!path.startsWith(dist+sep))return route.fulfill({status:404});
      try {
        return await route.fulfill({status:200,contentType:mime[extname(path)]||'application/octet-stream',body:await readFile(path)});
      }catch{return route.fulfill({status:404})}
    });
  }
}
const page=await owner.newPage();
const friend=await guest.newPage();
let id,sessionModule;
page.on('request',request=>{if(request.url().includes('/assets/pages-session-'))sessionModule=request.url()});
try {
  await page.goto(site,{timeout:30000});
  await page.getByText('距离平安夜还有').waitFor({timeout:15000});
  await mkdir('artifacts',{recursive:true});
  await page.screenshot({path:'artifacts/pages-'+(fixture?'fixture':'live')+'-desktop.png'});
  await page.getByRole('button',{name:'创建我的圣诞树',exact:true}).click();
  await page.getByLabel('你的昵称',{exact:true}).fill('SnowLetter Pages QA');
  await page.getByRole('dialog').getByRole('button',{name:'创建我的圣诞树',exact:true}).click();
  await page.getByRole('heading',{name:'恢复密钥'}).waitFor({timeout:15000});
  id=new URL(page.url()).searchParams.get('tree');
  assert.match(id,/^[0-9a-f-]{36}$/);
  assert.equal((await owner.cookies()).some(cookie=>cookie.name==='snowletter'),false);
  await page.reload();
  await page.getByRole('button',{name:'管理圣诞树'}).click();
  await page.locator('select[name="tz"]').selectOption('Asia/Shanghai');
  const backendTime=await page.evaluate(async api=>Date.parse((await (await fetch(api+'/time')).json()).server_now),api);
  const time=new Date(backendTime+19000+8*3600000).toISOString().slice(0,19);
  await page.locator('input[name="unlock"]').fill(time);
  const saved=page.waitForResponse(response=>response.url()===api+'/trees/'+id+'/settings');
  await page.getByRole('button',{name:'保存',exact:true}).click();
  assert.equal((await saved).status(),200);
  await friend.goto(site+'?tree='+id);
  await friend.getByRole('button',{name:'挂上祝福',exact:true}).first().click();
  await friend.getByRole('button',{name:'小猫',exact:true}).click();
  await friend.locator('textarea').fill('GitHub Pages 测试信');
  await friend.getByRole('button',{name:'挂上圣诞树',exact:true}).click();
  await friend.getByText('1 份祝福').waitFor();
  await friend.reload();
  await friend.getByText('1 份祝福').waitFor();
  const ornament=await friend.evaluate(async url=>(await (await fetch(url)).json()).ornaments[0],api+'/trees/'+id);
  const wish=ornament.id;
  await friend.getByRole('button',{name:'小猫',exact:true}).click();
  const guestTime=friend.getByRole('dialog').locator('time');
  await guestTime.waitFor();
  assert.match(ornament.created_at,/^\d{4}-\d{2}-\d{2}T/);
  assert.equal(Date.parse(await guestTime.getAttribute('datetime')),Date.parse(ornament.created_at));
  await page.clock.setFixedTime(new Date('2040-01-01'));
  assert.ok(sessionModule);
  const sealed=await page.evaluate(async ({endpoint,path,module})=>{
    const {pagesRequest}=await import(module);
    return (await pagesRequest(endpoint,path)).status;
  },{endpoint:api.slice(0,-4),module:sessionModule,path:'/api/trees/'+id+'/private?wish='+wish});
  assert.equal(sealed,423);
  await page.getByText('来信已解锁').waitFor({timeout:30000});
  await page.getByRole('button',{name:'小猫',exact:true}).click();
  await page.getByText('GitHub Pages 测试信',{exact:true}).waitFor();
  const visitorStatus=await friend.evaluate(async url=>(await fetch(url,{credentials:'omit'})).status,api+'/trees/'+id+'/private');
  assert.equal(visitorStatus,403);
  console.log('Pages create, persistent management after reload, guest submission, server unlock and visitor rejection passed.');
}finally{
  if(id){
    await page.goto(site+'?tree='+id).catch(()=>{});
    const settings=page.getByRole('button',{name:'管理圣诞树'});
    if(await settings.waitFor({timeout:6000}).then(()=>true).catch(()=>false)){
      await settings.click().catch(()=>{});
      page.on('dialog',dialog=>dialog.accept());
      await page.getByRole('button',{name:'删除圣诞树',exact:true}).click().catch(()=>{});
      await page.waitForURL(site,{timeout:6000}).catch(()=>{});
    }
  }
  await browser.close();
}
