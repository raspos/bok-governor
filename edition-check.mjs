import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.BOK_PLAYWRIGHT??'playwright');
const out='artifacts/edition/';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.BOK_CHROME??'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const screens=(process.env.SCREENS??'390x844,1440x900,320x568,844x390,768x1024').split(',');
 for(const size of screens){
 const [width,height]=size.split('x').map(Number);
 const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1000,deviceScaleFactor:Number(process.env.SCALE??1),offline:true});
 const errors=[],network=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log('pageerror',e.message)});
 page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
 page.setDefaultTimeout(30000);
 const shot=async(name)=>{
  await page.evaluate(()=>document.fonts.ready);
  await page.waitForTimeout(420);
  const [x,y]=await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]);
  console.log(size,name,x,y);
  await page.screenshot({path:out+size+'-'+name+'.png'});
  assert.ok(x<=width+1,name+' horizontal overflow');
 };
 const click=async id=>page.locator('[data-action="'+id+'"]').first().click();
 await page.goto(new URL('./play.html',import.meta.url).href);
 await shot('home');
 await click('sound');
 assert.equal(await page.getByLabel('소리 켜기').count(),1);
 await click('sound');
 await click('settings');
 await page.locator('#motion-setting').check();
 await page.locator('dialog .round-control').click();
 await click('daily');
 await shot('daily');
 await page.locator('[data-cr="close"]').click();
 await click('new-term');
 await shot('setup');
 await click('background-scholar');
 await shot('scenario');
 await click('scenario-standard');
 await shot('inaugural');
 for(const choice of ['conditional','prices','activity']){
  await page.locator('#inaugural-form input[value="'+choice+'"]').check();
  await page.locator('#inaugural-form button').click();
 }
 await shot('office');
 const readState=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bok-governor-v2')));
 const initial=await readState();
 assert.equal(initial.phase,'office');
 await click('pause');await click('home-title');await shot('resume');
 await click('new-term');await click('background-official');await click('scenario-inflation');
 await page.locator('.replace-term [value="cancel"]').click();
 assert.deepEqual(await readState(),initial);
 await click('back-setup');await click('home-title');await click('resume-term');
 await click('meeting');
 for(const form of ['crisis-form','government-form']){
  if(await page.locator('#'+form).count()){
   await page.locator('#'+form+' input').first().check();await page.locator('#'+form+' button').last().click();
  }
 }
 await shot('meeting');
 assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
 await page.close();
 }
}finally{await browser.close()}
