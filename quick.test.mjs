import test from 'node:test';
import assert from 'node:assert/strict';
import {quickStart,quickMove,quickAnswer,quickNext,quickPoints,cityMood,publicVoice,quickScreen} from './dist/quick.mjs';
import {careerSummary} from './dist/career.mjs';
import {moves} from './dist/game.mjs';
import {project} from './dist/economy.mjs';
import {dates} from './dist/schedule.mjs';

test('all five direct choices move rates immediately, without fictional votes',()=>{
 const g=quickStart(9037);
 assert.deepEqual(moves,[-.5,-.25,0,.25,.5]);
 const screen=quickScreen(g);
 assert.match(screen,/2\.50%<\/strong><small>−0\.50%p/);
 assert.match(screen,/3\.50%<\/strong><small>\+0\.50%p/);
 for(const m of moves){
  const next=quickMove(g,m);
  assert.equal(next.phase,'quick-news');
  assert.equal(next.state.rate,g.state.rate+m);
  assert.equal(next.records[0].change,m);
  assert.equal(next.records[0].votes,undefined);
  assert.deepEqual(project(g.state,next.state.rate,next.records[0].shocks).at(-1),next.state);
  assert.throws(()=>quickMove(next,0));
 }
 assert.throws(()=>quickMove(g,1));
 assert.equal(g.records.length,0);
 assert.equal(g.state.rate,3);
});
test('out-of-range half-point choices are disabled without renumbering quarter-point choices',()=>{
 for(const [rate,index,ok] of [[.25,0,1],[9.75,4,3]]){
  const g=quickStart(1);
  g.state={...g.state,rate};
  const screen=quickScreen(g);
  assert.equal((screen.match(/data-action="q-rate"/g)??[]).length,5);
  assert.ok(screen.includes('data-step="'+index+'" disabled'));
  assert.ok(!screen.includes('data-step="'+ok+'" disabled'));
  assert.throws(()=>quickMove(g,moves[index]),RangeError);
  assert.equal(quickMove(g,moves[ok]).state.rate,rate+moves[ok]);
 }
});
test('quick news labels the interval and subtracts the two displayed inflation rates',()=>{
 const first=quickMove(quickStart(432),0);
 assert.match(quickScreen(first),/1개월 뒤/);
 const next=quickMove(quickNext(first),0);
 assert.match(quickScreen(next),/2개월 뒤/);
 const origin={...next.state,inflation:2.304};
 const projected=inflation=>quickScreen({...next,state:{...next.state,inflation},records:[first.records[0],{...next.records[1],origin}]});
 assert.match(projected(2.296),/물가상승률 2\.30% 유지/);
 assert.match(projected(2.296),/2\.30%<\/strong><small>보합/);
 assert.match(projected(2.295-1e-5),/2\.29%<\/strong><small>−0\.01%p/);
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
   g=quickMove(g,moves[(turn+seed)%moves.length]);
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
