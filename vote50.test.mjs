import test from 'node:test';
import assert from 'node:assert/strict';
import {start,opinions,decide,negotiate,conclude,resolveReview,moves,availableMoves,label,meetingImpact} from './dist/game.mjs';
import {voteRunoff} from './dist/committee.mjs';
import {reconsider} from './dist/politics.mjs';

const meeting=(seed,scenario)=>({...start(seed,'scholar',scenario),phase:'meeting'});

test('a full committee can enact a half-point move in either direction',()=>{
 assert.deepEqual(moves,[-.5,-.25,0,.25,.5]);
 assert.equal(label(-.5),'0.50%p 인하');
 assert.equal(label(.5),'0.50%p 인상');
 assert.equal(label(.25),'0.25%p 인상');
 assert.equal(label(0),'동결');
 for(const [seed,scenario,move,focus,forecast] of [
  [5,'inflation',.5,'prices','상승'],[0,'stagnation',-.5,'activity','하락']
 ]){
  const g=meeting(seed,scenario);
  const vote=decide(g,move,focus,forecast);
  const result=conclude(JSON.parse(JSON.stringify(vote)),'conditional');
  const r=result.records[0];
  assert.equal(r.change,move);
  assert.ok((r.runoff??r.votes).filter(v=>v.vote===move).length>=4);
  assert.equal(result.state.rate,g.state.rate+move);
  assert.deepEqual(meetingImpact(r).actual,result.state);
 }
});

test('a half-point proposal needs support and persuasion can supply the deciding vote',()=>{
 const g=meeting(0,'inflation');
 const vote=game=>decide(game,.5,'prices','상승').pending;
 assert.notEqual(vote(g).change,.5);
 const negotiated=negotiate(g,5,.5,'prices','상승','model','crosscheck');
 const recorded=vote(negotiated);
 assert.equal(recorded.change,.5);
 assert.equal(recorded.persuasion[0].initial,.25);
 assert.equal(recorded.persuasion[0].final,.5);
 assert.equal(recorded.persuasionDecisive,true);
 assert.equal(recorded.noPersuasionRate,vote(g).rate);
});

test('strong signals can also move the committee independently of the governor',()=>{
 const g=meeting(5,'standard');
 const vote=state=>decide({...g,state},0,'prices','보합').pending.change;
 assert.notEqual(Math.abs(vote(g.state)),.5);
 assert.equal(vote({...g.state,inflation:7,expectations:5,growth:3}),.5);
 assert.equal(vote({...g.state,inflation:1,expectations:1,growth:-3,stress:64}),-.5);
});

test('a split between five motions and a four-way substitute vote each require a majority',()=>{
 const split=[-.5,-.5,-.25,0,.25,.5,.5].map(vote=>({vote}));
 const vote=voteRunoff(split);
 assert.ok(vote.runoff.filter(v=>v.vote===vote.change).length>=4);
 assert.equal(Math.abs(vote.change),.5);
 const record={origin:meeting(5,'inflation').state,change:.5};
 assert.equal(reconsider(record,[.5,.5,.5,.5,.5,0,-.5]).change,.5);
 const second=reconsider(record,[.5,.5,.5,.5,-.5,-.25,0],[-.5,-.5,-.25,0,0,.25,.25]);
 assert.notEqual(second.change,.5);
 assert.ok(second.runoff.filter(v=>v===second.change).length>=4);
 assert.throws(()=>voteRunoff([...split.slice(0,6),{vote:.75}]));
});

test('committee, governor and review ballots cannot cross the 0–10% policy range',()=>{
 assert.deepEqual(availableMoves(.25),[-.25,0,.25,.5]);
 assert.deepEqual(availableMoves(9.75),[-.5,-.25,0,.25]);
 for(const [rate,move] of [[0,-.5],[.25,-.5],[9.75,.5],[10,.5]]){
  const g=meeting(5,'inflation');
  g.state={...g.state,rate};
  const allowed=availableMoves(rate);
  assert.throws(()=>decide(g,move,'prices','상승'));
  assert.throws(()=>negotiate(g,g.roster[0],move,'prices','상승','model','crosscheck'));
  const pending=decide(g,0,'prices','상승').pending;
  const review={...g,phase:'review',pending};
  assert.throws(()=>resolveReview(review,move));
  for(const legal of allowed){
   const members=opinions(g.state,'prices',legal,'상승',g.market,g);
   assert.ok(members.every(v=>allowed.includes(v.vote)&&allowed.includes(v.initial)));
   const revised=resolveReview(review,legal).pending;
   assert.ok(allowed.includes(revised.change));
  }
 }
});
