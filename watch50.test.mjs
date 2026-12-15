import test from 'node:test';
import assert from 'node:assert/strict';
import {start,begin,respondGovernment,respondCrisis,decide,conclude} from './dist/game.mjs';
import {chooseGoal} from './dist/goals.mjs';
import {currentWatch} from './dist/watch.mjs';
import {conferenceFor} from './dist/press.mjs';
import {frontPage} from './dist/newspaper.mjs';

test('strong price and growth pressures give half-point moves weight within each direction',()=>{
 for(const [scenario,direction] of [['inflation','raise'],['stagnation','cut']]){
  const f=currentWatch(start(1,'scholar',scenario));
  assert.ok(f.halfPoint[direction]>0);
  const quarterOnly=f.rate+(f.probabilities.raise-f.probabilities.cut)*.0025;
  assert.ok(direction==='raise'?f.expected>quarterOnly:f.expected<quarterOnly);
 }
});

test('press counts all ballots, and reports the enacted half-point move consistently with the news',()=>{
 for(const [scenario,seed,step,focus,word] of [['inflation',5,.5,'prices','인상'],['stagnation',1,-.5,'activity','인하']]){
  let g=begin(start(seed,'scholar',scenario));
  if(g.phase==='crisis')g=respondCrisis(g,'observe');
  if(g.phase==='government')g=respondGovernment(g,'evidence');
  const press=decide(chooseGoal(g,'inflation'),step,focus,'보합');
  const r=press.pending;
  assert.equal(r.change,step);
  const {opening,queue}=conferenceFor(press);
  const ballots=r.runoff??r.votes;
  const count=ballots.filter(b=>Math.sign(b.vote)===Math.sign(step)).length;
  const full=ballots.filter(b=>b.vote===step).length;
  const move='0.50%p '+word;
  assert.ok(opening.vote.includes(word+' '+count+'표'));
  assert.ok(opening.vote.includes(move+' '+full+'표'));
  assert.ok(opening.rate.includes(move));
  assert.ok(queue[0].question.includes(move));
  const result=conclude(press,'conditional');
  const article=frontPage(result);
  assert.ok(article.secondary[1].includes(move));
  assert.ok(article.body.some(p=>p.includes(move)));
  assert.equal(result.records[0].watchResult.surprise,r.rate-r.watch.expected);
 }
});
