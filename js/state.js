/* state.js — Biến trạng thái dùng chung, đọc/ghi localStorage, bộ hẹn giờ mở x10
   state = {owned, favorites, cardProgress}. Khóa localStorage nằm trong config.js.
*/

let state = loadState();
let activeFilter = "all";
let lastCharacter = null;
let lastBatchCards = [];
let managerData = {custom:[],overrides:{},hidden:[],deleted:[],movieMetadata:{},moviePreferences:{},collectionPresets:[]};
const UI_PREFERENCES_KEY = "starry-hollywood-ui-preferences-v1";
function normalizeUiPreferences(value){
  const raw=value&&typeof value==="object"?value:{};
  const themes=["classic","rose","ocean","jade","violet"];
  return {theme:themes.includes(raw.theme)?raw.theme:"classic",density:raw.density==="compact"?"compact":"comfortable",autoPlayAudio:raw.autoPlayAudio!==false};
}
function readUiPreferences(){
  try{return normalizeUiPreferences(JSON.parse(localStorage.getItem(UI_PREFERENCES_KEY)||"{}"));}
  catch(error){console.warn("Không đọc được tùy chỉnh giao diện:",error);return normalizeUiPreferences(null);}
}
let uiPreferences = readUiPreferences();
function persistUiPreferences(){
  try{localStorage.setItem(UI_PREFERENCES_KEY,JSON.stringify(normalizeUiPreferences(uiPreferences)));return true;}
  catch(error){console.warn("Không thể lưu tùy chỉnh giao diện:",error);return false;}
}
let pendingPhotoData = null;
let editingId = null;
let cachedEditPhoto = null;
let pendingAudioData = null;
let audioRemoved = false;
let dbPromise = null;
let activeCardAudio = null;
let activeYouTubeAudioFrame = null;
function updateCardAudioButton(){
  const player=$("cardAudioControls"),button=$("cardAudioToggle");
  if(!player||!button)return;
  const audio=activeCardAudio,youtube=Boolean(activeYouTubeAudioFrame);
  player.hidden=!audio&&!youtube;
  button.hidden=youtube;
  button.disabled=!audio;
  button.textContent=audio&&!audio.paused&&!audio.ended?"Ⅱ Tạm dừng":"▶ Phát tiếp";
  button.setAttribute("aria-label",audio&&!audio.paused&&!audio.ended?"Tạm dừng audio":"Phát tiếp audio");
}
function bindCardAudioControls(audio){
  if(!audio||audio._controlsBound)return;
  audio._controlsBound=true;
  ["play","pause","ended"].forEach(eventName=>audio.addEventListener(eventName,updateCardAudioButton));
  updateCardAudioButton();
}
function toggleCardAudio(){
  const audio=activeCardAudio;
  if(!audio)return;
  if(audio.paused||audio.ended){
    if(audio.ended){try{audio.currentTime=0;}catch(error){}}
    audio.play().catch(error=>console.info("Không thể phát tiếp âm thanh:",error));
  }else audio.pause();
  updateCardAudioButton();
}
function stopCardAudio(){
  if(activeYouTubeAudioFrame){activeYouTubeAudioFrame.remove();activeYouTubeAudioFrame=null;}
  if(activeCardAudio){activeCardAudio.pause();activeCardAudio.currentTime=0;activeCardAudio=null;}
  updateCardAudioButton();
}
function prepareCardAudio(card){
  stopCardAudio();
  if(uiPreferences?.autoPlayAudio===false||!card?.audioData||card.audioData.startsWith("youtube:"))return;
  const audio=new Audio(card.audioData);
  audio.muted=true;audio.loop=true;audio._cardAudioData=card.audioData;activeCardAudio=audio;
  audio.play().catch(error=>{if(activeCardAudio===audio)activeCardAudio=null;console.info("Trình duyệt không cho phép chuẩn bị âm thanh:",error);});
}
function playCardAudio(card){
  if(uiPreferences?.autoPlayAudio===false||!card?.audioData){stopCardAudio();return;}
  if(card.audioData.startsWith("youtube:")){
    stopCardAudio();
    const player=$("cardAudioControls"),frame=document.createElement("iframe"),id=card.audioData.slice(8);
    frame.title="Phát nhạc YouTube";
    frame.allow="autoplay; encrypted-media; picture-in-picture";
    frame.referrerPolicy="strict-origin-when-cross-origin";
    frame.src="https://www.youtube-nocookie.com/embed/"+encodeURIComponent(id)+"?autoplay=1&playsinline=1&controls=1&loop=1&playlist="+encodeURIComponent(id);
    frame.style.cssText="width:min(360px,75vw);height:90px;border:0;border-radius:10px;";
    player.appendChild(frame);activeYouTubeAudioFrame=frame;updateCardAudioButton();return;
  }
  if(activeCardAudio?._cardAudioData===card.audioData){
    const audio=activeCardAudio;audio.loop=false;audio.muted=false;bindCardAudioControls(audio);
    try{audio.currentTime=0;}catch(error){}
    if(audio.paused)audio.play().catch(error=>console.info("Không thể phát âm thanh:",error));
    updateCardAudioButton();return;
  }
  stopCardAudio();
  const audio=new Audio(card.audioData);activeCardAudio=audio;bindCardAudioControls(audio);
  audio.play().catch(error=>{if(activeCardAudio===audio)activeCardAudio=null;updateCardAudioButton();console.info("Trình duyệt chưa cho phép tự phát âm thanh:",error);});
}
let currentDetailId = null;
let currentUpgradeId = null;
let upgradeAttemptInProgress = false;
let upgradeAnimationTimer = null;
let toastTimer;
let batchTimerIds = [];
let skipBatchFlow = null;
const $ = id => document.getElementById(id);

function loadState(){
  try {
    const parsed=JSON.parse(localStorage.getItem(STORAGE_KEY));
    if(parsed&&typeof parsed==="object")return {
      owned:parsed.owned&&typeof parsed.owned==="object"?parsed.owned:{},
      favorites:Array.isArray(parsed.favorites)?parsed.favorites:[],
      cardProgress:parsed.cardProgress&&typeof parsed.cardProgress==="object"?parsed.cardProgress:{}
    };
  } catch(error){console.warn("Không thể đọc bộ sưu tập đã lưu:",error);}
  return {owned:{},favorites:[],cardProgress:{}};
}
function genderLabel(gender){return gender==="male"?"Nam":gender==="female"?"Nữ":"Khác / nhóm";}
function saveState(){
  try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));}
  catch(error){showToast("Không thể lưu dữ liệu. Hãy kiểm tra dung lượng trình duyệt.");}
}

function clearBatchTimers(){for(const timerId of batchTimerIds)clearTimeout(timerId);batchTimerIds=[];}
function scheduleBatchTimer(callback,delay){
  const timerId=window.setTimeout(()=>{batchTimerIds=batchTimerIds.filter(item=>item!==timerId);callback();},delay);
  batchTimerIds.push(timerId);return timerId;
}
