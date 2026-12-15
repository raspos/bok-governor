import {startScenarios} from './scenarios.mjs';
import {backgrounds} from './committee.mjs';

const careerKey='bok-governor-career-v1';
const careerScenarios=['standard','inflation','stagnation','fx','debt','chips'];
const careerOrigins=['scholar','official','politician'];
const careerScenarioName=id=>startScenarios[id].name.replace(/^[①-⑥]\s*/,'');
const careerDate=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const careerIsDate=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s);
const careerMissions=[
 ['다수의 선택','총재안 5회 채택','표결 전까지 금리를 바꿀 수 있어요.',r=>r.adopted>=5],
 ['약속의 무게','수치 목표 4회 달성','금리별 전망을 먼저 비교하세요.',r=>r.goals>=4],
 ['반년 앞의 물가','물가 전망 3회 적중','7월까지 낸 전망 5건을 평가합니다.',r=>r.correct>=3],
 ['연속 합의','총재안 3회 연속 채택','반대하는 위원을 설득하세요.',r=>r.streak>=3],
 ['두 번의 기회','고유 행동 2회 · 총재안 채택 4회','고유 행동은 설득 기회 1회를 씁니다.',r=>r.abilities===2&&r.adopted>=4],
 ['정책과 전망','목표 달성 3회 · 물가 전망 적중 2회','물가 전망은 6개월 뒤에 검증합니다.',r=>r.goals>=3&&r.correct>=2],
];

function careerHash(str){
 let n=2166136261;
 for(const char of str)n=Math.imul(n^char.charCodeAt(0),16777619);
 // Mix the high bits too, so adjacent days vary the role and the scenario.
 n=Math.imul(n^(n>>>16),0x85ebca6b);
 n=Math.imul(n^(n>>>13),0xc2b2ae35);
 return (n^(n>>>16))>>>0;
}

// Dates are local calendar days, including on devices west of UTC.
export function dailyChallenge(day=new Date()){
 const date=careerIsDate(day)?day:careerDate(day instanceof Date?day:new Date());
 const seed=careerHash('governor-1/'+date);
 const scenario=careerScenarios[(seed>>>8)%careerScenarios.length];
 const background=careerOrigins[(seed>>>16)%careerOrigins.length];
 const mission=(seed>>>24)%careerMissions.length;
 const [title,goal,hint]=careerMissions[mission];
 return {date,seed,scenario,background,title,goal,hint,mission};
}

const careerMedals=[
 ['term','첫 임기','금통위 8회 완료',()=>true],
 ['turn','결정적인 한 표','설득으로 표결 뒤집기',r=>r.decisive>0],
 ['target','약속을 지킨 총재','수치 목표 6회 달성',r=>r.goals>=6],
 ['forecast','정확한 시선','물가 전망 5회 적중',r=>r.correct===5],
 ['consensus','하나의 목소리','총재안 6회 연속 채택',r=>r.streak>=6],
 ['trust','시장의 신뢰','연말 신뢰도 85점 이상',r=>r.trust>=85],
 ['daily','오늘의 총재','오늘의 도전 성공',r=>r.success],
 ['world','여섯 갈래의 길','모든 시나리오 완료',(_,best)=>careerScenarios.every(id=>best[id])],
];

function careerSummary(g){
 const rows=g.records;
 const count=fn=>rows.filter(fn).length;
 const accepted=r=>r.change===r.proposal;
 let chain=0,streak=0;
 for(const row of rows){
  chain=accepted(row)?chain+1:0;
  streak=Math.max(streak,chain);
 }
 const ch=careerIsDate(g.daily)?dailyChallenge(g.daily):null;
 const summary={
  scenario:g.scenario??'standard',background:g.background??'scholar',
  date:careerDate(new Date()),adopted:count(accepted),streak,
  goals:count(r=>r.goalResult?.met),decisive:count(r=>r.persuasionDecisive),
  correct:rows.flatMap(r=>r.verified??[]).filter(v=>v.actual===v.forecast).length,
  abilities:count(r=>r.ability),trust:Number((g.market?.trust??0).toFixed(1)),
  hikes:count(r=>r.change>0),cuts:count(r=>r.change<0),rate:g.state.rate,
  daily:ch&&ch.seed===g.seed&&ch.scenario===g.scenario&&ch.background===g.background?ch.date:null,
 };
 summary.score=5*(summary.goals+summary.adopted)+4*summary.correct;
 summary.success=!!summary.daily&&careerMissions[ch.mission][3](summary);
 // Stable through a save/reload. Identical daily replays generate one result.
 const choices=rows.map(r=>[r.proposal,r.change,r.goal?.key,r.forecast,r.focus,r.response,r.pressSummary?.tone,r.ability?.choice,r.persuasion?.map(p=>[p.id,p.method,p.follow])]);
 summary.id=g.seed+'-'+careerHash(JSON.stringify([{...summary,date:null},choices]));
 return summary;
}

// Only use numeric and whitelisted fields from persistent storage in markup.
function careerValid(r){
 return r&&careerScenarios.includes(r.scenario)&&careerOrigins.includes(r.background)
  &&careerIsDate(r.date)&&(!r.daily||careerIsDate(r.daily))&&typeof r.id==='string'
  &&['score','goals','adopted','correct','hikes','cuts','rate','trust','decisive','abilities','streak'].every(k=>Number.isFinite(r[k]));
}
let careerMemory=null;
function careerRead(){
 if(careerMemory)return careerMemory;
 let data;
 try{data=JSON.parse(localStorage.getItem(careerKey));}catch{}
 const recent=Array.isArray(data?.recent)?data.recent.filter(careerValid).slice(0,12):[];
 const best={};
 for(const id of careerScenarios)if(careerValid(data?.best?.[id]))best[id]=data.best[id];
 const medals=careerMedals.map(([id])=>id).filter(id=>Array.isArray(data?.medals)&&data.medals.includes(id));
 return {recent,best,medals,lastWin:careerIsDate(data?.lastWin)?data.lastWin:null};
}
function careerWrite(data){
 try{
  if(data)localStorage.setItem(careerKey,JSON.stringify(data));
  else localStorage.removeItem(careerKey);
  careerMemory=null;
  return true;
 }catch{
  if(data)careerMemory=data;
  return false;
 }
}

export function recordCareer(g){
 if(g.phase!=='end'||g.records?.length!==8)return null;
 const r=careerSummary(g);
 const data=careerRead();
 if(data.recent.some(item=>item.id===r.id))return null;
 const old=data.best[r.scenario];
 if(!old||r.score>old.score)data.best[r.scenario]=r;
 r.unlocked=careerMedals.filter(([id,,,met])=>!data.medals.includes(id)&&met(r,data.best)).map(([id])=>id);
 data.medals.push(...r.unlocked);
 data.recent=[r,...data.recent.slice(0,11)];
 if(r.success&&r.daily>=(data.lastWin??''))data.lastWin=r.daily;
 careerWrite(data);
 return r;
}

const careerIcons={
 close:'M6 6l12 12M6 18L18 6',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2zM3 10h18M8 3v4M16 3v4M8 15l2.5 2.5L16 13',
 medal:'M6 10a6 6 0 1 0 12 0 6 6 0 1 0-12 0M8 15l-2 7 6-3 6 3-2-7M9.5 10l2 2 3-4',
 archive:'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
 share:'M5 10H3v11h18V10h-2M12 15V2M7 7l5-5 5 5',
 lock:'M6 10h12v10H6zM8 10V7a4 4 0 0 1 8 0v3M12 14v2',
};
const careerIcon=id=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${careerIcons[id]}"/></svg>`;
const careerScoreGuide='<details class="cr-guide"><summary>점수 기준</summary>목표 달성 5점 · 총재안 채택 5점 · 물가 전망 적중 4점<br>100점 만점 · 2029년 평가와 별도</details>';
const careerNumbers=r=>`<div class="cr-numbers">${[['목표 달성',r.goals,8],['총재안 채택',r.adopted,8],['물가 적중',r.correct,5]].map(([name,n,total])=>
 `<span>${name}<b>${n}/${total}</b><i aria-hidden="true" style="--count:${total};--done:${100*n/total}%"></i></span>`).join('')}</div>`;
const careerOutcome=r=>r.daily?`<p class="cr-outcome">${dailyChallenge(r.daily).title} · ${r.success?'도전 성공':'미달성'}</p>`:'';
export function careerResult(g){
 const latest=careerSummary(g), data=careerRead();
 const row=data.recent.find(item=>item.id===latest.id);
 const medals=careerMedals.filter(([id])=>Array.isArray(row?.unlocked)&&row.unlocked.includes(id)).map(([,name])=>name);
 return `<section class="career-result" aria-label="임기 기록">
  <div class="cr-summary"><div class="cr-ring">
   <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="46" pathLength="100" stroke-dasharray="${latest.score} 100"/></svg>
   <span>전략 점수</span><strong>${latest.score}</strong>
  </div>${careerNumbers(latest)}</div>${careerOutcome(latest)}
  ${medals.length?`<p class="cr-awards" aria-label="새 훈장">${medals.map(name=>`<span>${careerIcon('medal')}${name}</span>`).join('')}</p>`:''}
  ${careerScoreGuide}
  ${careerMemory?'<p role="status">저장 공간 오류 · 임시 기록만 유지됩니다.</p>':''}
  <div class="cr-actions"><button data-action="career">${careerIcon('archive')}기록실</button><button data-action="share">${careerIcon('share')}결과 공유</button></div>
 </section>`;
}
export function careerShare(g){
 const r=careerSummary(g);
 return ['한은 총재 · '+careerScenarioName(r.scenario)+' · 전략 점수 '+r.score+'점',
  r.daily?r.daily+' 도전 '+(r.success?'성공':'미달성')+' · '+dailyChallenge(r.daily).goal:'',
  '수치 목표 '+r.goals+'/8 · 총재안 채택 '+r.adopted+'/8 · 물가 전망 적중 '+r.correct+'/5',
  '인상 '+r.hikes+'회 · 동결 '+(8-r.hikes-r.cuts)+'회 · 인하 '+r.cuts+'회 · 연말 기준금리 '+r.rate.toFixed(2)+'%',
  '2027년 가상 경제 시뮬레이션'].filter(Boolean).join('\n');
}

function careerRecords({best,recent}){
 return `<h3>최고 기록</h3>
 <ul class="cr-bests">${careerScenarios.map(id=>`<li><span>${careerScenarioName(id)}</span><i aria-hidden="true" style="--done:${best[id]?.score??0}%"></i><b>${best[id]?best[id].score+'점':'—'}</b></li>`).join('')}</ul>
 ${careerScoreGuide}
 <h3>최근 임기 <span>최대 12건</span></h3>
 ${recent.map(r=>`<details class="cr-run"><summary><span>${careerScenarioName(r.scenario)}<small>${r.date} · ${backgrounds[r.background].name}</small></span><b>${r.score}점</b></summary>
  ${careerNumbers(r)}${careerOutcome(r)}
  <p>인상 ${r.hikes}회 · 동결 ${8-r.hikes-r.cuts}회 · 인하 ${r.cuts}회</p>
  <p>표결을 바꾼 설득 ${r.decisive}회 · 연말 기준금리 ${r.rate.toFixed(2)}%</p>
 </details>`).join('')||'<p class="cr-empty">첫 임기를 마치면 기록이 남습니다.</p>'}
 ${recent.length?'<button data-cr="erase" class="cr-erase">기록 삭제</button>':''}`;
}
function careerCollection({medals}){
 return `<h3>총재 훈장 <span>${medals.length} / ${careerMedals.length}</span></h3><ul class="cr-medals">${careerMedals.map(([id,name,description])=>{
  const open=medals.includes(id);
  return `<li class="${open?'won':''}">${careerIcon(open?'medal':'lock')}<div><b aria-label="${name} ${open?'획득':'미획득'}">${name}</b><p>${description}</p></div></li>`;
 }).join('')}</ul>`;
}
function careerToday(ch,{lastWin}){
 const won=lastWin===ch.date;
 return `<div class="cr-today">
  <svg class="cr-seal" viewBox="0 0 88 88" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round">
   <circle cx="44" cy="44" r="41"/><circle cx="44" cy="44" r="37" stroke-dasharray="1 3"/>
   <path d="M44 14l2 4-2 4-2-4zM44 66l2 4-2 4-2-4z" fill="currentColor"/>
   <path d="M23 37l21-11 21 11H23zm4 4h34M27 57h34M22 61h44M30 43v12m9-12v12m10-12v12m9-12v12" stroke-width="2.3"/>
  </svg>
  <p>${careerIcon('calendar')}${ch.date}${won?' · 성공':''}</p>
  <h3>${ch.title}</h3>
  <strong>${ch.goal}</strong>
  <dl><dt>총재 출신</dt><dd>${backgrounds[ch.background].name}</dd><dt>경제 여건</dt><dd>${careerScenarioName(ch.scenario)}</dd></dl>
  <details class="cr-guide"><summary>힌트</summary>${ch.hint}</details>
  <button class="cr-primary" data-cr="play">${won?'다시 도전하기':'도전 시작'}</button>
  <small>매일 자정 새 도전</small>
 </div>`;
}
export function openCareer(trigger,onDaily,initial='records'){
 const dialog=document.createElement('dialog');
 const tabs={records:'임기 기록',medals:'훈장',daily:'오늘의 도전'};
 const ch=dailyChallenge();
 dialog.className='career-dialog';
 dialog.setAttribute('aria-label','기록실');
 dialog.innerHTML=`<div class="cr-top"><div class="cr-heading"><h2>기록실</h2><button data-cr="close" aria-label="기록실 닫기" autofocus>${careerIcon('close')}</button></div>
  <div role="group" class="cr-tabs" aria-label="기록실 메뉴">${Object.entries(tabs).map(([id,label])=>`<button data-cr="${id}">${label}</button>`).join('')}</div></div>
  <div class="cr-panel" tabindex="0" role="region"></div>`;
 const panel=dialog.querySelector('.cr-panel');
 function show(tab){
  for(const b of dialog.querySelectorAll('.cr-tabs button'))b.setAttribute('aria-pressed',String(b.dataset.cr===tab));
  panel.setAttribute('aria-label',tabs[tab]);
  const data=careerRead();
  panel.innerHTML=tab==='daily'?careerToday(ch,data):tab==='medals'?careerCollection(data):careerRecords(data);
  panel.scrollTop=0;
 }
 show(initial);
 dialog.addEventListener('click',e=>{
  const button=e.target.closest('[data-cr]');
  if(!button)return;
  const id=button.dataset.cr;
  if(Object.hasOwn(tabs,id))show(id);
  if(id==='close')dialog.close();
  if(id==='play'){dialog.close('play');onDaily(ch);}
  if(id==='erase'){
   panel.innerHTML='<h3>기록실을 비울까요?</h3><p>기록과 훈장은 복구할 수 없습니다. 진행 중인 게임은 유지됩니다.</p><div class="cr-actions"><button data-cr="cancel">취소</button><button data-cr="confirm">모두 삭제</button></div>';
   panel.querySelector('button').focus();
  }
  if(id==='confirm'||id==='cancel'){
   const ok=id==='cancel'||careerWrite(null);
   show('records');
   if(id==='confirm')panel.insertAdjacentHTML('afterbegin','<p role="status">'+(ok?'기록실을 비웠습니다.':'기록을 삭제하지 못했습니다.')+'</p>');
   dialog.querySelector('[data-cr="records"]').focus();
  }
 });
 dialog.addEventListener('close',()=>{dialog.remove();if(dialog.returnValue!=='play')trigger?.focus();},{once:true});
 (trigger?.closest('dialog')??document.body).append(dialog);
 dialog.showModal();
}
