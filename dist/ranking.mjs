import {modelRevision} from './economy.mjs';
// Configure the full HTTPS route after the independent ranking API is live.
// A blank route leaves existing, offline and iOS games completely local.
const rankingEndpoint='https://bok-governor-ranking.onrender.com/v1/daily';
const rankingEnabled=rankingEndpoint.startsWith('https://')&&globalThis.location?.origin==='https://governor.databrew.co.kr';
export const rankingDate=()=>rankingEnabled?new Date(Date.now()+9*3600000).toISOString().slice(0,10):undefined;

// Save only inputs, in order. Game records alone omit the original crisis
// response if the governor later coordinates a different policy.
export function trackDaily(previous,next,enabled=rankingEnabled){
 if(!enabled||!next.daily)return next;
 if(next.phase==='inaugural'&&!next.inaugural.answers.length)return {...next,dailyModel:modelRevision,dailyActions:[]};
 if(previous?.dailyModel!==modelRevision||!Array.isArray(previous.dailyActions)||previous.daily!==next.daily)return next;
 const c=next.context;
 let row;
 switch(previous.phase){
  case 'inaugural': row=[next.inaugural.answers.at(-1).id];break;
  case 'crisis': row=[c.response];break;
  case 'government': row=[c.interaction.reply];break;
  case 'meeting': {
   if(next.phase!=='meeting'){
    const p=next.pending;
    row=['vote',p.goal.key,p.proposal,p.focus,p.forecast];
   }else if(c?.ability&&!previous.context?.ability){
    row=['ability',c.ability.choice];
   }else if((c?.persuasion?.length??0)>(previous.context?.persuasion?.length??0)){
    const p=c.persuasion.at(-1);
    row=['persuade',p.id,p.proposal,c.draft.focus,c.draft.forecast,p.method,p.follow];
   }
   break;
  }
  case 'review': row=[next.pending.review.ballots[0]];break;
  case 'dots': row=next.pending.dots.player;break;
  case 'press': if(next.phase==='press')row=[next.pending.conference.answers.at(-1).id];break;
 }
 return row?{...next,dailyActions:[...previous.dailyActions,row]}:next;
}

export function rankingPanel(g){
 if(!g)return rankingEnabled?'<button class="secondary" data-action="rank-list">전국 순위</button>':'';
 if(!rankingEnabled||g.phase!=='end'||g.daily!==rankingDate())return '';
 if(g.dailyModel!==modelRevision||!g.dailyActions?.length)return '<p class="muted">이전 버전의 도전입니다. 새로 시작한 도전부터 순위에 등록할 수 있어요.</p>';
 return '<button class="secondary" data-action="daily-ranking">오늘의 전국 순위</button>';
}

// A new random key each day. No account, advertising ID, or fingerprint.
function rankingKey(day){
 const key='bok-governor-ranking';
 const existing=localStorage.getItem(key);
 if(existing?.startsWith(day+'/')&&/^[a-f0-9]{32}$/.test(existing.slice(11)))return existing.slice(11);
 const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
 localStorage.setItem(key,day+'/'+id);
 return id;
}

export function openRanking(g,trigger){
 if(!rankingPanel(g)||g&&g.dailyModel!==modelRevision)return;
 const viewing=!g;
 const dlg=document.createElement('dialog');
 dlg.className='pref-sheet';
 dlg.setAttribute('aria-label','오늘의 전국 순위');
 dlg.innerHTML='<h2>오늘의 전국 순위</h2><p role="status">참여하면 오늘의 선택 기록과 무작위 번호를 싱가포르 서버로 보냅니다. 검증 후 번호의 해시와 최고점만 한국 시각 자정까지 보관하고 점수별 기록 수만 공개합니다.</p><p class="quiet-note">같은 브라우저에서 하루 한 기록 · 동점은 공동 순위</p><p class="quiet-note">무료 서버가 재시작되면 순위가 초기화될 수 있습니다.</p><div class="replace-term"><button class="secondary">닫기</button><button class="primary">동의하고 등록</button></div>';
 const [close,submit]=dlg.querySelectorAll('button'),status=dlg.querySelector('[role=status]');
 const abort=new AbortController();
 close.onclick=()=>dlg.close();
 dlg.addEventListener('close',()=>{abort.abort();dlg.remove();trigger?.focus();},{once:true});
 async function request(){
  submit.disabled=true;
  status.textContent=viewing?'순위 확인 중…':'기록 검증 중…';
  const loading=setTimeout(()=>{status.textContent='순위 서버 가동 중… 최대 90초 걸릴 수 있어요.';},2800);
  const limit=setTimeout(()=>abort.abort(),90000);
  try{
   const response=await fetch(rankingEndpoint,{
    signal:abort.signal,
    redirect:'error',referrerPolicy:'no-referrer',credentials:'omit',cache:'no-store',
    ...(!viewing&&{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({consent:true,model:g.dailyModel,day:g.daily,id:rankingKey(g.daily),actions:g.dailyActions})})
   });
   if(response.status===412){status.textContent='게임이 업데이트됐습니다. 새로고침 후 다시 도전해 주세요.';return;}
   if(response.status===409){status.textContent='오늘의 순위 등록이 마감됐습니다.';return;}
   if(response.status===429){status.textContent='잠시 뒤 다시 시도해 주세요.';return;}
   if(response.status===422){status.textContent='선택 기록을 검증하지 못했습니다.';return;}
   if(!response.ok)throw Error();
   const {score,rank,total,top}=await response.json();
   if(!Number.isInteger(total)||!Array.isArray(top))throw Error();
   if(!viewing){
    if(![score,rank].every(Number.isInteger)||rank<1||rank>total)throw Error();
    dlg.querySelector('h2').textContent='내 최고 '+score+'점 · '+rank+'위';
   }
   status.textContent=total?'참여 기록 '+total+'건':'아직 등록된 기록이 없습니다.';
   const list=document.createElement('div');
   for(const item of top.slice(0,5)){
    if(![item.rank,item.score,item.count].every(Number.isInteger))continue;
    const line=document.createElement('p');
    line.textContent=item.rank+'위　'+item.score+'점　'+item.count+'건'+(score===item.score?'　◀ 내 기록':'');
    list.append(line);
   }
   status.after(list);
  }catch{
   status.textContent=viewing?'순위를 불러오지 못했습니다.':'등록을 확인하지 못했습니다. 연결과 브라우저 저장 설정을 확인해 주세요.';
  }finally{
   clearTimeout(loading);
   clearTimeout(limit);
   submit.remove();
   if(dlg.open)close.focus();
  }
 }
 submit.onclick=request;
 if(viewing)submit.hidden=true;
 (trigger?.closest?.('dialog')??document.body).append(dlg);
 dlg.showModal();
 if(viewing)request();
}
