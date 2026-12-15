import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {dailyChallenge,careerSummary} from './dist/career.mjs';
import {trackDaily,rankingPanel} from './dist/ranking.mjs';
import {start,begin,respondCrisis,respondGovernment,negotiate,decide,resolveReview,submitDots,conclude,onward,opinions} from './dist/game.mjs';
import {startInaugural,answerInaugural,inauguralQuestions} from './dist/inaugural.mjs';
import {chooseGoal} from './dist/goals.mjs';
import {activateAbility} from './dist/abilities.mjs';
import {answerConference,conferenceFor,conferenceChoices} from './dist/press.mjs';
import {replayDay} from './leaderboard/replay.mjs';
import {rankingServer} from './leaderboard/server.mjs';
import {modelRevision} from './dist/economy.mjs';

function play(day,move=0){
 const ch=dailyChallenge(day);
 let g;
 function commit(next){g=trackDaily(g,next,true);}
 commit(startInaugural({...start(ch.seed,ch.background,ch.scenario),daily:day}));
 for(const q of inauguralQuestions(g.state,ch.scenario))commit(answerInaugural(g,q.choices[0].id));
 for(let i=0;i<8;i++){
  commit(begin(g));
  if(g.phase==='crisis')commit(respondCrisis(g,'observe'));
  if(g.phase==='government')commit(respondGovernment(g,'evidence'));
  commit(chooseGoal(g,'inflation'));
  if(i<2)commit(activateAbility(g,g.background==='official'?'mediation':'prices'));
  const member=opinions(g.state,'prices',move,'하락',g.market,g).find(m=>m.vote!==move);
  if(member)commit(negotiate(g,member.id,move,'prices','하락','model','crosscheck'));
  commit(decide(g,move,'prices','하락'));
  if(g.phase==='review')commit(resolveReview(g,0));
  if(g.phase==='dots')commit(submitDots(g,[2,2.5,3]));
  for(let j=0;j<3;j++){
   const item=conferenceFor(g).queue[j];
   commit(answerConference(g,conferenceChoices(g,item)[0].id));
  }
  commit(conclude(g,'conditional'));
  commit(onward(g));
  g=JSON.parse(JSON.stringify(g));
 }
 return g;
}

test('ranked replay reproduces the browser strategy score across saved daily challenges',()=>{
 for(let i=1;i<=14;i++){
  const day='2026-12-'+String(i).padStart(2,'0');
  const g=play(day,[-.25,0,.25][i%3]);
  assert.equal(replayDay(day,g.dailyActions),careerSummary(g).score);
  assert.equal(rankingPanel(g),'');
 }
});

test('daily rankings verify decisions, reject stale and forged scores, retain only best, handle ties and reset at KST midnight',async t=>{
 const day='2026-12-15';
 let time=Date.parse(day+'T14:59:59Z');
 const server=rankingServer({file:':memory:',now:()=>time});
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 const url='http://127.0.0.1:'+server.address().port+'/v1/daily';
 const headers={'Content-Type':'application/json',Origin:'https://governor.databrew.co.kr'};
 const send=body=>fetch(url,{method:'POST',headers,body:JSON.stringify(body)});
 const games=[play(day,-.25),play(day,0),play(day,.25)].sort((a,b)=>careerSummary(a).score-careerSummary(b).score);
 const low=games[0],high=games.at(-1);
 assert.equal(low.dailyModel,modelRevision);
 const first={model:low.dailyModel,day,id:'f'.repeat(32),consent:true,actions:low.dailyActions};
 const next={...first,actions:high.dailyActions,id:'a'.repeat(32)};
 assert.ok(careerSummary(low).score<careerSummary(high).score);
 assert.equal((await fetch(url)).status,403);
 assert.equal((await fetch(url,{headers,method:'OPTIONS'})).status,204);
 assert.equal((await send({...first,model:undefined})).status,412);
 assert.equal((await send({...first,model:modelRevision-1})).status,412);
 assert.equal((await send({...first,consent:false})).status,400);
 assert.equal((await send({...first,score:100})).status,400);
 assert.equal((await send({...first,actions:[]})).status,422);
 assert.equal((await send({...first,actions:[...first.actions,[100]]})).status,422);
 assert.equal((await send({...first,actions:['x'.repeat(8500)]})).status,413);
 assert.equal((await send({...first,day:'2026-12-14'})).status,409);
 assert.equal((await (await send(first)).json()).total,1);
 const best=(await (await send(next)).json());
 assert.equal(best.score,careerSummary(high).score);
 assert.equal((await (await send({...next,actions:low.dailyActions})).json()).score,best.score);
 assert.equal((await (await send({...next,id:'b'.repeat(32)})).json()).rank,1);
 const third=await (await send(first)).json();
 assert.equal(third.rank,3);
 assert.equal(third.top[0].count,2);
 for(let i=0;i<2;i++)assert.equal((await send(first)).status,200);
 assert.equal((await send(first)).status,429);
 time+=1000;
 assert.equal((await send(first)).status,409);
 assert.deepEqual(await (await fetch(url,{headers})).json(),{day:'2026-12-16',total:0,top:[]});
});
