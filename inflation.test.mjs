import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,calm,advance,project,inflationDelta} from './dist/economy.mjs';
import {availableMoves} from './dist/game.mjs';
import {startScenarios} from './dist/scenarios.mjs';
import {quickStart,quickMove,quickNext,quickAnswer,quickScreen} from './dist/quick.mjs';

test('May-June four-hold regression, previously displayed as 1.90% to 1.50%',()=>{
 let g=quickStart(432);
 for(let i=0;i<4;i++){
  if(g.phase==='quick-call')g=quickAnswer(g,'evidence');
  if(i)g=JSON.parse(JSON.stringify(g));
  g=quickMove(g,0);
  if(i<3)g=quickNext(g);
 }
 const r=g.records.at(-1);
 assert.equal(r.origin.month,4);
 assert.equal(g.state.month,6);
 assert.equal(r.origin.inflation.toFixed(2),'2.52');
 assert.equal(g.state.inflation.toFixed(2),'2.36');
 assert.equal(inflationDelta(r.origin.inflation,g.state.inflation),-.16);
 const screen=quickScreen(g);
 assert.match(screen,/2개월 뒤/);
 assert.match(screen,/2\.36%/);
 assert.match(screen,/0\.16%p/);
 assert.equal(inflationDelta(2.004,1.9951),0);
 assert.equal(inflationDelta(1.904,1.8951),0);
});

test('a half-point move acts first on borrowing costs, then gradually on inflation',()=>{
 const paths=availableMoves(initial.rate).map(d=>project(initial,initial.rate+d,Array(6).fill(calm)));
 for(let i=1;i<paths.length;i++){
  const a=paths[i-1],b=paths[i];
  assert.ok(a[1].loan<b[1].loan);
  assert.ok(a[1].fx>b[1].fx);
  assert.ok(a[1].inflation>b[1].inflation);
  assert.ok(a[6].inflation>b[6].inflation);
 }
 assert.ok(paths[0][1].inflation-paths[4][1].inflation<.025);
 assert.ok(paths[0][6].inflation-paths[4][6].inflation>.18);
 const near={...initial,inflation:1.90};
 for(const move of availableMoves(near.rate)){
  assert.ok(Math.abs(advance(near,near.rate+move,calm).inflation-near.inflation)<.06);
 }
});
test('stacked shocks and repeated half-point moves do not cause a CPI cliff',()=>{
 for(const sc of Object.keys(startScenarios)){
  for(let seed=0;seed<30;seed++){
   let g=quickStart(seed,sc);
   for(let n=0;n<8;n++){
    if(g.phase==='quick-call')g=quickAnswer(g,n%2?'coordinate':'evidence');
    const moves=availableMoves(g.state.rate);
    const move=seed%3===0?moves[0]:seed%3===1?moves.at(-1):0;
    const prior=g.state;
    g=quickNext(quickMove(g,move));
    assert.ok(Math.abs(inflationDelta(prior.inflation,g.state.inflation))<=.30);
   }
   g.path.slice(1).forEach((s,i)=>assert.ok(Math.abs(s.inflation-g.path[i].inflation)<=.15+1e-9));
  }
 }
});
