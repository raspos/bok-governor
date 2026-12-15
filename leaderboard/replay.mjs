import {dailyChallenge,careerSummary} from '../dist/career.mjs';
import {start,begin,respondCrisis,respondGovernment,negotiate,decide,resolveReview,submitDots,conclude,onward,briefs} from '../dist/game.mjs';
import {startInaugural,answerInaugural} from '../dist/inaugural.mjs';
import {chooseGoal} from '../dist/goals.mjs';
import {activateAbility} from '../dist/abilities.mjs';
import {answerConference,conferenceFor} from '../dist/press.mjs';

// Only choices enter the model. Never accept a client score, game state,
// indicator, seed, outcome, or assertion about which phase comes next.
export function replayDay(day,actions){
 const reject=()=>{throw Error('Invalid daily replay');};
 if(!Array.isArray(actions)||actions.length>96)reject();
 let offset=0;
 function take(length){
  const row=actions[offset++];
  if(!Array.isArray(row)||row.length!==length||!row.every(x=>
   typeof x==='string'?x.length<=40:Number.isFinite(x)))reject();
  return row;
 }
 const one=()=>take(1)[0];
 const challenge=dailyChallenge(day);
 let game=startInaugural({...start(challenge.seed,challenge.background,challenge.scenario),daily:day});
 while(game.phase==='inaugural')game=answerInaugural(game,one());
 for(let i=0;i<8;i++){
  game=begin(game);
  if(game.phase==='crisis')game=respondCrisis(game,one());
  if(game.phase==='government')game=respondGovernment(game,one());
  while(game.phase==='meeting'){
   const type=actions[offset]?.[0];
   if(type==='ability'){
    game=activateAbility(game,take(2)[1]);
   }else if(type==='persuade'){
    const [,id,proposal,focus,forecast,method,follow]=take(7);
    if(!Object.hasOwn(briefs,focus)||!['상승','보합','하락'].includes(forecast))reject();
    game=negotiate(game,id,proposal,focus,forecast,method,follow);
   }else if(type==='vote'){
    const [,goal,proposal,focus,forecast]=take(5);
    game=decide(chooseGoal(game,goal),proposal,focus,forecast);
   }else reject();
  }
  if(game.phase==='review')game=resolveReview(game,one());
  if(game.phase==='dots')game=submitDots(game,take(3));
  const n=conferenceFor(game).queue.length;
  for(let j=0;j<n;j++)game=answerConference(game,one());
  game=onward(conclude(game,'conditional'));
 }
 if(offset!==actions.length||game.phase!=='end')reject();
 const {daily,score}=careerSummary(game);
 if(daily!==day||!Number.isInteger(score)||score<0||score>100)reject();
 return score;
}
