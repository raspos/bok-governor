import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyChallenge,careerSummary,careerEnding} from './dist/career.mjs';
import {shareCardData} from './dist/share.mjs';

function completedTerm(){
 const ch=dailyChallenge('2027-03-09');
 const rates=[3,3.25,3.5,3.5,3.25,3.25,3,3.25,3.25];
 const records=rates.slice(1).map((rate,i)=>({
  origin:{rate:rates[i]},rate,change:rate-rates[i],proposal:i===0?0:rate-rates[i],
  verified:i<3?[{actual:'상승',forecast:'상승'}]:[],goalResult:{met:i<6},
 }));
 return {phase:'end',scenario:ch.scenario,background:ch.background,daily:ch.date,seed:ch.seed,
  state:{rate:3.25,inflation:2.37,growth:1.44},politics:{approval:64.3},market:{trust:71},records};
}

test('shared daily card includes the actual votes, earned ending and plain game invite',()=>{
 const g=completedTerm(),card=shareCardData(g);
 assert.equal(card.score,careerSummary(g).score);
 assert.equal(card.ending,careerEnding(g).title);
 assert.ok(card.text.includes(card.ending));
 assert.deepEqual(card.rates,[3,3.25,3.5,3.5,3.25,3.25,3,3.25,3.25]);
 assert.deepEqual(card.stats.map(([,value])=>value),['6/8','7/8','3/5']);
 assert.match(card.subtitle,/2027\.03\.09/);
 assert.match(card.text,/https:\/\/governor\.databrew\.co\.kr\/$/);
 assert.equal(card.text.includes(String(g.seed)),false);
});

test('quick cards report the economy and public approval instead of regular-term goals',()=>{
 const g={...completedTerm(),quick:true,quickScore:86,daily:null};
 const card=shareCardData(g);
 assert.equal(card.score,86);
 assert.equal(card.mode,'빠른 임기');
 assert.deepEqual(card.stats.map(([,value])=>value),['2.37%','1.44%','64.3%']);
 assert.ok(!card.subtitle.includes('도전'));
});
