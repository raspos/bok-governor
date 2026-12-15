import {careerSummary,careerEnding,careerShare} from './career.mjs';
import {startScenarios} from './scenarios.mjs';
import {glyph} from './lobby.mjs';

const shareInvite='https://governor.databrew.co.kr/';

// Use the same adjudicated rates and score as the end-of-term screen.
// Never put the player's save, seed or choices in the invite URL.
export function shareCardData(game){
 const row=careerSummary(game);
 const ending=careerEnding(game,row).title;
 const scenario=startScenarios[row.scenario].name.replace(/^[①-⑥]\s*/,'');
 const subtitle=row.daily?row.daily.replaceAll('-','.')+'  ·  '+(row.success?'도전 성공':'도전 미달성'):'2027  ·  '+scenario;
 const rates=[game.records[0].origin.rate,...game.records.map(r=>r.rate)];
 const stats=row.quick?
  [['물가 상승률',row.inflation.toFixed(2)+'%'],['성장률',row.growth.toFixed(2)+'%'],['지지율',row.approval.toFixed(1)+'%']]:
  [['목표 달성',row.goals+'/8'],['총재안 채택',row.adopted+'/8'],['물가 적중',row.correct+'/5']];
 const text=careerShare(game)+'\n\n당신의 점수는? '+shareInvite;
 return {ending,score:row.score,mode:row.quick?'빠른 임기':'전략 점수',subtitle,rates,stats,text};
}

// The packaged HTML and the iOS app embed the same image as a data URL.
async function shareCardArt(element){
 const value=getComputedStyle(element).backgroundImage.match(/^url\(["']?(.+?)["']?\)$/);
 if(!value)return null;
 const art=new Image();
 art.src=value[1];
 try{await art.decode();return art;}catch{return null;}
}

async function drawShareCard(element,data){
 const serif='"Noto Serif Game", serif', sans='"Pretendard Game", sans-serif';
 const [art]=await Promise.all([shareCardArt(element),...['900 72px '+serif,'800 44px '+sans].map(font=>document.fonts?.load(font,'한은 총재 2027').catch(()=>{}))]);
 const canvas=document.createElement('canvas');
 canvas.width=1080;canvas.height=1350;
 const ctx=canvas.getContext('2d',{alpha:false});
 const ink='#081424', gold='#f9d594', ivory='#fff2dc', pale='#cfdae8';
 const shade=(x,y,w,h,stops)=>{
  const gradient=ctx.createLinearGradient(x,y,x+w,y+h);
  stops.forEach(([t,color])=>gradient.addColorStop(t,color));
  return gradient;
 };
 const line=(x,y,toX,toY,color,width=2)=>{
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(toX,toY);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
 };
 function write(label,x,y,size,color=ivory,align='left',max=910,family=sans,weight=700){
  ctx.font=weight+' '+size+'px '+family;
  ctx.fillStyle=color;ctx.textAlign=align;
  ctx.fillText(String(label),x,y,max);
  return Math.min(max,ctx.measureText(String(label)).width);
 }
 const foil=(y,height)=>shade(0,y,0,height,[[0,'#fff5cf'],[.55,'#ffdc96'],[1,'#d09553']]);
 ctx.fillStyle=shade(0,0,0,1350,[[0,'#3c4763'],[.46,ink],[1,'#112740']]);
 ctx.fillRect(0,0,1080,1350);
 if(art){
  const scale=Math.max(1080/art.width,650/art.height);
  ctx.drawImage(art,(1080-art.width*scale)*.76,0,art.width*scale,art.height*scale);
  ctx.fillStyle=shade(0,0,750,0,[[0,'#061126ca'],[.36,'#08142496'],[1,'#08142400']]);
  ctx.fillRect(0,0,1080,650);
  ctx.fillStyle=shade(0,250,0,400,[[0,'#08142400'],[.47,'#08142466'],[1,ink]]);
  ctx.fillRect(0,250,1080,400);
 }
 ctx.strokeStyle='#f2cd8573';ctx.lineWidth=2;
 ctx.strokeRect(30,30,1020,1290);
 for(const [x,y,dir,dy] of [[30,30,1,1],[1050,30,-1,1],[30,1320,1,-1],[1050,1320,-1,-1]]){
  line(x,y,x+48*dir,y,gold,4);line(x,y,x,y+48*dy,gold,4);
 }

 // Crest, score and the title awarded for this run.
 ctx.save();ctx.translate(80,77);ctx.scale(2.4,2.4);
 ctx.strokeStyle=gold;ctx.lineWidth=1.4;ctx.lineJoin='round';
 ctx.stroke(new Path2D('M1 8 12 2l11 6H1ZM3 11h18M3 19h18M1 22h22M5 11v6m4.6-6v6m4.8-6v6m4.6-6v6'));
 ctx.restore();
 write('한은 총재',158,128,52,gold,'left',420,serif,900);
 write(data.mode,84,254,42,pale);
 const scoreWidth=write(data.score,78,436,207,foil(279,167),'left',385,sans,900);
 write('점',93+scoreWidth,430,60,gold);
 write(data.subtitle,84,510,37,ivory,'left',550);
 const width=write(data.ending,540,670,82,foil(596,88),'center',802,serif,900);
 for(const side of [1,-1]){
  const x=540+side*(width/2+40);
  line(x,641,540+side*456,641,'#e6bf76a0');
  ctx.save();ctx.translate(x,641);ctx.rotate(Math.PI/4);ctx.fillStyle=gold;ctx.fillRect(-7,-7,14,14);ctx.restore();
 }
 data.stats.forEach(([label,value],i)=>{
  const x=230+i*310;
  write(label,x,785,38,pale,'center');
  write(value,x,874,76,ivory,'center',236,sans,800);
  if(i<2)line(x+155,754,x+155,872,'#a9bbd058');
 });

 // Each dot represents a meeting, starting at the inherited rate.
 const rates=data.rates,low=Math.min(...rates),high=Math.max(...rates);
 const span=Math.max(high-low,.5),mid=(high+low)/2;
 const points=rates.map((r,i)=>[84+912*i/(rates.length-1),1102-(r-mid)*110/span]);
 line(84,931,996,931,'#adbfd64d');
 write('기준금리',84,1000,40,pale);
 write(rates[0].toFixed(2)+'%  →  '+rates.at(-1).toFixed(2)+'%',996,1000,46,gold,'right');
 for(const y of [1047,1102,1157])line(84,y,996,y,'#bccfe426');
 ctx.beginPath();ctx.moveTo(...points[0]);
 points.slice(1).forEach(([x,y],i)=>{ctx.lineTo(x,points[i][1]);ctx.lineTo(x,y);});
 ctx.lineJoin='round';ctx.lineWidth=6;ctx.strokeStyle=gold;ctx.stroke();
 ctx.lineTo(996,1186);ctx.lineTo(84,1186);
 ctx.fillStyle=shade(0,1040,0,146,[[0,'#efba6657'],[1,'#efba6600']]);ctx.fill();
 for(const [x,y] of points){
  ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.fillStyle=ink;ctx.fill();ctx.lineWidth=5;ctx.stroke();
 }
 write('당신의 점수는?',84,1262,39,ivory);
 write('governor.databrew.co.kr',996,1262,37,gold,'right');
 return canvas;
}

export async function openShareCard(game,trigger){
 const data=shareCardData(game);
 const native=globalThis.webkit?.messageHandlers?.game;
 const dialog=document.createElement('dialog');
 dialog.className='share-card';
 dialog.setAttribute('aria-label','결과 공유');
 dialog.innerHTML=`<header><h2>결과 공유</h2><form method="dialog"><button aria-label="닫기" autofocus>${glyph('close')}</button></form></header>
  <div class="sc-preview"><img hidden alt=""><span role="status">성적표 만드는 중…</span></div>
  <div class="sc-actions">
   <a hidden download="governor-2027.png"><svg class="glyph" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>이미지 저장</a>
   <button class="sc-copy"><svg class="glyph" aria-hidden="true" viewBox="0 0 24 24"><path d="M8 8h12v13H8zM4 16H3V3h12v1"/></svg>기록 복사</button>
   <button class="sc-send" hidden>공유하기</button>
  </div><div class="sc-status" role="status"></div><textarea rows="4" aria-label="공유할 기록" hidden readonly></textarea>`;
 (trigger?.closest('dialog')??document.body).append(dialog);
 const find=selector=>dialog.querySelector(selector);
 const preview=find('.sc-preview'),img=find('img'),save=find('a'),copy=find('.sc-copy'),send=find('.sc-send'),status=find('.sc-status'),manual=find('textarea');
 let url,file,encoded;
 dialog.addEventListener('close',()=>{
  if(url)URL.revokeObjectURL(url);
  dialog.remove();trigger?.focus();
 },{once:true});
 dialog.showModal();
 function selectText(){
  manual.hidden=false;manual.value=data.text;manual.focus();manual.select();
  status.textContent='기록을 선택해 복사하세요.';
 }
 copy.addEventListener('click',async()=>{
  try{
   await navigator.clipboard.writeText(data.text);
   status.textContent='기록과 게임 링크를 복사했습니다.';
  }catch{selectText();}
 });
 send.addEventListener('click',async()=>{
  if(native){native.postMessage({action:'share',text:data.text,image:encoded??''});return;}
  const payload={title:'한은 총재',text:data.text};
  if(file)payload.files=[file];
  try{await navigator.share(payload);}
  catch(error){if(error.name!=='AbortError')status.textContent='공유할 수 없습니다. 저장 또는 복사를 이용하세요.';}
 });
 try{
  const canvas=await drawShareCard(preview,data);
  if(!dialog.open)return;
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!dialog.open)return;
  if(!blob)throw Error('PNG export failed');
  url=URL.createObjectURL(blob);
  img.alt=data.text;img.src=url;img.hidden=false;
  save.href=url;save.hidden=!!native;
  if(native)encoded=canvas.toDataURL('image/png').split(',')[1];
  else if(navigator.share&&navigator.canShare&&globalThis.File){
   const png=new File([blob],save.download,{type:'image/png'});
   if(navigator.canShare({files:[png]}))file=png;
  }
 }catch{
  if(img.hidden){preview.hidden=true;manual.hidden=false;manual.value=data.text;}
 }finally{
  find('.sc-preview span').remove();
  send.hidden=!native&&!navigator.share;
  if(!native&&!file)send.textContent='글로 공유';
 }
}
