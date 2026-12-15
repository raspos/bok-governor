import {startInaugural,answerInaugural,inauguralQuestions} from './inaugural.mjs';
import {openFrontPage} from './newspaper.mjs';
import {conferenceFor,conferenceChoices,answerConference,pressReporter} from './press.mjs';
import {metrics,project,calm,neutralRate,derivedMacro,inflationDelta} from './economy.mjs';
import {start,opinions,decide,onward,compare,moves,availableMoves,label,briefs,meetingImpact,reassess,legacyKeys,submitDots,conclude,begin,briefing,respondCrisis,respondGovernment,resolveReview,negotiate} from './game.mjs';
import {dates,scheduleSource} from './schedule.mjs';

import {rateLevels,horizon,openingMarket} from './dots.mjs';
import {incidents,crisisResponses,startScenarios} from './scenarios.mjs';
import {politicalReplies,constituencies,openingPolitics} from './politics.mjs';
import {backgrounds,evidenceNames,getCommittee} from './committee.mjs';
import {historicalVerdict} from './verdict.mjs';
import {currentWatch,watchOutcomes,watchOutcomeLabel} from './watch.mjs';
import {policyPrinciple} from './committee.mjs';
import {chooseGoal,goalOptions,goalPeriod,goalForecast,goalDifficulty,policyMetrics,metricNotes} from './goals.mjs';
import {gameAudio} from './score.mjs';
import {glyph,lobbyScreen,settingsSheet,setupHeading,tactile,toggleVolume,applySwitch} from './lobby.mjs';
import {dailyChallenge,openCareer,recordCareer,careerResult} from './career.mjs';
import {quickStart,quickMove,quickNext,quickAnswer,quickScreen,quickEnd,cityReport,cityView} from './quick.mjs';
import {trackDaily,rankingPanel,openRanking} from './ranking.mjs';
import {openShareCard} from './share.mjs';
import {abilities,abilityStatus,activateAbility,persuasionLeft} from './abilities.mjs';
const notice='물가상승률은 전년 동월 대비입니다. 금리 효과는 게임 속 4개월에 걸쳐 반영됩니다. 실제 경제 전망과는 다릅니다.';
const main=document.querySelector('#main');
const dock=document.querySelector('#game-dock');
const typeVariant=globalThis.location?.hash.match(/^#type=([abc])$/)?.[1]??'a';
if(document.documentElement)document.documentElement.dataset.type=typeVariant;
const key='bok-governor-v2';
let game;
try {
 const saved=JSON.parse(localStorage.getItem(key));
 if(saved?.state && ['quick','quick-news','quick-call','setup','scenario','inaugural','office','crisis','government','meeting','review','dots','press','result','newspaper','end'].includes(saved.phase) && Array.isArray(saved.records) && Array.isArray(saved.path))game=saved;
} catch {}
const newGame=()=>({...start(crypto.getRandomValues(new Uint32Array(1))[0]),phase:'setup'});
game??=newGame();
let titleOpen=game.phase==='setup'||game.phase==='scenario'||globalThis.performance?.getEntriesByType?.('navigation')[0]?.type==='navigate';
let savedTerm=(game.phase==='setup'||game.phase==='scenario')?null:game;
try{document.documentElement?.classList.toggle('reduce-motion',localStorage.getItem('bok-reduce-motion')==='1');}catch{}
let selectedMember=null,argumentMethod=null,meetingStep=game.context?.uiStep??0;
let speakingTurnIndex=0,speakingAutoPlay=true,speakingTimer=null,debateStarted=false,debateRoundCompleted=false,selectedGoalKey='inflation';
const alternativeTo=record=>record?.change===0?(record.origin.rate>=.25?-.25:.25):0;
let focus=game.context?.draft?.focus??'prices', forecast=game.context?.draft?.forecast??'하락', proposal=game.context?.draft?.proposal??0, alternative=alternativeTo(game.records.at(-1)), metric='inflation', saveMessage='';
const value=(k,n)=>n.toLocaleString('ko-KR',{maximumFractionDigits:k==='fx'?0:2,minimumFractionDigits:k==='fx'||k==='stress'?0:2})+metrics[k][1];
const signed=n=>(n>0?'+':'')+n.toFixed(2);
const radio=(name,items,current)=>'<div class="choice">'+items.map(([v,t])=>'<label><input type="radio" '+(name==='goalKey'?'required ':'')+'name="'+name+'" value="'+v+'" '+(String(v)===String(current)?'checked':'')+'>'+t+'</label>').join('')+'</div>';
const button=(action,title,primary=true)=>'<button class="'+(primary?'primary':'secondary')+'" data-action="'+action+'">'+title+'</button>';
function commit(next){
 next=trackDaily(game,next);
 const oldPhase=game.phase;
 const sceneChange=oldPhase!==next.phase;
 game=next;
 if(sceneChange){
  if(game.phase==='end')recordCareer(game);
  tactile(['end','result'].includes(game.phase)?'success':'medium');
  gameAudio.cue(({'quick-news':'news','quick-call':'call',end:'success',result:'success',newspaper:'news',crisis:'alert',government:'alert',inaugural:'start',press:'vote',dots:'vote'})[game.phase]??'page');
 }
 if(game.phase==='setup'||game.phase==='scenario'){render(true);return;}
 if(next.phase!=='setup'&&next.phase!=='scenario')savedTerm=next;
 if(game.phase==='result')alternative=alternativeTo(game.records.at(-1));
 try{localStorage.setItem(key,JSON.stringify(next));saveMessage='';}catch{saveMessage='브라우저 저장을 사용할 수 없습니다. 이 탭에서 플레이를 계속할 수 있습니다.';}
 render(true);
}
function chart(k,series){
 const ns=series.flat().map(s=>s[k]);
 const min=Math.min(...ns), max=Math.max(...ns);
 const colors=['#91642d','#376781'];
 const paths=series.map((path,j)=>{
 const points=path.map((s,i)=>[12+376*i/Math.max(1,path.length-1),113-94*(s[k]-min)/(max-min||1)]);
 return '<polyline points="'+points.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+colors[j]+'" stroke-width="3"/>'+points.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="3" fill="'+colors[j]+'"/>').join('');
 });
 return '<svg class="chart" viewBox="0 0 400 132" role="img" aria-label="'+metrics[k][0]+' 추세"><path d="M12 19H388 M12 65H388 M12 113H388" stroke="#dfd6c8" fill="none"/>'+paths.join('')+'</svg><div class="row muted"><span>최저 '+value(k,min)+'</span><span>최고 '+value(k,max)+'</span></div>';
}

function sparklineSvg(values, {target=null, min=null, max=null, color='#285375', width=160, height=44}={}){
 if(!values||!values.length)return '';
 const all=target!==null?[...values,target]:values;
 const lo=min!==null?min:Math.min(...all);
 const hi=max!==null?max:Math.max(...all);
 const span=hi-lo||1;
 const pad=5, w=width-pad*2, h=height-pad*2;
 const y=v=>Number((pad+h-h*(v-lo)/span).toFixed(1));
 const x=i=>Number((pad+(values.length<=1?w/2:(w*i/(values.length-1)))).toFixed(1));
 const points=values.map((v,i)=>x(i)+','+y(v)).join(' ');
 const lastX=x(values.length-1), lastY=y(values.at(-1));
 let targetLine='';
 if(target!==null){
  const ty=y(target);
  targetLine='<line x1="'+pad+'" y1="'+ty+'" x2="'+(width-pad)+'" y2="'+ty+'" stroke="#b04337" stroke-dasharray="3 3" stroke-width="1.2"><title>물가안정목표: '+target+'%</title></line>';
 }
 return '<svg class="info-sparkline" viewBox="0 0 '+width+' '+height+'" aria-hidden="true">'+targetLine+'<polyline points="'+points+'" fill="none" stroke="'+color+'" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="'+lastX+'" cy="'+lastY+'" r="3.2" fill="'+color+'"/></svg>';
}

function policyDilemmaInfographic(s, prev){
 const macro=derivedMacro(s, prev);
 const inflGap=Number((s.inflation-2.0).toFixed(2));
 const isHighInfl=inflGap>=0.25;
 const isLowInfl=inflGap<=-0.25;
 const isWeakGrowth=macro.gdpGap<=-0.15||macro.cci<99.8;
 const isStrongGrowth=macro.gdpGap>=0.2||macro.cci>100.5;
 const isFinancialStress=s.debt>=4.0||s.stress>=42||s.fx>=1435;

 let dilemmaTitle='통화정책 상충관계 분석';
 let dilemmaType='balance';
 let dilemmaText='';

 if(isHighInfl&&isWeakGrowth){
  dilemmaType='conflict';
  dilemmaTitle='물가 억제 vs 경기 부양 상충 (진퇴양난)';
  dilemmaText='소비자물가 상승률('+s.inflation.toFixed(2)+'%)이 2% 목표를 웃돌아 금리 인상(긴축) 압력이 높지만, GDP갭률('+macro.gdpGap.toFixed(1)+'%)이 마이너스로 실물경기가 잠재 생산을 밑돌아 추가 긴축 시 내수 침체가 깊어지는 딜레마입니다.';
 }else if(isWeakGrowth&&isFinancialStress){
  dilemmaType='conflict';
  dilemmaTitle='경기 부양 vs 금융안정·환율 방어 상충';
  dilemmaText='내수 활력을 위해 금리 인하가 시급하지만, 금리를 내리면 가계부채 누증(신용증가율 '+s.debt.toFixed(1)+'%)과 원화 약세(환율 '+Math.round(s.fx).toLocaleString('ko-KR')+'원)를 자극할 우려가 팽팽히 맞섭니다.';
 }else if(isHighInfl&&isFinancialStress){
  dilemmaType='caution';
  dilemmaTitle='고물가·금융위험 복합 경계 국면';
  dilemmaText='물가 목표 상회와 금융시장 위험이 동시에 높아 긴축적 기조 유지가 불가피하나, 대출금리 상승에 따른 가계와 자영업자의 이자 상환 부담을 면밀히 살펴야 합니다.';
 }else if(isLowInfl&&isWeakGrowth){
  dilemmaType='pivot';
  dilemmaTitle='완화적 통화정책(피벗) 전환 여건';
  dilemmaText='물가가 2%선에 안착하거나 하회하여 통화정책을 완화할 여력이 확보되었으며, 경기 회복을 위한 금리 인하 시점과 폭을 조율하는 단계입니다.';
 }else{
  dilemmaType='balance';
  dilemmaTitle='연착륙을 위한 정교한 균형 조율';
  dilemmaText='물가, 실물경기, 금융시장 지표가 균형을 모색하는 국면입니다. 대내외 리스크와 정책 파급시차를 고려해 중립적 통화정책 기조를 유지해야 합니다.';
 }

 const inflPill=isHighInfl?'<span class="dilemma-pill pill-alert">긴축(인상) 압력 우세</span>':isLowInfl?'<span class="dilemma-pill pill-ease">완화(인하) 여력 확보</span>':'<span class="dilemma-pill pill-neutral">목표(2%) 부근 안정</span>';
 const growthPill=isWeakGrowth?'<span class="dilemma-pill pill-ease">경기 부양(인하) 필요</span>':isStrongGrowth?'<span class="dilemma-pill pill-alert">경기 과열 방지</span>':'<span class="dilemma-pill pill-neutral">잠재성장 수준 유지</span>';
 const stabPill=isFinancialStress?'<span class="dilemma-pill pill-alert">금융불균형·환율 경계</span>':'<span class="dilemma-pill pill-neutral">금융시장 안정 관리</span>';

 return '<div class="dilemma-box dilemma-'+dilemmaType+'">'
  +'<div class="dilemma-header">'
  +'<span class="dilemma-badge">통화정책 3대 영역 딜레마</span>'
  +'<h3>'+dilemmaTitle+'</h3>'
  +'</div>'
  +'<div class="dilemma-triad">'
  +'<div class="triad-item"><div class="triad-topic">물가안정 (Target 2.0%)</div><div class="triad-val">'+s.inflation.toFixed(2)+'% <small>(목표 대비 '+(inflGap>=0?'+':'')+inflGap.toFixed(2)+'%p)</small></div>'+inflPill+'</div>'
  +'<div class="triad-item"><div class="triad-topic">실물경기 (성장·수요)</div><div class="triad-val">전망 '+macro.gdpForecast.toFixed(1)+'% <small>(GDP갭 '+macro.gdpGap.toFixed(1)+'%)</small></div>'+growthPill+'</div>'
  +'<div class="triad-item"><div class="triad-topic">금융안정 (부채·환율)</div><div class="triad-val">가계신용 '+s.debt.toFixed(1)+'% <small>(환율 '+Math.round(s.fx)+'원)</small></div>'+stabPill+'</div>'
  +'</div>'
  +'<p class="dilemma-desc">'+dilemmaText+'</p>'
  +'</div>';
}

function economicInfographics(s, prev){
 const macro=derivedMacro(s, prev);
 const inflGap=Number((s.inflation-2.0).toFixed(2));
 const inflHistory=game.path.map(x=>x.inflation);

 const cardInflation='<article class="info-card info-inflation">'
  +'<div class="info-card-header"><span class="info-tag">물가안정</span><span class="info-sub">한은 공식목표 2.0%</span></div>'
  +'<div class="info-main-metric">'
  +'<strong class="info-val-huge">'+s.inflation.toFixed(2)+'<small>%</small></strong>'
  +'<div class="info-badges">'
  +'<span class="info-badge '+(inflGap>0.2?'badge-alert':inflGap<-0.2?'badge-ease':'badge-neutral')+'">목표 대비 '+(inflGap>=0?'+':'')+inflGap.toFixed(2)+'%p</span>'
  +'<span class="info-badge badge-change">'+scoreChange('inflation', prev?.inflation??s.inflation, s.inflation)+'</span>'
  +'</div></div>'
  +'<div class="info-visual-box"><div class="visual-label">소비자물가 추이 및 2% 기준선 (붉은 점선)</div>'+sparklineSvg(inflHistory, {target:2.0, color:'#b04337', min:1.4, max:4.0})+'</div>'
  +'<p class="info-interpretation">소비자물가 상승률이 2.0% 물가안정목표선 대비 '+(inflGap>=0?'+'+inflGap.toFixed(2)+'%p 웃돌고 있습니다':inflGap.toFixed(2)+'%p 밑돌고 있습니다')+'. 기대인플레이션율은 '+s.expectations.toFixed(1)+'%입니다.</p>'
  +'</article>';

 const gdpGapPercent=Math.max(-100, Math.min(100, macro.gdpGap * 50));
 const cardGrowth='<article class="info-card info-growth">'
  +'<div class="info-card-header"><span class="info-tag">실물경제 및 성장</span><span class="info-sub">2027년 실질 GDP</span></div>'
  +'<div class="info-main-metric">'
  +'<strong class="info-val-huge">'+macro.gdpForecast.toFixed(1)+'<small>%</small></strong>'
  +'<div class="info-badges">'
  +'<span class="info-badge '+(macro.gdpRevision>=0?'badge-good':'badge-alert')+'">직전 대비 '+(macro.gdpRevision>=0?'+':'')+macro.gdpRevision.toFixed(1)+'%p</span>'
  +'<span class="info-badge badge-neutral">'+macro.gdpGapStatus+'</span>'
  +'</div></div>'
  +'<div class="info-visual-box">'
  +'<div class="visual-label">GDP갭률 추정치 ('+macro.gdpGap.toFixed(1)+'%) · 잠재 생산 수준 비교</div>'
  +'<div class="gap-bar-track"><div class="gap-bar-center"></div><div class="gap-bar-fill '+(macro.gdpGap>=0?'gap-positive':'gap-negative')+'" style="width:'+Math.abs(gdpGapPercent)+'%;left:'+(macro.gdpGap>=0?'50%':'calc(50% - '+Math.abs(gdpGapPercent)+'%)')+'"></div></div>'
  +'<div class="gap-bar-labels"><span>-2.0% (수요 침체)</span><span>0% (잠재선)</span><span>+2.0% (경기 과열)</span></div>'
  +'</div>'
  +'<div class="info-submetrics">'
  +'<span><strong>동행지수 순환변동치</strong> '+macro.cci.toFixed(1)+'p <small>('+(macro.cciChange>=0?'+':'')+macro.cciChange.toFixed(1)+'p, '+macro.cciStatus+')</small></span>'
  +'<span><strong>민간소비</strong> '+macro.privateConsumption.toFixed(1)+'% · <strong>설비투자</strong> '+macro.facilityInvestment.toFixed(1)+'%</span>'
  +'</div>'
  +'<p class="info-interpretation">실질 경제활동이 잠재 수준을 '+(macro.gdpGap>=0?'상회하여 수요 견인 압력이 지속되고 있습니다':'밑돌아 내수 부진과 경기 부양 여력이 요구됩니다')+'.</p>'
  +'</article>';

 const stressLevel=s.stress>=60?'위험':s.stress>=40?'경계':'안정';
 const stressColor=s.stress>=60?'#a1382f':s.stress>=40?'#b07931':'#2f6d54';
 const cardStability='<article class="info-card info-stability">'
  +'<div class="info-card-header"><span class="info-tag">금융안정</span><span class="info-sub">가계신용 및 자금시장 리스크</span></div>'
  +'<div class="info-main-metric">'
  +'<strong class="info-val-huge">'+s.debt.toFixed(1)+'<small>%</small></strong>'
  +'<div class="info-badges">'
  +'<span class="info-badge '+(s.debt>=4.5?'badge-alert':s.debt<=3.0?'badge-good':'badge-neutral')+'">가계신용 증가세 '+(s.debt>=4.5?'과열':'완만')+'</span>'
  +'<span class="info-badge badge-change">'+scoreChange('debt', prev?.debt??s.debt, s.debt)+'</span>'
  +'</div></div>'
  +'<div class="info-visual-box">'
  +'<div class="visual-label">금융위험 지수 ('+s.stress.toFixed(0)+'/100) · <strong>'+stressLevel+' 단계</strong></div>'
  +'<div class="stress-bar-track"><div class="stress-bar-fill" style="width:'+s.stress+'%;background:'+stressColor+'"></div></div>'
  +'<div class="stress-bar-labels"><span>0 (안정)</span><span>40 (경계)</span><span>60 (위험)</span><span>100</span></div>'
  +'</div>'
  +'<div class="info-submetrics">'
  +'<span><strong>주택가격 상승률</strong> '+s.housing.toFixed(1)+'%</span>'
  +'<span><strong>은행 대출금리</strong> '+s.loan.toFixed(2)+'%</span>'
  +'</div>'
  +'<p class="info-interpretation">대출금리 상승이 차주의 상환 부담을 높이고 있으나, 가계신용 증가율이 연율 '+s.debt.toFixed(1)+'%로 금융불균형 누증 방어가 요구됩니다.</p>'
  +'</article>';

 const rateSpread=Number((s.rate-s.fed).toFixed(2));
 const cardFx='<article class="info-card info-fx">'
  +'<div class="info-card-header"><span class="info-tag">외환 및 글로벌</span><span class="info-sub">원/달러 및 대외 여건</span></div>'
  +'<div class="info-main-metric">'
  +'<strong class="info-val-huge">'+Math.round(s.fx).toLocaleString('ko-KR')+'<small>원</small></strong>'
  +'<div class="info-badges">'
  +'<span class="info-badge '+(s.fx>=1440?'badge-alert':'badge-neutral')+'">'+(s.fx>=1440?'원화 약세 심화':'외환시장 관리')+'</span>'
  +'<span class="info-badge badge-change">'+scoreChange('fx', prev?.fx??s.fx, s.fx)+'</span>'
  +'</div></div>'
  +'<div class="info-visual-box">'
  +'<div class="visual-label">한·미 기준금리 비교 및 금리차 ('+(rateSpread>=0?'+':'')+rateSpread.toFixed(2)+'%p)</div>'
  +'<div class="fed-spread-box">'
  +'<div class="spread-col"><span>한국 기준금리</span><strong>'+s.rate.toFixed(2)+'%</strong></div>'
  +'<div class="spread-col spread-gap"><span>금리차 역전</span><strong style="color:#b04337">'+(rateSpread>=0?'+':'')+rateSpread.toFixed(2)+'%p</strong></div>'
  +'<div class="spread-col"><span>미국 연방기금금리</span><strong>'+s.fed.toFixed(2)+'%</strong></div>'
  +'</div>'
  +'</div>'
  +'<div class="info-submetrics">'
  +'<span><strong>국제유가(브렌트유)</strong> '+Math.round(s.oil)+'달러</span>'
  +'<span><strong>단기 시장금리</strong> '+value('rate', game.market?.yield??s.rate)+'</span>'
  +'</div>'
  +'<p class="info-interpretation">달러 강세와 한·미 금리차 역전(-'+Math.abs(rateSpread).toFixed(2)+'%p)이 수입물가 상승 압력 및 환율 변동성으로 이어지고 있습니다.</p>'
  +'</article>';

 return '<div class="infographic-dashboard">'
  +'<div class="infographic-grid">'
  +cardInflation+cardGrowth+cardStability+cardFx
  +'</div>'
  +'</div>';
}
function targetValue(k,n){return k==='stress'?n.toFixed(1)+'/100':value(k,n);}
function targetBoundary(g){
 const {key,limit,min}=g;
 if(min!==null&&limit!==null)return targetValue(key,min)+' ~ '+targetValue(key,limit);
 return limit!==null?targetValue(key,limit)+' 이하':targetValue(key,min)+' 이상';
}
const targetDelta=(k,n)=>signed(n)+(metrics[k]?.[1]==='%'?'%p':metrics[k]?.[1]==='/100'?'/100':metrics[k]?.[1]==='p'?'p':metrics[k]?.[1]??'');
function goalPanel(){
 const g=game.context?.goal,term=goalPeriod(game.turn,game.state);
 return '<section class="panel goal-panel"><div class="eyebrow">정책 목표</div><h2>우선 목표</h2><p>'+term.label+'까지 · 모형 '+term.months+'개월</p>'+
 (g?'<p class="goal-number">'+metrics[g.key][0]+' <strong>'+targetValue(g.key,g.from)+' → '+targetBoundary(g)+'</strong></p>':'')+
 '<form id="goal-form"><fieldset><legend>목표 선택</legend>'+radio('goalKey',goalOptions(game.state,term.months).map(o=>[o.key,o.name+' · '+targetBoundary(o)]),g?.key)+'</fieldset><button class="secondary" type="submit">'+(g?'목표 변경':'목표 저장')+'</button></form></section>';
}
function policyPreview(){
 const s=game.state, g=game.context?.goal, term=goalPeriod(game.turn,s);
 const rows=goalForecast(s,term.months), chosen=rows.find(r=>r.move===proposal), held=rows.find(r=>r.move===0);
 const heldMacro=derivedMacro(held.center, s);
 const effects=policyMetrics.map(k=>metrics[k][0]+' '+targetDelta(k,k==='inflation'?inflationDelta(held.center[k],chosen.center[k]):chosen.center[k]-held.center[k])).join(' · ');
 const market=game.context?.watch??currentWatch(game);

 const scenarioCards=rows.map(r=>{
  const c=r.center;
  const m=derivedMacro(c, s);
  const isSelected=r.move===proposal;
  const moveName=label(r.move);
  const badgeClass=r.move<0?'badge-cut':r.move>0?'badge-hike':'badge-hold';

  const inflDiff=inflationDelta(held.center.inflation,c.inflation);
  const gdpDiff=Number((m.gdpForecast-heldMacro.gdpForecast).toFixed(2));
  const gapDiff=Number((m.gdpGap-heldMacro.gdpGap).toFixed(2));
  const debtDiff=Number((c.debt-held.center.debt).toFixed(2));
  const stressDiff=Number((c.stress-held.center.stress).toFixed(1));

  const targetRangeText=g?'<div class="sc-target-range"><small>목표 지표('+metrics[g.key][0]+') 충격 범위: <strong>'+r.range[g.key].map(n=>targetValue(g.key,n)).join(' ~ ')+'</strong></small></div>':'';

  return '<article class="rate-scenario-card '+(isSelected?'forecast-selected':'')+'">'
   +'<div class="sc-header">'
   +'<div class="sc-rate-title"><h4>'+value('rate',r.rate)+'</h4><span class="sc-badge '+badgeClass+'">'+moveName+'</span></div>'
   +(isSelected?'<span class="sc-selected-tag">총재 제안</span>':'')
   +'</div>'
   +'<div class="sc-metrics-table">'
   +'<div class="sc-row '+(g?.key==='inflation'?'sc-goal-row':'')+'"><span class="sc-name">물가상승률</span><strong class="sc-val">'+c.inflation.toFixed(2)+'%</strong><span class="sc-delta '+(inflDiff>0?'d-up':inflDiff<0?'d-down':'d-zero')+'">'+(r.move===0?'기준':targetDelta('inflation',inflDiff))+'</span></div>'
   +'<div class="sc-row '+(g?.key==='growth'?'sc-goal-row':'')+'"><span class="sc-name">성장률 전망</span><strong class="sc-val">'+m.gdpForecast.toFixed(1)+'%</strong><span class="sc-delta '+(gdpDiff>0?'d-up':gdpDiff<0?'d-down':'d-zero')+'">'+(r.move===0?'기준':(gdpDiff>=0?'+':'')+gdpDiff.toFixed(1)+'%p')+'</span></div>'
   +'<div class="sc-row"><span class="sc-name">GDP갭률</span><strong class="sc-val">'+m.gdpGap.toFixed(1)+'%</strong><span class="sc-delta '+(gapDiff>0?'d-up':gapDiff<0?'d-down':'d-zero')+'">'+(r.move===0?'기준':(gapDiff>=0?'+':'')+gapDiff.toFixed(1)+'%p')+'</span></div>'
   +'<div class="sc-row '+(g?.key==='debt'?'sc-goal-row':'')+'"><span class="sc-name">가계신용 증가</span><strong class="sc-val">'+c.debt.toFixed(1)+'%</strong><span class="sc-delta '+(debtDiff>0?'d-up':debtDiff<0?'d-down':'d-zero')+'">'+(r.move===0?'기준':targetDelta('debt',debtDiff))+'</span></div>'
   +'<div class="sc-row '+(g?.key==='stress'?'sc-goal-row':'')+'"><span class="sc-name">금융위험</span><strong class="sc-val">'+c.stress.toFixed(0)+'/100</strong><span class="sc-delta '+(stressDiff>0?'d-up':stressDiff<0?'d-down':'d-zero')+'">'+(r.move===0?'기준':(stressDiff>=0?'+':'')+stressDiff.toFixed(0))+'</span></div>'
   +'</div>'
   +targetRangeText
   +'</article>';
 }).join('');

 const matrix=[
  ['물가상승률','inflation',r=>r.center.inflation.toFixed(2)+'%'],
  ['성장 전망','growth',r=>derivedMacro(r.center,s).gdpForecast.toFixed(1)+'%'],
  ['GDP갭','gap',r=>derivedMacro(r.center,s).gdpGap.toFixed(1)+'%'],
  ['가계신용','debt',r=>r.center.debt.toFixed(1)+'%'],
  ['금융위험','stress',r=>r.center.stress.toFixed(0)+'/100'],
 ];
 const rowCells=fn=>rows.map(r=>'<td class="'+(r.move===proposal?'on':'')+'">'+fn(r)+'</td>').join('');
 const table='<table class="projection-table goal-table" aria-label="금리별 경제 전망"><thead><tr><th>기준금리</th>'+rowCells(r=>value('rate',r.rate))+'</tr></thead><tbody>'+matrix.map(([title,k,fn])=>'<tr class="'+(k===g?.key?'priority':'')+'"><th scope="row">'+title+'</th>'+rowCells(fn)+'</tr>').join('')+'</tbody></table>';
 return table+'<details class="more-forecast"><summary>상세 전망 · '+term.label+'</summary><div class="rate-scenarios-grid forecast-choices">'+scenarioCards+'</div>'+
 (g?'<p class="sc-difficulty-note">'+goalDifficulty(g,rows)+'</p>':'')+
 '<div class="sc-summary-box"><p>동결 대비 '+effects+'</p><p>시장 예상 '+value('rate',market.expected)+' · 격차 '+signed(chosen.rate-market.expected)+'%p</p><small>기본 전망은 추가 충격이 없는 경우입니다. 범위는 유가와 수요 충격을 포함합니다.</small></div></details>';
}

function goalOutcome(record){
 const g=record?.goal,v=record?.goalResult;
 if(!g||!v)return '';
 return '<section class="panel goal-panel"><div class="eyebrow">'+record.date+' 회의</div><h2>정책 목표 · '+(v.met?'달성':'미달')+'</h2><p class="goal-number"><strong>'+metrics[g.key][0]+' '+targetValue(g.key,g.from)+' → '+targetValue(g.key,v.actual)+'</strong> · 목표 '+targetBoundary(g)+'</p>'+
 '<details><summary>목표 변동 요인</summary><p>총재 제안 '+label(record.proposal)+' · 의결 금리 '+value('rate',record.rate)+'</p><p>변화의 비교 기준 · 동결·무충격 '+targetDelta(g.key,v.carry)+' · 금리 제안 '+targetDelta(g.key,v.proposal)+' · 의결과 제안의 차이 '+targetDelta(g.key,v.vote)+' · 충격과 위기 대응 '+targetDelta(g.key,v.shock)+'</p>'+
 '<p>다른 지표의 회의 전후 변화 · '+Object.entries(v.effects).map(([k,n])=>metrics[k][0]+' '+targetDelta(k,n)).join(' · ')+'</p><p class="muted">동결·무충격에서 시작해 금리 제안, 실제 의결, 기록된 충격과 대응을 순서대로 추가한 비교입니다.</p></details></section>';
}
function goalEnd(records){
 const selected=records.filter(r=>r.goalResult);
 if(!selected.length)return '';
 return '<section class="panel goal-panel"><h2>임기 중 목표와 시행 결과</h2><p class="muted">역사적 평가는 임기 중 실제 경기·물가·금융 성과를 중심으로 합니다.</p>'+selected.map(r=>'<details><summary>'+r.date+' · '+metrics[r.goal.key][0]+' · '+(r.goalResult.met?'달성':'미달')+'</summary>'+goalOutcome(r)+'</details>').join('')+'</section>';
}
function newspaperAgenda(){
 const a=game.records.at(-1)?.article;
 if(a?.next!==dates[game.turn])return '';
 return '<aside class="panel agenda"><div class="eyebrow">직전 한강경제 1면 · '+a.date+'</div><h2>'+a.headline+'</h2><p>'+a.issue+'</p></aside>';
}
function indicators(s){
 const macro=derivedMacro(s,game.records?.at(-1)?.origin);
 const list=[
  ['rate',metrics.rate[0],value('rate',s.rate),'한국은행 기준금리'],
  ['inflation',metrics.inflation[0],value('inflation',s.inflation),'전년 동월 대비'],
  ['gdpForecast',metrics.gdpForecast[0],macro.gdpForecast.toFixed(1)+'%',macro.gdpGapStatus+' (GDP갭 '+macro.gdpGap.toFixed(1)+'%)'],
  ['fx',metrics.fx[0],value('fx',s.fx),'달러당 원화값'],
  ['stress',metrics.stress[0],value('stress',s.stress),'금융위험 지수']
 ];
 return '<section class="metrics" aria-label="경제지표">'+list.map(([k,name,val,desc])=>'<button class="metric" data-metric="'+k+'"><span>'+name+'</span><strong>'+val+'</strong><span>'+desc+'</span></button>').join('')+'</section>';
}
function reports(){
 const s=game.state;
 const prev=game.records.at(-1)?.origin??null;
 const macro=derivedMacro(s,prev);
 const baseline=project(s,s.rate,Array.from({length:3},()=>(calm))).at(-1);
 const baseMacro=derivedMacro(baseline,s);

 const dilemma=policyDilemmaInfographic(s, prev);
 const infographics=economicInfographics(s, prev);

 const detailedTables='<details class="infographic-details"><summary>통계청·한국은행 산식 기반 상세 거시경제 통계표 접기/펼치기</summary>'
  +'<div class="grid">'
  +'<section class="panel"><div class="eyebrow">조사국</div><h2>경제전망 및 거시경제 상황 상세</h2>'
  +'<div class="report-lead">'
  +'<strong>2027년 실질 GDP 성장률 전망 '+macro.gdpForecast.toFixed(1)+'%</strong>'
  +'<span class="muted"> (직전 전망 대비 '+(macro.gdpRevision>=0?'+':'')+macro.gdpRevision.toFixed(1)+'%p, 전기비 QoQ '+macro.gdpQoQ.toFixed(2)+'%, 전년동기비 YoY '+macro.gdpYoY.toFixed(1)+'%)</span>'
  +'</div>'
  +'<p><strong>GDP갭률 '+macro.gdpGap.toFixed(1)+'%</strong> · <em>'+macro.gdpGapStatus+'</em> <small class="muted">(게임 모형 추정치)</small><br>'
  +'<strong>경기동행지수 순환변동치 '+macro.cci.toFixed(1)+'</strong> · 전월 대비 '+(macro.cciChange>=0?'+':'')+macro.cciChange.toFixed(1)+'포인트 '+(macro.cciChange>0?'상승':macro.cciChange<0?'하락':'보합')+' ('+macro.cciStatus+', 통계청 산식 기반 추정치)</p>'
  +'<p><strong>민간소비 증가율 '+macro.privateConsumption.toFixed(1)+'%</strong> · <strong>설비투자 증가율 '+macro.facilityInvestment.toFixed(1)+'%</strong></p>'
  +'<div class="muted">3개월 무충격 동결 시 물가 전망 '+value('inflation',baseline.inflation)+', 성장률 전망 '+baseMacro.gdpForecast.toFixed(1)+'% (GDP갭률 '+baseMacro.gdpGap.toFixed(1)+'%) · 실업률 '+value('unemployment',s.unemployment)+'</div>'
  +'</section>'
  +'<section class="panel"><div class="eyebrow">금융시장국</div><h2>시장과 금융안정 상세</h2>'
  +'<p><strong>가계신용 증가율(연율) '+value('debt',s.debt)+'</strong> · <strong>주택가격 상승률 '+value('housing',s.housing)+'</strong></p>'
  +'<p>미국 연방기금금리 '+value('fed',s.fed)+' · 원/달러 환율 '+Math.round(s.fx)+'원<br>은행 연 대출금리 '+value('loan',s.loan)+' · 금융위험 '+value('stress',s.stress)+'</p>'
  +'<div class="muted">원화 약세는 수입물가에, 대출금리는 가계·기업의 상환 부담과 내수 소비에 파급시차를 두고 영향을 줍니다.</div>'
  +'</section>'
  +'</div>'
  +'</details>';

 return '<div class="briefing-infographic-wrap">'+dilemma+infographics+detailedTables+'</div>';
}

function office(){
 const rate=value('rate',game.state.rate);
 return '<section class="office-scene"><div class="office-caption"><div class="eyebrow">'+dates[game.turn].replaceAll('-','. ')+'</div><h1>총재 집무실</h1><p>기준금리 <strong>'+rate+'</strong></p></div><div class="office-hotspots">'+
 button('office-report',glyph('report')+'경제전망 보고서',false)+'<button type="button" class="secondary" data-view="watch">'+glyph('chart')+'BOK워치</button>'+button('office-phone',glyph('phone')+'정부 연락',false)+'<button type="button" class="secondary" data-view="logs">'+glyph('history')+'정책 기록</button>'+button('meeting','금통위 입장'+glyph('arrow'))+'</div></section>'+newspaperAgenda();
}
function showOfficeDocument(kind,trigger){
 const doc=document.createElement('dialog');
 doc.className='office-document';
 const contact=game.records.findLast(r=>r.government)?.government;
 const body=kind==='office-report'?'<p class="document-meta">조사국 · '+dates[game.turn]+' 기준 · 금통위 회의 자료</p>'+indicators(game.state)+riskBrief()+reports():contact?'<p>'+contact.event.person+' · '+contact.event.title+'</p><blockquote>'+contact.event.question+'</blockquote>':'<p>기록된 정부 연락이 없습니다.</p>';
 doc.innerHTML='<div class="row"><h2>'+(kind==='office-report'?'조사국 경제전망':'정부 연락 기록')+'</h2><form method="dialog"><button class="secondary">닫기</button></form></div>'+body;
 doc.addEventListener('close',()=>{doc.remove();trigger.focus();},{once:true});
 document.body.append(doc);doc.showModal();
}
function showBallot(record){
 if(!document.createElement)return;
 const modal=document.createElement('dialog');
 modal.className='ballot-scene';
 const votes=record.runoff??record.votes;
 const ballotMoves=availableMoves(record.origin.rate);
 const counts=ballotMoves.map(move=>votes.filter(v=>v.vote===move).length);
 const adopted=record.proposal===record.change;
 const voteText=(v,i)=>{
  const first=record.votes[i].vote;
  return record.runoff&&first!==v.vote
   ?'<span class="ballot-shift"><small>'+label(first)+' → </small>'+label(v.vote)+'</span>'
   :'<span>'+label(v.vote)+'</span>';
 };
 const portrait=(v,i)=>memberPortrait(i===0?12+['scholar','official','politician'].indexOf(game.background):v.id);
 modal.setAttribute('aria-label','표결 결과');
 modal.innerHTML='<div class="ballot-heading"><div class="eyebrow">'+(record.review?'재의 전 표결':record.runoff?'결선 표결':'표결 결과')+'</div><h2>총재안 '+(adopted?'채택':'미채택')+'</h2></div>'+
 '<div class="ballot-summary" style="--choices:'+counts.length+'">'+counts.map((n,i)=>'<span class="'+(n>=4?'winning':'')+'" aria-label="'+label(ballotMoves[i])+' '+n+'표">'+(ballotMoves[i]===0?'동결':signed(ballotMoves[i])+'%p')+'<b>'+n+'표</b></span>').join('')+'</div>'+
 '<ol class="ballot-roll">'+votes.map((v,i)=>'<li style="--ballot-index:'+i+'">'+portrait(v,i)+'<strong>'+v.name+'</strong>'+voteText(v,i)+'</li>').join('')+'</ol>'+
 '<div class="ballot-rate">'+(record.review?'재의 후 ':'')+'기준금리 <strong>'+value('rate',record.origin.rate)+' → '+value('rate',record.rate)+'</strong></div>'+
 '<div class="ballot-buttons">'+button('scorecard','성적표',false)+'<form method="dialog"><button class="primary">계속</button></form></div>';
 modal.addEventListener('close',()=>{modal.remove();main.focus();},{once:true});
 document.body.append(modal);modal.showModal();
}

function memberPortrait(id){
 return '<span class="member-portrait cast-portrait" style="--cast-x:'+((id%5)*25)+'%;--cast-y:'+(Math.floor(id/5)*50)+'%" aria-hidden="true"></span>';
}

function startSpeakingTimer(){
 stopSpeakingTimer();
 if(typeof window==='undefined'||!window.setInterval)return;
 if(titleOpen||game.phase!=='meeting'||selectedMember!==null||!speakingAutoPlay)return;
 if(speakingTurnIndex===0)return;
 speakingTimer=setInterval(()=>{
  if(!document.hidden&&!document.querySelector('dialog[open]'))advanceSpeakingTurn(1,true);
 },5000);
}
function stopSpeakingTimer(){
 if(speakingTimer){
  clearInterval(speakingTimer);
  speakingTimer=null;
 }
}
function advanceSpeakingTurn(delta=1,isAuto=false){
 const committee=getCommittee(game);
 if(!committee.length)return;
 if(isAuto&&delta===1&&speakingTurnIndex===committee.length){
  speakingAutoPlay=false;
  stopSpeakingTimer();
  debateRoundCompleted=true;
  updateSpeakingDom();
  return;
 }
 if(delta===1&&speakingTurnIndex===committee.length){
  speakingTurnIndex=1;
 } else {
  const totalSpeakers=1+committee.length;
  speakingTurnIndex=(speakingTurnIndex+delta+totalSpeakers)%totalSpeakers;
 }
 if(speakingTurnIndex>0)debateStarted=true;
 updateSpeakingDom();
 if(speakingTurnIndex!==0&&speakingAutoPlay){
  startSpeakingTimer();
 } else {
  stopSpeakingTimer();
 }
}
function updateSpeakingDom(){
 if(typeof document==='undefined')return;
 const turnEl=document.querySelector('#council-speech-turn');
 const openDeck=turnEl?.querySelector('.advanced-deck')?.open;
 const cue=['조사국 보고를 검토하고 이번 회의에서 우선할 지표를 정합니다.','어느 지표를 우선하시겠습니까?','회의 자료에서 금리별 예상 경로를 대조합니다.','좌석을 선택해 위원의 근거를 듣습니다.','의견이 다른 위원에게 근거를 제시할 수 있습니다.'][meetingStep]??'';
 if(turnEl){
  turnEl.outerHTML=councilSpeechTurnPanel(cue);
  if(openDeck&&speakingTurnIndex===0)document.querySelector('.advanced-deck').open=true;
 }
 const chairEl=document.querySelector('.council-chair');
 if(chairEl){
  const isGovSpeaking=selectedMember===null&&speakingTurnIndex===0;
  chairEl.classList.toggle('speaking',isGovSpeaking);
  chairEl.classList.toggle('speaking-turn',isGovSpeaking);
 }
 const membersEl=document.querySelector('#members');
 if(membersEl){
  membersEl.innerHTML=members();
 }
}

function getGovernorSpeechData(state,macro,bgKey,prop,goalKey=game.context?.goal?.key??selectedGoalKey??'inflation',foc=focus,fcast=forecast){
 const bg=backgrounds[bgKey]??backgrounds.scholar;
 const infl=state.inflation.toFixed(2);
 const exp=state.expectations.toFixed(2);
 const gdp=macro.gdpForecast.toFixed(1);
 const gap=macro.gdpGap.toFixed(1);
 const fxNum=Math.round(state.fx).toLocaleString('ko-KR');
 const debt=state.debt.toFixed(1);
 const stress=Math.round(state.stress);
 const goalName=metrics[goalKey]?.[0]??'물가안정';
 const focusName=briefs[foc]??'물가 안정 우선';

 let claimQuote='';
 if(prop>0){
  claimQuote='“'+goalName+' 목표 달성과 '+focusName+'을 위해 기준금리를 ' + Math.abs(prop).toFixed(2) + '%p 인상할 것을 제안합니다.”';
 } else if(prop<0){
  claimQuote='“'+goalName+' 목표 회복과 '+focusName+'을 위해 기준금리를 ' + Math.abs(prop).toFixed(2) + '%p 인하할 것을 제안합니다.”';
 } else {
  claimQuote='“'+goalName+' 상황과 '+focusName+'을 감안하여 기준금리를 현 '+value('rate',state.rate)+' 수준에서 동결할 것을 제안합니다.”';
 }

 let explanation='';
 if(bgKey==='scholar'){
  explanation=prop>0
   ?'“이번 회의에서 최우선 목표로 ‘'+goalName+'’을 두고, ‘'+focusName+'’ 원칙에 따라 거시 모형과 통계를 점검했습니다. 소비자물가 상승률('+infl+'%)과 기대인플레이션('+exp+'%)이 2% 목표를 웃돌고 있으며, 향후 6개월 물가 경로는 ‘'+fcast+'’으로 예상됩니다. 기대물가 고착화를 막기 위해 선제적으로 ' + Math.abs(prop).toFixed(2) + '%p 인상할 것을 제안합니다.”'
   :prop<0
   ?'“거시경제 모형 분석 결과 ‘'+goalName+'’이 시급하며 ‘'+focusName+'’에 집중해야 합니다. 실질 GDP 성장률 전망('+gdp+'%)과 GDP갭률('+gap+'%)이 잠재생산을 밑돌고 있어, 내수 위축 방어와 성장 하방 위험 완화를 위해 ' + Math.abs(prop).toFixed(2) + '%p 인하를 제안합니다. 향후 6개월 물가 경로는 ‘'+fcast+'’으로 전망합니다.”'
   :'“‘'+goalName+'’과 ‘'+focusName+'’ 관점에서 볼 때, 물가상승률('+infl+'%)과 성장률 전망('+gdp+'%, GDP갭 '+gap+'%) 사이의 상충이 큽니다. 정책 시차와 대외 여건을 확인하기 위해 이번 회의는 동결하고, 향후 6개월 물가는 ‘'+fcast+'’ 경로를 점검하겠습니다.”';
 } else if(bgKey==='official'){
  explanation=prop>0
   ?'“정책 조율과 시장 안정 관점에서 ‘'+goalName+'’ 달성을 최우선으로 삼았습니다. 원/달러 환율('+fxNum+'원)과 금융위험 지수('+stress+'점)가 상승하는 가운데 ‘'+focusName+'’에 만전을 기해야 합니다. 6개월 물가 ‘'+fcast+'’ 경로에 대비해 ' + Math.abs(prop).toFixed(2) + '%p 인상으로 대외 신인도를 지키고자 합니다.”'
   :prop<0
   ?'“‘'+goalName+'’ 지원과 ‘'+focusName+'’을 위해 재정과 통화정책의 정밀한 조합이 요구됩니다. 내수 소비와 기업 자금조달 여건을 개선하고 연착륙을 돕기 위해 ' + Math.abs(prop).toFixed(2) + '%p 인하를 제안합니다. 향후 6개월 물가 흐름은 ‘'+fcast+'’으로 평가합니다.”'
   :'“환율('+fxNum+'원), 가계부채('+debt+'%), 대외 금리차가 얽힌 복합 국면에서 ‘'+goalName+'’의 안착을 위해 기준금리를 동결합니다. ‘'+focusName+'’을 점검하며 6개월 물가 ‘'+fcast+'’ 경로를 면밀히 모니터링하겠습니다.”';
 } else {
  explanation=prop>0
   ?'“국민 생활 안정과 ‘'+goalName+'’을 위해 ‘'+focusName+'’에 단호히 대응해야 합니다. 소비자물가('+infl+'%) 부담이 취약계층의 실질소득을 잠식하고 있으므로 고통을 감내하더라도 ' + Math.abs(prop).toFixed(2) + '%p 인상해야 합니다. 6개월 물가 ‘'+fcast+'’ 추세를 조기에 꺾겠습니다.”'
   :prop<0
   ?'“고금리로 인한 서민·자영업자 원리금 상환 부담이 한계입니다. ‘'+goalName+'’ 회복과 ‘'+focusName+'’을 위해 전격적으로 ' + Math.abs(prop).toFixed(2) + '%p 인하해 민생의 숨통을 틔워야 합니다. 향후 6개월 물가는 ‘'+fcast+'’ 안정될 것으로 전망합니다.”'
   :'“물가고와 이자 부담 사이에서 국민의 삶을 지키기 위해 ‘'+goalName+'’의 균형을 잡고자 합니다. ‘'+focusName+'’을 고려해 이번 회의는 동결하고 민생 경제의 추이를 신중하게 지켜보겠습니다.”';
 }

 return {claimQuote,explanation};
}

function getMemberSpeechData(member,opinion,state,macro,prop=proposal){
 const vote=opinion.vote;
 const isHike=vote>0;
 const isCut=vote<0;
 const isHold=vote===0;
 const principle=policyPrinciple(member.id);
 const fxNum=Math.round(state.fx).toLocaleString('ko-KR');
 const infl=state.inflation.toFixed(2);
 const exp=state.expectations.toFixed(2);
 const gdp=macro.gdpForecast.toFixed(1);
 const gap=macro.gdpGap.toFixed(1);
 const debt=state.debt.toFixed(1);
 const stress=Math.round(state.stress);

 let claimQuote='';
 if(opinion.persuaded){
  claimQuote='“총재 제안('+label(vote)+')의 취지를 수용하여 이번 회의에서는 입장을 변경해 '+label(vote)+'을 지지합니다.”';
 } else if(vote===prop){
  claimQuote='“총재께서 제안하신 '+label(prop)+' 안에 찬성합니다. '+opinion.reason+' 측면에서 이번 회의는 '+label(vote)+'이(가) 타당합니다.”';
 } else if(isHike){
  if(member.id===0||member.id===6){
   claimQuote='“총재의 '+label(prop)+' 제안에도 불구하고 물가 안정과 기대인플레이션 안착을 위해 기준금리를 ' + Math.abs(vote).toFixed(2) + '%p 인상해야 합니다.”';
  } else if(member.id===3||member.id===10){
   claimQuote='“총재의 '+label(prop)+' 제안에도 불구하고 원화값 급락과 수입물가 전이 위험을 막기 위해 기준금리를 ' + Math.abs(vote).toFixed(2) + '%p 인상해야 합니다.”';
  } else if(member.id===2||member.id===9){
   claimQuote='“총재의 '+label(prop)+' 제안에도 불구하고 가계부채 누증과 자산시장 불균형을 차단하기 위해 기준금리를 ' + Math.abs(vote).toFixed(2) + '%p 인상해야 합니다.”';
  } else {
   claimQuote='“총재의 '+label(prop)+' 제안 취지와 달리 물가 오름세와 대외 불확실성에 선제 대응하여 기준금리를 ' + Math.abs(vote).toFixed(2) + '%p 인상해야 합니다.”';
  }
 } else if(isCut){
  if(member.id===1||member.id===11){
   claimQuote='“총재의 '+label(prop)+' 제안보다 내수 침체 방어와 고용·취약계층 보호를 위해 기준금리를 ' + Math.abs(vote).toFixed(2) + '%p 인하해야 합니다.”';
  } else if(member.id===7){
   claimQuote='“총재의 '+label(prop)+' 제안보다 차주의 원리금 상환 부담을 덜고 민간소비를 살리기 위해 기준금리를 ' + Math.abs(vote).toFixed(2) + '%p 인하해야 합니다.”';
  } else if(member.id===8){
   claimQuote='“총재의 '+label(prop)+' 제안보다 기업 설비투자와 잠재성장률 회복을 뒷받침하기 위해 기준금리를 ' + Math.abs(vote).toFixed(2) + '%p 인하해야 합니다.”';
  } else {
   claimQuote='“총재의 '+label(prop)+' 제안과 달리 성장세 둔화와 마이너스 GDP갭에 대응하여 기준금리를 ' + Math.abs(vote).toFixed(2) + '%p 인하해야 합니다.”';
  }
 } else {
  if(member.id===2||member.id===9){
   claimQuote='“금융안정과 실물경기 간 상충을 고려하여 기준금리를 현 '+value('rate',state.rate)+' 수준에서 동결해야 합니다.”';
  } else if(member.id===4||member.id===5){
   claimQuote='“기존 긴축의 파급 시차와 대외 여건을 점검하며 기준금리를 현 수준에서 동결해야 합니다.”';
  } else if(member.id===1||member.id===7){
   claimQuote='“물가 불안과 내수 부진이 맞서는 만큼 기준금리를 동결하고 상황을 지켜봐야 합니다.”';
  } else {
   claimQuote='“대내외 경제 불확실성을 감안하여 이번 회의에서는 기준금리를 동결하는 것이 합당합니다.”';
  }
 }

 let explanation='';
 if(opinion.persuaded){
  explanation='“'+principle+'” 원칙을 중시하지만, 총재께서 제시하신 경제지표와 정책 논거를 깊이 검토했습니다. 현재 '+opinion.detail+' 상황에서 통화정책의 일관성과 거시경제 안정을 위해 총재의 제안에 표를 모으기로 결단했습니다.';
 } else {
  switch(member.id){
   case 0:
    explanation=isHike
     ?'“'+principle+'” 원칙에 따릅니다. 소비자물가 상승률이 '+infl+'%이고 기대인플레이션도 '+exp+'%로 목표치(2.0%)를 웃돌고 있습니다. 기대물가가 굳어지면 나중에 더 큰 폭의 긴축 비용을 치러야 하므로, 이번 회의에서 선제적으로 ' + Math.abs(vote).toFixed(2) + '%p 인상해야 합니다.'
     :'“'+principle+'” 원칙에 따라 물가를 보고 있습니다. 현재 물가상승률('+infl+'%)이 점차 안정 범위에 근접하고 있어, 기존 긴축의 물가 둔화 효과를 조금 더 확인하며 동결하는 것이 적절합니다.';
    break;
   case 1:
    explanation=isCut
     ?'“'+principle+'” 원칙을 견지합니다. 실질 GDP 성장률 전망이 '+gdp+'%에 그치고 GDP갭률도 '+gap+'%로 마이너스 상태입니다. 고금리 장기화로 자영업자와 청년층 일자리가 위축되고 내수가 얼어붙고 있어, 신속한 ' + Math.abs(vote).toFixed(2) + '%p 인하로 숨통을 틔워야 합니다.'
     :'“'+principle+'” 입장에서 고용과 내수를 살피고 있습니다. 성장률 전망('+gdp+'%)이 둔화되고 있으나 물가('+infl+'%)와 환율('+fxNum+'원) 불안이 남아있는 상황에서 섣부른 인하는 서민 부담을 키울 수 있어 일단 동결하고 지표를 관찰해야 합니다.';
    break;
   case 2:
    explanation=isHike
     ?'“'+principle+'” 원칙에 따라 금융 불균형을 경계합니다. 가계신용 증가율이 '+debt+'%, 금융위험 지수가 '+stress+'점으로 누적된 부채 리스크가 큽니다. 금리를 올려 자산시장 과열과 추가 차입 유인을 억제하는 정책 신호를 명확히 보내야 합니다.'
     :'“'+principle+'” 관점에서 금융시장 안정성을 진단했습니다. 가계부채 증가율('+debt+'%)이 높으나 급격한 금리 인상은 취약차주의 신용경색을 유발할 수 있습니다. 미시적 금융규제와 거시정책의 파급 효과를 지켜보며 동결로 대응하는 것이 안전합니다.';
    break;
   case 3:
    explanation=isHike
     ?'“'+principle+'” 원칙을 가장 무겁게 봅니다. 현재 원/달러 환율이 '+fxNum+'원대까지 상승하여 수입물가와 외채 조달비용을 끌어올리고 있습니다. 대외 금리차와 환율 변동성을 방치하면 금융 불안으로 번질 수 있어 이번 회의에서 ' + Math.abs(vote).toFixed(2) + '%p 인상으로 원화가치를 방어해야 합니다.'
     :'“'+principle+'” 측면에서 외환시장 동향을 점검하고 있습니다. 환율('+fxNum+'원) 변동성이 높지만 주요국 통화정책 전환 기대와 외환보유액을 고려할 때, 성급한 금리 변동보다는 시장 개입과 거시 지표 추이를 지켜보며 동결하는 것이 타당합니다.';
    break;
   case 4:
    explanation=isHold
     ?'“'+principle+'” 판단을 적용했습니다. 현재 물가상승률('+infl+'%)과 성장률 전망('+gdp+'%, GDP갭 '+gap+'%)이 서로 엇갈리는 복합 국면입니다. 추가 긴축은 설비투자를 꺾고 조기 완화는 물가를 자극하므로, 균형을 잡고 상황을 점검하는 동결이 가장 합리적인 선택입니다.'
     :isHike
     ?'물가('+infl+'%) 상승세가 산업 전반의 원가 부담과 기대심리로 번지는 것을 막기 위해 선제적으로 금리를 ' + Math.abs(vote).toFixed(2) + '%p 인상해야 합니다.'
     :'제조업 가동률과 기업 설비투자가 위축되고 있으므로 금리를 ' + Math.abs(vote).toFixed(2) + '%p 인하해 산업 경쟁력과 경제 활력을 지지해야 합니다.';
    break;
   case 5:
    explanation=isHike
     ?'“'+principle+'” 원칙을 숙고했습니다. 과거 단행된 금리 인상의 파급 효과가 나타나고 있으나 기대인플레이션('+exp+'%)이 여전히 높습니다. 중앙은행의 물가안정 신뢰를 지키고 중기적 정책 여력을 선제적으로 확보하기 위해 추가 ' + Math.abs(vote).toFixed(2) + '%p 인상이 불가피합니다.'
     :'“'+principle+'” 관점에서 볼 때, 지금까지 누적된 긴축 효과가 향후 수개월간 시차를 두고 실물경제에 반영될 것입니다. 정책 시차를 감안하지 않은 추가 조치는 과잉 긴축이 될 수 있으므로 이번 회의는 동결하고 파급 효과를 평가해야 합니다.';
    break;
   case 6:
    explanation=isHike
     ?'“'+principle+'” 원칙에 따라 채권시장과 인플레이션 리스크를 봅니다. 기대물가('+exp+'%)가 안착되지 않으면 시장금리와 자금조달 비용이 왜곡됩니다. 채권시장에 단호한 물가안정 신호를 주기 위해 선제적 ' + Math.abs(vote).toFixed(2) + '%p 금리 인상이 필수적입니다.'
     :'인플레이션 압력('+infl+'%)을 주시하되, 시중 유동성과 채권시장 안정성을 고려하여 이번에는 금리를 현 수준에서 동결하고 시장 반응을 지켜보고자 합니다.';
    break;
   case 7:
    explanation=isCut
     ?'“'+principle+'” 원칙을 최우선합니다. 가계대출 금리가 높은 상황에서 서민·취약차주의 원리금 상환 부담이 한계에 달해 민간소비가 얼어붙고 있습니다. 금리를 ' + Math.abs(vote).toFixed(2) + '%p 낮춰 실질 가처분소득을 보전하고 내수 침체 악순환을 끊어야 합니다.'
     :'차주들의 원리금 상환 부담을 깊이 우려하고 있습니다. 다만 물가('+infl+'%)와 환율('+fxNum+'원) 지표가 여전히 불안하므로, 당장은 금리를 동결하되 향후 물가가 안정되는 대로 신속히 완화 기조로 전환해야 합니다.';
    break;
   case 8:
    explanation=isCut
     ?'“'+principle+'” 입장에서 국가 경제의 미래를 걱정합니다. 고금리로 인해 기업의 R&D와 설비투자 계획이 연쇄 축소되고 있습니다. 잠재성장률이 훼손되기 전에 선제적인 ' + Math.abs(vote).toFixed(2) + '%p 금리 인하로 장기 성장 기반을 마련해야 합니다.'
     :'기업의 장기 투자 여력을 점검하고 있습니다. 물가('+infl+'%)와 대외 리스크가 남아있는 현시점에서는 섣부른 변동보다는 금리를 동결하고 거시 안정성을 유지하는 것이 기업 경영 계획 수립에 더 유리합니다.';
    break;
   case 9:
    explanation=isCut
     ?'“'+principle+'” 원칙에 따릅니다. 금융위험 지수가 '+stress+'점으로 경계 수준이며 한계기업의 부실 위험이 커지고 있습니다. 자금시장 경색이 시스템 리스크로 비화하기 전에 선제적인 ' + Math.abs(vote).toFixed(2) + '%p 금리 인하와 유동성 지원이 병행되어야 합니다.'
     :'“'+principle+'” 관점에서 금융시장 상황을 진단했습니다. 금융위험 지수('+stress+'점)가 높지만, 단순 금리 인하보다는 미시적 유동성 조치로 대응하면서 기준금리는 동결하여 정책 효과를 분리 검증해야 합니다.';
    break;
   case 10:
    explanation=isHike
     ?'“'+principle+'” 입장을 강조합니다. 원/달러 환율이 '+fxNum+'원까지 치솟아 수입물가를 자극하고 있습니다. 글로벌 에너지 가격과 주요국 금리 환경을 볼 때, 환율발 물가 전이 위험을 차단하기 위한 ' + Math.abs(vote).toFixed(2) + '%p 금리 인상이 시급합니다.'
     :'유가와 환율('+fxNum+'원) 추이를 엄밀히 살피고 있습니다. 대외 충격이 점진적으로 완화될 가능성이 있으므로 이번 회의에서는 금리를 동결하고 국제금융시장 흐름을 추가 확인하는 것이 합당합니다.';
    break;
   case 11:
    explanation=isCut
     ?'“'+principle+'” 원칙을 대변합니다. 지방 중소기업들의 대출 이자 부담이 가중되고 공장 가동률과 지역 고용이 급격히 악화되고 있습니다. 지역경제가 무너지지 않도록 금리를 ' + Math.abs(vote).toFixed(2) + '%p 인하해 숨통을 틔워주어야 합니다.'
     :'지역 상권과 중소기업의 고통을 절감하고 있습니다. 다만 물가 오름세('+infl+'%)가 서민 생활물가에 미칠 악영향을 고려하여, 이번 회의는 동결로 인내하고 민생 대책과의 정책 공조를 모색해야 합니다.';
    break;
   default:
    explanation=opinion.detail.endsWith('.')||opinion.detail.endsWith('다')
     ?opinion.detail
     :'현재 '+opinion.detail+' 상황입니다. '+opinion.reason+' 측면에서 이번 회의는 '+label(opinion.vote)+'이(가) 타당하다고 봅니다.';
  }
 }
 return {claimQuote,explanation};
}

function councilSpeechTurnPanel(cue=''){
 const s=game.state;
 const prev=game.records?.at(-1)?.origin??null;
 const macro=derivedMacro(s,prev);
 const committee=getCommittee(game);
 const ops=opinions(s,focus,proposal,forecast,game.market,game);
 if(!committee.length||!ops.length)return '';

 const governorId=12+Math.max(0,['scholar','official','politician'].indexOf(game.background));
 const totalSpeakers=1+committee.length;
 const safeIdx=Math.max(0,Math.min(speakingTurnIndex,totalSpeakers-1));
 const isBlind=safeIdx===0&&!debateStarted&&meetingStep<4;

 const govTab='<button type="button" class="speaker-tab-pill gov-pill'+(safeIdx===0?' active-speaker':'')+'" data-action="speech-turn-0" title="총재 (나) 제안 및 발언">'
  +'<span class="pill-idx">★</span> '
  +'<span class="pill-name">총재(나)</span> '
  +'<span class="pill-vote">'+label(proposal)+'</span>'
  +'</button>';

 const memberTabs=committee.map((m,i)=>{
  const o=ops[i];
  const isRevealed=!isBlind||safeIdx===i+1||o.persuaded;
  const vType=isRevealed?(o.vote>0?'hike':o.vote<0?'cut':'hold'):'';
  const active=safeIdx===i+1?' active-speaker':'';
  const tabVoteLabel=isRevealed?label(o.vote):m.career;
  return '<button type="button" class="speaker-tab-pill'+active+' '+vType+'" data-action="speech-turn-'+(i+1)+'" title="'+m.name+' '+o.role+' 발언 듣기">'
   +'<span class="pill-idx">'+(i+1)+'</span> '
   +'<span class="pill-name">'+m.name+'</span> '
   +'<span class="pill-vote">'+tabVoteLabel+'</span>'
   +'</button>';
 }).join('');

 const allSpeakerTabs=govTab+memberTabs;

 if(safeIdx===0){
  const currentGoalKey=game.context?.goal?.key??selectedGoalKey??'inflation';
  const goalOpts=goalOptions(s,goalPeriod(game.turn,s).months);
  const govSpeech=getGovernorSpeechData(s,macro,game.background??'scholar',proposal,currentGoalKey,focus,forecast);
  const govBadgeClass=proposal>0?'badge-hike':proposal<0?'badge-cut':'badge-hold';
  const govVoteType=proposal>0?'hike':proposal<0?'cut':'hold';

  const govDecisionDeck='<div class="gov-decision-deck">'
   +'<div class="gov-deck-header">'
   +'<span class="deck-badge">총재 제안</span>'
   +'<span class="deck-hint"></span>'
   +'</div>'
   +'<div class="gov-deck-grid">'
   +'<div class="gov-deck-card">'
   +'<div class="deck-card-title"><span class="card-num">1</span> 최우선 정책 목표</div>'
   +'<div class="gov-choice-group">'
   +goalOpts.map(o=>'<button type="button" class="gov-opt-btn '+(currentGoalKey===o.key?'active':'')+'" data-action="gov-set-goal-'+o.key+'"><strong>'+o.name+'</strong><small>'+targetBoundary(o)+'</small></button>').join('')
   +'</div></div>'
   +'<div class="gov-deck-card gov-proposal-selector">'
   +'<div class="deck-card-title"><span class="card-num">2</span> 기준금리 제안</div>'
   +'<div class="gov-choice-group">'
   +availableMoves(s.rate).map(m=>'<button type="button" class="gov-opt-btn '+(m<0?'cut':m>0?'hike':'hold')+(proposal===m?' active':'')+'" aria-pressed="'+(proposal===m)+'" data-action="gov-propose-'+m+'"><strong>'+label(m)+'</strong><small>'+value('rate',s.rate+m)+'</small></button>').join('')
   +'</div>'
   +'<div class="gov-card-subtext"><button type="button" class="btn-subtext-link" data-action="step-2" title="금리별 상세 전망 보기">금리별 전망 비교</button></div>'
   +'</div>'
   +'<div class="gov-deck-card">'
   +'<div class="deck-card-title"><span class="card-num">3</span> 제시할 핵심 근거</div>'
   +'<div class="gov-choice-group">'
   +'<button type="button" class="gov-opt-btn '+(focus==='prices'?'active':'')+'" data-action="gov-focus-prices"><strong>물가안정 우선</strong><small>기대물가·소비자물가</small></button>'
   +'<button type="button" class="gov-opt-btn '+(focus==='activity'?'active':'')+'" data-action="gov-focus-activity"><strong>경기회복 우선</strong><small>성장률·GDP갭률</small></button>'
   +'<button type="button" class="gov-opt-btn '+(focus==='markets'?'active':'')+'" data-action="gov-focus-markets"><strong>금융안정 우선</strong><small>가계부채·환율·위험</small></button>'
   +'</div></div>'
   +'<div class="gov-deck-card">'
   +'<div class="deck-card-title"><span class="card-num">4</span> 6개월 물가 전망</div>'
   +'<div class="gov-choice-group">'
   +'<button type="button" class="gov-opt-btn '+(forecast==='하락'?'active':'')+'" data-action="gov-forecast-하락"><strong>하락</strong><small>2% 목표 수렴</small></button>'
   +'<button type="button" class="gov-opt-btn '+(forecast==='보합'?'active':'')+'" data-action="gov-forecast-보합"><strong>보합</strong><small>현 추세 유지</small></button>'
   +'<button type="button" class="gov-opt-btn '+(forecast==='상승'?'active':'')+'" data-action="gov-forecast-상승"><strong>상승</strong><small>추가 상승 압력</small></button>'
   +'</div></div>'
   +'</div>'
   +(!debateStarted
     ?'<div class="gov-deck-actions">'
       +'<button type="button" class="speech-ctrl-btn btn-gov-speak primary-large" data-action="gov-speak" title="총재 제안을 공식 발표합니다">제안 발표</button>'
       +'<button type="button" class="speech-ctrl-btn btn-gov-start" data-action="gov-start-committee" title="위원 심의로 바로 진행합니다">위원 발언</button>'
       +'</div>'
     :'<div class="gov-deck-actions">'
       +'<button type="button" class="speech-ctrl-btn btn-gov-start primary-large" data-action="gov-start-committee" title="금통위원 6인의 5초 순환 심의를 시작합니다">심의 시작</button>'
       +'</div>')
   +'</div>';

  const govTopControls = !debateStarted
   ?'<button type="button" class="speech-ctrl-btn btn-gov-speak" data-action="gov-speak" title="총재 제안을 공식 발표합니다">제안 발표</button>'
     +'<button type="button" class="speech-ctrl-btn btn-gov-start" data-action="gov-start-committee" title="금통위원 순차 심의 시작">위원 발언 보기 ▶</button>'
   :'<button type="button" class="speech-ctrl-btn btn-gov-start primary-large" data-action="gov-start-committee" title="금통위원 순차 심의 시작">위원 심의 개시 ▶</button>';

  const govStatusTag = !debateStarted
   ?'<span class="speech-timer-tag gov-ready">의장 제안 수립 중</span>'
   :'<span class="speech-timer-tag is-running">총재 제안 발표 완료 · 위원 심의 대기</span>';

  return '<section class="council-voice council-speech-turn" id="council-speech-turn" aria-label="총재 제안">'
   +'<div class="speech-top-bar">'
   +'<div class="speech-title-box">'
   +'<span class="live-dot" aria-hidden="true"></span>'
   +'<span class="speech-header-title">총재 모두발언 <strong>1 / 7</strong></span>'
   +govStatusTag
   +'</div>'
   +'<div class="speech-nav-controls">'
   +govTopControls
   +'</div>'
   +'</div>'
   +'<div class="speech-timer-track"><div class="speech-timer-bar paused" style="width:100%;opacity:.2"></div></div>'
   +'<div class="speaker-tabs-row">'+allSpeakerTabs+'</div>'
   +'<details class="advanced-deck"><summary>제안 다시 조정</summary>'+govDecisionDeck+'</details>'
   +'<div class="speech-dialogue-content">'
   +'<div class="speech-speaker-profile">'
   +memberPortrait(governorId)
   +'<div class="speech-speaker-details">'
   +'<div class="speaker-name-row"><strong class="speaker-name">총재 (나)</strong> <span class="role-badge role-governor">금통위 의장</span> <span class="speaker-vote-tag '+govBadgeClass+'">'+label(proposal)+' 제안</span></div>'
   +'<div class="speaker-meta-row"><span class="meta-tag">출신: '+(backgrounds[game.background]?.name??'저명한 경제학자')+'</span></div>'
   +'<div class="speaker-principle-row"><span class="meta-principle">주안점: '+(backgrounds[game.background]?.focus??'모형과 통계')+'</span></div>'
   +'</div>'
   +'</div>'
   +'<div class="speech-bubble-box">'
   +'<div class="speech-claim-block">'
   +'<span class="claim-label">총재 모두발언</span>'
   +'<div class="claim-body"><strong class="claim-stance '+govVoteType+'">'+govSpeech.claimQuote+'</strong></div>'
   +'</div>'
   +'<div class="speech-explanation-block">'
   +'<span class="explanation-label">제안 이유</span>'
   +'<div class="explanation-body"><p class="explanation-quote">'+govSpeech.explanation+'</p></div>'
   +'</div>'
   +'</div>'
   +'</div>'
   +(cue?'<div class="speech-stage-cue"><small class="muted"><strong>'+((['조사국','총재','조사국','의사국','의사국'][meetingStep])??'의사국')+' 안내:</strong> '+cue+'</small></div>':'')
   +'</section>';
 }

 const memberIdx=safeIdx-1;
 const member=committee[memberIdx];
 const opinion=ops[memberIdx];
 const vote=opinion.vote;
 const voteType=vote>0?'hike':vote<0?'cut':'hold';
 const voteBadgeClass=vote>0?'badge-hike':vote<0?'badge-cut':'badge-hold';
 const principle=policyPrinciple(member.id);
 const speechData=getMemberSpeechData(member,opinion,s,macro,proposal);

 const reactionBox=opinion.persuaded
  ?'<div class="member-reaction-box agreed"><span>🤝 <strong>의견 수정 동조:</strong> 총재의 '+label(proposal)+' 제안을 수용하여 입장을 변경했습니다.</span></div>'
  :vote===proposal
  ?'<div class="member-reaction-box agreed"><span>🤝 <strong>총재 제안 찬성:</strong> 총재의 '+label(proposal)+' 제안에 전적으로 공감합니다.</span></div>'
  :'<div class="member-reaction-box disagreed">'
    +'<div class="disagree-msg">⚠️ <strong>총재 제안과 이견:</strong> 총재는 '+label(proposal)+'을 제안했으나, 본 위원은 '+label(vote)+'을 지지합니다.</div>'
    +'<button type="button" class="btn-persuade-inline" data-action="dialogue-'+member.id+'" title="'+member.name+' 위원과 1:1 대화로 설득">이 위원 1:1 설득하기 💬</button>'
    +'</div>';

 const timerTag=debateRoundCompleted
  ?'<span class="speech-timer-tag is-completed">전원 5초 심의 완료 · 의결/설득</span>'
  :('<span class="speech-timer-tag '+(speakingAutoPlay?'is-running':'is-paused')+'">'+(speakingAutoPlay?'5초 자동 전환 중':'일시정지됨')+'</span>');
 const timerBar=debateRoundCompleted
  ?'<div class="speech-timer-track"><div class="speech-timer-bar paused" style="width:100%;opacity:.35"></div></div>'
  :('<div class="speech-timer-track"><div class="speech-timer-bar '+(speakingAutoPlay?'animating':'paused')+'"></div></div>');

 const agreeCount=ops.filter(o=>o.vote===proposal).length+1;
 const disagreeCount=ops.filter(o=>o.vote!==proposal).length;
 const dissentingMembers=ops.filter(o=>o.vote!==proposal);

 const completePanel=debateRoundCompleted?'<div class="round-complete-panel">'
  +'<div class="round-complete-title">'
  +'<strong>🎯 6인 위원 5초 심의 발언 완료</strong>'
  +'<span class="round-tally">총재안 찬성 '+agreeCount+'인 vs 이견 '+disagreeCount+'인</span>'
  +'</div>'
  +'<p class="round-complete-desc">'
  +'모든 위원의 5초 순환 발언이 1회 종료되었습니다. 이견이 있는 위원을 <strong>1:1 설득</strong>하여 찬성표를 모으거나, 곧바로 <strong>최종 표결</strong>로 넘어가 통화정책을 확정하세요.'
  +'</p>'
  +'<div class="round-complete-actions">'
  +(dissentingMembers.length>0?'<div class="dissent-btn-group"><span class="dissent-group-label">이견 위원 1:1 설득:</span>'
    +dissentingMembers.map(m=>'<button type="button" class="btn-persuade-member-pill" data-action="dialogue-'+m.id+'" title="'+m.name+' 위원과 1:1 대화">💬 '+m.name+' 위원 설득 ('+label(m.vote)+')</button>').join('')
    +'</div>':'<div class="consensus-badge">✨ 만장일치 찬성 구도입니다!</div>')
  +'<button type="button" class="btn-proceed-vote primary-large" data-action="proceed-to-vote" title="위원 심의를 마치고 최종 표결로 이동합니다">최종 표결</button>'
  +'</div>'
  +'</div>':'';

 return '<section class="council-voice council-speech-turn" id="council-speech-turn" aria-label="금통위원 순번 발언">'
  +'<div class="speech-top-bar">'
  +'<div class="speech-title-box">'
  +'<span class="live-dot" aria-hidden="true"></span>'
  +'<span class="speech-header-title">금통위원 심의 발언 <strong>'+(safeIdx+1)+'/'+totalSpeakers+' ('+member.name+' 위원)</strong></span>'
  +timerTag
  +'</div>'
  +'<div class="speech-nav-controls">'
  +'<button type="button" class="speech-ctrl-btn" data-action="speech-prev" title="이전 발언">◀ 이전</button>'
  +'<button type="button" class="speech-ctrl-btn speech-toggle-btn '+(speakingAutoPlay?'btn-pause':'btn-play')+'" data-action="speech-toggle" title="5초 자동 전환 일시정지 또는 재생">'
  +(speakingAutoPlay?'⏸ 5초 정지':'▶ 5초 재생')
  +'</button>'
  +'<button type="button" class="speech-ctrl-btn" data-action="speech-next" title="다음 위원 발언">다음 ▶</button>'
  +'<button type="button" class="speech-ctrl-btn speech-persuade-btn" data-action="dialogue-'+member.id+'" title="'+member.name+' 위원과 1:1 대화 및 설득">1:1 설득 💬</button>'
  +'</div>'
  +'</div>'
  +timerBar
  +'<div class="speaker-tabs-row">'+allSpeakerTabs+'</div>'
  +reactionBox
  +completePanel
  +'<div class="speech-dialogue-content">'
  +'<div class="speech-speaker-profile">'
  +memberPortrait(member.id)
  +'<div class="speech-speaker-details">'
  +'<div class="speaker-name-row"><strong class="speaker-name">'+member.name+'</strong> <span class="role-badge">'+opinion.role+'</span> <span class="speaker-vote-tag '+voteBadgeClass+'">'+label(opinion.vote)+' 지지'+(opinion.persuaded?' · 의견 수정':opinion.vote===proposal?' · 총재안 찬성':' · 이견')+'</span></div>'
  +'<div class="speaker-meta-row"><span class="meta-tag">전문: '+member.career+'</span> · <span class="meta-tag">성향: '+member.philosophy+'</span></div>'
  +'<div class="speaker-principle-row"><span class="meta-principle">원칙: “'+principle+'”</span></div>'
  +'</div>'
  +'</div>'
  +'<div class="speech-bubble-box">'
  +'<div class="speech-claim-block">'
  +'<span class="claim-label">주장</span>'
  +'<div class="claim-body"><strong class="claim-stance '+voteType+'">'+speechData.claimQuote+'</strong></div>'
  +'</div>'
  +'<div class="speech-explanation-block">'
  +'<span class="explanation-label">설명</span>'
  +'<div class="explanation-body"><p class="explanation-quote">'+speechData.explanation+'</p></div>'
  +'</div>'
  +'</div>'
  +'</div>'
  +'<div class="speech-bottom-bar">'
  +'<button type="button" class="btn-proceed-vote" data-action="proceed-to-vote" title="위원 심의를 마치고 최종 표결로 이동합니다">최종 표결</button>'
  +'</div>'
  +(cue?'<div class="speech-stage-cue"><small class="muted"><strong>'+(['조사국','총재','조사국','의사국','의사국','의사국'][meetingStep])+' 안내:</strong> '+cue+'</small></div>':'')
  +'</section>';
}

function councilSeats(){
 const governor=12+Math.max(0,['scholar','official','politician'].indexOf(game.background));
 const isGovSpeaking=selectedMember===null&&speakingTurnIndex===0;
 return '<div class="council-room'+(selectedMember!==null?' has-speaker':'')+'"><button type="button" class="council-chair'+(isGovSpeaking?' speaking speaking-turn':'')+'" data-action="speech-turn-0" title="총재 (나) 제안 및 발언">'+memberPortrait(governor)+'<strong>총재 (나)</strong></button><div class="council-seats" id="members">'+members()+'</div></div>';
}
function members(){
 const isBlind=speakingTurnIndex===0&&!debateStarted&&meetingStep<4;
 const comm=getCommittee(game);
 return opinions(game.state,focus,proposal,forecast,game.market,game).map((v,i)=>{
  const isSpeaking=selectedMember!==null?selectedMember===v.id:speakingTurnIndex===i+1;
  const isRevealed=!isBlind||speakingTurnIndex===i+1||v.persuaded;
  const memberCareer=comm[i]?.career??'위원';
  const tagText=isRevealed?(label(v.vote)+(v.persuaded?' · 의견 수정':'')):(memberCareer);
  return '<button class="council-person seat-'+i+(isSpeaking?' speaking':'')+(speakingTurnIndex===i+1&&selectedMember===null?' speaking-turn':'')+'" type="button" data-action="member-'+v.id+'" aria-pressed="'+(selectedMember===v.id)+'" title="'+v.name+' 위원과 1:1 대화">'+memberPortrait(v.id)+'<span><strong>'+v.name+'</strong> <small>'+tagText+'</small></span></button>';
 }).join('');
}
const meetingSteps=['경제 상황','수치 목표','금리안 비교','위원 입장','설득과 수정'];
function stepButton(n,title){
 return '<button type="button" class="secondary" data-action="step-'+n+'">'+title+'</button>';
}
function meeting(){
 const s=game.state;
 const panel=(n,content)=>'<section class="meeting-stage" '+(n===meetingStep?'':'hidden')+' aria-label="'+(meetingSteps[n]??'')+'">'+content+'</section>';
 const required=game.context?.goal;
 const brief=briefing(game);
 const welcome='<div class="opening-brief"><div><div class="eyebrow">조사국 브리핑</div><h2>'+brief.title+'</h2></div><p>'+brief.detail+'</p></div>';
 const voting=opinions(s,focus,proposal,forecast,game.market,game);
 const allies=1+voting.filter(v=>v.vote===proposal).length;
 const whip='<div class="whip"><strong>'+label(proposal)+' · '+allies+'/7표 예상</strong><span>'+(allies>=4?'과반 확보 예상':'과반까지 '+(4-allies)+'표')+'</span><div class="vote-count" aria-hidden="true">'+Array.from({length:7},(_,i)=>'<i class="'+(i<allies?'yes':'')+'"></i>').join('')+'</div><p>위원을 눌러 설득 · 남은 기회 '+persuasionLeft(game)+'회</p></div>';
 const scene=selectedMember!==null?dialoguePanel():meetingStep===0?welcome:meetingStep===3?councilSpeechTurnPanel(cueForStep()):meetingStep===4?whip:'';
 function cueForStep(){return '';}
 const controls=meetingStep===1?'':'<div class="stage-actions">'+(meetingStep>0?stepButton(meetingStep-1,'이전'):'')+(meetingStep<4?stepButton(meetingStep+1,meetingSteps[meetingStep+1]+' →'):'<button type="button" class="primary btn-proceed-vote" data-action="proceed-to-vote">최종 표결</button>')+'</div>';
 const shortcuts=meetingStep===2&&game.turn>0?'<div class="stage-actions">'+stepButton(4,'위원과 논의')+'<button type="button" class="primary btn-proceed-vote" data-action="proceed-to-vote">최종 표결</button></div>':'';
 const prediction='<fieldset class="guess"><legend>6개월 뒤 물가상승률은?</legend>'+radio('forecast',[['하락','하락'],['보합','보합'],['상승','상승']],forecast)+'</fieldset>';
 const proposalOptions=availableMoves(s.rate).map(x=>[x,'<span>'+(x<0?'인하':x>0?'인상':'동결')+'</span><strong>'+value('rate',s.rate+x)+'</strong><small>'+(x?signed(x)+'%p':'유지')+'</small>']);
 const grounds='<fieldset><legend>설득 근거</legend>'+radio('focus',Object.entries(briefs),focus)+'</fieldset>';
 const dossier=meetingStep===0?'<details class="council-report"><summary>경제 보고서</summary>'+newspaperAgenda()+goalOutcome(game.records.at(-1))+indicators(s)+watchForecastPanel(game.context?.watch??currentWatch(game),null,true)+'</details>':'';
 return '<section class="council-scene step-'+meetingStep+'"><header class="council-title"><div><div class="eyebrow">'+dates[game.turn]+' · 금융통화위원회</div><h1>금통위 회의실</h1></div><p>기준금리 <strong>'+value('rate',s.rate)+'</strong></p></header>'+councilSeats()+
 scene+
 '<details class="council-agenda"><summary>'+(meetingStep+1)+'/5 · '+meetingSteps[meetingStep]+'</summary><ol>'+meetingSteps.map((title,n)=>'<li '+(n===meetingStep?'aria-current="step"':'')+'>'+stepButton(n,(n+1)+'. '+title)+'</li>').join('')+'</ol></details>'+dossier+
 panel(1,goalPanel())+
 '<form id="decision" class="panel decision-desk">'+
 (!required?'<div class="goal-warning" style="display:none"><h2>먼저 이번 회의의 목표를 정하세요</h2></div>':'')+
 panel(2,'<div class="agenda-deck-notice">'+(required?'<p class="goal-number">'+metrics[required.key][0]+' 목표 <strong>'+targetBoundary(required)+'</strong></p>':'')+'</div><fieldset class="rate-choice" style="--choices:'+proposalOptions.length+'"><legend>금리 제안</legend>'+radio('proposal',proposalOptions,proposal)+'</fieldset><div id="policy-preview" aria-live="polite">'+policyPreview()+'</div>'+prediction)+
 panel(4,grounds)+
 '<button type="submit" style="display:none" aria-hidden="true"></button>'+
 '</form>'+
 (meetingStep===4?'<div class="council-ability">'+abilityPanel()+'</div>':'')+shortcuts+controls+'</section>';
}
function comparison(r){
 const actual=project(r.origin,r.rate,r.shocks.slice(0,6));
 const alt=compare(r,alternative);
 const a=actual.at(-1), b=alt.at(-1);
 const unit=metrics[metric][1]==='%'?'%p':metrics[metric][1];
 return '<section class="panel"><div class="eyebrow">평행세계</div><h2>같은 충격, 다른 결정</h2><p class="muted">두 경로는 같은 외부 충격을 받고 각 금리를 6개월간 유지합니다. 이후 회의 결정은 반영하지 않습니다.</p><div class="row"><label>비교 결정 <select id="alternative">'+availableMoves(r.origin.rate).map(d=>'<option value="'+d+'" '+(d===alternative?'selected':'')+'>'+label(d)+'</option>').join('')+'</select></label><label>지표 <select id="metric-select">'+Object.keys(metrics).map(k=>'<option value="'+k+'" '+(k===metric?'selected':'')+'>'+metrics[k][0]+'</option>').join('')+'</select></label></div>'+chart(metric,[actual,alt])+'<div class="key"><span>의결 금리 유지 '+value(metric,a[metric])+'</span><span style="color:#376781">비교 금리 유지 '+value(metric,b[metric])+'</span></div><p class="muted">비교 금리 경로 − 의결 금리 경로 · 1개월 '+signed(alt[1][metric]-actual[1][metric])+' '+unit+' · 2개월 '+signed(alt[2][metric]-actual[2][metric])+' '+unit+' · 6개월 '+signed(b[metric]-a[metric])+' '+unit+'</p></section>';
}
const difference=(k,a,b)=>signed(a[k]-b[k])+(metrics[k][1]==='%'?'%p':metrics[k][1]==='/100'?'/100':metrics[k][1]);
function result(){
 const r=game.records.at(-1), o=r.origin;
 const s=game.state, {held,shocks}=meetingImpact(r);
 const withoutShocks=project(o,r.rate,shocks.map(e=>({...calm,sensitivity:e.sensitivity}))).at(-1);
 const months=r.endMonth-o.month;
 const changes=['inflation','growth','fx','stress','consumption','investment','debt'];
 const macroO=derivedMacro(o);
 const macroS=derivedMacro(s,o);

 const resultDashboard='<div class="summary-figures">'+[
 ['물가상승률',value('inflation',s.inflation),scoreChange('inflation',o.inflation,s.inflation)],
 ['성장 전망',macroS.gdpForecast.toFixed(1)+'%',signed(macroS.gdpForecast-macroO.gdpForecast)+'%p'],
 ['환율',Math.round(s.fx).toLocaleString('ko-KR')+'원',scoreChange('fx',o.fx,s.fx)],
 ['금융위험',s.stress.toFixed(0)+'/100',scoreChange('stress',o.stress,s.stress)]
 ].map(([name,val,diff])=>'<div><span>'+name+'</span><strong>'+val+'</strong><small>'+diff+'</small></div>').join('')+'</div>';
 return cityReport(game)+'<div class="eyebrow">'+r.date+' · '+(r.proposal===r.change?'총재안 채택':'총재안 미채택')+' · '+months+'개월 뒤'+'</div><h1>기준금리 '+value('rate',r.rate)+'</h1>'+resultDashboard+goalOutcome(r)+'<div class="advance-action">'+button('next','신문 1면 보기')+'</div><details class="disclosure result-details"><summary>시장 반응과 표결 기록</summary>'+marketPanel(r)+watchAfter(r)+debateRecord(r)+'<div class="grid"><section class="panel"><h2>표결 기록</h2><table class="table"><thead><tr><th>위원</th><th>최초</th><th>최종</th>'+(r.runoff?'<th>결선</th>':'')+'</tr></thead><tbody>'+r.votes.map((v,i)=>'<tr><td>'+v.name+'</td><td>'+label(v.initial??v.vote)+'</td><td>'+label(v.vote)+'</td>'+(r.runoff?'<td>'+label(r.runoff[i].vote)+'</td>':'')+'</tr>').join('')+'</tbody></table><p class="muted">일곱 위원 중 과반이 찬성한 안으로 의결합니다. 과반이 없을 때는 득표 상위 두 안의 게임 내 결선을 사용합니다.</p></section><section class="panel"><h2>'+months+'개월 뒤 상세 지표</h2><table class="table impact-table"><thead><tr><th scope="col">지표</th><th>회의 전</th><th>결과</th><th>동결 대비</th><th>무충격 대비</th></tr></thead><tbody>'+changes.map(k=>'<tr><th scope="row">'+metrics[k][0]+'</th><td>'+value(k,o[k])+'</td><td>'+value(k,s[k])+'</td><td>'+difference(k,s,held)+'</td><td>'+difference(k,s,withoutShocks)+'</td></tr>').join('')+'</tbody></table><p class="muted">동결 대비는 이번 회의의 결정 효과입니다. 무충격 대비는 같은 금리에서 외부 충격을 빼고 비교한 값입니다. 두 차이는 상호작용을 포함합니다.</p><p>경기를 자극하거나 누르지 않는 모형 금리와의 차이 '+signed(r.rate-neutralRate)+'%p · 기존 금리 수준과 금융 여건은 다음 달에도 영향을 줍니다.</p></section></div>'+priorPolicy(r)+(r.poll?politicalReport(r.poll,'국민 평가 · 정책 신뢰 '+r.market.trust+'/100'):'')+'<div id="comparison">'+comparison(r)+'</div></details>';
}
function log(){
 return '<section class="panel"><div class="eyebrow">총재실 기록</div><h2>정책 일지</h2>'+(game.records.length?'<table class="table"><thead><tr><th>회의</th><th>제안</th><th>의결 금리</th><th>물가 전망</th></tr></thead><tbody>'+game.records.map(r=>'<tr><td>'+r.date+'</td><td>'+label(r.proposal)+'</td><td>'+value('rate',r.rate)+'</td><td>'+r.forecast+'</td></tr>').join('')+'</tbody></table>':'<p>첫 회의가 끝나면 이곳에 정책 기록이 쌓입니다.</p>')+'<p class="muted">재현 시드 '+game.seed+'</p></section>';
}
function model(){
 const guide='<section class="panel play-guide"><h1>게임 방법</h1><h2>빠른 임기</h2><p>동결하거나 0.25%p 또는 0.50%p씩 조정하세요. 물가상승률을 2% 근처로 유지하고 성장과 금융 안정, 지지율을 지키세요.</p><h2>정규 임기 · 오늘의 도전</h2><ol><li>총재와 시나리오를 고르세요.</li><li>취임 기자회견에서 세 질문에 답하세요.</li><li>목표와 금리를 정하고 위원을 설득하세요. 과반은 4표입니다.</li><li>표결 뒤 기자회견을 열고 신문에서 결과를 확인하세요.</li><li>8번의 결정이 끝나면 엔딩과 훈장이 공개됩니다.</li></ol><p>선택은 자동 저장됩니다. 하단 지표를 누르면 성적표가 열립니다.</p></section>';
 return guide+'<details class="panel"><summary>경제 모형</summary><p>'+notice+'</p><p>2027년의 가상 경제입니다. 기준금리의 중립 수준을 2.50%로 가정하고 소비·물가·환율·대출 변화를 계산합니다. 성장률과 GDP갭은 모형 추정치입니다.</p><p>참고 자료 · 한국은행 통화정책 파급 경로와 2027년 회의 공지, FRED FEDFUNDS</p></details>';
}
function ending(){
 if(game.quick)return '<div class="q-ending-banner">'+cityView(game.state)+'<h1 class="end-heading">임기 결산</h1></div>'+careerResult(game)+quickEnd(game);
 const analysis=reassess(game), s=game.state;
 const endMacro=derivedMacro(s);
 const snapshots=[s,analysis.played[12],analysis.played[24]];
 const latest=snapshots[2], control=analysis.legacyControl[24], calmEnd=analysis.calmFuture[24];
 const inherited=legacyKeys.map(k=>'<tr><td>'+metrics[k][0]+'</td><td>'+value(k,s[k])+'</td><td>'+difference(k,s,analysis.baseline)+'</td></tr>').join('');
 const outcomes=['inflation','growth','stress','fx'].map(k=>'<tr><td>'+metrics[k][0]+'</td>'+snapshots.map(t=>'<td>'+value(k,t[k])+'</td>').join('')+'</tr>').join('');
 const attribution=['inflation','growth','stress','debtStock','imbalance'].map(k=>'<tr><td>'+metrics[k][0]+'</td><td>'+difference(k,latest,control)+'</td><td>'+difference(k,latest,calmEnd)+'</td></tr>').join('');
 return '<h1 class="end-heading">임기 결산</h1>'+careerResult(game)+rankingPanel(game)+'<section class="end">'+button('review','결정 비교',false)+button('reset','타이틀로')+'</section>'+endNewspaper(analysis)+lastPolicyReview(analysis)+newspaperArchive()+inauguralReview()+goalEnd(game.records)+pressArchive(game.records)+watchEnd(analysis)+'<div class="grid"><section class="panel"><h2>2027년 정책이 남긴 유산</h2><table class="table"><thead><tr><th>상태</th><th>12월 말</th><th>연중 동결 대비</th></tr></thead><tbody>'+inherited+'</tbody></table><p class="muted">비교 기준은 같은 2027년 충격 아래 시작 금리를 유지한 경제입니다.</p></section><section class="panel"><h2>2029년 역사적 재평가</h2><table class="table"><thead><tr><th>지표</th><th>2027</th><th>2028</th><th>2029</th></tr></thead><tbody>'+outcomes+'</tbody></table><p class="muted">2028~2029년은 공통 후임 정책으로 중립금리 '+value('rate',neutralRate)+'를 유지하는 가상 경로입니다.</p></section></div><section class="panel"><h2>2029년 성과를 바꾼 요인</h2><table class="table"><thead><tr><th>지표</th><th>물려준 경제 상태의 영향</th><th>2028~2029년 충격의 영향</th></tr></thead><tbody>'+attribution+'</tbody></table><p class="muted">유산의 영향은 2027년 말에 네 가지 누적 상태만 연중 동결 수준으로 바꾼 경로와 비교합니다. 외부 충격의 영향은 같은 유산에서 2028~2029년 충격을 제거한 경로와 비교합니다.</p></section>'+communicationEnding(analysis.communication)+'<div id="comparison">'+comparison(game.records.at(-1))+'</div></details>';
}
function dotRows(release,previous){
 const bounds=[release.current,previous?.current??release.current,...release.counts.map(r=>r.rate),...(previous?.counts??[]).map(r=>r.rate)];
 const levels=rateLevels.filter(r=>r>=Math.min(...bounds)&&r<=Math.max(...bounds)).reverse();
 return '<div class="dot-charts">'+[release,previous].filter(Boolean).map(d=>{
 const counts=new Map(d.counts.map(row=>[row.rate,row.count]));
 const rows=levels.map(rate=>{
 const count=counts.get(rate)??0;
 const markers=[rate===d.current?'현행':'',rate===d.median?'중앙값':''].filter(Boolean).join(' · ');
 return '<div class="dot-row '+(rate===d.current?'dot-current':'')+'"><span>'+value('rate',rate)+'</span><span class="dot-track" aria-label="'+count+'개">'+Array.from({length:count},()=>'<i aria-hidden="true"></i>').join('')+'</span><span class="dot-count">'+count+'</span></div>'+(markers?'<div class="dot-marker">'+value('rate',rate)+' '+markers+'</div>':'');
 }).join('');
 return '<section><h3>'+d.date.slice(0,7)+' 발표</h3><p class="muted">'+d.target+' 기준금리 수준</p><div class="dot-axis">기준금리 <span>점 개수 →</span></div>'+rows+'<p class="muted">인하 '+d.lower+' · 동결 '+d.same+' · 인상 '+d.higher+' / 21점</p></section>';
 }).join('')+'</div>';
}
function officialDots(release,previous){
 return '<section class="panel dot-panel"><h2>6개월 후 조건부 금리전망</h2>'+
 (previous?'<p>직전 발표 대비 중앙값 '+signed(release.median-previous.median)+'%p · 인하 '+(release.lower-previous.lower)+'점 · 동결 '+(release.same-previous.same)+'점 · 인상 '+(release.higher-previous.higher)+'점</p>':'')+
 dotRows(release,previous)+'<p class="muted">7명의 위원이 각각 제시한 3개 점의 익명 집계입니다. 각 점은 경제 여건에 따른 전망이며 미래 금리 결정이나 약속을 뜻하지 않습니다. 전망 분포는 각 발표의 현행 금리를 기준으로 읽습니다.</p></section>';
}
function dotsEntry(){
 const r=game.pending;
 const options=rateLevels.map(rate=>'<option value="'+rate+'" '+(rate===r.rate?'selected':'')+'>'+value('rate',rate)+'</option>').join('');
 const market=game.market??openingMarket;
 const previous=game.records.filter(x=>x.dots).at(-1)?.dots;
 return '<section class="panel"><div class="eyebrow">'+r.date+' / 기준금리 '+value('rate',r.rate)+'</div><h1>총재의 점도표</h1><p>'+horizon(r.date)+' 금리 전망을 세 개 고르세요. 중복 선택 가능</p><p class="muted">발표 전 시장의 6개월 예상 금리 '+value('rate',market.expected)+(previous?' · 직전 점도표 중앙값 '+value('rate',previous.median):'')+'</p><form id="dot-form"><div class="dot-inputs">'+[1,2,3].map(n=>'<label>전망 '+n+' <select name="dot-'+n+'">'+options+'</select></label>').join('')+'</div><button class="primary" type="submit">전망 발표</button></form></section>';
}

function pressArchive(records){
 return '<section><h2>임기 중 공개 발언</h2>'+records.filter(r=>r.conference?.answers.length).map(r=>'<details class="panel"><summary>'+r.date+' 기자회견 기록</summary><p>'+r.pressSummary.headline+'</p>'+pressTranscript(r.conference)+'</details>').join('')+'</section>';
}
function pressTranscript(c){
 return '<ol class="press-transcript">'+c.answers.map(a=>'<li><strong>'+a.reporter+'</strong><p>'+a.question+'</p><blockquote>'+a.text+'</blockquote></li>').join('')+'</ol>';
}

function inauguralScreen(){
 const r=game.inaugural, n=r.answers.length, q=inauguralQuestions(r.indicators, r.scenario??game.scenario??'standard')[n];
 return '<section class="panel inaugural"><h1>신년 기자간담회</h1><figure class="press-stage"><div class="scene scene-press" aria-hidden="true"></div></figure><section class="press-question"><div class="eyebrow">질문 '+(n+1)+' / 3</div><h2>'+q.reporter+'</h2>'+
 '<p>'+q.question+'</p>'+
 '<form id="inaugural-form"><fieldset><legend>답변</legend>'+q.choices.map(a=>'<label class="press-option"><input type="radio" name="answer" value="'+a.id+'" required><span><strong>'+a.label+'</strong><small>'+a.text+'</small></span></label>').join('')+'</fieldset><button class="primary" type="submit" disabled>'+(n===2?'집무실 입장':'다음 질문')+'</button></form></section></section>';
}
function inauguralReview(){
 const r=game.inaugural;
 if(!r)return '';
 const enacted=game.records.map(x=>value('rate',x.rate)).join(' → ');
 return '<section class="panel"><h2>취임 발언과 실제 임기</h2><p>'+r.date+' · 당시 기준금리 '+value('rate',r.rate)+'</p>'+r.answers.map(a=>'<blockquote>'+a.text+'</blockquote>').join('')+'<p>실제 의결 경로 '+enacted+'</p><p>취임 발언과 실제 의결을 비교해 정책이 여건에 따라 어떻게 달라졌는지 확인할 수 있습니다.</p></section>';
}
function pressScreen(){
 const r=game.pending,c=conferenceFor(game),q=c.queue[c.answers.length];
 const choices=q?conferenceChoices(game,q):[];
 return '<section class="panel"><h1>기자회견</h1><figure class="press-stage"><div class="scene scene-press" aria-hidden="true"></div></figure><details class="press-opening"><summary>총재 모두발언 · '+value('rate',r.rate)+'</summary><p>'+Object.values(c.opening).join('</p><p>')+'</p></details>'+
 (q?'<section class="press-question" aria-live="polite"><h2>'+(q.id==='follow'?'추가 질문 · '+pressReporter(q):pressReporter(q))+'</h2><p>'+q.question+'</p><form id="qa-form"><fieldset><legend>총재 답변</legend>'+choices.map((a,i)=>'<label class="press-option"><input type="radio" name="answer" value="'+a.id+'" '+(i===0?'checked':'')+'><span><strong>'+a.label+'</strong><small>'+a.text+'</small></span></label>').join('')+'</fieldset><button class="primary" type="submit">답변 발표</button></form></section>':'<form id="press-form"><button class="primary" type="submit">시장 반응 보기</button></form>')+
 (c.answers.length?'<details><summary>발표한 답변 '+c.answers.length+'건</summary>'+pressTranscript(c)+'</details>':'')+'</section>'+
 (r.dots?officialDots(r.dots,game.records.filter(item=>item.dots).at(-1)?.dots):'');
}

function newspaperArchive(){
 const articles=game.records.filter(r=>r.article);
 return articles.length?'<section class="panel newspaper-archive"><h2>2027년 한강경제 1면 연대기</h2>'+articles.map(r=>'<details><summary>'+r.article.date+' · '+r.article.headline+'</summary><p>당시 의결 '+value('rate',r.rate)+(r.goalResult?' · 목표 '+(r.goalResult.met?'달성':'미달'):'')+'</p>'+r.article.body.map(p=>'<p>'+p+'</p>').join('')+'</details>').join('')+'</section>':'';
}
function newspaperScreen(){
 const a=game.records.at(-1).article;
 const date=new Intl.DateTimeFormat('ko-KR',{dateStyle:'full',timeZone:'UTC'}).format(new Date(a.date));
 const featured=a.indicators.find(i=>i.key===a.topic);
 const number=featured?'<p class="front-highlight"><span>'+featured.name+'</span><strong>'+featured.before.toFixed(2)+featured.unit+' → '+featured.after.toFixed(2)+featured.unit+'</strong></p>':'';
 const rows=a.indicators.slice(0,5).map(i=>'<li><strong>'+i.name+'</strong><span>'+i.before.toFixed(2)+i.unit+' → '+i.after.toFixed(2)+i.unit+'</span></li>').join('');
 const forecast=a.watch?'<p>다음 금통위 · '+a.next+'</p><p>'+watchOutcomes.map(k=>watchOutcomeLabel(k)+' '+a.watch.probabilities[k]+'%').join(' · ')+'</p>':'<h2>후임 정책에 남은 과제</h2>';
 return (a.flash?'<aside class="verdict-turn"><strong>긴급 속보</strong><p>'+a.flash+'</p></aside>':'')+
 '<article class="front-page"><header><p>종합 1면 · 2027년 게임 속 가상 기사</p><div class="masthead press-name">한강경제</div><p>'+date+'</p></header><h1>'+a.headline+'</h1><p class="front-deck">'+a.secondary.join('<br>')+'</p><div class="front-columns"><div class="front-story"><div class="front-photo" aria-hidden="true"></div><p>'+a.body[0]+'</p><details><summary>기사 전문</summary>'+a.body.slice(1).map(p=>'<p>'+p+'</p>').join('')+'</details>'+'</div><aside><details><summary>지표 변화</summary>'+number+(a.trend?.length?chart(a.topic,[a.trend]):'')+'<ul class="front-figures">'+rows+'</ul></details></aside></div><footer>'+forecast+button('next',a.next?'다음 금통위':'임기 결산')+'</footer></article>';
}
function marketPanel(r){
 const m=r.market;
 if(!m)return '';
 const explanation=r.question.challenge?(m.explained?'여건 변화에 근거한 설명이 전망 수정의 신뢰를 뒷받침했습니다.':'직전 경로와 차이가 나는 신호에 대해 시장이 충분한 근거를 확인하지 못했습니다.'):'';
 const previous=game.records.at(-2)?.market?.trust, before=game.records.at(-3)?.market?.trust;
 const change=Number.isFinite(previous)&&m.trust!==previous?(m.trust>previous?'직전 회의보다 신뢰가 높아졌습니다.':'직전 회의보다 신뢰가 낮아졌습니다.'):'직전 회의 대비 신뢰 변화 없음';
 const recovery=Number.isFinite(before)&&previous<before&&m.trust>previous?'<p class="trust-recovery">직전 신뢰 하락 이후 '+(m.trust-previous)+'점 회복</p>':'';
 return '<section class="panel dot-panel"><h2>발표 직후 시장 반응</h2>'+recovery+'<p>6개월 예상 기준금리 '+value('rate',m.expected)+' ('+signed(m.shift)+'%p) · 단기 시장금리 '+value('rate',m.yield)+' ('+signed(m.yieldShift)+'%p) · 정책 신뢰 '+m.trust+'/100</p><p>'+ (Number.isFinite(previous)?change:'')+'</p><p class="muted">'+(r.dots?'점도표 기준 기존 기대와의 격차 '+signed(m.dotSurprise)+'%p · ':'')+'의결 금리의 예상 대비 차이 '+signed(m.policySurprise)+'%p. '+explanation+'</p></section>';
}
function dotHistory(){
 const releases=game.records.filter(r=>r.dots).map(r=>r.dots);
 return '<h1>점도표 발표 이력</h1>'+(releases.length?releases.map((r,i)=>officialDots(r,releases[i-1])).reverse().join(''):'<p>2·5·8·11월 회의에서 공식 조건부 전망을 발표합니다.</p>');
}
function communicationEnding(e){
 if(!e.releases)return '';
 return '<section class="panel dot-panel"><h2>'+e.title+'</h2><p>총재 전망 중앙값 기준 · 현행 금리보다 높은 발표 '+e.above+'회 · 낮은 발표 '+e.below+'회 · 여건을 설명한 전망 수정 '+e.flexible+'회</p><p>2027년 말 정책 신뢰 '+e.trust+'/100 · 발표 직후 예상금리 평균 변동 '+e.volatility.toFixed(2)+'%p · 근거가 부족한 상충 신호 '+e.unexplained+'회</p><p class="muted">2029년 재평가에 남긴 소통 기록입니다. 이후의 모형 금리는 후임 정책 가정에 따릅니다.</p></section>';
}
function setupScreen(){
 const profiles=['경제학자','경제 관료','정치인'];
 return '<section class="appointment">'+setupHeading(1,'총재 선택')+
 '<div class="candidates">'+Object.keys(backgrounds).map((id,i)=>
 '<button class="candidate" data-action="background-'+id+'"><span class="portrait-frame">'+memberPortrait(12+i)+'</span>'+
 '<span class="candidate-details"><strong>'+profiles[i]+'</strong><span>'+backgrounds[id].focus+'</span>'+
 '<b>'+glyph(['chart','bank','trophy'][i])+abilities[id].name+'</b></span><span class="choose">'+glyph('arrow')+'</span></button>').join('')+'</div></section>';
}
function scenarioScreen(){
 return '<section class="appointment scenario-select">'+setupHeading(2,'시나리오 선택')+
 '<div class="cases">'+Object.values(startScenarios).map((sc,i)=>
 '<button data-action="scenario-'+sc.id+'"><span class="case-icon">'+glyph(sc.id)+'</span>'+
 '<span class="case-title">'+sc.name.replace(/^[①-⑤] /,'')+(i===0?'<em>추천</em>':'')+'</span><span class="case-data">'+sc.subtitle+'</span>'+glyph('arrow')+'</button>').join('')+'</div>'+
 '<button class="random-case" data-action="scenario-random">'+glyph('dice')+'무작위로 시작</button></section>';
}

function riskBrief(g=game){
 const b=briefing(g),last=g.records.at(-1);
 const previous=last?'<p class="muted">직전 의결 '+value('rate',last.rate)+' · 회의 이후 물가 '+difference('inflation',g.state,last.origin)+' · 성장 '+difference('growth',g.state,last.origin)+' · 외환 '+difference('fx',g.state,last.origin)+'</p>':'';
 const late=g.turn>=6?'<p class="muted">남은 의결 '+(8-g.turn)+'회 · 11월 금리의 누적 효과와 2028년 5월 조건부 전망은 역사 평가에서 다시 확인합니다.</p>':'';
 const macro=derivedMacro(g.state,last?.origin);
 return '<section class="panel risk-brief"><h2>'+b.title+'</h2><p>'+b.detail+'</p>'+'<p class="muted">성장률 전망 '+macro.gdpForecast.toFixed(1)+'% (GDP갭률 '+macro.gdpGap.toFixed(1)+'%, '+macro.gdpGapStatus+') · 기대인플레이션 '+value('expectations',g.state.expectations)+'</p>'+previous+late+(g.market?'<p class="muted">시장이 반영한 6개월 예상 금리 '+value('rate',g.market.expected)+' · 단기 시장금리 '+value('rate',g.market.yield)+'</p>':'')+'</section>';
}
function crisisScreen(){
 const events=game.context.events;
 return '<section class="panel crisis"><div class="eyebrow">긴급 경제 속보 / '+dates[game.turn]+'</div><h1>위기 대응 회의</h1><div class="crisis-backdrop" aria-hidden="true"></div>'+
 events.map(e=>{const d=incidents[e.id];return '<h2>'+d.title+'</h2><p>'+d.why+' · 남은 영향 '+(e.start+d.duration-game.state.month)+'개월</p>';}).join('')+
 '<form id="crisis-form"><fieldset><legend>대응 선택</legend>'+radio('response',Object.entries(crisisResponses).map(([k,[title,desc]])=>[k,'<span><strong>'+title+'</strong><br><small>'+desc+'</small></span>']),'observe')+'</fieldset><button class="primary" type="submit">대응 확정</button></form></section>';
}
function governmentScreen(){
 const e=game.context.government,b=backgrounds[game.background];
 const replies=Object.entries(politicalReplies[e.id]).map(([k,v])=>[k,k==='coordinate'&&b?b.government:v]);

 return '<section class="panel government '+(e.id==='president'?'government-president':e.id==='hearing'?'government-hearing':'government-ministry')+'"><div class="eyebrow">'+e.title+' / '+dates[game.turn]+'</div><h1>'+e.person+'</h1><div class="political-backdrop" aria-hidden="true"></div><div class="government-document"><span>'+(e.id==='president'?'대통령실 · 비공개 회동 기록':e.id==='hearing'?'국회 · 공개 질의 기록':'정부 · 정책 연락')+'</span><blockquote>“'+e.question+'”</blockquote></div><form id="government-form"><fieldset><legend>총재 답변</legend>'+radio('governmentReply',replies,replies[0][0])+'</fieldset><button class="primary" type="submit">금통위 입장</button></form></section>';
}
function reviewScreen(){
 const r=game.pending;
 return '<section class="panel crisis"><div class="eyebrow">공식 공표 / 한국은행법 제92조</div><h1>금통위 재의 요구</h1><p>재정경제부장관이 정부 경제정책과의 상충을 이유로 '+value('rate',r.rate)+' 의결의 재의를 요구했습니다. 같은 안을 위원 5명 이상이 다시 찬성하면 대통령이 최종 결정합니다.</p><form id="review-form"><fieldset><legend>재의에서 행사할 총재의 표</legend>'+radio('motion',availableMoves(r.origin.rate).map(d=>[d,label(d)]),r.change)+'</fieldset><button class="primary" type="submit">재의 표결 실시</button></form></section>';
}
function politicalReport(p,heading='국민 평가 · 가상 여론 지표'){
 if(!p)return '';
 return '<section class="panel political-report '+(p.change<=-2?'poll-drop':'')+'"><div class="eyebrow">한강경제 / 게임 시뮬레이션</div><h2>'+(p.change<=-2?'하락한 지지도 · ':'')+heading+'</h2><p>국민 지지도 <strong>'+p.approval.toFixed(1)+'/100</strong>'+(Number.isFinite(p.change)?' ('+signed(p.change)+'점)':'')+' · 독립성 인식 '+p.independence.toFixed(1)+' · 정부 공조 '+p.coordination.toFixed(1)+' · 금융시장 신뢰 '+p.confidence.toFixed(1)+'</p><table class="table"><thead><tr><th>계층</th><th>가상 지지도</th></tr></thead><tbody>'+Object.entries(constituencies).map(([k,v])=>'<tr><td>'+v+'</td><td>'+p.groups[k].toFixed(1)+'</td></tr>').join('')+'</tbody></table><p class="muted">'+(p.factors??[]).map(f=>f.name+' '+signed(f.v)).join(' · ')+'</p></section>';
}
function priorPolicy(r){
 const s=r.origin;
 const base=project(s,r.rate,r.shocks.slice(0,r.endMonth-s.month)).at(-1);
 const washed={...s,gaps:s.gaps.map(()=>0)};
 const noCarry=project(washed,r.rate,r.shocks.slice(0,r.endMonth-s.month)).at(-1);
 const nextRisk=briefing(game);
 const events=(r.incidents??[]).map(e=>incidents[e.id]?.title).filter(Boolean);
 const noNewIncidents=r.baseShocks?project(s,r.rate,r.baseShocks.slice(0,r.endMonth-s.month)).at(-1):null;
 return '<section class="panel risk-brief"><h2>다음 회의에 남은 쟁점</h2><p>'+nextRisk.title+' · '+nextRisk.detail+'</p><p>과거 금리가 경기를 자극하거나 억제한 누적 영향 · 물가 '+difference('inflation',base,noCarry)+' · 성장 '+difference('growth',base,noCarry)+'</p>'+(events.length?'<p>이번 구간 사건 · '+events.join(' · ')+' / 대응 '+crisisResponses[r.response][0]+'</p><p class="muted">사건과 대응을 제외한 경로 대비 · 물가 '+difference('inflation',base,noNewIncidents)+' · 성장 '+difference('growth',base,noNewIncidents)+' · 금융 위험 '+difference('stress',base,noNewIncidents)+'</p>':'')+(r.government?'<p class="muted">정부 협의 · '+(r.government.justified?'경제적 근거를 제시했습니다.':'경제적 근거가 충분히 전달되지 않았습니다.')+'</p>':'')+(r.review?'<p>재의 · 동일 안 '+r.review.support+'표 · '+(r.review.president?'대통령 '+r.review.president:'대체안 결선')+'</p>':'')+'</section>';
}
function endNewspaper(analysis){
 const verdict=historicalVerdict(game,analysis), s=verdict.score;
 const scores=[['2% 물가 목표와의 평균 거리',s.inflationError,'%p'],['잠재성장률 대비 평균 GDP갭률',Number((0.75*s.growthGap).toFixed(2)),'%'],['평균 금융위험',s.stress,'/100'],['월평균 환율 변동 폭',s.fxVolatility,'원'],['연말 정책 신뢰',s.trust,'점'],['위험을 낮춘 유동성 대응',verdict.assisted,'회']];
 const meetings=game.records.map(r=>'<li><time>'+r.date+'</time> <strong>'+value('rate',r.rate)+'</strong> <span>'+label(r.change)+'</span></li>').join('');
 return '<article class="newspaper front-page"><header><p>회고 특집 1면 · 2029년 게임 속 가상 기사</p><div class="masthead press-name">한강경제</div><p>2029년 12월</p></header><h2>'+verdict.title+'</h2><p>'+verdict.success+' '+verdict.cost+'</p></article><details class="disclosure term-details"><summary>8차례 회의 기록과 2029년 평가</summary><div class="grid"><section class="panel"><h2>2027년 통화정책 성적표</h2><table class="table"><thead><tr><th>항목</th><th>결과</th></tr></thead><tbody>'+scores.map(([name,n,unit])=>'<tr><td>'+name+'</td><td>'+n.toFixed(2)+unit+'</td></tr>').join('')+'</tbody></table></section><section class="panel"><h2>8번의 기준금리 결정</h2><ol class="timeline">'+meetings+'</ol></section></div>'+politicalReport(game.politics,'2027년 말 지지도와 독립성');
}
function abilityPanel(){
 const a=abilityStatus(game);
 if(!a)return '';
 const current=game.context?.ability;
 if(current){
 const r=current.report;
 const effect=r?'두 달 뒤 '+metrics[r.key][0]+'<br>'+(r.paths??[{move:-.25,value:r.lower},{move:0,value:r.central},{move:.25,value:r.higher}]).map(p=>label(p.move)+' '+value(r.key,p.value)).join(' · ')+'<br>유가·수요 충격 시 동결 '+value(r.key,r.adverse):
 current.kind==='official'?'선택한 조합을 금리 표결과 따로 적용합니다.':'기자회견에서 담화와 같은 근거를 설명하면 시장이 예상하는 금리에 반영됩니다.';
 return '<section class="panel ability"><h2>'+a.name+'</h2><p>'+a.options[current.choice]+'</p><p class="muted">'+effect+'</p></section>';
 }
 if(!a.available)return '<section class="panel ability"><h2>'+a.name+'</h2><p class="muted">남은 임기 사용 '+a.remaining+'회 · 이번 회의에 사용할 수 없습니다.</p></section>';
 const choices=Object.entries(a.options).filter(([key])=>game.background!=='official'||key==='mediation'||game.context?.events?.length&&key!==game.context.response);
 return '<section class="panel ability"><h2>'+a.name+'</h2><p>남은 횟수 '+a.remaining+'회 · 설득 1회 소모</p><form id="ability-form"><fieldset><legend>특별 능력</legend>'+radio('abilityChoice',choices,choices[0][0])+'</fieldset><button class="secondary" type="submit">능력 사용</button></form></section>';
}
function lastPolicyReview(analysis){
 const latest=analysis.played.at(-1), held=analysis.novemberHold, d=analysis.finalDot;
 const baseline=meetingImpact(game.records.at(-1)).held;
 return '<section class="panel legacy-brief"><h2>11월 결정이 남긴 차이</h2><p>11월 동결 대안 대비 2027년 말 · 소비자물가 '+difference('inflation',game.state,baseline)+' · 실질 GDP 성장률 '+difference('growth',game.state,baseline)+'</p><p>같은 후임 금리와 외부 충격을 적용한 2029년 말 · 소비자물가 '+difference('inflation',latest,held)+' · 실질 GDP 성장률 '+difference('growth',latest,held)+' · 가계부채 '+difference('debtStock',latest,held)+'</p>'+
 (d?'<p>'+d.target+' 조건부 점도표 중앙값 '+value('rate',d.median)+' · 11월 발표 뒤 시장 예상 '+(d.expected===null?'기록 없음':value('rate',d.expected))+' · 후임 경로의 가정 금리 '+value('rate',d.successorRate)+'</p><p class="muted">점도표와 시장 예상은 인계 시점의 소통 기록입니다. 후임 금리는 시뮬레이션 가정입니다.</p>':'')+'</section>';
}
function watchNumbers(f){
 return '<div class="watch-probabilities">'+watchOutcomes.map(k=>'<span class="watch-'+k+'">'+watchOutcomeLabel(k)+' <strong>'+f.probabilities[k]+'%</strong></span>').join('')+'</div>'
  +'<div class="watch-bar watch-bar-infographic" aria-label="시장 전망 확률 누적 막대">'+watchOutcomes.map(k=>'<div class="watch-bar-seg watch-'+k+'" style="width:'+f.probabilities[k]+'%" title="'+watchOutcomeLabel(k)+' '+f.probabilities[k]+'%"><span class="seg-text">'+(f.probabilities[k]>=15?watchOutcomeLabel(k)+' '+f.probabilities[k]+'%':f.probabilities[k]>=8?f.probabilities[k]+'%':'')+'</span></div>').join('')+'</div>';
}
function watchForecastPanel(f,previous,compact=false){
 if(!f)return '';
 const wide=f.halfPoint&&(f.halfPoint.raise||f.halfPoint.cut)?'<p class="muted">이 중 0.50%p '+(f.halfPoint.raise?'인상 ':'인하 ')+(f.halfPoint.raise||f.halfPoint.cut)+'%</p>':'';
 const ranked=[...watchOutcomes].sort((a,b)=>f.probabilities[b]-f.probabilities[a]);
 const highest=ranked[0], second=ranked[1], probability=f.probabilities[highest];
 const tied=ranked.filter(k=>f.probabilities[k]===probability);
 const lead=tied.length>1?tied.map(watchOutcomeLabel).join('·')+' 전망 동률':'다음 회의 금리 '+watchOutcomeLabel(highest)+' 확률';
 const close=tied.length===1&&probability-f.probabilities[second]<=5?'<p class="watch-close">'+watchOutcomeLabel(highest)+(highest==='cut'?'와 ':'과 ')+watchOutcomeLabel(second)+' 전망이 팽팽합니다.</p>':'';
 const delta=previous?watchOutcomes.map(k=>watchOutcomeLabel(k)+' '+signed(f.probabilities[k]-previous.probabilities[k])+'%p').join(' · '):'';
 const factors=(f.factors??[]).map(x=>'<li>'+x.name+' '+(x.value>.03?'요인이 금리 인상 전망에 힘을 보탰습니다.':x.value<-.03?'요인이 금리 인하 전망에 힘을 보탰습니다.':'요인의 영향은 작았습니다.')+'</li>').join('');
 return '<section class="panel watch-panel"><div class="eyebrow">BOK워치 · 2027 가상 시장</div><h2>'+f.date+' 금통위</h2><p class="muted">관측 기준 '+f.asOf+' · 회의까지 '+f.span+'일</p><div class="watch-hero"><strong>'+probability+'%</strong><span>'+lead+'</span></div>'+close+watchNumbers(f)+wide+'<p>시장 예상 기준금리 <strong>'+value('rate',f.expected)+'</strong></p><p>현재 기준금리 '+value('rate',f.rate)+'</p>'+
 (compact?'<p class="muted">주요 요인 · '+(f.factors?.[0]?.name??'공개 시장 지표')+'</p><button type="button" class="secondary" data-view="watch">시장 전망 자세히</button>':(delta?'<p>직전 발표 뒤 대비 '+delta+'</p>':'')+'<h3>전망을 움직인 요인</h3><ul>'+factors+'</ul><details class="watch-pressure"><summary>보조 지표 · 단기 인상 압력</summary><p class="muted">0~100 지수 · 7일 '+f.pressure7+' · 30일 '+f.pressure30+'. 다음 회의 확률과 별도로 표시합니다. 실제 BOK워치 서비스와 별개로 게임 지표를 사용합니다.</p></details>')+'<p class="muted watch-disclaimer">※ BOK워치 확률은 게임 내 금융시장 기대 모형의 가상 산출 결과이며, 한국은행 공식 발표가 아닙니다.</p></section>';
}
function watchPlot(points){
 if(points.length<2)return '';
 const graph=watchOutcomes.map(k=>'<polyline class="watch-'+k+'" points="'+points.map((v,i)=>(12+276*i/(points.length-1))+','+(110-v.probabilities[k])).join(' ')+'" fill="none" stroke-width="2.5"/>').join('');
 return '<section class="panel watch-panel"><h2>회의 직전 전망 추이</h2><svg viewBox="0 0 300 122" class="watch-chart" role="img" aria-label="회의별 가상 인상, 동결, 인하 확률"><path d="M12 10H288 M12 60H288 M12 110H288" stroke="#c6bcaa" stroke-width="1"/>'+graph+'</svg><p class="muted">'+points.map(f=>f.date.slice(5,7)+'월 '+f.probabilities.raise+'/'+f.probabilities.hold+'/'+f.probabilities.cut+'%').join(' · ')+' (인상/동결/인하)</p></section>';
}
function watchScreen(){
 const last=game.records.at(-1), current=(game.phase==='newspaper'?last?.article?.watch??last?.watch:null)??game.pending?.watch??game.context?.watch??(game.phase==='end'||game.phase==='result'?last?.watch:currentWatch(game));
 const historical=game.records.flatMap(r=>r.watch?[r.watch]:[]);
 const history=current&&historical.at(-1)?.date!==current.date?[...historical,current]:historical;
 const prior=game.records.find(r=>r.watchResult?.next?.press.date===current?.date)?.watchResult.next.press;
 const style={scholar:'경제분석 보고서의 충격 시나리오와 시장의 주요 요인을 대조하세요.',official:'공개된 재정 정책과 시장 위험이 금리 기대를 어느 방향으로 움직이는지 확인하세요.',politician:'국민 평가와 시장이 예상하는 금리의 차이를 살펴보고 담화에서 비용을 설명할 수 있습니다.'};
 return '<div class="market-terminal"><h1>BOK워치</h1>'+(current?watchForecastPanel(current,prior):'<p>이 저장의 이전 회의에는 공개 전망 기록이 없습니다.</p>')+(style[game.background]?'<p class="muted">'+style[game.background]+'</p>':'')+watchPlot(history)+game.records.flatMap(r=>r.watchResult?['<details class="panel watch-panel watch-record"><summary>'+r.date+' 저장된 전망과 의결</summary>'+watchAfter(r)+'</details>']:[]).reverse().join('')+'</div>';
}
function watchAfter(r){
 const w=r.watchResult;
 if(!w)return '';
 const q=w.reaction;
 const snapshots=w.next?([['의결 공개',w.next.decision],...(r.dots?[['점도표 공개',w.next.dots]]:[]),['기자회견 뒤',w.next.press]]):[];
 const table=snapshots.length?'<table class="table"><thead><tr><th>다음 회의 전망 시점</th><th>인상</th><th>동결</th><th>인하</th></tr></thead><tbody>'+snapshots.map(([stage,f])=>'<tr><td>'+stage+'</td>'+watchOutcomes.map(k=>'<td>'+f.probabilities[k]+'%</td>').join('')+'</tr>').join('')+'</tbody></table>':'<p>후임 경로에 대한 시장이 예상하는 금리 · 의결 공개 '+value('rate',w.terminalAnchor.decision)+' · 점도표 공개 '+value('rate',w.terminalAnchor.dots)+' · 기자회견 뒤 '+value('rate',w.terminalAnchor.press)+'</p>';
 const headline=w.headline?'<aside class="verdict-turn"><div class="eyebrow">시장 속보</div><h3>시장의 예상과 엇갈린 '+watchOutcomeLabel(w.actual)+' 의결</h3><p>BOK워치가 사전에 발표한 '+watchOutcomeLabel(w.before.favorite)+' 확률 '+w.before.probabilities[w.before.favorite]+'%.</p></aside>':'';

 const compareInfographic='<div class="watch-compare-box">'
  +'<div class="watch-step-row"><span class="watch-step-label">의결 직전 시장 전망</span>'+watchNumbers(w.before)+'</div>'
  +'<div class="watch-surprise-badge '+(Math.abs(w.surprise)<0.05?'surprise-match':'surprise-diverge')+'">'
  +(Math.abs(w.surprise)<0.05?'시장 예상 일치 ('+watchOutcomeLabel(w.actual)+')':'시장 예상과 엇갈림 (서프라이즈 '+signed(w.surprise)+'%p)')
  +'</div>'
  +'</div>';

 return '<section class="panel watch-panel"><div class="eyebrow">BOK워치 · 가상 시장</div><h2>예상과 의결의 차이</h2>'+headline+(r.pressSummary?'<aside class="verdict-turn"><h3>'+r.pressSummary.headline+'</h3><blockquote>'+r.pressSummary.quote+'</blockquote></aside>':'')+
 compareInfographic+
 '<p>회의 직전 시장 우세 전망 '+watchOutcomeLabel(w.before.favorite)+' '+w.before.probabilities[w.before.favorite]+'% · 실제 '+watchOutcomeLabel(w.actual)+' (사전 '+w.actualProbability+'%) · 예상 대비 금리 '+signed(w.surprise)+'%p</p>'+
 (r.noActionRate!==undefined&&!r.review?'<p class="muted">총재가 동결표를 던지고 회의 내 개입을 제외한 비교 표결 '+value('rate',r.noActionRate)+' · 같은 회의 전 경제·시장 상태</p>':'')+
 '<div class="watch-reaction"><span>단기금리 '+signed(q.shortBps)+'bp</span><span>장기 국채금리 '+signed(q.longBps)+'bp</span><span>원/달러 '+signed(q.fxWon)+'원</span><span>주가 '+signed(q.stocksPct)+'%</span><span>변동성 +'+q.volatility.toFixed(2)+'점</span></div>'+table+
 '<p class="muted">발표 직후 가상 시세 반응입니다. 다음 회의 전망 비교는 같은 관측 시점에서 공개 정보만 순서대로 바꿉니다. BOK워치는 게임 모형 추정치입니다.</p></section>';
}
function watchEnd(analysis){
 const w=analysis.watch;
 if(!w?.count)return '';
 return '<section class="panel watch-panel"><div class="eyebrow">BOK워치 · 임기 회고</div><h2>시장은 무엇을 예상했나</h2><p>기록 '+w.count+'회 · 큰 예상 차이 '+w.surprises+'회 · 확률 전망의 오차 점수 '+w.brier.toFixed(3)+' (낮을수록 좋음)</p><table class="table"><thead><tr><th>회의</th><th>사전 인상/동결/인하</th><th>의결</th></tr></thead><tbody>'+w.rows.map(r=>'<tr><td>'+r.before.date+'</td><td>'+watchOutcomes.map(k=>r.before.probabilities[k]).join('/')+'%</td><td>'+watchOutcomeLabel(r.actual)+'</td></tr>').join('')+'</tbody></table><p class="muted">단일 임기의 적중만으로 확률 보정을 판단하지 않습니다. 경제 성과와 정책 신뢰는 별도 역사 평가에 남습니다.</p></section>';
}
function debateRecord(r){
 const reports=(r.persuasion??[]).map(p=>'<li><strong>'+p.name+' '+label(p.initial)+' → '+label(p.final)+'</strong> · '+(p.outcome??'')+(p.trustAfter===undefined?'':' · 정책적 신뢰 '+p.trustBefore+' → '+p.trustAfter+' · 이 기록은 다음 설득에 반영됩니다')+'</li>').join('');
 const forecast=(r.verified??[]).map(f=>f.date+' 전망 '+f.forecast+' / 6개월 결과 '+f.actual).join(' · ');
 const pivots=(r.influence??[]).filter(p=>p.withoutRate!==r.rate);
 const pivotalText=pivots.map(x=>{
 const p=r.persuasion.find(a=>a.id===x.id);
 return '<p>'+p.name+' 위원은 '+label(p.initial)+'에서 '+label(p.final)+'로 표를 옮겼습니다. 그 설득만 제외하면 의결 금리는 '+value('rate',x.withoutRate)+'였습니다.</p>';
 }).join('');
 const decisive=r.persuasionDecisive?'<aside class="verdict-turn"><div class="eyebrow">표결의 전환점</div><h3>설득이 의결을 바꿨습니다</h3>'+(pivotalText||'<p>개별 설득을 모두 제외하면 의결 금리는 '+value('rate',r.noPersuasionRate)+'였습니다.</p>')+'</aside>':'';
 return reports||forecast||decisive?'<section class="panel debate-turn"><h2>토론과 전망 기록</h2>'+decisive+(reports?'<ul>'+reports+'</ul>':'')+(forecast?'<p>검증된 물가 전망 · '+forecast+'</p>':'')+'</section>':'';
}

function getGovernorPersuasionDialogue(method, prop, s, bgKey){
 const propText = label(prop);
 const infl = s.inflation.toFixed(2);
 const exp = s.expectations.toFixed(2);
 const gdp = s.growth.toFixed(1);
 const stress = s.stress.toFixed(0);

 if(method === 'model'){
  if(prop < 0){
   return '“조사국 거시 모형의 물가 전망 경로를 살펴보면, 소비자물가가 ' + infl + '%에서 목표치인 2.0%로 안정적으로 수렴하고 있습니다. 지금 선제적으로 기준금리를 ' + Math.abs(prop).toFixed(2) + '%p 낮추어 잠재성장률(' + gdp + '%)을 밑도는 실물경기의 하방 압력을 방어해야 합니다. 이번에는 저와 함께 인하안을 지지해 주십시오.”';
  } else if(prop > 0){
   return '“조사국 계량 모형과 기대물가 경로를 보면 기대인플레이션이 ' + exp + '%로 여전히 목표를 웃돌고 있습니다. 기대물가가 고착화되면 나중에 치러야 할 긴축 비용이 훨씬 커지므로, 이번 회의에서 선제적으로 ' + Math.abs(prop).toFixed(2) + '%p 인상해야 합니다. 물가 안정을 위해 힘을 실어 주십시오.”';
  } else {
   return '“현재 거시 모형의 전망 경로와 실제 관측 지표 간의 불확실성이 매우 높습니다. 물가(' + infl + '%)와 성장률(' + gdp + '%) 지표가 엇갈리는 국면인 만큼, 기존 통화정책의 누적 파급효과를 확인하며 기준금리를 현행대로 동결하는 것이 바람직합니다. 이번에는 동결안에 뜻을 모아 주십시오.”';
  }
 } else if(method === 'stability'){
  if(prop < 0){
   return '“금융불균형 리스크는 정부의 거시건전성 대출 규제와 정책 조합(Policy Mix)을 통해 선별적으로 통제하고, 통화정책은 한계에 다다른 내수 활력과 영세 차주의 숨통을 틔우기 위해 ' + Math.abs(prop).toFixed(2) + '%p 인하로 대응해야 할 시점입니다. 정책 공조를 감안해 인하에 동의해 주십시오.”';
  } else if(prop > 0){
   return '“가계신용 증가세와 부동산·환율 불안 등 금융불균형 리스크가 누적되고 있습니다(금융위험 지수 ' + stress + '/100). 통화정책 차원에서 기준금리를 ' + Math.abs(prop).toFixed(2) + '%p 인상하여 시장의 레버리지 과열 심리에 명확한 경고 신호를 주어야 합니다. 금융안정을 위해 결단을 내려 주십시오.”';
  } else {
   return '“환율 변동성과 가계부채 흐름을 감안할 때 지금 섣불리 금리를 조정하는 것은 금융안정 면에서 실익보다 리스크가 큽니다. 거시건전성 정책과의 조율을 위해 금리를 동결하고 시장 안정을 도모해야 합니다. 이번 회의는 동결로 가시지요.”';
  }
 } else { // households
  if(prop < 0){
   return '“고금리 기조의 장기화로 취약 차주와 영세 자영업자, 가계의 원리금 상환 부담이 한계에 다다랐습니다. 고용 부진과 서민경제의 추가 악화를 막기 위해 이번 회의에서 기준금리를 ' + Math.abs(prop).toFixed(2) + '%p 인하해야 합니다. 서민과 민생의 고통을 덜어주는 데 뜻을 함께해 주십시오.”';
  } else if(prop > 0){
   return '“물가가 불안해지면 취약계층과 서민 가계의 실질소득이 가장 먼저, 가장 크게 훼손됩니다. 중장기적으로 국민경제와 서민들의 살림살이를 지키기 위해서라도 지금 물가 오름세를 확실히 제압해야 합니다. 물가 안정을 위한 ' + Math.abs(prop).toFixed(2) + '%p 인상에 동참해 주십시오.”';
  } else {
   return '“차주의 이자 상환 부담 완화와 물가 안정 사이에서 정책적 균형을 잡아야 합니다. 어느 한쪽으로 급격히 기울어 시장에 충격을 주기보다는 현행 금리 수준을 유지하며 실물경제를 면밀히 살피겠습니다. 동결안을 지지해 주시기 바랍니다.”';
  }
 }
}

function getMemberPersuasionDialogue(member, opinion, method, prop, s){
 const principle = policyPrinciple(member.id);
 const myVoteText = label(opinion.vote);
 const propText = label(prop);

 if(opinion.vote > prop){
  return '“총재님께서 제시하신 ' + evidenceNames[method] + ' 관점의 설명은 잘 경청했습니다. 하지만 제 판단 원칙인 “' + principle + '”에 비추어 볼 때, 여전히 물가 상승 압력이나 금융불균형 위험을 안심하기 어렵습니다. 지금 ' + propText + '을(를) 택하기엔 시기상조가 아닌지 신중해야 합니다.”';
 } else if(opinion.vote < prop){
  return '“총재님께서 말씀하신 ' + evidenceNames[method] + ' 우려는 잘 알고 있습니다. 하지만 제 판단 원칙인 “' + principle + '”에 비추어 보면, 현장의 체감 경기 둔화와 자영업자·취약 차주의 고통이 임계점을 넘고 있습니다. 지금 ' + propText + '을(를) 단행하면 실물경제가 먼저 꺾이지 않겠습니까?”';
 } else {
  return '“총재님의 말씀에 공감하며 이번 회의에서 ' + propText + '안에 뜻을 같이하고 있습니다.”';
 }
}

function getGovernorFollowDialogue(followKey, method, prop, bgKey){
 if(followKey === 'crosscheck'){
  return '“위원님의 우려는 지극히 타당합니다. 하지만 최근 경기동행지수 순환변동치와 세부 물가·신용 통계를 교차 대조해 보면, 이번 제안이 우려하시는 부작용을 최소화하면서 경제를 연착륙시키는 최적의 경로입니다.”';
 } else if(followKey === 'insist'){
  return '“중앙은행 통화정책에서 가장 중요한 것은 시장과의 신뢰와 정책의 일관성입니다. 지금 중심을 잡고 분명한 정책 신호를 보내지 않으면 향후 더 큰 거시경제적 비용을 치르게 됩니다.”';
 } else if(followKey === 'specialist'){
  if(bgKey === 'scholar'){
   return '“기대물가와 실측 물가를 시계열로 대조해 전망의 전제를 다시 검증했습니다. 계량 모형상 이번 조정이 균형 실질금리에 가장 부합하며 잠재 위험을 통제할 수 있습니다.”';
  } else if(bgKey === 'official'){
   return '“정부 및 금융당국과 거시건전성 정책 공조를 긴밀히 조율하고 있습니다. 금리 조정에 따른 부작용은 거시건전성 수단으로 확실히 방어할 수 있도록 안전판을 마련하겠습니다.”';
  } else {
   return '“이 결정의 정책적 득실과 불가피성을 대국민 기자회견을 통해 솔직하고 투명하게 설명하겠습니다. 국민의 공감을 얻고, 모든 정무적 책임은 총재인 제가 지겠습니다.”';
  }
 }
 return '“이번 정책 제안의 필요성을 다시 한번 신중히 검토해 주시기를 당부드립니다.”';
}

function getMemberFinalOutcomeDialogue(member, active, prop){
 const principle = policyPrinciple(member.id);
 if(active.changed){
  return '“총재님께서 제시해 주신 상세 지표와 추가 설득 논리를 종합 검토한 결과, 이번 국면에서는 총재님의 제안에 힘을 실어드리는 것이 거시경제에 더 유익하다고 판단했습니다. 제 판단 원칙을 존중해 주신 만큼, 이번 회의에서는 총재안인 ' + label(active.final) + '으로 입장을 변경하겠습니다.”';
 } else {
  return '“총재님의 취지와 설명은 깊이 이해했습니다만, 제 전문 분야와 금통위원으로서 지켜온 원칙인 “' + principle + '”을(를) 고려할 때 아직은 제 기존 판단을 바꾸기 어렵습니다. 이번 회의에서는 제 기존 의견인 ' + label(active.initial) + '을(를) 유지하겠습니다.”';
 }
}

function dialoguePanel(){
 if(game.phase!=='meeting'||selectedMember===null)return '';
 const member=getCommittee(game).find(m=>m.id===selectedMember);
 if(!member)return '';
 const opinion=opinions(game.state,focus,proposal,forecast,game.market,game).find(m=>m.id===selectedMember);
 const before=game.context?.persuasion??[];
 const active=before.find(p=>p.id===member.id);
 const history=game.records.flatMap(r=>r.votes.filter(v=>v.name===member.name).map(v=>r.date+' '+label(v.vote))).slice(-4);
 const profile=backgrounds[game.background]??backgrounds.scholar;
 const governorId=12+Math.max(0,['scholar','official','politician'].indexOf(game.background));
 const memberSpeech=opinion.detail.endsWith('.')||opinion.detail.endsWith('다')
  ?opinion.detail
  :'현재 '+opinion.detail+' 상황입니다. '+opinion.reason+' 측면에서 이번 회의는 '+label(opinion.vote)+'이(가) 타당하다고 봅니다.';
 const priorTalk=game.records.flatMap(r=>(r.persuasion??[]).filter(p=>p.id===member.id)).at(-1);
 const stated=game.inaugural?.answers.find(a=>a.topic==='priority');
 const g=game.context?.goal;
 const policyCase=g?goalForecast(game.state,g.months).find(r=>r.move===proposal):null;
 const goalMacro=policyCase?derivedMacro(policyCase.center):null;
 const goalEvidence=g?'<p class="muted">총재 목표 '+metrics[g.key][0]+' '+targetBoundary(g)+' · '+label(proposal)+' 기준 전망 '+targetValue(g.key,policyCase.center[g.key])+' · 성장률 전망 '+goalMacro.gdpForecast.toFixed(1)+'% (GDP갭률 '+goalMacro.gdpGap.toFixed(1)+'%) · 금융위험 '+value('stress',policyCase.center.stress)+'</p>':'';
 const voteType=opinion.vote>0?'hike':opinion.vote<0?'cut':'hold';
 const memberTrust=game.memberTrust?.[member.id]??55;

 const header='<div class="row dialogue-header">'
  +'<div class="speaker">'+memberPortrait(member.id)
  +'<div class="speaker-info">'
  +'<div class="speaker-title"><h2>'+member.name+'</h2><span class="role-tag">'+opinion.role+'</span></div>'
  +'<div class="speaker-badges">'
  +'<span class="badge-item"><small>전문</small> <strong>'+member.career+'</strong></span>'
  +'<span class="badge-item"><small>성향</small> <strong>'+member.philosophy+'</strong></span>'
  +'<span class="badge-item"><small>총재 신뢰</small> <strong>'+memberTrust+'/100</strong></span>'
  +'</div></div></div>'
  +button('close-member','닫기',false)+'</div>';

 const stanceCard='<div class="stance-card">'
  +'<div class="stance-header">'
  +'<span class="vote-badge vote-'+voteType+'">현재 지지: <strong>'+label(opinion.vote)+'</strong></span>'
  +'<span class="principle-badge"><small>판단 원칙</small> <strong>“'+policyPrinciple(member.id)+'”</strong></span>'
  +'<span class="evidence-badge"><small>중시 근거</small> <strong>'+evidenceNames[member.evidence]+'</strong></span>'
  +'</div>'
  +'<div class="stance-statement">'
  +'<div class="statement-label">위원 개회 발언 및 판단 근거</div>'
  +'<blockquote>“'+memberSpeech+'”</blockquote>'
  +'</div></div>';

 const historyText='<p class="member-history muted">최근 투표 이력: '+(history.join(' · ')||'기록 없음')+'</p>';

 if(opinion.vote===proposal && !active){
  return '<section class="panel dialogue character-scene">'+header+stanceCard+historyText+goalEvidence
   +'<div class="persuasion-agreed"><p>✨ '+member.name+' 위원은 이미 총재의 <strong>'+label(proposal)+'</strong> 제안을 지지하고 있습니다.</p>'
   +'<div class="dialogue-finish-actions"><button type="button" class="primary" data-action="close-member">회의실로 돌아가기 🏛️</button></div></div>'
   +'</section>';
 }

 if(active){
  const govSpeech1=getGovernorPersuasionDialogue(active.method, active.proposal, game.state, game.background);
  const memberReply1=getMemberPersuasionDialogue(member, {vote:active.initial}, active.method, active.proposal, game.state);
  const govSpeech2=getGovernorFollowDialogue(active.follow, active.method, active.proposal, game.background);
  const memberFinalReply=getMemberFinalOutcomeDialogue(member, active, active.proposal);
  const outcomeClass=active.changed?'bubble-outcome-changed':'bubble-outcome-held';

  const threadHtml='<div class="persuasion-chat-thread">'
   +'<div class="chat-msg gov-msg">'
   +'<div class="chat-avatar">'+memberPortrait(governorId)+'</div>'
   +'<div class="chat-body"><div class="chat-author"><span class="chat-method-tag">'+evidenceNames[active.method]+'</span> 총재 (나)</div>'
   +'<div class="chat-bubble bubble-gov">'+govSpeech1+'</div></div></div>'
   +'<div class="chat-msg member-msg">'
   +'<div class="chat-avatar">'+memberPortrait(member.id)+'</div>'
   +'<div class="chat-body"><div class="chat-author">'+member.name+' '+opinion.role+' <span class="chat-member-tag">'+member.philosophy+'</span></div>'
   +'<div class="chat-bubble bubble-member">'+memberReply1+'</div></div></div>'
   +'<div class="chat-msg gov-msg">'
   +'<div class="chat-avatar">'+memberPortrait(governorId)+'</div>'
   +'<div class="chat-body"><div class="chat-author"><span class="chat-method-tag">추가 설득</span> 총재 (나)</div>'
   +'<div class="chat-bubble bubble-gov">'+govSpeech2+'</div></div></div>'
   +'<div class="chat-msg member-msg">'
   +'<div class="chat-avatar">'+memberPortrait(member.id)+'</div>'
   +'<div class="chat-body"><div class="chat-author">'+member.name+' '+opinion.role+' · 최종 판단</div>'
   +'<div class="chat-bubble bubble-member '+outcomeClass+'">'+memberFinalReply+'</div></div></div>'
   +'</div>';

  const resultHtml='<div class="persuasion-result '+(active.changed?'persuasion-changed':'persuasion-held')+'">'
   +'<strong>'+(active.changed?'🎯 위원 설득 성공! 의견 변경':'⚠️ 위원이 기존 의견 유지')+'</strong><br>'
   +'<strong>'+label(active.initial)+' → '+label(active.final)+'</strong> · '+(active.outcome??'')+'<br>'
   +'<small class="muted">'+active.proof+'</small>'
   +'</div>'
   +(active.firstHardShift?'<aside class="debate-turn"><strong>회의의 전환점</strong><p>“'+member.philosophy+' 원칙은 그대로입니다. 이번에는 제시한 지표를 반영해 제 표를 바꾸겠습니다.”</p></aside>':'')
   +'<div class="dialogue-finish-actions"><button type="button" class="primary" data-action="close-member">회의실로 돌아가기 🏛️</button></div>';

  return '<section class="panel dialogue character-scene">'+header+stanceCard+historyText+goalEvidence+threadHtml+resultHtml+'</section>';
 }

 if(persuasionLeft(game)<=0){
  return '<section class="panel dialogue character-scene">'+header+stanceCard+historyText+goalEvidence
   +'<p class="muted">이번 회의에서 남은 개별 설득 기회가 없습니다(0/2회 소진). 본회의 표결로 진행해 주십시오.</p>'
   +'<div class="dialogue-finish-actions"><button type="button" class="primary" data-action="close-member">회의실로 돌아가기 🏛️</button></div>'
   +'</section>';
 }

 if(argumentMethod){
  const govSpeech1=getGovernorPersuasionDialogue(argumentMethod, proposal, game.state, game.background);
  const memberReply1=getMemberPersuasionDialogue(member, opinion, argumentMethod, proposal, game.state);

  const threadHtml='<div class="persuasion-chat-thread">'
   +'<div class="chat-msg gov-msg">'
   +'<div class="chat-avatar">'+memberPortrait(governorId)+'</div>'
   +'<div class="chat-body"><div class="chat-author"><span class="chat-method-tag">'+evidenceNames[argumentMethod]+'</span> 총재 (나)</div>'
   +'<div class="chat-bubble bubble-gov">'+govSpeech1+'</div></div></div>'
   +'<div class="chat-msg member-msg">'
   +'<div class="chat-avatar">'+memberPortrait(member.id)+'</div>'
   +'<div class="chat-body"><div class="chat-author">'+member.name+' '+opinion.role+' <span class="chat-member-tag">'+member.philosophy+'</span></div>'
   +'<div class="chat-bubble bubble-member">'+memberReply1+'</div></div></div>'
   +'</div>';

  const followChoices=[
   ['crosscheck','<strong>최신 보조 지표 교차 대조</strong><br><small class="muted">“경기동행지수와 세부 통계를 교차 검증해 이번 결정의 실물 부작용이 최소화됨을 강조”</small>'],
   ['insist','<strong>정책 기조와 일관성 재확인</strong><br><small class="muted">“중앙은행의 일관성과 시장 기대 관리의 중요성을 역설하며 정책 방향 고수”</small>']
  ];
  if(argumentMethod===profile.bonus){
   followChoices.push(['specialist','<strong>총재 특화 전문 논거 제시</strong><br><small class="muted">“'+profile.rebuttal+'”</small>']);
  }

  const formHtml='<form id="persuasion-form">'
   +'<fieldset><legend>총재의 추가 설득 및 답변</legend>'
   +'<p class="dialogue-step-intro">위원의 반론에 맞서 어떤 논리와 추가 근거로 설득을 마무리하시겠습니까?</p>'
   +'<div class="dialogue-method-choices">'+radio('follow',followChoices,'crosscheck')+'</div>'
   +'</fieldset>'
   +'<div class="dialogue-follow-actions">'
   +'<button class="primary" type="submit">위원의 최종 판단 확인하기 🗳️</button>'
   +'<button type="button" class="btn-cancel-method" data-action="dialogue-cancel-method">◀ 설득 방향 다시 고르기</button>'
   +'</div>'
   +'</form>';

  return '<section class="panel dialogue character-scene">'+header+stanceCard+historyText+goalEvidence+threadHtml+formHtml+'</section>';
 }

 const methodOptions=[
  ['model','<strong>모형과 물가 전망 제시 (모형·기대물가)</strong><br><small class="muted">“조사국 거시 모형의 물가 안착 경로와 통계 지표를 제시하며 설득”</small>'],
  ['stability','<strong>금융안정과 정책 조합 강조 (금융안정·정책 조합)</strong><br><small class="muted">“가계부채·외환 리스크와 거시건전성 정책 공조를 내세워 설득”</small>'],
  ['households','<strong>차주 부담과 실물경기 설명 (가계 부담·고용)</strong><br><small class="muted">“고금리로 인한 가계와 영세 자영업자의 고통을 짚으며 설득”</small>']
 ];

 const formHtml='<form id="persuasion-form">'
  +'<fieldset><legend>총재 설득 방향 선택 · 남은 설득 '+persuasionLeft(game)+'회</legend>'
  +'<p class="dialogue-step-intro">이 위원을 총재안(<strong>'+label(proposal)+'</strong>)으로 설득하기 위해 어떤 접근 방향으로 대화를 시작하시겠습니까?</p>'
  +'<div class="dialogue-method-choices">'+radio('method',methodOptions,profile.bonus)+'</div>'
  +'</fieldset>'
  +'<button class="primary btn-start-persuasion" type="submit">총재 설득 대화 시작하기 💬</button>'
  +'</form>';

 return '<section class="panel dialogue character-scene">'+header+stanceCard+historyText+goalEvidence+formHtml+'</section>';
}

const scoreLabels={
 approval:'국민 지지도',trust:'정책 신뢰',independence:'중앙은행 독립성 인식',coordination:'정부와의 정책 공조',yield:'단기 시장금리'
};
const scoreGroups=[
 ['거시경제 (실제 통계 지표)',['inflation','gdpForecast','gdpGap','cci','consumption','investment']],
 ['금융시장',['rate','yield','fx']],
 ['금융안정',['debt','housing','stress']],
 ['정책 평가',['approval','trust','independence','coordination']]
];
function scoreSnapshot(state,market,politics,prevState=null){
 const macro=derivedMacro(state,prevState);
 return {...state,...macro,yield:market?.yield,trust:market?.trust,approval:politics?.approval,independence:politics?.independence,coordination:politics?.coordination};
}
function scoreSnapshots(){
 const completed=game.records.at(-1);
 const previous=game.records.at(-2);
 const origin=scoreSnapshot(game.path[0],openingMarket,openingPolitics(),null);
 const prior=completed?scoreSnapshot(completed.origin,previous?.market??openingMarket,previous?.politics??openingPolitics(),null):origin;
 const current=scoreSnapshot(game.state,game.market,game.politics,completed?.origin??null);
 if(['dots','press'].includes(game.phase)&&game.pending)current.rate=game.pending.rate;
 return [origin,prior,current];
}
function scoreValue(k,n){
 if(!Number.isFinite(n))return '기록 없음';
 if(k==='yield')return n.toFixed(2)+'%';
 return metrics[k]?value(k,n):n.toFixed(1)+'점';
}
function scoreChange(k,from,to){
 if(!Number.isFinite(from)||!Number.isFinite(to))return '—';
 const delta=k==='inflation'?inflationDelta(from,to):Number((to-from).toFixed(2));
 const unit=k==='yield'||metrics[k]?.[1]==='%'?'%p':k==='fx'?'원':metrics[k]?.[1]==='p'?'p':metrics[k]?.[1]==='/100'?'/100':'점';
 return delta===0?'→ 보합':(delta>0?'↑ ':'↓ ')+Math.abs(delta).toFixed(2)+unit;
}
function economicHud(){
 if(game.phase==='setup'||game.phase==='scenario')return '';
 const [,prev,now]=scoreSnapshots();
 const observed=game.state.month?new Date(Date.UTC(2027,game.state.month,0)).toISOString().slice(0,10):'2027-01-01';
 const item=k=>'<span><small>'+({rate:'금리',inflation:'물가상승률',fx:'환율',approval:'지지도',trust:'신뢰'}[k]??metrics[k]?.[0]??scoreLabels[k])+'</small> <strong>'+scoreValue(k,now[k])+'</strong><small> '+scoreChange(k,prev[k],now[k])+'</small></span>';
 return '<section class="economic-hud" aria-label="상시 경제지표"><div class="hud-core"><span><small>관측 기준</small> <strong>'+observed+'</strong></span>'+['rate','inflation','fx'].map(item).join('')+button('scorecard',glyph('chart')+'경제 성적표',false)+'</div><div class="hud-more" aria-label="경기와 정책 평가"><span><small>성장률 전망</small> <strong>'+now.gdpForecast.toFixed(1)+'%</strong><small> '+(now.gdpRevision>=0?'+':'')+now.gdpRevision.toFixed(1)+'%p</small></span>'+['approval','trust'].map(item).join('')+'</div></section>';
}
function scoreSummaryInfographic(){
 const snapshots=scoreSnapshots();
 const [origin,prior,now]=snapshots;
 const keys=[
  ['rate','한국은행 기준금리','통화정책 기준',scoreValue('rate',now.rate),scoreChange('rate',prior.rate,now.rate),scoreChange('rate',origin.rate,now.rate)],
  ['inflation','소비자물가 상승률','2% 물가목표 기준',scoreValue('inflation',now.inflation),scoreChange('inflation',prior.inflation,now.inflation),scoreChange('inflation',origin.inflation,now.inflation)],
  ['gdpForecast','실질 GDP 성장률 전망',now.gdpGapStatus,now.gdpForecast.toFixed(1)+'%',scoreChange('gdpForecast',prior.gdpForecast,now.gdpForecast),scoreChange('gdpForecast',origin.gdpForecast,now.gdpForecast)],
  ['fx','달러당 원화값','외환시장 환율',scoreValue('fx',now.fx),scoreChange('fx',prior.fx,now.fx),scoreChange('fx',origin.fx,now.fx)],
  ['debt','가계신용 증가율','금융불균형 척도',scoreValue('debt',now.debt),scoreChange('debt',prior.debt,now.debt),scoreChange('debt',origin.debt,now.debt)],
  ['stress','금융위험 지수','시장 스트레스 (0~100)',scoreValue('stress',now.stress),scoreChange('stress',prior.stress,now.stress),scoreChange('stress',origin.stress,now.stress)]
 ];

 const cards=keys.map(([k,name,sub,val,pChg,oChg])=>{
  return '<div class="summary-card">'
   +'<div class="sc-head"><span class="sc-name">'+name+'</span><small class="sc-sub">'+sub+'</small></div>'
   +'<strong class="sc-val">'+val+'</strong>'
   +'<div class="sc-changes">'
   +'<span class="sc-pill"><small>직전 대비</small> '+pChg+'</span>'
   +'<span class="sc-pill"><small>취임 대비</small> '+oChg+'</span>'
   +'</div></div>';
 }).join('');

 const dilemma=policyDilemmaInfographic(game.state, game.records.at(-1)?.origin??null);

 return '<div class="score-infographic-wrap">'
  +dilemma
  +'<h3>핵심 경제지표 인포그래픽 요약</h3>'
  +'<div class="summary-cards-grid">'+cards+'</div>'
  +'</div>';
}

function scoreTableWithInfographic(){
 return scoreSummaryInfographic()
  +'<details class="score-table-details" open><summary>전체 세부 통계표 접기/펼치기</summary>'+scoreTable()+'</details>';
}

function scoreTable(){
 const snapshots=scoreSnapshots();
 const watch=['result','newspaper','end'].includes(game.phase)?(game.records.at(-1)?.article?.watch??game.records.at(-1)?.watchResult?.next?.press):game.context?.watch??currentWatch(game);
 return '<p>경제지표는 모형의 관측값입니다. 실질 GDP 성장률, GDP갭률, 경기동행지수 순환변동치는 한국은행 및 통계청 산식을 기초로 산출한 게임 모형 추정치입니다.</p>'+
 scoreGroups.map(([title,ks])=>'<section><h3>'+title+'</h3><table class="table"><thead><tr><th>지표</th><th>취임</th><th>직전 회의 전</th><th>현재</th><th>직전 대비</th></tr></thead><tbody>'+ks.map(k=>'<tr><th scope="row">'+(metrics[k]?.[0]??scoreLabels[k])+'</th>'+snapshots.map(s=>'<td>'+scoreValue(k,s[k])+'</td>').join('')+'<td>'+scoreChange(k,snapshots[1][k],snapshots[2][k])+'</td></tr>').join('')+'</tbody></table></section>').join('')+
 (watch?'<section><h3>BOK워치 · '+watch.date+' 회의</h3><p>전망 기준 '+watch.asOf+' · 예상 기준금리 '+scoreValue('rate',watch.expected)+'</p>'+watchNumbers(watch)+'</section>':'');
}
function scoreGoals(){
 const pending=game.pending&&game.phase==='review'?{...game.pending,rate:undefined}:game.pending;
 const rows=game.records.concat(pending?[pending]:game.phase==='meeting'&&game.context?.goal?[{date:dates[game.turn],origin:game.state,goal:game.context.goal,proposal:game.context.draft?.proposal}]:[]);
 const actual=rows.filter(r=>r.goal);
 if(!actual.length)return '<p>설정한 회의 목표가 없습니다.</p>';
 return actual.map(r=>{
 const g=r.goal,o=r.goalResult,shock=(r.incidents??[]).map(e=>incidents[e.id]?.title).filter(Boolean);
 return '<section class="score-goal"><h3>'+r.date+' · '+g.name+'</h3><p>목표 '+targetBoundary(g)+' · 실제 '+(o?targetValue(g.key,o.actual):'평가 대기')+(o?' · '+(o.met?'달성':'미달'):'')+'</p><p>당시 '+scoreValue('rate',r.origin.rate)+' · 제안 '+(Number.isFinite(r.proposal)?scoreValue('rate',r.origin.rate+r.proposal):'기록 대기')+' · 의결 '+scoreValue('rate',r.rate)+'</p>'+
 (o?'<p>동결·무충격 '+targetDelta(g.key,o.carry)+' · 제안 '+targetDelta(g.key,o.proposal)+' · 의결과 제안 차이 '+targetDelta(g.key,o.vote)+' · 충격 및 대응 '+targetDelta(g.key,o.shock)+'</p><p>다른 지표 변화 · '+Object.entries(o.effects).map(([k,n])=>metrics[k][0]+' '+targetDelta(k,n)).join(' · ')+'</p>':'')+(shock.length&&o?'<p>공개 사건 · '+shock.join(' · ')+'</p>':'')+'</section>';
 }).join('');
}
function scoreTrends(){
 const series=[
 ...['inflation','rate','gdpForecast','fx','debtStock'].map(k=>[k,game.path.map(s=>({month:s.month,[k]:k==='gdpForecast'?derivedMacro(s).gdpForecast:s[k]}))]),
 ...['approval','trust'].map(k=>[k,[{month:0,[k]:k==='approval'?openingPolitics().approval:openingMarket.trust},...game.records.map(r=>({month:r.endMonth,[k]:k==='approval'?r.politics?.approval:r.market?.trust}))].filter(s=>Number.isFinite(s[k]))])
 ];
 const eventRows=game.records.map(r=>'<li>'+r.date+' 의결 '+scoreValue('rate',r.rate)+(r.incidents?.length?' · '+r.incidents.map(e=>String(e.start+1)+'월 '+(incidents[e.id]?.title??'공개 충격')).join(' · '):'')+'</li>').join('');
 return '<p>실질 GDP 성장률 전망, GDP갭률, 경기동행지수 순환변동치는 통계청 및 한국은행 산식을 바탕으로 한 추정치입니다. 사건과 의결 시점이 겹쳐도 인과관계로 단정할 수 없습니다.</p>'+series.map(([k,items])=>{
 const ns=items.map(s=>s[k]), min=Math.min(...ns),max=Math.max(...ns), span=Math.max(1,game.state.month);
 const x=m=>12+376*m/span;
 const eventMarks=[...new Set(game.records.flatMap(r=>(r.incidents??[]).map(e=>e.start)))].map(month=>'<circle cx="'+x(month)+'" cy="17" r="4" fill="#a14f38"><title>'+String(month+1)+'월 공개 충격</title></circle>').join('');
 const grid=game.records.map(r=>'<path d="M'+x(r.origin.month)+' 18V112" stroke="#9b8662" stroke-dasharray="3 3"><title>'+r.date+' 의결 '+scoreValue('rate',r.rate)+'</title></path>').join('');
 const path=items.map(s=>x(s.month)+','+(112-94*(s[k]-min)/(max-min||1))).join(' ');

 let refLine='';
 if(k==='inflation'){
  const yRef=112-94*(2.0-min)/(max-min||1);
  if(yRef>=18&&yRef<=112)refLine='<line x1="12" y1="'+yRef+'" x2="388" y2="'+yRef+'" stroke="#b04337" stroke-dasharray="3 3" stroke-width="1.5"/><text x="16" y="'+(yRef-4)+'" fill="#b04337" font-size="10" font-weight="600">2.0% 물가안정목표</text>';
 }else if(k==='rate'){
  const yRef=112-94*(2.5-min)/(max-min||1);
  if(yRef>=18&&yRef<=112)refLine='<line x1="12" y1="'+yRef+'" x2="388" y2="'+yRef+'" stroke="#8b7245" stroke-dasharray="3 3" stroke-width="1.5"/><text x="16" y="'+(yRef-4)+'" fill="#8b7245" font-size="10" font-weight="600">2.50% 중립금리</text>';
 }

 return '<section class="score-trend"><h3>'+(metrics[k]?.[0]??scoreLabels[k])+'</h3><svg viewBox="0 0 400 132" role="img" aria-label="모형 관측 추이 및 의결 시점">'+grid+eventMarks+refLine+'<polyline points="'+path+'" fill="none" stroke="#316f6c" stroke-width="3"/></svg><div class="row muted"><span>취임 '+scoreValue(k,ns[0])+' (최저 '+scoreValue(k,min)+')</span><span>최근 '+scoreValue(k,ns.at(-1))+' (최고 '+scoreValue(k,max)+')</span></div></section>';
 }).join('')+'<h3>의결과 공개 충격 기록</h3><ul>'+eventRows+'</ul>';
}
function showScorecard(trigger){
 if(document.querySelector('.scorecard[open]'))return;
 const parent=document.querySelector('dialog[open]:last-of-type')??document.body;
 const dlg=document.createElement('dialog');dlg.className='scorecard';
 dlg.setAttribute('aria-label','경제 성적표');
 dlg.innerHTML='<div class="row"><h2>경제 성적표</h2><form method="dialog"><button class="secondary">닫기</button></form></div><div class="score-tabs" role="group" aria-label="성적표 보기"><button type="button" data-score-tab="0" aria-pressed="true">현재와 비교</button><button type="button" data-score-tab="1" aria-pressed="false">회의 목표</button><button type="button" data-score-tab="2" aria-pressed="false">지표 추이</button></div><div class="score-content">'+scoreTableWithInfographic()+'</div>';
 const tabs=[scoreTableWithInfographic,scoreGoals,scoreTrends];
 dlg.addEventListener('click',e=>{
 const tab=e.target.closest('[data-score-tab]');if(!tab)return;
 for(const b of dlg.querySelectorAll('[data-score-tab]'))b.setAttribute('aria-pressed',String(b===tab));
 dlg.querySelector('.score-content').innerHTML=tabs[Number(tab.dataset.scoreTab)]();
 });
 dlg.addEventListener('close',()=>{dlg.remove();trigger?.focus();},{once:true});
 parent.append(dlg);dlg.showModal();
}

function showGameOverlay(title,body,trigger,kind='game-document'){
 const dialog=document.createElement('dialog');
 dialog.className=kind;
 dialog.setAttribute('aria-label',title);
 dialog.innerHTML=body;
 dialog.addEventListener('close',()=>{dialog.remove();trigger?.focus();},{once:true});
 (trigger?.closest?.('dialog')??document.body).append(dialog);dialog.showModal();
}
function docOverlay(kind,trigger){
 const data={watch:['BOK워치',watchScreen],dots:['점도표 이력',dotHistory],logs:['정책 결정 기록',log],model:['게임 방법',model]};
 const [title,content]=data[kind];
 showGameOverlay(title,'<div class="overlay-toolbar"><form method="dialog"><button class="secondary">닫기</button></form></div>'+content(),trigger);
}
function pauseGame(trigger){
 if(document.querySelector('dialog[open]'))return;
 if(game.quick){
  showGameOverlay('일시정지','<h2>일시정지</h2><div class="pause-actions"><form method="dialog"><button class="primary">계속하기</button></form>'+button('scorecard','경제 성적표',false)+'<button class="secondary" data-view="model">게임 방법</button>'+button('settings','설정',false)+button('home-title','타이틀로',false)+'</div>',trigger,'pause-menu');
  return;
 }
 showGameOverlay('일시정지','<h2>일시정지</h2><div class="pause-actions"><form method="dialog"><button class="primary">게임 계속하기</button></form>'+button('scorecard','경제 성적표',false)+'<button class="secondary" data-view="logs">정책 결정 기록</button><button class="secondary" data-view="watch">BOK워치</button><button class="secondary" data-view="dots">점도표 이력</button><button class="secondary" data-view="model">게임 방법</button>'+button('save','저장하기',false)+button('settings','설정',false)+button('home-title','타이틀 화면으로',false)+'</div><p class="pause-status" role="status"></p>',trigger,'pause-menu');
}
function startCampaign(next,trigger){
 const launch=()=>{
  focus='prices';forecast='하락';proposal=0;meetingStep=0;
  selectedMember=null;argumentMethod=null;selectedGoalKey='inflation';
  speakingTurnIndex=0;debateStarted=false;debateRoundCompleted=false;
  titleOpen=false;
  commit(next.quick?next:startInaugural(next));
 };
 if(!savedTerm||savedTerm.phase==='end')return launch();
 showGameOverlay('새 임기 시작','<h2>새 임기를 시작할까요?</h2><p>현재 제'+(savedTerm.turn+1)+'차 회의의 진행 상황을 새 임기로 덮어씁니다. 기록실에 남은 결산은 유지됩니다.</p><form method="dialog" class="replace-term"><button class="secondary" value="cancel">취소</button><button class="primary" value="start">새 임기 시작</button></form>',trigger,'pref-sheet');
 const dlg=document.querySelector('dialog.pref-sheet[open]');
 dlg.addEventListener('close',()=>{if(dlg.returnValue==='start')launch();},{once:true});
}
function presentCareer(trigger,daily){
 openCareer(trigger,ch=>startCampaign({...start(ch.seed,ch.background,ch.scenario),daily:ch.date},trigger),daily?'daily':'records');
}
function chapter(){
 if(game.turn>=dates.length)return '';
 const phase=game.phase==='inaugural'?'취임':'제'+(game.turn+1)+'차';
 return '<div class="game-step"><div><strong>'+phase+'</strong></div><span class="term-steps" aria-label="총 8차 중 '+(game.turn+1)+'차">'+dates.map((_,i)=>'<i class="'+(i<game.turn?'past':i===game.turn?'active':'')+'"></i>').join('')+'</span><span>2027</span></div>'+
 (game.daily?'<div class="active-mission">오늘의 도전 · '+dailyChallenge(game.daily).goal+'</div>':'');
}
function render(focusMain=false){
 const scenes={quick:()=>quickScreen(game),'quick-news':()=>quickScreen(game),'quick-call':()=>quickScreen(game),setup:setupScreen,scenario:scenarioScreen,inaugural:inauguralScreen,office,crisis:crisisScreen,government:governmentScreen,meeting,review:reviewScreen,dots:dotsEntry,press:pressScreen,result,newspaper:newspaperScreen,end:ending};
 const playing=!titleOpen&&game.phase!=='setup'&&game.phase!=='scenario'&&!game.quick;
 const scene=titleOpen?'title':game.phase;
 if(document.documentElement)document.documentElement.dataset.scene=scene;
 gameAudio.scene(titleOpen?'title':scene==='end'?'ending':'play');
 main.innerHTML=titleOpen?lobbyScreen(savedTerm):(playing?chapter():'')+(saveMessage?'<p role="status">'+saveMessage+'</p>':'')+scenes[game.phase]();
 if(dock)dock.innerHTML=playing?economicHud()+button('pause',glyph('menu')+'메뉴',false):'';
 if(focusMain)globalThis.scrollTo?.(0,0);
 if(focusMain)main.focus();
 if(playing&&game.phase==='meeting'&&selectedMember===null&&speakingAutoPlay){
  startSpeakingTimer();
 } else {
  stopSpeakingTimer();
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b)return;
 if(b.dataset.action!=='sound'){
  gameAudio.cue(['home-title','back-setup','close-member'].includes(b.dataset.action)?'back':'tap');
  tactile();
 }
 if(b.dataset.view){docOverlay(b.dataset.view,b);return;}
 if(b.dataset.metric){
 const k=b.dataset.metric;
 const dialog=document.createElement('dialog');
 dialog.innerHTML='<div class="row"><h2>'+metrics[k][0]+'</h2><form method="dialog"><button class="secondary">닫기</button></form></div>'+'<p class="muted">'+metricNotes[k]+'</p>'+chart(k,[game.path])+'<p>현재 '+value(k,game.state[k])+' · 가상 시뮬레이션</p>';
 dialog.addEventListener('close',()=>{dialog.remove();b.focus();},{once:true});
 (b.closest('dialog')??document.body).append(dialog);dialog.showModal();return;
 }
 const action=b.dataset.action??'';
 if(action==='pause'){pauseGame(b);return;}
 if(action==='traffic-settings'){
  b.closest('dialog')?.close();
  document.querySelector('.pause-menu[open]')?.close();
  document.querySelector('.db-analytics-settings')?.click();
  return;
 }
 if(action==='sound'){toggleVolume();return;}
 if(action==='settings'){showGameOverlay('설정',settingsSheet(),b,'pref-sheet');return;}
 if(action==='career'||action==='daily'){presentCareer(b,action==='daily');return;}
 if(action==='share'){openShareCard(game,b);return;}
 if(action==='rank-list'){openRanking(null,b);return;}
 if(action==='daily-ranking'){openRanking(game,b);return;}
 if(action==='quick-start'||action==='q-random'||action==='q-retry'){
  const retry=action==='q-retry';
  const next=quickStart(retry?game.seed:crypto.getRandomValues(new Uint32Array(1))[0],retry?game.scenario:action==='q-random'?'random':'standard');
  startCampaign(next,b);return;
 }
 if(action==='q-rate'){commit(quickMove(game,moves[Number(b.dataset.step)]));return;}
 if(action==='q-next'){commit(quickNext(game));return;}
 if(action==='q-coordinate'||action==='q-evidence'){commit(quickAnswer(game,action.slice(2)));return;}
 if(action==='save'){
 const status=b.closest('dialog').querySelector('[role="status"]');
 try{localStorage.setItem(key,JSON.stringify(game));status.textContent='현재 진행 상황을 저장했습니다.';}catch{status.textContent='브라우저 저장을 사용할 수 없습니다.';}
 return;
 }
 if(action==='home-title'){b.closest('dialog')?.close();titleOpen=true;render(true);return;}
 if(action==='resume-term'&&savedTerm){
 game=savedTerm;meetingStep=game.context?.uiStep??0;
 selectedGoalKey=game.context?.goal?.key??'inflation';
 speakingTurnIndex=0;debateStarted=false;debateRoundCompleted=false;
 proposal=game.context?.draft?.proposal??0;focus=game.context?.draft?.focus??'prices';forecast=game.context?.draft?.forecast??'하락';
 selectedMember=null;argumentMethod=null;titleOpen=false;render(true);return;
 }
 if(action==='new-term'){game=newGame();titleOpen=false;render(true);return;}
 if(action.startsWith('background-')){commit({...game,background:action.slice(11),phase:'scenario'});return;}
 if(action==='back-setup'){commit({...game,phase:'setup'});return;}
 if(action.startsWith('scenario-')){
  const scId=action.slice(9);
  const bg=game.background??'scholar';
  const started=start(game.seed,bg,scId);
  startCampaign(started,b);
  return;
 }
 if(action.startsWith('step-')){
 stopSpeakingTimer();
 speakingTurnIndex=0;debateStarted=false;debateRoundCompleted=false;

 meetingStep=Number(action.slice(5));selectedMember=null;argumentMethod=null;
 commit({...game,context:{...game.context,uiStep:meetingStep}});return;
 }
 if(action.startsWith('gov-set-goal-')){
  selectedGoalKey=action.slice(13);
  const goalRadio=document.querySelector('#goal-form input[name="goalKey"][value="'+selectedGoalKey+'"]');
  if(goalRadio)goalRadio.checked=true;
  const updated=chooseGoal(game,selectedGoalKey);
  game={...updated,context:{...updated.context,uiStep:meetingStep,draft:{...updated.context?.draft,proposal,focus,forecast}}};
  savedTerm=game;try{localStorage.setItem(key,JSON.stringify(game));}catch{}
  updateSpeakingDom();
  return;
 }
 if(action.startsWith('gov-focus-')){
  focus=action.slice(10);
  const focusRadio=document.querySelector('[name="focus"][value="'+focus+'"]');
  if(focusRadio)focusRadio.checked=true;
  if(game.phase==='meeting'){
   game={...game,context:{...game.context,draft:{...game.context?.draft,focus}}};
   savedTerm=game;try{localStorage.setItem(key,JSON.stringify(game));}catch{}
  }
  updateSpeakingDom();
  return;
 }
 if(action.startsWith('gov-forecast-')){
  forecast=action.slice(13);
  const fcastRadio=document.querySelector('[name="forecast"][value="'+forecast+'"]');
  if(fcastRadio)fcastRadio.checked=true;
  if(game.phase==='meeting'){
   game={...game,context:{...game.context,draft:{...game.context?.draft,forecast}}};
   savedTerm=game;try{localStorage.setItem(key,JSON.stringify(game));}catch{}
  }
  updateSpeakingDom();
  return;
 }
 if(action==='gov-speak'){
  if(!game.context?.goal){
   const updated=chooseGoal(game,selectedGoalKey);
   game=updated;
  }
  debateStarted=true;
  speakingTurnIndex=0;
  game={...game,context:{...game.context,draft:{...game.context?.draft,proposal,focus,forecast}}};
  commit(game);
  updateSpeakingDom();
  return;
 }
 if(action==='gov-start-committee'||action==='gov-finalize-and-start'||action==='speech-next'&&speakingTurnIndex===0){
  if(!game.context?.goal){
   const updated=chooseGoal(game,selectedGoalKey);
   game=updated;
  }
  debateStarted=true;
  debateRoundCompleted=false;
  speakingTurnIndex=1;
  game={...game,context:{...game.context,draft:{...game.context?.draft,proposal,focus,forecast}}};
  commit(game);
  updateSpeakingDom();
  if(speakingAutoPlay)startSpeakingTimer();
  return;
 }
 if(action==='proceed-to-vote'||action==='final-vote'){
  stopSpeakingTimer();
  if(!game.context?.goal){
   meetingStep=1;selectedMember=null;commit({...game,context:{...game.context,uiStep:1}});return;
  }
  const next=decide(game,proposal,focus,forecast);
  selectedMember=null;argumentMethod=null;
  alternative=alternativeTo(next.pending);
  commit(next);
  if(next.phase!=='review')showBallot(next.pending);
  return;
 }
 if(action.startsWith('gov-propose-')){
  proposal=Number(action.slice(12));
  const radioEl=document.querySelector('input[name="proposal"][value="'+proposal+'"]');
  if(radioEl)radioEl.checked=true;
  if(game.phase==='meeting'){
   game={...game,context:{...game.context,draft:{...game.context?.draft,proposal}}};
   savedTerm=game;try{localStorage.setItem(key,JSON.stringify(game));}catch{}
  }
  const previewPanel=document.querySelector('#policy-preview');
  if(previewPanel)previewPanel.innerHTML=policyPreview();
  const membersEl=document.querySelector('#members');
  if(membersEl)membersEl.innerHTML=members();
  updateSpeakingDom();
  if(speakingAutoPlay)startSpeakingTimer();
  return;
 }
 if(action==='speech-prev'){
  advanceSpeakingTurn(-1,false);
  if(speakingAutoPlay)startSpeakingTimer();
  return;
 }
 if(action==='speech-next'){
  advanceSpeakingTurn(1,false);
  if(speakingAutoPlay)startSpeakingTimer();
  return;
 }
 if(action==='speech-toggle'){
   speakingAutoPlay=!speakingAutoPlay;
   if(speakingAutoPlay){
    if(debateRoundCompleted&&speakingTurnIndex===getCommittee(game).length){
     speakingTurnIndex=1;
    }
    debateRoundCompleted=false;
    startSpeakingTimer();
   } else stopSpeakingTimer();
   updateSpeakingDom();
   return;
  }
 if(action.startsWith('speech-turn-')&&meetingStep!==3){
  stopSpeakingTimer();selectedMember=null;meetingStep=3;speakingTurnIndex=0;
  commit({...game,context:{...game.context,uiStep:meetingStep}});return;
 }
 if(action.startsWith('speech-turn-')){
  speakingTurnIndex=Number(action.slice(12));
  if(speakingTurnIndex>0)debateStarted=true;
  if(speakingAutoPlay)startSpeakingTimer();
  updateSpeakingDom();
  return;
 }
 if(action==='dialogue-cancel-method'){argumentMethod=null;render();document.querySelector('.dialogue')?.scrollIntoView({block:'nearest'});return;}
  if(action.startsWith('dialogue-')){
  meetingStep=4;
  selectedMember=Number(action.slice(9));
  argumentMethod=null;
  stopSpeakingTimer();
  render();
  document.querySelector('.dialogue')?.scrollIntoView?.({block:'nearest'});
  return;
 }
 if(action.startsWith('member-')){meetingStep=4;selectedMember=Number(action.slice(7));argumentMethod=null;stopSpeakingTimer();render();document.querySelector('.dialogue')?.scrollIntoView?.({block:'nearest'});return;}
 if(action==='scorecard'){showScorecard(b);return;}
 if(action==='office-report'||action==='office-phone'){showOfficeDocument(action,b);return;}
 if(action==='close-member'){const id=selectedMember;selectedMember=null;argumentMethod=null;render();if(speakingAutoPlay)startSpeakingTimer();document.querySelector('[data-action="member-'+id+'"]')?.focus();return;}
 switch(action){
 case 'meeting':stopSpeakingTimer();speakingTurnIndex=0;speakingAutoPlay=true;debateStarted=false;debateRoundCompleted=false;meetingStep=game.turn===0?0:1;{const next=begin(game);commit({...next,context:{...next.context,uiStep:meetingStep}});}break;
 case 'next':stopSpeakingTimer();debateStarted=false;debateRoundCompleted=false;speakingTurnIndex=0;if(game.phase==='result'){commit(openFrontPage(game));break;} selectedMember=null;argumentMethod=null;focus='prices';forecast='하락';proposal=0;commit(onward(game));break;
 case 'review':document.querySelector('.term-details').open=true;document.querySelector('#comparison').scrollIntoView();break;
 case 'reset':titleOpen=true;render(true);break;
 }
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!titleOpen&&game.phase!=='setup'&&game.phase!=='scenario'&&!document.querySelector('dialog[open]')){e.preventDefault();pauseGame(document.activeElement);return;}
 if(e.altKey&&e.code==='KeyE'&&!titleOpen&&game.phase!=='setup'&&game.phase!=='scenario'){
 e.preventDefault();showScorecard(document.activeElement);
 }
});
document.addEventListener('change',e=>{
 const {name,id,value:v}=e.target;
 if(name==='answer'){
  const form=e.target.form;
  if(form)form.querySelector('button[type=submit]').disabled=false;
 }
 if(e.target.dataset?.pref){applySwitch(e.target);return;}
 if(e.target.type==='radio'){gameAudio.cue('tap');tactile();}
 if(id==='motion-setting'){const on=e.target.checked;document.documentElement.classList.toggle('reduce-motion',on);try{localStorage.setItem('bok-reduce-motion',on?'1':'0');}catch{}return;}
 if(name==='focus'){focus=v;document.querySelector('#members').innerHTML=members();}
 if(name==='forecast'){forecast=v;document.querySelector('#members').innerHTML=members();}
 if(name==='proposal'){proposal=Number(v);document.querySelector('#members').innerHTML=members();const panel=document.querySelector('#policy-preview');if(panel)panel.innerHTML=policyPreview();}
 if(['proposal','focus','forecast'].includes(name)&&game.phase==='meeting'){
 game={...game,context:{...game.context,draft:{proposal,focus,forecast}}};
 savedTerm=game;try{localStorage.setItem(key,JSON.stringify(game));}catch{}
 }
 if(['proposal','focus','forecast'].includes(name)&&game.phase==='meeting'){
  if(meetingStep===4&&selectedMember===null){
   const y=globalThis.scrollY;
   render();
   globalThis.scrollTo?.(0,y);
  }else updateSpeakingDom();
 }
 if(id==='alternative'||id==='metric-select'){
 if(id==='alternative')alternative=Number(v);else metric=v;
 document.querySelector('#comparison').innerHTML=comparison(game.records.at(-1));
 document.getElementById(id).focus();
 }
});
document.addEventListener('submit',e=>{
 const form=e.target;
 if(form.id==='goal-form'){
 e.preventDefault();
 meetingStep=2;const selected=chooseGoal(game,form.elements.goalKey.value);commit({...selected,context:{...selected.context,uiStep:2}});return;
 }
 if(form.id==='ability-form'){
 e.preventDefault();
 commit(activateAbility(game,form.elements.abilityChoice.value));return;
 }
 if(form.id==='crisis-form'||form.id==='government-form'||form.id==='review-form'){
 e.preventDefault();
 const next=form.id==='crisis-form'?respondCrisis(game,form.elements.response.value):form.id==='government-form'?respondGovernment(game,form.elements.governmentReply.value):resolveReview(game,Number(form.elements.motion.value));
 commit(next);if(form.id==='review-form')showBallot(next.pending);return;
 }
 if(form.id==='persuasion-form'){
 e.preventDefault();
 if(!argumentMethod){argumentMethod=form.elements.method.value;render();document.querySelector('.dialogue')?.scrollIntoView({block:'nearest'});return;}
 const next=negotiate(game,selectedMember,proposal,focus,forecast,argumentMethod,form.elements.follow.value);
 argumentMethod=null;commit(next);document.querySelector('.dialogue')?.scrollIntoView({block:'nearest'});return;
 }
 if(e.target.id==='dot-form'){
 e.preventDefault();
 commit(submitDots(game,[1,2,3].map(n=>Number(e.target.elements['dot-'+n].value))));
 return;
 }
 if(form.id==='inaugural-form'){
 e.preventDefault();commit(answerInaugural(game,form.elements.answer.value));return;
 }
 if(form.id==='qa-form'){
 e.preventDefault();commit(answerConference(game,form.elements.answer.value));document.querySelector('.press-question h2')?.scrollIntoView?.({block:'nearest'});return;
 }
 if(e.target.id==='press-form'){
 e.preventDefault();
 commit(conclude(game,'conditional'));
 return;
 }
 if(e.target.id!=='decision')return;
 e.preventDefault();
 if(!game.context?.goal){meetingStep=1;commit({...game,context:{...game.context,uiStep:1}});return;}
 const next=decide(game,proposal,focus,forecast);
 selectedMember=null;argumentMethod=null;
 alternative=alternativeTo(next.pending);
 commit(next);
 if(next.phase!=='review')showBallot(next.pending);
});
render();



// Keep the site's existing opt-in analytics isolated from local and app builds.
if(globalThis.location?.origin==='https://governor.databrew.co.kr' && location.pathname==='/play.html'){
 const sdk=document.createElement('script');
 sdk.src='/databrew-analytics.js?v=61f3b92d539c';
 document.head.append(sdk);
}
