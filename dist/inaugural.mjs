import {publicGuidanceShift} from './dots.mjs';
import {startScenarios} from './scenarios.mjs';

export function inauguralQuestions(state, scenarioId='standard'){
 const number=n=>n.toFixed(2);
 const inflation=number(state.inflation);
 const inflationReading=state.inflation>2?'물가상승률이 '+inflation+'%로 목표를 웃돕니다.':'물가상승률은 '+inflation+'%지만 반등할 수 있습니다.';
 const scenario=startScenarios[scenarioId];
 const customQ3=scenarioId!=='standard'&&scenario?.inauguralQ3;
 const q3Question=customQ3?customQ3.question:'지금 한국 경제의 가장 큰 위험은 무엇입니까?';
 const q3Choices=customQ3?customQ3.choices.map(c=>({
  id:c.id,
  label:c.label,
  text:typeof c.text==='function'?c.text(state):c.text
 })):[
  {id:'prices',label:'물가 위험',text:inflationReading},
  {id:'activity',label:'경기 둔화',text:'대출금리가 '+number(state.loan)+'%입니다. 소비와 투자가 버틸지 걱정입니다.'},
  {id:'markets',label:'금융 불안',text:'가계신용이 연율 '+number(state.debt)+'% 늘고 있습니다. 자금 사정도 살펴야 합니다.'}
 ];

 return [
 {id:'stance',reporter:'통화정책 출입기자',question:'매파로 불리시는데, 고금리를 유지할 생각입니까?',choices:[
 {id:'prices',label:'물가 우선',text:'물가가 잡혀야 금리를 내릴 수 있습니다.',tone:1},
 {id:'activity',label:'경기 우선',text:'고금리가 가계와 기업을 짓누르는지도 봐야 합니다.',tone:-1},
 {id:'conditional',label:'상황에 따라',text:'매파든 비둘기파든, 경제가 달라지면 판단도 달라집니다.',tone:0}
 ]},
 {id:'priority',reporter:'경제부 기자',question:'올해 한은의 최우선 과제는 무엇입니까?',choices:[
 {id:'prices',label:'물가안정',text:'물가가 안정돼야 소비와 투자를 계획할 수 있습니다.'},
 {id:'markets',label:'금융안정',text:'가계 빚이 늘고 돈이 돌지 않으면 경제 전체가 흔들립니다.'},
 {id:'activity',label:'성장',text:'소비와 투자가 살아날 여건부터 살피겠습니다.'}
 ]},
 {id:'diagnosis',reporter:'경제부 기자',question:q3Question,choices:q3Choices}
 ];
}

export function startInaugural(game){
 return {...game,phase:'inaugural',inaugural:{date:'2027-01-01',rate:game.state.rate,indicators:{...game.state},scenario:game.scenario??'standard',answers:[]}};
}

export function answerInaugural(game,id){
 if(game.phase!=='inaugural')throw Error('Inaugural conference is closed');
 const record=game.inaugural;
 const question=inauguralQuestions(record.indicators,record.scenario??game.scenario??'standard')[record.answers.length];
 const choice=question.choices.find(item=>item.id===id);
 if(!choice)throw Error('Invalid inaugural answer');
 const answers=[...record.answers,{...choice,topic:question.id,question:question.question,reporter:question.reporter}];
 if(answers.length<3)return {...game,inaugural:{...record,answers}};
 const market={...game.market,expected:game.market.expected+publicGuidanceShift(answers[0].tone,game.market.trust)};
 return {...game,phase:'office',inaugural:{...record,answers},market};
}
