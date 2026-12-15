import {clamp,tape,project,inflationDelta} from './economy.mjs';
import {start,moves,availableMoves} from './game.mjs';
import {dates} from './schedule.mjs';
import {incidents,activeIncidents,scenarioShocks} from './scenarios.mjs';
import {marketResponse} from './dots.mjs';
import {updatePolitics,governmentReply} from './politics.mjs';
import {glyph} from './lobby.mjs';

// A direct-decision variant. Use the full model's calendar and shocks, without
// inventing committee votes, press answers, forecasts or adoption awards.
export function quickStart(seed,scenario='standard'){
 return {...start(seed,'scholar',scenario),phase:'quick',quick:true,quickScore:0};
}
export function quickPoints(s,p){
 const stability=clamp(40-34*Math.abs(s.inflation-2),0,40);
 const growth=clamp(30-19*Math.max(0,s.capacity-s.growth),0,30);
 const finance=clamp(15-.7*Math.max(0,s.stress-35)-.6*Math.max(0,s.imbalance-44)-.08*Math.max(0,s.fx-1480),0,15);
 return Math.round(stability+growth+finance+clamp((p.approval-35)/2,0,15));
}
export function quickMove(g,move){
 if(!g.quick||g.phase!=='quick'||g.turn!==g.records.length||g.turn>=dates.length)throw Error('Invalid rate decision');
 if(!availableMoves(g.state.rate).includes(move))throw RangeError('Invalid policy rate change');
 const s=g.state,rate=s.rate+move;
 const endMonth=dates[g.turn+1]?Number(dates[g.turn+1].slice(5,7))-1:12;
 const events=activeIncidents(g);
 const interval=tape(g.seed,12).slice(s.month,endMonth);
 const shocks=scenarioShocks(interval,s.month,events,'observe',s);
 const {quickReply,...prior}=g;
 // A support package stimulates consumption at a cost in prices and credit.
 if(quickReply==='coordinate'){
  shocks[0].world+=.55;
  shocks[0].demandPrices=(shocks[0].demandPrices??0)+.12;
  shocks[0].creditImpulse=(shocks[0].creditImpulse??0)+.22;
 }
 const played=project(s,rate,shocks).slice(1),after=played.at(-1);
 const government=quickReply?governmentReply({...g,context:{government:{id:'president',person:'대통령 한서원'}}},quickReply):null;
 const r={date:dates[g.turn],origin:s,rate,change:rate-s.rate,shocks,incidents:events,endMonth,government,question:{challenge:false}};
 const market=marketResponse(g.market,r,r.question,'conditional',g.politics,0,'decision');
 const politics=updatePolitics(g.politics,{...r,market},after);
 const record={...r,market,politics,points:quickPoints(after,politics)};
 const records=[...g.records,record];
 const quickScore=Math.round(records.reduce((n,row)=>n+row.points,0)/records.length);
 return {...prior,phase:'quick-news',records,market,politics,quickScore,state:after,path:[...g.path,...played]};
}
export function quickNext(g){
 if(!g.quick||g.phase!=='quick-news')throw Error('No quick result');
 const turn=g.turn+1;
 const call=!g.records.some(r=>r.government)&&((turn>=2&&g.state.growth<g.state.capacity-.4)||turn===4);
 return {...g,turn,phase:turn===dates.length?'end':call?'quick-call':'quick'};
}
export function quickAnswer(g,reply){
 if(g.phase!=='quick-call'||!g.quick||!['coordinate','evidence'].includes(reply))throw Error('No call pending');
 return {...g,phase:'quick',quickReply:reply};
}

const quickPct=n=>n.toFixed(2)+'%';
const quickDelta=(n,unit='')=>(n>=0?'+':'−')+Math.abs(n).toFixed(2)+unit;
export function cityMood(s){
 if(s.stress>=42||s.growth<1.05||s.inflation<1.25)return 'storm';
 if(s.inflation>2.5||s.housing>3||s.imbalance>=47||s.fx>1490)return 'heat';
 return 'sun';
}
const cityLabels={heat:'과열 경계',storm:'경기 경보',sun:'안정권'};
export function cityView(s){
 const mood=cityMood(s);
 return '<div class="q-view '+mood+'" role="img" aria-label="서울 · '+cityLabels[mood]+'"><div></div><span>서울 &nbsp; / &nbsp; '+cityLabels[mood]+'</span></div>';
}
export function publicVoice(s,before){
 const delta=k=>s[k]-before[k];
 const loan=delta('loan'),jobs=delta('growth'),prices=inflationDelta(before.inflation,s.inflation),fx=delta('fx');
 const lines=[
  [Math.abs(loan)*2.2,'주택 대출자',loan>0?(s.month%2?'이자 내고 나면 생활비가 빠듯해요.':'대출 갈아탈 때를 놓쳤네요.'):(s.month%2?'이자 부담이 좀 줄겠네요.':'이번 달은 적금을 깰 필요 없겠어요.')],
  [Math.abs(s.housing-before.housing)*1.9,'신혼부부',s.housing>before.housing?'집 보러 갈 때마다 더 비싸네요.':'내 집 마련, 조금 더 기다려 볼까요?'],
  [Math.abs(s.stress-before.stress)*.095,'공장 대표',s.stress>before.stress?'운영 자금 구하기가 쉽지 않아요.':'이제 기계 한 대 더 들일 수 있겠어요.'],
  [Math.abs(jobs)*1.6,'카페 사장',jobs>0?'손님이 늘면 저녁 알바도 뽑아야죠.':'저녁 장사를 계속해야 할지 고민이에요.'],
  [Math.abs(prices)*1.6,'시장 상인',prices>0?'가격표를 또 바꿔야 할까요?':'물가가 덜 오르니 한숨 돌리겠네요.'],
  [Math.abs(fx)*.061,'수입업자',fx>0?'달러로 치를 잔금이 걱정이에요.':'다음 수입 물량은 부담이 덜하겠어요.']
 ];
 const [,person,quote]=lines.sort((a,b)=>b[0]-a[0])[0];
 return {person,quote};
}
function quickNews(s,o){
 const loan=s.loan-o.loan, gap=s.growth-o.growth, inflation=inflationDelta(o.inflation,s.inflation);
 if(s.stress>=42&&s.stress>o.stress)return '금융 불안 확산, 위험 지수 '+s.stress.toFixed(0)+'점';
 if(s.fx>=1490&&s.fx>o.fx)return '원화 약세, 달러당 '+Math.round(s.fx).toLocaleString('ko-KR')+'원';
 if(s.growth<0&&o.growth>=0)return '성장률 마이너스 전환';
 if(Math.abs(inflationDelta(2,s.inflation))<=.1&&Math.abs(inflationDelta(2,o.inflation))>.1)return '물가상승률, 2% 목표 근접';
 if(Math.abs(gap)>.35)return '성장률 '+quickPct(s.growth)+(gap>0?', 경기 반등':', 경기 둔화');
 if(Math.abs(loan)>.15)return '대출금리 '+quickPct(s.loan)+(loan>0?', 이자 부담 확대':', 이자 부담 완화');
 return '물가상승률 '+quickPct(s.inflation)+(inflation===0?' 유지':inflation>0?'로 상승':'로 하락');
}
export function cityReport(g){
 const r=g.records.at(-1),s=g.state,{person,quote}=publicVoice(s,r.origin);
 return '<section class="city-report">'+cityView(s)+'<div class="q-wire"><b>속보</b><strong>'+quickNews(s,r.origin)+'</strong></div><div class="q-voice"><span>'+person+'</span>“'+quote+'”</div></section>';
}
function quickProblem(s,g){
 if(g.quickReply==='coordinate')return '민생 지원 확정, 물가를 잡을까?';
 if(g.quickReply==='evidence')return '정부 지원 없이 경기를 살릴까?';
 const fresh=activeIncidents(g).find(e=>e.start===s.month);
 if(g.turn&&fresh)return incidents[fresh.id].title;
 if(s.stress>=42)return '얼어붙은 자금시장, 금리를 내릴까?';
 if(s.fx>1490)return '흔들리는 원화, 금리를 올릴까?';
 if(s.housing>3||s.imbalance>=47)return '집값과 빚, 지금 잡아야 할까?';
 if(s.inflation>2.4&&s.growth<s.capacity)return '물가를 잡을까, 경기를 살릴까?';
 if(s.inflation>2.4)return '오르는 물가, 금리를 더 올릴까?';
 if(s.growth<s.capacity-.25)return '둔해진 성장, 금리를 내릴까?';
 if(s.inflation<1.75)return '물가가 너무 낮다. 돈을 더 풀까?';
 return '지금의 균형을 지킬 수 있을까?';
}
function quickStats(g,news){
 const r=g.records.at(-1),s=g.state;
 const stats=[['물가상승률',s.inflation,r?.origin.inflation],['성장률',s.growth,r?.origin.growth],['지지율',g.politics.approval,g.records.at(-2)?.politics.approval??55]];
 return '<div class="q-stats">'+stats.map(([k,x,y],i)=>{
  const change=news?(i===0?inflationDelta(y,x):x-y):null;
  const caption=news?(change===0?'보합':quickDelta(change,'%p')):['목표 2%','잠재 '+quickPct(s.capacity),'금융위험 '+Math.round(s.stress)][i];
  return '<div><span>'+k+'</span><strong>'+x.toFixed(i===2?1:2)+'%</strong><small>'+caption+'</small></div>';
 }).join('')+'</div>';
}
function quickCall(g){
 return '<section class="q-phone"><div class="q-dial">'+glyph('phone')+'</div><small>대통령실 직통 전화</small><h1>대통령 한서원</h1><p>“'+(g.state.growth<g.state.capacity?'경기가 식고 있습니다.':'민생 지원 요청이 많습니다.')+'<br>정부도 돈을 풀까요?”</p><button data-action="q-coordinate"><strong>지원에 공조합니다</strong><span>소비 증가 · 물가 상승 압력</span></button><button data-action="q-evidence"><strong>금리로 대응하겠습니다</strong><span>추가 지원 없이 독자 결정</span></button></section>';
}
function quickRates(s){
 const options=availableMoves(s.rate);
 return '<div class="q-rates" role="group" aria-label="기준금리 결정">'+moves.map((m,i)=>{
  const rate=s.rate+m,disabled=!options.includes(m);
  const [kind,title]=m<0?['cut','인하']:m>0?['hike','인상']:['hold','동결'];
  return '<button class="q-rate '+kind+'" data-action="q-rate" data-step="'+i+'"'+(disabled?' disabled':'')+'>'+
   '<span>'+title+'</span><strong>'+(disabled?'—':quickPct(rate))+'</strong><small>'+(m?quickDelta(m,'%p'):'유지')+'</small></button>';
 }).join('')+'</div>';
}
export function quickScreen(g){
 const s=g.state,r=g.records.at(-1),news=g.phase==='quick-news',last=g.turn===7;
 const header='<header class="q-header"><button class="round-control" data-action="home-title" aria-label="타이틀로">'+glyph('back')+'</button><span>빠른 임기 &nbsp; · &nbsp; '+(g.turn+1)+' / 8</span><button data-action="pause" class="round-control" aria-label="메뉴">'+glyph('menu')+'</button></header>';
 const steps='<div class="q-steps">'+dates.map((_,i)=>'<i class="'+(i<=g.turn?'lit':'')+'"></i>').join('')+'</div>';
 let panel;
 if(g.phase==='quick-call')panel=quickCall(g);
 else if(news){
  panel=cityReport(g)+'<div class="q-body"><div class="q-next"><span>'+(r.endMonth-r.origin.month)+'개월 뒤 · 기준금리 '+quickPct(s.rate)+'</span><b>이번 결정 '+r.points+'점</b></div>'+quickStats(g,true)+
  '<button class="q-continue" data-action="q-next">'+(last?'임기 결산':quickNext(g).phase==='quick-call'?glyph('phone')+' 대통령 전화 받기':'다음 결정')+glyph('arrow')+'</button></div>';
 }else{
  const event=activeIncidents(g).find(e=>e.start===s.month);
  const teaser=event&&(g.turn===0||g.quickReply)?incidents[event.id].title:s.fx>1490?'환율 '+Math.round(s.fx).toLocaleString('ko-KR')+'원':'대출금리 '+quickPct(s.loan);
  panel=cityView(s)+'<div class="q-body"><div class="q-next"><span>'+dates[g.turn].slice(0,7).replace('-','년 ')+'월</span><b>'+teaser+'</b></div><h1>'+quickProblem(s,g)+'</h1>'+quickStats(g,false)+'<div class="q-prompt">기준금리 '+quickPct(s.rate)+'</div>'+quickRates(s)+'</div>';
 }
 return '<div class="q-frame">'+header+steps+'<div class="q-stage">'+panel+'</div><button class="q-details" data-action="scorecard">'+glyph('chart')+' 경제 성적표</button></div>';
}
export function quickEnd(g){
 return '<section class="q-replay"><button class="primary" data-action="q-retry">같은 조건으로 재도전</button><button class="secondary" data-action="q-random">새 시나리오</button><button class="secondary" data-action="reset">타이틀로</button></section><details class="panel q-history"><summary>8번의 결정</summary>'+g.records.map(r=>'<div><span>'+r.date+'</span><b>'+quickPct(r.rate)+'</b><span>'+r.points+'점</span></div>').join('')+'</details>';
}
