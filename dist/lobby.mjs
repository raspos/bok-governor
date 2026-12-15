import {gameAudio} from './score.mjs';

const lobbyPaths = {
 bank:'<path d="M1 8 12 2l11 6H1Zm2 2h18M3 19h18M1 22h22M5 11v6m4.6-6v6m4.8-6v6m4.6-6v6"/><circle cx="12" cy="5.5" r=".55" fill="currentColor"/>',
 play:'<path d="M6 4.7a1 1 0 0 1 1.5-.85l12 7.3a1 1 0 0 1 0 1.7l-12 7.3A1 1 0 0 1 6 19.3Z" fill="currentColor" stroke="none"/>',
 resume:'<path d="M3 5v6h6"/><path d="M3 11a9 9 0 1 1 2.5 7.5M12 7v5l3 2"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-12 5 2.5 2.5L16 13"/>',
 gear:'<path d="M9.8 2h4.4l.7 2.75 1.9 1.1 2.8-.75 2.2 3.8-2 2.1v2l2 2.1-2.2 3.8-2.8-.75-1.9 1.1L14.2 22H9.8l-.7-2.75-1.9-1.1-2.8.75-2.2-3.8 2-2.1v-2l-2-2.1 2.2-3.8 2.8.75 1.9-1.1Z"/><circle cx="12" cy="12" r="3.7"/>',
 volume:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8a5.5 5.5 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
 mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
 book:'<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14"/>',
 trophy:'<path d="M7 3h10v6c0 9-10 9-10 0ZM7 5H3q0 7 5 7m9-7h4q0 7-5 7M12 16v4m-4 1h8"/>',
 arrow:'<path d="m9 5 7 7-7 7"/>',
 back:'<path d="m10 5-7 7 7 7M3 12h18"/>',
 close:'<path d="m5 5 14 14M19 5 5 19"/>',
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
 report:'<path d="M4 3h12l4 4v14H4zM15 3v5h5M8 16v-2m4 2v-6m4 6v-4"/>',
 chart:'<path d="M3 3v18h18M6 15l5-6 4 3 6-8m-5 0h5v5"/>',
 phone:'<path d="M4 3h4l2 5-3 2c1 3 4 6 7 7l2-3 5 2v4c0 1-1 2-3 2C10 21 3 14 2 6c0-2 1-3 2-3Z"/>',
 history:'<path d="M3 4h18v5H3zM4 9v12h16V9m-11 4h6"/>',
 standard:'<path d="M12 3v18M8 21h8M3 6h18M6 6l-4 9h8L6 6Zm12 0-4 9h8Z"/>',
 inflation:'<path d="M3 17 10 10l4 4 7-9m-6 0h6v6"/>',
 stagnation:'<path d="m3 6 7 7 4-4 7 9m-6 0h6v-6"/>',
 fx:'<circle cx="12" cy="12" r="10"/><path d="m5.6 8 3 9 3.4-9 3.4 9 3-9M5 12h14"/>',
 debt:'<path d="M2 11 12 2l10 9m-17-2v12h14V9m-9 12v-7h4v7"/>',
 chips:'<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/>',
 dice:'<rect x="3" y="3" width="18" height="18" rx="4"/><path stroke-width="3" d="M8 8h.1M16 8h.1M8 16h.1M16 16h.1M12 12h.1"/>',
};
export function glyph(name) {
 return '<svg class="glyph" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+lobbyPaths[name]+'</svg>';
}
const nativeGame=()=>globalThis.webkit?.messageHandlers?.game;
const prefsKey='bok-controls-1';
let settingsData={music:true,effects:true,haptic:true,mute:false};
try{const saved=JSON.parse(localStorage.getItem(prefsKey));for(const k in settingsData)if(typeof saved?.[k]==='boolean')settingsData[k]=saved[k];}catch{}
function applyAudio(){
 const {music,effects,mute}=settingsData;
 gameAudio.configure({music:music&&!mute,effects:effects&&!mute});
}
applyAudio();
export function tactile(style='light'){
 if(settingsData.haptic)nativeGame()?.postMessage({action:'haptic',style});
}
function soundButton(){
 const off=settingsData.mute||(!settingsData.music&&!settingsData.effects);
 return '<button type="button" class="round-control" data-action="sound" aria-label="'+(off?'소리 켜기':'소리 끄기')+'">'+glyph(off?'mute':'volume')+'</button>';
}
function persistSettings(){
 try{localStorage.setItem(prefsKey,JSON.stringify(settingsData));}catch{}
 applyAudio();
 const el=document.querySelector('[data-action=sound]');
 if(el){
  const hadFocus=document.activeElement===el;
  el.outerHTML=soundButton();
  if(hadFocus)document.querySelector('[data-action=sound]')?.focus();
 }
}
export function toggleVolume(){
 const prefs=settingsData;
 if(!prefs.effects&&!prefs.music){prefs.effects=prefs.music=true;prefs.mute=false;}
 else prefs.mute=!prefs.mute;
 persistSettings();
 if(!prefs.mute)gameAudio.cue('tap');
}
export function applySwitch(el){
 if(!Object.hasOwn(settingsData,el.dataset?.pref??''))return;
 settingsData[el.dataset.pref]=el.checked;
 if(el.checked&&['music','effects'].includes(el.dataset.pref))settingsData.mute=false;
 persistSettings();
 if(el.checked&&el.dataset.pref==='haptic')tactile();
 gameAudio.cue('tap');
}
export function settingsSheet(){
 const onSite=globalThis.location?.origin==='https://governor.databrew.co.kr';
 const analytics=onSite&&document.querySelector('.db-analytics-settings');
 const privacy=onSite?'동의한 경우에만 Google Analytics로 이용 통계를 수집합니다. <a href="https://databrew.co.kr/privacy/" target="_blank" rel="noopener noreferrer">통계 안내</a>':'앱은 계정 정보나 기기 식별자를 수집하지 않으며 광고나 추적을 사용하지 않습니다.';
 const toggle=(id,name,on)=>'<label class="pref-row">'+name+'<input type="checkbox" '+(id==='motion'?'id="motion-setting"':'data-pref="'+id+'"')+(on?' checked':'')+'></label>';
 const pref=(id,name)=>toggle(id,name,settingsData[id]);
 return '<div class="sheet-bar"><h2>설정</h2><form method="dialog"><button class="round-control" aria-label="닫기">'+glyph('close')+'</button></form></div>'+
 (settingsData.mute?'<p class="quiet-note">전체 음소거 중입니다. 타이틀의 스피커를 눌러 소리를 켤 수 있습니다.</p>':'')+
 pref('music','배경 음악')+pref('effects','효과음')+
 (nativeGame()?pref('haptic','진동 피드백'):'')+
 toggle('motion','동작 줄이기',document.documentElement.classList.contains('reduce-motion'))+
 (analytics?'<button type="button" class="traffic-settings" data-action="traffic-settings">이용 통계 설정</button>':'')+
 '<details class="policy-info"><summary>개인정보 처리방침</summary><p>한은 총재 · DATABREW</p><p>진행 상황과 임기 기록, 설정은 이 기기에 저장됩니다. '+(onSite?'전국 순위 등록에 동의하면 도전 선택 기록과 하루 단위 무작위 번호를 싱가포르의 Render 서버로 보냅니다. 검증 후 번호의 해시와 최고점만 한국 시각 자정까지 보관하며 점수별 인원만 공개합니다. ':'')+privacy+'</p><p>임기 기록은 기록실에서 지울 수 있습니다. 앱을 삭제하거나 브라우저의 사이트 데이터를 지우면 해당 저장 내역도 삭제됩니다.</p><p>직접 공유를 선택할 때만 게임 결과를 선택한 앱으로 전달합니다. 이후 처리는 해당 서비스의 방침을 따릅니다.</p><p>이 게임은 가상 시뮬레이션으로, 한국은행의 공식 앱이 아닙니다.</p></details>';
}
export function lobbyScreen(saved){
 const bigButton=(id,icon,title,primary=false)=>'<button class="menu-key '+(primary?'gold-key':'ink-key')+'" data-action="'+id+'">'+glyph(icon)+'<span>'+title+'</span>'+glyph('arrow')+'</button>';
 const hasSave=!!saved;
 const motes=Array.from({length:22},(_,i)=>'<i style="--x:'+(i*43%98)+'%;--y:'+(i*31%93)+'%;--delay:-'+(i*.63).toFixed(2)+'s;--span:'+(7+i%6)+'s"></i>').join('');
 return '<section class="title-scene premiere"><div class="firelight" aria-hidden="true">'+motes+'</div>'+
 '<header class="edition-head"><div class="edition-brand">'+glyph('bank')+'<span>DATABREW</span></div><div class="sound-controls">'+soundButton()+'<button class="round-control" data-action="settings" aria-label="설정">'+glyph('gear')+'</button></div></header>'+
 '<div class="premiere-copy"><div class="vintage-line"><i></i>2027<i></i></div>'+
 '<h1><span class="title-korean" aria-label="한은 총재"><span>한은</span> <span>총재</span></span></h1>'+
 '<p>금리는 당신이 결정한다.</p>'+
 '<div class="title-actions">'+
 (hasSave?bigButton('resume-term','resume',saved.phase==='end'?'결산 다시 보기':'이어하기 <small>'+(saved.daily?'오늘의 도전 · ':'')+'제'+(saved.turn+1)+'차</small>',true):'')+
 bigButton('quick-start','play','빠른 임기',!hasSave)+'<div class="other-modes">'+bigButton('new-term','bank','정규 임기')+bigButton('daily','calendar','오늘의 도전')+'</div>'+
 '<div class="menu-links"><button data-view="model">'+glyph('book')+'게임 방법</button><span></span><button data-action="career">'+glyph('trophy')+'기록실</button></div></div></div>'+
 '</section>';
}
export function setupHeading(step,title){
 return '<header class="setup-heading"><button class="round-control" aria-label="이전" data-action="'+(step===1?'home-title':'back-setup')+'">'+glyph('back')+'</button><div><div class="vintage-line"><i></i>0'+step+' / 02<i></i></div><h1>'+title+'</h1></div><button class="round-control" data-action="settings" aria-label="설정">'+glyph('gear')+'</button></header>';
}
export async function shareTerm(text,trigger,overlay){
 if(nativeGame()){nativeGame().postMessage({action:'share',text});return;}
 if(navigator.share){
  try{await navigator.share({title:'한은 총재',text});return;}catch(error){if(error.name==='AbortError')return;}
 }
 let copied=false;
 try{await navigator.clipboard.writeText(text);copied=true;}catch{}
 overlay('결과 공유','<h2>'+(copied?'결과를 복사했습니다':'결과 공유')+'</h2><p>'+(copied?'원하는 곳에 붙여넣으세요.':'아래 기록을 길게 눌러 복사하세요.')+'</p><pre class="share-term"></pre><form method="dialog"><button class="primary">닫기</button></form>',trigger,'pref-sheet');
 document.querySelector('.share-term').textContent=text;
}
