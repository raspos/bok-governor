import test from 'node:test';
import assert from 'node:assert/strict';
import {quickStart,quickMove,quickAnswer,quickNext,quickPoints,cityMood,publicVoice} from './dist/quick.mjs';
import {careerSummary} from './dist/career.mjs';
import {moves} from './dist/game.mjs';
import {project} from './dist/economy.mjs';
import {dates} from './dist/schedule.mjs';

test('all three direct choices move rates immediately, without fictional votes',()=>{
 const g=quickStart(9037);
 for(const m of moves){
  const next=quickMove(g,m);
  assert.equal(next.phase,'quick-news');
  assert.equal(next.state.rate,g.state.rate+m);
  assert.equal(next.records[0].votes,undefined);
  assert.deepEqual(project(g.state,next.state.rate,next.records[0].shocks).at(-1),next.state);
  assert.throws(()=>quickMove(next,0));
 }
 assert.throws(()=>quickMove(g,1));
 assert.equal(g.records.length,0);
 assert.equal(g.state.rate,3);
});
test('saved quick terms finish in December with one call and an independent aggregate score',()=>{
 for(let seed=0;seed<36;seed++){
  let g=quickStart(seed,'random'),calls=0;
  for(let turn=0;turn<8;turn++){
   if(g.phase==='quick-call'){
    calls++;
    const support=quickMove(quickAnswer(g,'coordinate'),0);
    const independent=quickMove(quickAnswer(g,'evidence'),0);
    assert.ok(support.state.consumption>independent.state.consumption);
    assert.ok(support.state.inflation>independent.state.inflation);
    g=quickAnswer(g,seed%2?'coordinate':'evidence');
    assert.throws(()=>quickAnswer(g,'coordinate'));
   }
   g=quickMove(g,moves[(turn+seed)%3]);
   assert.equal(g.records.at(-1).date,dates[turn]);
   const reload=JSON.parse(JSON.stringify(g));
   assert.deepEqual(quickNext(reload),quickNext(g));
   g=quickNext(reload);
  }
  assert.equal(calls,1);
  assert.equal(g.phase,'end');
  assert.equal(g.state.month,12);
  assert.equal(g.path.length,13);
  const score=Math.round(g.records.reduce((total,r)=>total+quickPoints(g.path[r.endMonth],r.politics),0)/8);
  assert.ok(score>=0&&score<=100);
  assert.equal(careerSummary(g).score,score);
  assert.equal(careerSummary(g).adopted,0);
  assert.equal(careerSummary(g).daily,null);
 }
});
test('Seoul changes mood and household responses follow the actual loan delta',()=>{
 const s=quickStart(7).state;
 assert.equal(cityMood(s),'heat');
 assert.equal(cityMood({...s,inflation:2}),'sun');
 assert.equal(cityMood({...s,stress:50}),'storm');
 assert.notEqual(publicVoice({...s,loan:s.loan+1},s).quote,publicVoice({...s,loan:s.loan-1},s).quote);
});
