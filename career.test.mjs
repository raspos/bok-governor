import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyChallenge,recordCareer,careerResult,careerShare} from './dist/career.mjs';
import {start,begin,respondCrisis,respondGovernment,opinions,decide,resolveReview,submitDots,conclude,onward} from './dist/game.mjs';
import {activateAbility} from './dist/abilities.mjs';
import {chooseGoal} from './dist/goals.mjs';
import {startInaugural,answerInaugural} from './dist/inaugural.mjs';

function storage(){
 const entries=new Map();
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v),removeItem:k=>entries.delete(k),
 }});
 return ()=>JSON.parse(entries.get('bok-governor-career-v1'));
}

// Play legal full terms. Choose the committee's most popular motion and a
// pre-announced policy target without inspecting upcoming shocks.
function play(ch){
 let g=startInaugural({...start(ch.seed,ch.background,ch.scenario),daily:ch.date});
 for(const answer of ['conditional','prices','activity'])g=answerInaugural(g,answer);
 for(let i=0;i<8;i++){
  g=begin(g);
  if(g.phase==='crisis')g=respondCrisis(g,'observe');
  if(g.phase==='government')g=respondGovernment(g,'evidence');
  if(i<2)g=activateAbility(g,ch.background==='official'?'mediation':'prices');
  g=chooseGoal(g,g.state.stress<35?'stress':g.state.debt>4?'debt':'growth');
  const forecast=g.state.inflation>2.2?'하락':g.state.inflation<1.75?'상승':'보합';
  const votes=d=>opinions(g.state,'prices',d,forecast,g.market,g).filter(v=>v.vote===d).length;
  const proposal=[0,-.25,.25].sort((a,b)=>votes(b)-votes(a))[0];
  g=decide(g,proposal,'prices',forecast);
  if(g.phase==='review')g=resolveReview(g,proposal);
  if(g.phase==='dots')g=submitDots(g,Array(3).fill(g.pending.rate));
  g=onward(conclude(g,'conditional'));
 }
 return g;
}

test('local calendar dates deterministically select a seed, role, scenario and mission',()=>{
 assert.deepEqual(dailyChallenge(new Date(2026,11,15,0,1)),dailyChallenge('2026-12-15'));
 const month=Array.from({length:31},(_,i)=>dailyChallenge(new Date(2026,11,i+1,23,59)));
 for(const [key,n] of [['seed',31],['scenario',6],['background',3],['mission',6]]){
  assert.equal(new Set(month.map(d=>d[key])).size,n,key);
 }
});

test('only completed terms are scored and identical restored results are deduplicated',()=>{
 const read=storage(),g=play(dailyChallenge('2026-12-15'));
 assert.equal(recordCareer({...g,phase:'newspaper'}),null);
 const row=recordCareer(g);
 assert.equal(row.score,5*(row.adopted+row.goals)+4*row.correct);
 assert.ok(row.unlocked.includes('term'));
 assert.equal(row.daily,'2026-12-15');
 assert.equal(recordCareer(JSON.parse(JSON.stringify(g))),null);
 assert.equal(read().recent.length,1);
 assert.match(careerShare(g),/2026-12-15/);
 assert.match(careerResult(g),/첫 임기/);
});

test('each mission can be won and scenario bests survive history truncation',()=>{
 const read=storage(),bests={},wins=new Set();
 for(let i=1;i<=40;i++){
  const ch=dailyChallenge(new Date(2026,11,i));
  const row=recordCareer(play(ch));
  if(row.success)wins.add(ch.mission);
  bests[row.scenario]=Math.max(bests[row.scenario]??0,row.score);
 }
 const data=read();
 assert.equal(wins.size,6);
 assert.equal(data.recent.length,12);
 assert.ok(data.medals.includes('world')&&data.medals.includes('daily'));
 for(const [id,score] of Object.entries(bests))assert.equal(data.best[id].score,score);
});

test('bad saves cannot inject markup, unavailable storage keeps the run playable',()=>{
 storage();
 const ch=dailyChallenge('2027-01-01'),g=play(ch);
 const row=recordCareer(g);
 const unsafe={...row,rate:'<script>bad()</script>'};
 localStorage.setItem('bok-governor-career-v1',JSON.stringify({recent:[unsafe]}));
 assert.doesNotMatch(careerResult(g),/<script>/);
 localStorage.setItem('bok-governor-career-v1','{');
 localStorage.setItem=()=>{throw Error('storage full');};
 assert.ok(recordCareer(g));
 assert.match(careerResult(g),/저장 공간/);
 assert.equal(recordCareer(g),null);
});
