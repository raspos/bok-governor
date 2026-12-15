import test from 'node:test';
import assert from 'node:assert/strict';
import {recordCareer,careerEnding,careerResult,careerShare,careerSummary} from './dist/career.mjs';
import {start,begin,respondGovernment,respondCrisis,decide,submitDots,resolveReview,conclude,onward} from './dist/game.mjs';
import {startInaugural,answerInaugural} from './dist/inaugural.mjs';
import {chooseGoal} from './dist/goals.mjs';
import {quickStart,quickAnswer,quickMove,quickNext} from './dist/quick.mjs';

function quickTerm(seed,scenario,policy){
 let game=quickStart(seed,scenario);
 for(const motion of policy){
  if(game.phase==='quick-call')game=quickAnswer(game,'coordinate');
  game=quickNext(quickMove(game,motion));
 }
 return game;
}

function fullTerm(seed,scenario,proposal){
 let g=startInaugural(start(seed,'scholar',scenario));
 for(const answer of ['conditional','prices','activity'])g=answerInaugural(g,answer);
 for(let i=0;i<8;i++){
  g=begin(g);
  if(g.phase==='crisis')g=respondCrisis(g,'observe');
  if(g.phase==='government')g=respondGovernment(g,'evidence');
  g=chooseGoal(g,g.state.stress<35?'stress':g.state.debt>4?'debt':'growth');
  g=decide(g,proposal,'prices','보합');
  if(g.phase==='review')g=resolveReview(g,proposal);
  if(g.phase==='dots')g=submitDots(g,Array(3).fill(g.pending.rate));
  g=onward(conclude(g,'conditional'));
 }
 return g;
}

function archive(initial={}){
 let saved=JSON.stringify(initial);
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:()=>saved,setItem:(key,value)=>{assert.equal(key,'bok-governor-career-v1');saved=value;}
 }});
 return ()=>JSON.parse(saved);
}

test('each secret ending and all four new medals can be earned through actual decisions',()=>{
 const read=archive();
 const terms=[[12,'standard',-.25],[1,'inflation',.5],[2,'stagnation',-.25],[2,'fx',.25],[1,'debt',-.25],[3,'chips',-.25]];
 const seen=new Set();
 for(const args of terms){
  const game=fullTerm(...args);
  const scene=careerEnding(game);
  assert.equal(scene.secret,true,args[1]);
  assert.equal(scene.id,args[1]);
  const row=recordCareer(game);
  assert.equal(row.ending,scene.id);
  assert.ok(careerResult(game).includes(scene.story));
  assert.ok(careerShare(game).includes(scene.title));
  assert.equal(recordCareer(structuredClone(game)),null);
  seen.add(scene.title);
 }
 assert.equal(seen.size,6);
 assert.equal(read().endings.length,6);
 for(const id of ['range','comeback','secret','keeper'])assert.ok(read().medals.includes(id),id);
 // Endings are a collection, independent of the 12-run history.
 for(let seed=20;seed<33;seed++)recordCareer(fullTerm(seed,'standard',0));
 assert.equal(read().recent.length,12);
 assert.equal(read().endings.length,6);
});

test('missing the gate reveals a hint but leaves the hidden title and scene locked',()=>{
 const read=archive();
 const game=fullTerm(1,'standard',0);
 const scene=careerEnding(game);
 assert.equal(scene.secret,false);
 assert.ok(careerResult(game).includes(scene.hint));
 assert.ok(!careerResult(game).includes(careerEnding(fullTerm(12,'standard',-.25)).title));
 assert.equal(recordCareer(game).ending,scene.id);
 assert.deepEqual(read().endings,[]);
 assert.equal(careerEnding({...game,state:{...game.state,stress:55,growth:0}}).id,'night');
 assert.equal(careerEnding({...game,state:{...game.state,stress:20,inflation:3}}).id,'prices');
 const edge={...game,state:{...game.state,inflation:2.204,growth:1.499}};
 assert.equal(careerEnding(edge).secret,true);
 assert.ok(careerResult(edge).includes('물가 2.2% · 성장률 1.5%'));
 assert.equal(careerEnding({...edge,state:{...edge.state,growth:1.49}}).secret,false);
});

test('all six hidden scenes are also reachable with direct decisions',()=>{
 const cases=[
  ['standard',11,[.25,0,0,0]],['inflation',2,Array(8).fill(.5)],['stagnation',1,[]],
  ['fx',2,[.25,.25]],['debt',1,[.25,0]],['chips',1,[]],
 ];
 for(const [scenario,seed,first] of cases){
  const game=quickTerm(seed,scenario,[...first,...Array(8-first.length).fill(-.25)]);
  assert.equal(careerEnding(game).id,scenario);
 }
});

test('quick play keeps its own score and stats alongside v1 saves, without voting awards',()=>{
 const term=fullTerm(1,'standard',0);
 const old=careerSummary(term);
 const read=archive({best:{standard:old},recent:[old],medals:['term'],lastWin:'2026-12-15'});
 assert.equal(recordCareer(term),null);
 const quick=quickTerm(1,'standard',[0,0,.25,0,-.25,-.25,0,0]);
 const row=recordCareer(quick);
 assert.equal(row.quick,true);
 assert.equal(row.score,quick.quickScore);
 for(const key of ['streak','adopted','correct','goals','abilities','decisive'])assert.equal(row[key],0,key);
 for(const id of ['consensus','forecast','target','comeback','turn'])assert.ok(!row.unlocked.includes(id),id);
 for(const text of [careerResult(quick),careerShare(quick)]){
  assert.match(text,/빠른 임기/);
  assert.match(text,/지지율/);
  assert.doesNotMatch(text,/총재안 채택|적중/);
 }
 assert.equal(recordCareer(structuredClone(quick)),null);
 assert.deepEqual(read().best.standard,old);
 assert.equal(read().quickBest.standard.score,quick.quickScore);
 assert.equal(read().lastWin,'2026-12-15');
 assert.equal(read().recent.length,2);
});
