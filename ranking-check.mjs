// Exercise the real browser handlers against a throwaway in-memory API.
// All URLs are intercepted. No rank is posted to the public service.
import {createRequire} from 'node:module';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {rankingServer} from './leaderboard/server.mjs';
import {careerSummary} from './dist/career.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.BOK_PLAYWRIGHT??'playwright');
const browser=await chromium.launch({executablePath:process.env.BOK_CHROME??'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const server=rankingServer({file:':memory:'}).listen(0,'127.0.0.1');
await once(server,'listening');
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,reducedMotion:'reduce'});
 const site='https://governor.databrew.co.kr';
 const errors=[];
 page.setDefaultTimeout(5000);
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
 let posts=0;
 await page.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url());
  if(url.origin===site&&url.pathname==='/play.html')return route.fulfill({path:'play.html'});
  if(url.origin===site&&url.pathname==='/databrew-analytics.js')return route.fulfill({body:'',contentType:'application/javascript'});
  if(url.origin==='https://bok-governor-ranking.onrender.com'&&url.pathname==='/v1/daily'){
   if(req.method()==='POST')posts++;
   const response=await fetch('http://127.0.0.1:'+server.address().port+url.pathname,{method:req.method(),headers:{Origin:site,'Content-Type':'application/json'},body:req.postData()??undefined});
   const body=await response.text();
   console.log(req.method(),response.status,body.slice(0,170));
   return route.fulfill({status:response.status,contentType:'application/json',headers:{'Access-Control-Allow-Origin':site},body});
  }
  return route.abort();
 });
 await page.goto(site+'/play.html');
 const click=selector=>page.locator(selector).first().click();
 const select=id=>click('[data-action="'+id+'"]:visible');
 await select('daily');await click('[data-cr=play]');
 for(let n=0;n<3;n++){
  await page.locator('#inaugural-form input').first().check();
  await click('#inaugural-form button');
 }
 for(let i=0;i<8;i++){
  await select('meeting');
  for(const id of ['crisis','government']){
   if(await page.locator('#'+id+'-form').count())await click('#'+id+'-form button');
  }
  if(await page.locator('[data-action=step-1]:visible').count()&&!await page.locator('#goal-form:visible').count())await select('step-1');
  await page.locator('#goal-form input[value=inflation]').check();
  await click('#goal-form button');
  if(i<2){
   const amount=i===0?.5:-.5;
   await page.locator('#decision [name="proposal"][value="'+amount+'"]').check();
   assert.equal(await page.locator('.projection-table thead td').count(),5);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   if(!i){
    await page.locator('.rate-choice').evaluate(f=>f.scrollIntoView({block:'center'}));
    await page.screenshot({path:'artifacts/regular-rates.png'});
    await select('step-3');
    await click('.advanced-deck summary');
    await page.locator('[data-action="gov-propose-0.5"][aria-pressed=true]').waitFor();
    await select('gov-propose--0.5');
    await page.locator('[data-action="gov-propose--0.5"][aria-pressed=true]').waitFor();
    await select('gov-propose-0.5');
   }
  }
  if(!await page.locator('[data-action=step-4]:visible').count())await click('.council-agenda summary');
  await select('step-4');
  await select('proceed-to-vote');
  if(await page.locator('#review-form').count())await click('#review-form button');
  if(i<2){
   assert.equal(await page.locator('.ballot-summary span').count(),5);
   assert.match(await page.locator('.ballot-roll li').first().innerText(),i===0?/0\.50%p 인상/:/0\.50%p 인하/);
   if(!i)await page.screenshot({path:'artifacts/regular-ballot.png'});
  }
  await click('.ballot-scene form button');
  if(await page.locator('#dot-form').count())await click('#dot-form button');
  for(let j=0;j<3;j++)await click('#qa-form button');
  await click('#press-form button');
  if(i===1)await page.reload();
  if(i===0)await page.screenshot({path:'artifacts/story-news.png'});
  await select('next');await select('next');
  console.log('turn',i+1);
 }
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('bok-governor-v2')));
 assert.equal(saved.phase,'end');
 await select('daily-ranking');
 assert.equal(posts,0);
 await click('dialog[aria-label="오늘의 전국 순위"] .primary');
 await page.getByText('내 최고 '+careerSummary(saved).score+'점 · 1위').waitFor();
 assert.equal(posts,1);
 await page.screenshot({path:'artifacts/ranked-test.png'});
 assert.deepEqual(errors,[]);
 console.log('PASS: eight meetings, reload, no data sent before consent, verified anonymous result');
}finally{server.close();await browser.close()}
