import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.BOK_PLAYWRIGHT??'playwright');
const browser=await chromium.launch({executablePath:process.env.BOK_CHROME??'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const live=process.argv.includes('--live');
const out='artifacts/'+(live?'quick-live':'quick')+'/';
await mkdir(out,{recursive:true});
try{
 for(const size of (process.env.SCREENS??'390x844,1440x900,320x568,844x390').split(',')){
  const [width,height]=size.split('x').map(Number);
  const p=await browser.newPage({viewport:{width,height},isMobile:width<1000,hasTouch:width<1000,reducedMotion:'reduce',offline:!live});
  const errors=[],req=[];
  p.on('pageerror',e=>{errors.push(e.message.slice(0,220));console.error(e.message.slice(0,220));});
  p.on('request',r=>{if(r.url().startsWith('https:'))req.push([r.url(),r.method()]);});
  p.setDefaultTimeout(9000);
  const shot=async id=>{
   await p.evaluate(()=>document.fonts.ready);
   const overflow=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
   await p.screenshot({path:out+size+'-'+id+'.png'});
   assert.equal(overflow,false,id+' overflows');
  };
  const go=id=>p.locator('[data-action="'+id+'"]').first().click();
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('bok-governor-v2')));
  await p.goto(live?'https://governor.databrew.co.kr/':new URL('./play.html',import.meta.url).href,{timeout:80000,waitUntil:'commit'});
  if(live)await p.getByRole('button',{name:'허용하지 않음',exact:true}).click({timeout:65000});
  await p.waitForSelector('[data-action="quick-start"]');
  await shot('home');
  await go('daily');
  if(live){
   await go('rank-list');
   await p.getByText(/아직 등록된 기록이 없습니다|참여 기록 [0-9]+건/).waitFor({timeout:95000});
   await shot('rank');
   await p.locator('dialog[aria-label="오늘의 전국 순위"] button.secondary').click();
  }else assert.equal(await p.locator('[data-action=rank-list]').count(),0);
  await p.locator('[data-cr="close"]').click();
  await go('quick-start');
  await shot('start');
  const first=await saved();
  assert.equal(first.phase,'quick');
  const rect=await p.locator('.q-rate').first().boundingBox();
  console.log(size,'rate buttons end at y',Math.round(rect.y+rect.height));
  if(height>500)assert.ok(rect.y+rect.height<=height);
  let calls=0;
  for(let i=0;i<8;i++){
   if((await saved()).phase==='quick-call'){
    calls++;await shot('call');await go('q-coordinate');
   }
   await p.locator('.q-rate').nth([0,1,0,2,1,0,1,2][i]).click();
   const result=await saved();
   assert.equal(result.records.length,i+1);
   if(i===0){
    assert.equal(result.state.rate,first.state.rate-.25);await shot('news');
    await p.reload({timeout:80000});assert.deepEqual(await saved(),result);
    await go('scorecard');await p.locator('dialog.scorecard button.secondary').first().click();
    await go('home-title');await shot('resume');
    await go('quick-start');await p.locator('.replace-term [value="cancel"]').click();
    await go('resume-term');assert.deepEqual(await saved(),result);
   }
   await go('q-next');
  }
  assert.equal(calls,1);
  assert.equal((await saved()).phase,'end');
  await shot('end');
  await go('share');await p.waitForSelector('.sc-preview img:not([hidden])');
  await p.locator('.sc-preview img').evaluate(i=>i.decode());
  assert.equal(await p.locator('.sc-preview img').evaluate(i=>i.naturalWidth),1080);
  await shot('share');
  await p.locator('dialog[aria-label="결과 공유"] button[aria-label="닫기"]').click();
  await go('career');await p.locator('[data-cr=endings]').click();await shot('collection');await p.locator('[data-cr=close]').click();
  await go('q-retry');assert.deepEqual(await saved(),first);
  assert.ok(req.every(([url,m])=>m==='GET'&&live&&(url.startsWith('https://governor.databrew.co.kr/')||url==='https://bok-governor-ranking.onrender.com/v1/daily')));
  assert.deepEqual(errors,[]);
  console.log('PASS',size,live?'live':'offline','8 decisions, call, resume, endings, share, retry');
  await p.close();
 }
}finally{await browser.close()}
