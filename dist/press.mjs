import {clamp,metrics,derivedMacro} from './economy.mjs';
import {goalForecast,goalMet} from './goals.mjs';

const num=(n,u='%')=>Number(n).toFixed(2)+u;
const money=n=>Math.round(n).toLocaleString('ko-KR')+'원';
const moveWord=n=>n>0?'인상':n<0?'인하':'동결';
const pressMove=n=>n?num(Math.abs(n),'%p')+' '+moveWord(n):'동결';
const outlets={decision:'통화정책 출입기자',macro:'경제부 기자',markets:'금융시장 기자',stability:'금융안정 담당 기자',communication:'채권시장 담당 기자',government:'정책부 기자'};

export function openingStatement(record){
 const r=record,s=r.origin;
 const macro=derivedMacro(s);
 const stats=r.review?('공식 재의에서 기존 안에 '+r.review.support+'명이 찬성했습니다. '+(r.review.president?'대통령 최종 판단은 '+r.review.president+'입니다.':'대체안 결선을 거쳤습니다.')):null;
 const actual=r.runoff??r.votes;
 const votes=[1,0,-1].map(sign=>moveWord(sign)+' '+actual.filter(x=>Math.sign(x.vote)===sign).length+'표').join(' · ');
 const large=[.5,-.5].flatMap(step=>{
  const n=actual.filter(x=>x.vote===step).length;
  return n?[pressMove(step)+' '+n+'표']:[];
 });
 const adopted=r.change>0?'물가와 금융위험을 우선했습니다. 이자 부담도 살피겠습니다.':r.change<0?'경기와 자금 사정을 우선했습니다. 환율과 부채를 주시하겠습니다.':'물가와 경기 중 어느 쪽 위험이 커지는지 지켜보겠습니다.';
 return {intro:'공보관 · 금리 결정 발표',rate:'기준금리 '+(r.change?num(s.rate)+' → '+num(r.rate)+' ('+pressMove(r.change)+')':num(r.rate)+' 동결'),
 vote:stats??((r.runoff?'결선 표결 · ':'표결 · ')+votes+(large.length?' (이 중 '+large.join(' · ')+')':'')),
 economy:'소비자물가 상승률 '+num(s.inflation)+', 실질 GDP 성장률 전망 '+num(macro.gdpForecast)+' (직전대비 '+(macro.gdpRevision>=0?'+':'')+num(macro.gdpRevision,'%p')+', GDP갭률 '+num(macro.gdpGap)+')입니다. 원/달러 환율은 '+money(s.fx)+', 미국 기준금리는 '+num(s.fed)+'입니다. 가계신용 증가율은 '+num(s.debt)+', 금융위험은 '+num(s.stress,'/100')+'입니다.',
 reasoning:adopted+' 6개월 물가상승률 전망은 '+r.forecast+'입니다.'};
}
function questions(r,records,inaugural){
 const s=r.origin, last=records.at(-1), old=last?.origin??s;
 const macro=derivedMacro(s,last?.origin);
 const incident=id=>r.incidents?.some(e=>e.id===id);
 const groups=[];
 const add=(id,tag,priority,question,evidence)=>groups.push({id,tag,priority,question,evidence});
 const watch=r.watch;
 const actual=r.change>0?'raise':r.change<0?'cut':'hold';
 const favorite=watch?.favorite;
 const word={raise:'인상',hold:'동결',cut:'인하'};
 if(watch&&favorite!==actual)add('surprise','decision',110,'BOK워치는 '+word[favorite]+' 확률을 '+watch.probabilities[favorite]+'%로 봤습니다. 왜 '+pressMove(r.change)+'입니까?','시장 예상은 '+num(watch.expected)+', 결정은 '+num(r.rate)+'입니다. 물가 '+num(s.inflation)+', 성장 전망 '+num(macro.gdpForecast)+', GDP갭률 '+num(macro.gdpGap)+'를 봤습니다.');
 else if(Math.abs(r.change)===.5)add('size','decision',108,'한 번에 '+pressMove(r.change)+'한 이유는요?',r.change>0?'물가상승률 '+num(s.inflation)+'와 환율 '+money(s.fx)+'을 고려했습니다. 대출 부담도 점검하겠습니다.':'성장 전망 '+num(macro.gdpForecast)+'와 대출금리 '+num(s.loan)+'를 봤습니다. 환율과 부채도 살피겠습니다.');
 else if(r.change&&last?.change===r.change)add('streak','decision',106,'두 번 연속 '+moveWord(r.change)+'입니다. 다음에도 이어집니까?','두 차례 결정이 소비와 대출에 미친 영향부터 보겠습니다.');
 else if(!r.review&&new Set((r.runoff??r.votes).map(v=>v.vote)).size>1)add('split','decision',103,'위원들 의견이 왜 갈렸습니까?','다른 금리안도 나왔습니다. 표만 보고 각 위원의 이유를 단정하긴 어렵습니다.');
 else add('decision','decision',100,'오늘 '+moveWord(r.change)+'의 근거는 무엇입니까?','물가 '+num(s.inflation)+', 성장 전망 '+num(macro.gdpForecast)+', 금융위험 '+num(s.stress,'/100')+'을 함께 봤습니다.');
 if(r.dots||r.question?.prior)add('dots','communication',r.dots?96:53,'점도표 중앙값은 '+num(r.dots?.median??r.question.prior.median)+', 현 금리는 '+num(r.rate)+'입니다. 다음 회의 신호입니까?','지금 여건을 전제로 한 6개월 뒤 전망입니다. 다음 금리는 새 지표로 판단합니다.');
 if(r.goal){
 const g=r.goal,unit=metrics[g.key][1]==='%'?'%':'/100';
 const target=(g.min!==null&&g.limit!==null?num(g.min,unit)+'~'+num(g.limit,unit):g.limit!==null?num(g.limit,unit)+' 이하':num(g.min,unit)+' 이상');
 const forecast=goalForecast(s,g.months).find(x=>x.rate===r.rate)?.center[g.key];
 add('target','communication',94,'다음 평가까지 목표를 달성할 수 있습니까?','목표는 '+metrics[g.key][0]+' '+target+'입니다. 추가 충격이 없다면 '+num(forecast,unit)+'로 봅니다.');
 const item=groups.at(-1);item.target=target;item.canMeet=goalMet(g,forecast);
 }
 const priority=inaugural?.answers.find(a=>a.topic==='priority');
 if(!last&&priority)add('inaugural','communication',99,'취임 때 “'+priority.text+'”라고 하셨죠. 오늘 결정엔 어떻게 반영했습니까?','그 원칙에 따라 물가 '+num(s.inflation)+'와 대출금리 '+num(s.loan)+'를 비교했습니다.');
 const check=(last?.verified??[]).find(v=>v.actual!==v.forecast);
 if(check)add('error','communication',97,'지난 '+check.date+' 물가 전망은 '+check.forecast+', 실제는 '+check.actual+'입니다. 왜 빗나갔습니까?','유가와 수요, 환율의 영향을 나눠 다시 보겠습니다.');
 const prior=last?.conference?.answers.find(a=>a.signal!==0);
 if(prior&&Math.abs(s.inflation-old.inflation)>.1)add('memory','communication',86,'물가상승률이 '+num(old.inflation)+'에서 '+num(s.inflation)+'로 바뀌었습니다. 지난번 '+(prior.signal>0?'인상':'인하')+' 조건에 맞습니까?','지난 조건과 대조하고 있습니다. 판단이 바뀌면 이유도 밝히겠습니다.');
 if(incident('chips'))add('export','macro',88,'반도체 호황에도 소비 증가율은 '+num(macro.privateConsumption)+'입니다. 내수가 살아났습니까?','수출이 고용과 소비를 늘리기까지는 시간이 걸립니다.');
 if(macro.gdpGap<-0.5||s.growth<s.capacity-.3)add('slump','macro',82,'성장 전망은 '+num(macro.gdpForecast)+', GDP갭률은 '+num(macro.gdpGap)+'입니다. 금리가 너무 높습니까?','대출금리 '+num(s.loan)+'의 부담을 봅니다. 저성장이 굳어졌다고 보긴 이릅니다.');
 if(s.inflation>2.2)add('prices','macro',80,'물가상승률이 '+num(s.inflation)+'입니다. 근원물가도 목표와 멀어졌습니까?','전체 물가 수치만으로는 알 수 없습니다. 공급과 수요를 나눠 보겠습니다.');
 if(s.fx-old.fx>15)add('fx','markets',92,'원·달러 환율이 '+money(old.fx)+'에서 '+money(s.fx)+'로 올랐습니다. 외국인 자금이 빠졌습니까?','수입 부담은 커지지만 환율만으로 자금 유출을 단정할 수 없습니다.');
 if(last?.watchResult?.reaction.longBps>15)add('bonds','markets',87,'지난 회의 직후 장기금리가 '+num(last.watchResult.reaction.longBps,'bp')+' 올랐습니다. 이유는요?','기준금리 전망과 금융위험, 장기 자금 수급이 모두 영향을 줍니다.');
 if(incident('oil')||incident('war'))add('oil','markets',91,'유가 충격은 물가와 구매력 중 어디에 먼저 나타납니까?','브렌트유는 배럴당 '+num(s.oil,'달러')+'입니다. 에너지값과 구매력을 함께 봐야 합니다.');
 if(incident('fed')||s.fed!==old.fed)add('fed','markets',84,'미국 금리가 '+num(s.fed)+'입니다. 우리도 따라갑니까?','금리차가 환율에 미칠 영향과 국내 물가·금융 여건을 함께 봅니다.');
 if(incident('finance')||s.stress>45)add('credit','stability',98,'금융위험이 '+num(s.stress,'/100')+'입니다. 자금 공급과 금리 조정은 어떻게 다릅니까?','금리는 경제 전반에 작용하고 단기 자금 지원은 막힌 돈줄을 풉니다.');
 if(s.debt>=4||s.housing>=2)add('debt','stability',75,'가계신용 증가율은 연 '+num(s.debt)+', 주택가격 흐름은 '+num(s.housing)+'입니다. 서울 집값과 연체율도 올랐습니까?','전국 지표로는 알 수 없습니다. 대출금리와 대출 증가세를 살피겠습니다.');
 if(incident('fiscal'))add('fiscal','government',95,'추경으로 내수가 살아나면 물가 전망도 바뀝니까?','추경 규모와 시점에 따라 다릅니다. 수요와 물가에 미친 영향을 보겠습니다.');
 const politics=r.government?.event?.id;
 if(politics==='hearing'||politics==='minister')add('independence','government',89,politics==='hearing'?'국회의 경기 대응 요구가 영향을 줬습니까?':'정부가 인하를 요구해도 원칙을 지키겠습니까?','정부 정책은 전망에 반영합니다. 금리는 위원회가 표결로 정합니다.');
 add('framework','macro',1,'어떤 지표가 바뀌면 판단을 바꾸겠습니까?','물가와 성장 전망, 금융위험을 함께 보겠습니다.');
 add('balance','stability',0,'대출금리가 '+num(s.loan)+'입니다. 무엇을 눈여겨봅니까?','가계와 기업의 이자 부담, 대출 증가세를 봅니다.');
 return groups.sort((a,b)=>b.priority-a.priority).slice(0,3);
}

export function conferenceFor(game){
 const saved=game.pending.conference;
 if(saved)return {...saved,queue:saved.queue.slice(0,Math.max(3,saved.answers.length))};
 return {opening:openingStatement(game.pending),queue:questions(game.pending,game.records,game.inaugural),answers:[],followed:false};
}
export function conferenceChoices(game,item){
 const s=game.pending.origin;
 const perspective={
 decision:{
 scholar:' 물가가 예상대로 가는지 보겠습니다.',
 official:' 대출금리 반영 속도를 보겠습니다.',
 politician:' 가계와 자영업자의 이자 부담을 보겠습니다.'
 },
 stability:{
 scholar:' 신용과 금융위험을 비교하겠습니다.',
 official:' 지원 뒤에도 자금이 부족한지 보겠습니다.',
 politician:' 중소기업의 대출 연장 상황을 보겠습니다.'
 }
 };
 const frame=perspective[item.tag]?.[game.background]??'';
 const condition=item.tag==='stability'||item.tag==='markets'?'금융위험과 환율이 안정되는지를 ':item.tag==='macro'?'다음 물가와 소비 지표를 ':'새 물가·성장·금융지표를 ';
 const move=s.inflation>2.45?1:s.growth<s.capacity-.3&&s.inflation<2.3?-1:0;
 const moveText=move>0?'물가 압력이 이어지면 인상을 검토하겠습니다.':move<0?'물가가 안정되고 경기가 더 둔화하면 인하를 검토하겠습니다.':'새 지표를 보고 동결 여부를 다시 논의하겠습니다.';
 const macro=derivedMacro(s);
 const evidence=item.id==='follow'?(item.prompt==='pledge'?'유가나 환율이 달라지면 목표를 다시 보겠습니다.':move>0?'물가상승률 '+num(s.inflation)+', 기대인플레이션 '+num(s.expectations)+'가 계속 높은지 보겠습니다.':move<0?'성장 전망 '+num(macro.gdpForecast)+', 소비 증가율 '+num(macro.privateConsumption)+'와 물가 흐름을 보겠습니다.':'대출금리 '+num(s.loan)+'의 부담과 물가상승률 '+num(s.inflation)+'의 목표 접근 속도를 봅니다.'):item.evidence;
 const common=[
 {id:'explain',label:'근거 설명',text:evidence+frame,signal:0,kind:'evidence'},
 {id:'guide',label:move>0?'인상 조건':move<0?'인하 조건':'동결 조건',text:moveText,signal:move,kind:'guidance'},
 {id:'caution',label:'판단 유보',text:condition+'확인한 뒤 판단하겠습니다.',signal:0,kind:'caution'}
 ];
 if(item.id==='target')common[1]={id:'pledge',label:'달성 확약',text:'이번 평가에서 정책 목표('+item.target+')를 달성하겠습니다.',signal:0,kind:'pledge',unsupported:!item.canMeet};
 return common;
}
export function answerConference(game,choice){
 if(game.phase!=='press')throw Error('Not in conference');
 const c=conferenceFor(game), item=c.queue[c.answers.length];
 if(!item)throw Error('Conference already answered');
 const selected=conferenceChoices(game,item).find(a=>a.id===choice);
 if(!selected)throw Error('Invalid press answer');
 const answers=[...c.answers,{...selected,topic:item.id,tag:item.tag,question:item.question,reporter:outlets[item.tag]}];
 const follow=answers.length<c.queue.length&&!c.followed&&(['pledge','guide'].includes(choice)||choice==='caution'&&['surprise','dots','error'].includes(item.id));
 const question=choice==='pledge'?'유가나 환율이 달라지면 목표도 바꿉니까?':choice==='guide'?'어떤 수치가 달라져야 합니까?':'시장이 주목할 지표는요?';
 const queue=follow?[...c.queue.slice(0,answers.length),{id:'follow',tag:item.tag,question,prompt:choice,evidence:item.evidence},...c.queue.slice(answers.length,c.queue.length-1)]:c.queue;
 return {...game,pending:{...game.pending,conference:{...c,queue,answers,followed:c.followed||follow}}};
}
export function conferenceSummary(c){
 if(!c)return null;
 if(c.answers.length!==c.queue.length)throw Error('Answer the conference questions first');
 const guidance=c.answers.filter(a=>a.kind==='guidance');
 const grounded=c.answers.filter(a=>a.kind==='evidence'||a.kind==='guidance').length;
 const pledge=c.answers.find(a=>a.kind==='pledge');
 const net=guidance.reduce((sum,a)=>sum+a.signal,0);
 const conflicting=guidance.some(a=>a.signal>0)&&guidance.some(a=>a.signal<0);
 const tone=Math.sign(net);
 const correction=c.answers.find(a=>a.topic==='error'&&a.kind==='evidence');
 const headline=tone>0?'총재, 물가 압력 이어지면 인상 검토':tone<0?'총재, 경기 부진과 물가 안정 시 인하 검토':pledge?'총재, 회의 구간 정책 목표 달성 확약':correction?'총재, 이전 물가 전망과 실현 방향 차이 설명':guidance.length?'총재, 현 금리 효과 살핀 뒤 새 지표로 판단':'총재, 금리 의결 배경과 점검할 지표 설명';
 const quote=(tone?guidance.find(a=>a.signal===tone):pledge??correction??guidance.at(-1))?.text??c.answers[0].text;
 return {tone,holdGuidance:guidance.length>0&&guidance.every(a=>a.signal===0),headline,quote,grounded,pledged:!!pledge,trust:clamp((grounded>=2?1:0)-(pledge?.unsupported?2:0)-(conflicting?2:0),-3,1),
 approval:grounded>=2?.25:0,government:c.answers.some(a=>a.tag==='government'&&a.kind!=='caution')?.3:0};
}
export const pressReporter=item=>outlets[item.tag];


