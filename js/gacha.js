/* gacha.js — Tự cộng 3 vé mỗi giờ, không giới hạn số dư. */

const TICKET_STATE_KEY = "starry-hollywood-ticket-state-v1";
const TICKET_INTERVAL_MS = 60 * 60 * 1000;
let drawAnimationInProgress = false;
let ticketState = null;

// A persistent draw cycle: every eligible card appears once before the pool is reshuffled.
const DRAW_CYCLE_KEY = "starry-hollywood-draw-cycle-v1";
function getDrawCyclePool(){
  const pool=getGenderFilteredCharacters();
  const signature=pool.map(card=>card.id).sort().join("|");
  let cycle=null;
  try{cycle=JSON.parse(localStorage.getItem(DRAW_CYCLE_KEY)||"null");}catch(error){}
  if(!cycle||cycle.signature!==signature||!Array.isArray(cycle.remainingIds)){
    cycle={signature,remainingIds:pool.map(card=>card.id)};
  }
  const validIds=new Set(pool.map(card=>card.id));
  cycle.remainingIds=cycle.remainingIds.filter(id=>validIds.has(id));
  return {pool,cycle};
}
function drawCardFromCycle(excludedIds=new Set()){
  if(!uiPreferences?.avoidDuplicates)return weightedRandom(excludedIds);
  const {pool,cycle}=getDrawCyclePool();
  let remaining=pool.filter(card=>cycle.remainingIds.includes(card.id)&&!excludedIds.has(card.id));
  if(!remaining.length){
    cycle.remainingIds=pool.map(card=>card.id);
    remaining=pool.filter(card=>!excludedIds.has(card.id));
  }
  if(!remaining.length)return null;
  const card=weightedRandom(new Set(),remaining);
  if(!card)return null;
  cycle.remainingIds=cycle.remainingIds.filter(id=>id!==card.id);
  try{localStorage.setItem(DRAW_CYCLE_KEY,JSON.stringify(cycle));}catch(error){}
  return card;
}

// Short original cinematic stingers. Audio is synthesized locally; no external track is loaded.
let revealAudioContext=null;
function playCinematicCue(rarity="R",phase="reveal"){
  try{
    const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)return;
    revealAudioContext=revealAudioContext||new AudioCtx();
    if(revealAudioContext.state==="suspended")revealAudioContext.resume();
    const ctx=revealAudioContext,now=ctx.currentTime;
    const rare=isPityRarity(rarity),notes=phase==="charge"?[rare?196:164.81,rare?293.66:220]:rare?[523.25,659.25,783.99]:[392,493.88];
    notes.forEach((frequency,index)=>{
      const osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.type=rare?"sine":"triangle";osc.frequency.setValueAtTime(frequency,now);
      gain.gain.setValueAtTime(0.0001,now);
      gain.gain.exponentialRampToValueAtTime(rare?0.7:0.6,now+0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001,now+(phase==="charge"?.42:.72)+index*.045);
      osc.connect(gain);gain.connect(ctx.destination);
      osc.start(now+index*.055);osc.stop(now+.85+index*.055);
    });
  }catch(error){console.info("Cinematic sound unavailable:",error);}
}

function localDayKey(timestamp=Date.now()){
  const d=new Date(timestamp);
  return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
function loadTicketState(){
  const now=Date.now(),today=localDayKey(now);
  let saved=null;
  try{saved=JSON.parse(localStorage.getItem(TICKET_STATE_KEY)||"null");}catch(error){}
  if(!saved||!Number.isFinite(Number(saved.lastAccrualAt))){
    ticketState={tickets:1,earnedToday:1,day:today,lastAccrualAt:now,missedRareDraws:0,completedMovies:{}}
    saveTicketState();
    return;
  }
  ticketState={
    tickets:Math.max(0,Math.floor(Number(saved.tickets)||0)),
    earnedToday:Math.max(0,Math.floor(Number(saved.earnedToday)||0)),
    day:typeof saved.day==="string"?saved.day:today,
    lastAccrualAt:Math.min(now,Math.max(0,Number(saved.lastAccrualAt)||now)),
    missedRareDraws:Math.max(0,Math.min(PITY_GUARANTEE_AFTER_MISSES-1,Math.floor(Number(saved.missedRareDraws)||0))),
    completedMovies:saved.completedMovies&&typeof saved.completedMovies==="object"&&!Array.isArray(saved.completedMovies)?saved.completedMovies:{}
  };
  if(ticketState.day!==today){ticketState.day=today;ticketState.earnedToday=0;}
  accrueHourlyTickets(now);
}
function saveTicketState(){
  try{localStorage.setItem(TICKET_STATE_KEY,JSON.stringify(ticketState));}catch(error){}
}
function getConsecutiveRareMisses(){return ticketState?Math.max(0,Math.floor(Number(ticketState.missedRareDraws)||0)):0;}
function recordPityResult(rarity){
  if(!ticketState)return;
  const hasRareCards=getGenderFilteredCharacters().some(card=>isPityRarity(card.rarity));
  if(!hasRareCards||isPityRarity(rarity))ticketState.missedRareDraws=0;
  else ticketState.missedRareDraws=Math.min(PITY_GUARANTEE_AFTER_MISSES-1,getConsecutiveRareMisses()+1);
  saveTicketState();if(typeof renderRarityOdds==="function")renderRarityOdds();
}

// Give a one-time 15-ticket reward when a movie collection becomes complete.
function movieCompletionSnapshot(artistName){
  const key=normalizedSearchKey(artistName);
  if(!key)return {key,complete:false};
  const artistCards=characters.filter(card=>normalizedSearchKey(card.name)===key);
  return {key,complete:artistCards.length>0&&artistCards.every(card=>(Number(state.owned[card.id])||0)>0)};
}
function rewardNewMovieCompletions(previousByKey){
  if(!ticketState||!(previousByKey instanceof Map))return [];
  if(!ticketState.completedMovies||typeof ticketState.completedMovies!=="object"||Array.isArray(ticketState.completedMovies))ticketState.completedMovies={};
  const rewarded=[];
  for(const [key,wasComplete] of previousByKey){
    if(!key||wasComplete||ticketState.completedMovies[key])continue;
    const artistName=characters.find(card=>normalizedSearchKey(card.name)===key)?.name||key;
    if(!movieCompletionSnapshot(artistName).complete)continue;
    ticketState.tickets+=15;
    ticketState.completedMovies[key]=true;
    rewarded.push(artistName);
  }
  if(rewarded.length){saveTicketState();updateDrawControls();}
  return rewarded;
}
function accrueHourlyTickets(now=Date.now()){
  if(!ticketState)return;
  const today=localDayKey(now);
  if(ticketState.day!==today){ticketState.day=today;ticketState.earnedToday=0;}
  const elapsed=Math.max(0,now-ticketState.lastAccrualAt);
  const due=Math.floor(elapsed/TICKET_INTERVAL_MS);
  if(due>0){
    const earned=due*3;
    ticketState.tickets+=earned;
    ticketState.earnedToday+=earned;
    ticketState.lastAccrualAt+=due*TICKET_INTERVAL_MS;

    saveTicketState();
  }
}
function formatTicketTime(ms){
  const seconds=Math.max(0,Math.ceil(ms/1000)),hours=Math.floor(seconds/3600),minutes=Math.floor((seconds%3600)/60),secs=seconds%60;
  if(hours>0)return hours+" giờ "+minutes+" phút";
  if(minutes>0)return minutes+" phút "+secs+" giây";
  return secs+" giây";
}
function nextTicketRemaining(){
  if(!ticketState)return 0;
  return Math.max(0,TICKET_INTERVAL_MS-(Date.now()-ticketState.lastAccrualAt));
}
function updateDrawControls(){
  if(ticketState)accrueHourlyTickets();
  const locked=drawAnimationInProgress;
  ["openBtn","openThreeBtn","againBtn","batchAgainBtn"].forEach(id=>{const button=$(id);if(button)button.disabled=locked;});
  const status=$("drawCooldownStatus");
  if(status){
    status.textContent=drawAnimationInProgress?"Đang mở thẻ…":"Mở thẻ không giới hạn · Chúc bạn sưu tầm vui vẻ!";
    status.classList.remove("is-cooldown");
  }}function canStartDraw(cost=1){
  // Unlimited mode: no ticket balance, hourly cooldown, or draw-cost check.
  return !drawAnimationInProgress;
}
function consumeTickets(count){
  // Unlimited mode: keep the existing draw flow but never consume tickets.
  return true;
}
function displayMainCard(card){
  const info=rarityInfo[card.rarity]||rarityInfo.SR;
  lastCharacter=card;
  $("cardRarity").textContent=info.label;$("cardRarity").style.setProperty("--rarity",info.color);
  $("cardName").textContent=card.name;$("cardName").classList.toggle("has-ampersand",card.name.includes("&"));$("cardChinese").textContent=card.chinese||"";
  $("cardGender").textContent=genderLabel(card.gender);$("cardStyle").textContent=displayStyleLabel(card.style);
  $("cardMovieMeta").textContent=[card.movie,card.photoYear?("Năm chụp "+card.photoYear):""].filter(Boolean).join(" · ");$("cardProductName").textContent=card.role||"";
  $("artSymbol").textContent=card.symbol||"✦";
  $("artCaption").textContent=(card.movie||card.name).toUpperCase();$("portraitInitials").textContent=card.initials||makeInitials(card.chinese,card.name);
  const art=$("cardArt");art.style.setProperty("--art1",card.art1);art.style.setProperty("--art2",card.art2);art.style.setProperty("--accent",card.accent);
  art.classList.remove("has-photo");art.querySelectorAll(".actor-photo").forEach(img=>img.remove());setCardImage(art,card,"actor-photo","Ảnh "+card.name+" trong "+card.movie);
  const visibleCard=$("characterCard");visibleCard.classList.remove(...Object.values(rarityInfo).map(item=>"rarity-"+item.effect));visibleCard.classList.add("rarity-"+info.effect);
  visibleCard.style.setProperty("--rarity",info.color);visibleCard.style.setProperty("--art1",card.art1);visibleCard.style.setProperty("--art2",card.art2);visibleCard.style.setProperty("--accent",card.accent);
  visibleCard.classList.remove("hidden");$("cardBack").classList.add("hidden");
  return info;
}


function resetBatchExperience(){
  clearBatchTimers();skipBatchFlow=null;
  const page=$("page-open");page.classList.remove("is-batch-focus");
  $("batchReveal").hidden=true;$("batchSpotlight").hidden=true;$("batchSummaryStats").hidden=true;
  $("batchResultsHeading").hidden=true;$("batchGrid").hidden=true;$("batchFooterActions").hidden=true;
  $("batchGrid").replaceChildren();$("batchShowAllBtn").hidden=false;
  $("summonKicker").hidden=true;$("skipBatchBtn").hidden=true;
  const stage=document.querySelector(".stage");stage.classList.remove("batch-summoning");
  drawAnimationInProgress=false;updateDrawControls();
}
let pendingProductGuessCard=null;
let pendingProductGuessChoice="";
let productGuessHasResult=false;
// The quiz stays opted out until the user explicitly presses “Có”.
let productGuessEnabled=false;
function showProductGuessPrompt(){
  pendingProductGuessCard=null;pendingProductGuessChoice="";
  $("productGuessPanel").hidden=false;
  $("productGuessQuestion").hidden=false;
  $("productGuessChoices").hidden=true;
  $("productGuessFlipBtn").hidden=true;
  $("productGuessResult").hidden=true;
  $("productGuessResult").textContent="";
  $("productGuessOptions").replaceChildren();
  $("openActions").hidden=true;
  $("againBtn").hidden=true;
  $("characterCard").classList.add("hidden");
  $("cardBack").classList.remove("hidden");
  $("cardBack").style.opacity="1";$("cardBack").style.transform="rotateY(0)";
  $("revealHint").textContent="Một thử thách nhỏ trước khi mở thẻ…";
}
function shuffleProductGuessOptions(items){
  const result=items.slice();
  for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
  return result;
}
function prepareProductGuess(){
  const pool=getGenderFilteredCharacters();
  if(!pool.length){$("productGuessQuestion").hidden=false;$("productGuessChoices").hidden=true;$("openActions").hidden=false;updateDrawControls();showToast("Không có nghệ sĩ phù hợp để tạo câu đố lúc này.");return;}
  const card=drawCardFromCycle();
  if(!card){$("productGuessQuestion").hidden=false;$("productGuessChoices").hidden=true;$("openActions").hidden=false;updateDrawControls();return;}
  const correct=String(card.role||"").trim();
  const uniqueProducts=[...new Map(pool.filter(item=>String(item.role||"").trim()).map(item=>[normalizedSearchKey(item.role),String(item.role).trim()])).entries()];
  const wrong=uniqueProducts.filter(([key])=>key!==normalizedSearchKey(correct)).map(([,value])=>value);
  if(!correct||wrong.length<3){
    pendingProductGuessCard=null;pendingProductGuessChoice="";
    $("productGuessQuestion").hidden=false;$("productGuessChoices").hidden=true;$("openActions").hidden=false;
    showToast("Thẻ tiếp theo chưa có đủ dữ liệu sản phẩm để tạo 4 đáp án. Bạn vẫn có thể mở thẻ bình thường.");
    return;
  }
  pendingProductGuessCard=card;
  const options=shuffleProductGuessOptions([correct,...shuffleProductGuessOptions(wrong).slice(0,3)]);
  const container=$("productGuessOptions");container.replaceChildren();
  options.forEach((product,index)=>{
    const button=document.createElement("button");button.type="button";button.className="product-guess-option";
    button.textContent=String.fromCharCode(65+index)+". "+product;
    button.addEventListener("click",()=>{
      pendingProductGuessChoice=product;
      container.querySelectorAll(".product-guess-option").forEach(option=>{option.classList.toggle("is-selected",option===button);option.setAttribute("aria-pressed",option===button?"true":"false");});
      $("productGuessFlipBtn").hidden=true;
    });
    button.setAttribute("aria-pressed","false");container.appendChild(button);
  });
  $("productGuessQuestion").hidden=true;
  $("productGuessChoices").hidden=false;
  $("productGuessResult").hidden=!productGuessHasResult;
  $("productGuessFlipBtn").hidden=true;
  $("revealHint").textContent="Hãy chọn đáp án bạn cho là đúng. Kết quả chỉ xuất hiện sau khi nhấn Mở thẻ.";
}
function openCard(){
  if(!canStartDraw(1))return;
  if(!getGenderFilteredCharacters().length){showToast("Không có nghệ sĩ phù hợp với chế độ giới tính đang chọn. Hãy đổi bộ lọc trong Cài đặt.");return;}
  // Without explicit consent, opening a card must never reveal or retain the quiz UI.
  if(!productGuessEnabled){
    pendingProductGuessCard=null;
    pendingProductGuessChoice="";
    productGuessHasResult=false;
    $("productGuessPanel").hidden=true;
    $("productGuessChoices").hidden=true;
    $("productGuessResult").hidden=true;
  }
  // The guessing challenge is optional: open normally if it was skipped.
  const card=productGuessEnabled&&pendingProductGuessCard?pendingProductGuessCard:drawCardFromCycle();
  const guess=pendingProductGuessChoice||null;
  pendingProductGuessCard=null;pendingProductGuessChoice="";
  // The challenge is an independent section and remains visible after every card reveal.
  $("openActions").hidden=false;
  revealSelectedCard(card,guess);
}

function revealSelectedCard(card,guessedProduct=null){
  stopCardAudio();
  resetBatchExperience();
  const btn=$("openBtn"),threeBtn=$("openThreeBtn");btn.disabled=true;if(threeBtn)threeBtn.disabled=true;$("againBtn").hidden=true;
  $("revealHint").textContent="Ánh sao đang hội tụ…";
  $("characterCard").classList.add("hidden");$("cardBack").classList.remove("hidden");$("cardBack").style.opacity="1";$("cardBack").style.transform="rotateY(0)";
  if(!card){btn.disabled=false;if(threeBtn)threeBtn.disabled=false;updateDrawControls();return;}
  const completionBefore=movieCompletionSnapshot(card.name);
  prepareCardAudio(card);
  if(!consumeTickets(1)){drawAnimationInProgress=false;updateDrawControls();return;}
  recordPityResult(card.rarity);
  drawAnimationInProgress=true;updateDrawControls();
  const stage=document.querySelector(".stage");
  playCinematicCue(card.rarity,"charge");
  stage.style.setProperty("--rarity",rarityInfo[card.rarity].color);
  const openingClasses=Object.keys(rarityInfo).map(rarity=>"opening-rarity-"+rarityCssKey(rarity));
  stage.classList.remove(...openingClasses);
  $("cardBack").classList.remove("charging");
  stage.classList.add("opening-rarity-"+rarityCssKey(card.rarity));
  $("cardBack").classList.add("charging");
  const revealDelay=rarityInfo[card.rarity]?.revealDelay||650;
  setTimeout(()=>{
    $("cardBack").classList.remove("charging");
    stage.classList.remove(...openingClasses);
    const info=displayMainCard(card);
    playCardAudio(card);
    const isDuplicate=(Number(state.owned[card.id])||0)>0;
    const hasGuess=Boolean(guessedProduct);
    const guessCorrect=hasGuess&&normalizedSearchKey(guessedProduct)===normalizedSearchKey(card.role);
    const guessFeedback=hasGuess?(guessCorrect?"Bạn đoán đúng sản phẩm!":"Bạn đoán sai. Đáp án đúng: "+card.role):"";
    if(guessCorrect){
      if(!state.productGuessCorrect||typeof state.productGuessCorrect!=="object")state.productGuessCorrect={};
      state.productGuessCorrect[card.id]=(Number(state.productGuessCorrect[card.id])||0)+1;
    }
    productGuessHasResult=hasGuess;
    if(hasGuess){$("productGuessResult").textContent=guessFeedback;$("productGuessResult").hidden=false;}
    else{$("productGuessResult").textContent="";$("productGuessResult").hidden=true;}
    // Only continue showing answer choices while the user has opted in.
    if(productGuessEnabled)prepareProductGuess();
    $("revealHint").textContent=(isDuplicate?"Bản trùng · đã cộng vào bộ sưu tập":"Đã nhận thẻ mới")+(guessFeedback?" · "+guessFeedback:"");
    state.owned[card.id]=(Number(state.owned[card.id])||0)+1;
    const rewardedMovies=rewardNewMovieCompletions(new Map([[completionBefore.key,completionBefore.complete]]));
    saveState();renderCollection();renderRarityOdds();updateStats();
    $("luckLabel").textContent=rarityInfo[card.rarity]?.shortLabel||card.rarity;$("luckBar").style.width=info.luck+"%";$("againBtn").hidden=false;drawAnimationInProgress=false;updateDrawControls();
    showToast(info.toastPrefix+card.name+(card.movie?" · "+card.movie:"")+(isDuplicate?" · bản trùng":"")+(guessFeedback?" · "+guessFeedback:"")+(rewardedMovies.length?" · Hoàn thành bộ sưu tập nghệ sĩ +15 vé: "+rewardedMovies.join(", "):""));
  },revealDelay);
}
$("productGuessYesBtn").addEventListener("click",()=>{
  productGuessEnabled=true;
  productGuessHasResult=false;
  prepareProductGuess();
});
$("productGuessNoBtn").addEventListener("click",()=>{
  productGuessEnabled=false;
  pendingProductGuessCard=null;pendingProductGuessChoice="";productGuessHasResult=false;
  $("productGuessPanel").hidden=true;
  $("productGuessChoices").hidden=true;
  $("productGuessResult").hidden=true;$("productGuessResult").textContent="";
  $("openActions").hidden=false;
  updateDrawControls();
});
$("productGuessFlipBtn").addEventListener("click",openCard);
$("productGuessCloseBtn").addEventListener("click",()=>{
  productGuessEnabled=false;
  pendingProductGuessCard=null;pendingProductGuessChoice="";productGuessHasResult=false;
  $("productGuessResult").hidden=true;$("productGuessResult").textContent="";
  $("productGuessChoices").hidden=true;$("productGuessQuestion").hidden=false;
  $("productGuessPanel").hidden=true;
  $("openActions").hidden=false;
  updateDrawControls();
});

function renderBatchSpotlight(card,result){  const info=rarityInfo[card.rarity]||rarityInfo.R,art=$("batchSpotlightArt"),spotlight=$("batchSpotlight");
  spotlight.className="batch-spotlight rarity-"+rarityCssKey(card.rarity);spotlight.style.setProperty("--rarity",info.color);
  art.className="spotlight-art rarity-"+rarityCssKey(card.rarity);
  art.style.setProperty("--rarity",info.color);art.style.setProperty("--art1",card.art1||info.art[0]);art.style.setProperty("--art2",card.art2||info.art[1]);art.style.setProperty("--accent",card.accent||info.art[2]);
  art.querySelectorAll("img.spotlight-photo").forEach(image=>image.remove());art.classList.remove("has-photo");
  $("batchSpotlightInitials").textContent=card.initials||makeInitials(card.chinese,card.name);
  $("batchSpotlightTier").textContent=info.shortLabel;$("batchSpotlightRarity").textContent=info.label;$("batchSpotlightRarity").style.color=info.color;
  $("batchSpotlightName").textContent=card.name;$("batchSpotlightMovie").textContent=[card.movie,card.role,card.photoYear?("Năm chụp "+card.photoYear):""].filter(Boolean).join(" · ")||"Chưa rõ";
  
  $("batchSpotlightCopy").textContent=result.duplicate?"↻ Bản trùng · ×"+result.copyNumber+" · đã thêm vào bộ sưu tập":"✦ Lần đầu sở hữu thẻ này";
  setCardImage(art,card,"spotlight-photo","Ảnh nổi bật của "+card.name+" trong "+card.movie);
}
function openThreeCards(){
  if(!canStartDraw(3))return;
  stopCardAudio();
  if(!getGenderFilteredCharacters().length){showToast("Không có nghệ sĩ phù hợp với chế độ giới tính đang chọn. Hãy đổi bộ lọc trong Cài đặt.");return;}

  resetBatchExperience();
  const buttons=[$("openBtn"),$("openThreeBtn")];buttons.forEach(button=>{if(button)button.disabled=true;});
  $("againBtn").hidden=true;$("characterCard").classList.add("hidden");$("cardBack").classList.remove("hidden");$("cardBack").style.opacity="1";$("cardBack").style.transform="rotateY(0)";
  $("revealHint").textContent="Ba lá bài đang được gọi về…";$("summonKicker").hidden=false;$("skipBatchBtn").hidden=false;lastBatchCards=[];
  const pulled=[];
  for(let drawIndex=0;drawIndex<3;drawIndex++){
    const card=drawCardFromCycle(new Set(pulled.map(item=>item.id)));if(!card)continue;
    pulled.push(card);recordPityResult(card.rarity);
  }
  const completionBefore=new Map([...new Set(pulled.map(card=>normalizedSearchKey(card.name)))].map(key=>{const artistName=pulled.find(card=>normalizedSearchKey(card.name)===key)?.name||key;const snapshot=movieCompletionSnapshot(artistName);return [snapshot.key,snapshot.complete];}));
  let rewardedMovies=[];
  if(!pulled.length){buttons.forEach(button=>{if(button)button.disabled=false;});$("summonKicker").hidden=true;$("skipBatchBtn").hidden=true;updateDrawControls();return;}
  if(!consumeTickets(3)){drawAnimationInProgress=false;updateDrawControls();return;}
  drawAnimationInProgress=true;updateDrawControls();
  const rarityRank={R:1,SR:2,SSR:3,UR:4,LR:5,MR:6,SP:7};
  const orderedPulled=pulled.map((card,index)=>({card,index})).sort((a,b)=>rarityRank[b.card.rarity]-rarityRank[a.card.rarity]||a.index-b.index).map(item=>item.card);
  const highlight=orderedPulled[0],seen=new Map();
   prepareCardAudio(highlight);
  const results=orderedPulled.map(card=>{
    const previous=(Number(state.owned[card.id])||0)+(seen.get(card.id)||0);
    seen.set(card.id,(seen.get(card.id)||0)+1);
    return {card,duplicate:previous>0,copyNumber:previous+1};
  });
  lastBatchCards=orderedPulled.slice();
  const duplicateCount=results.filter(result=>result.duplicate).length;
  const newCount=results.length-duplicateCount;
  const stage=document.querySelector(".stage"),openingClasses=Object.keys(rarityInfo).map(rarity=>"opening-rarity-"+rarityCssKey(rarity));
  playCinematicCue(highlight.rarity,"charge");
  playCinematicCue(highlight.rarity,"charge");
  // Intentionally use the exact same rarity classes and delay as openCard(). The former
  // batch-summoning class overrode some tier effects and made UR/SP feel rushed.
  stage.classList.remove(...openingClasses,"batch-summoning");stage.style.setProperty("--rarity",rarityInfo[highlight.rarity].color);
  $("cardBack").classList.remove("charging");stage.classList.add("opening-rarity-"+rarityCssKey(highlight.rarity));$("cardBack").classList.add("charging");
  const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait=reducedMotion?80:rarityInfo[highlight.rarity].revealDelay;
  let heroCommitted=false,spotlightShown=false,allResultsShown=false;
  function enterSpotlight(){
    if(spotlightShown)return;
    spotlightShown=true;
    renderBatchSpotlight(highlight,results[0]);
    $("batchSpotlight").hidden=false;$("batchReveal").hidden=false;
    $("batchSummary").textContent="Đang mở 3 thẻ…";
    $("page-open").classList.add("is-batch-focus");$("skipBatchBtn").hidden=true;$("summonKicker").hidden=true;
    $("batchReveal").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
    if(!reducedMotion){
      const spotlightHold=BATCH_SPOTLIGHT_HOLD_MS[highlight.rarity]||BATCH_SPOTLIGHT_HOLD_DEFAULT_MS;
      scheduleBatchTimer(showResults,spotlightHold);
    }
  }
  function showHero(){
    if(heroCommitted)return;
    heroCommitted=true;
    $("cardBack").classList.remove("charging");stage.classList.remove(...openingClasses,"batch-summoning");
    const bestInfo=displayMainCard(highlight),firstResult=results[0];
    playCardAudio(highlight);
    $("revealHint").textContent="Cao nhất: "+highlight.rarity+" · "+highlight.name;
    // Hold the central card reveal briefly, then transition to the full results scene.
    for(const card of orderedPulled)state.owned[card.id]=(Number(state.owned[card.id])||0)+1;
    rewardedMovies=rewardNewMovieCompletions(completionBefore);
    saveState();renderCollection();renderRarityOdds();updateStats();
    $("luckLabel").textContent=rarityInfo[highlight.rarity]?.shortLabel||highlight.rarity;$("luckBar").style.width=bestInfo.luck+"%";
    if(reducedMotion){enterSpotlight();showResults();}
    else {
      // Let the same full-card reveal animation finish before transitioning to spotlight.
      const revealAnimationHold=BATCH_REVEAL_HOLD_MS[highlight.rarity]||BATCH_REVEAL_HOLD_DEFAULT_MS;
      scheduleBatchTimer(enterSpotlight,revealAnimationHold);
    }
  }
  function showResults(){
    if(allResultsShown)return;
    if(!heroCommitted)showHero();
    if(!spotlightShown)enterSpotlight();
    allResultsShown=true;clearBatchTimers();
    renderBatchResults(results);$("batchGrid").hidden=false;$("batchSummaryStats").hidden=false;$("batchResultsHeading").hidden=false;$("batchFooterActions").hidden=false;
    $("batchNewCount").textContent=String(newCount);$("batchDuplicateCount").textContent=String(duplicateCount);
    $("batchSummary").textContent=results.length+" thẻ · "+newCount+" mới · "+duplicateCount+" trùng";
    $("batchShowAllBtn").hidden=true;$("skipBatchBtn").hidden=true;$("summonKicker").hidden=true;
    drawAnimationInProgress=false;updateDrawControls();skipBatchFlow=null;
    showToast("✦ Mở 3 thẻ hoàn tất · "+(highlight.rarity==="SSR"?"Đặc biệt":"Bình thường")+" là cấp cao nhất."+(rewardedMovies.length?" · Hoàn thành bộ sưu tập nghệ sĩ +15 vé: "+rewardedMovies.join(", "):""));
  }
  skipBatchFlow=()=>{clearBatchTimers();if(!heroCommitted)showHero();if(!spotlightShown)enterSpotlight();showResults();};
  scheduleBatchTimer(showHero,wait);
}
function renderBatchResults(results){
  const grid=$("batchGrid");grid.replaceChildren();
  let batchIndex=0;
  for(const result of results){
    const card=normalizeCard(result.card),info=rarityInfo[card.rarity]||rarityInfo.R;
    const article=document.createElement("article");article.className="batch-card rarity-"+rarityCssKey(card.rarity);article.style.setProperty("--batch-index",String(batchIndex++));
    article.setAttribute("role","button");article.setAttribute("tabindex","0");article.setAttribute("aria-label","Xem chi tiết thẻ "+card.name+" trong bộ sưu tập "+card.movie);article.title="Nhấn để xem hồ sơ chi tiết";
    const openDetails=()=>showCharacterDetails(card.id);article.addEventListener("click",openDetails);article.addEventListener("keydown",event=>{if((event.key==="Enter"||event.key===" ")&&event.target===article){event.preventDefault();openDetails();}});
    article.style.setProperty("--rarity",info.color);article.style.setProperty("--art1",card.art1||info.art[0]);article.style.setProperty("--art2",card.art2||info.art[1]);article.style.setProperty("--accent",card.accent||info.art[2]);
    const art=document.createElement("div");art.className="batch-art";
    const initials=document.createElement("strong");initials.className="batch-initials";initials.textContent=card.initials||makeInitials(card.chinese,card.name);
    const tier=document.createElement("span");tier.className="batch-art-tier";tier.textContent=info.shortLabel;
    const glow=document.createElement("span");glow.className="batch-starfield";glow.setAttribute("aria-hidden","true");art.append(initials,tier,glow);
    setCardImage(art,card,"batch-photo","Ảnh "+card.name+" trong "+card.movie);article.appendChild(art);
    const content=document.createElement("div");content.className="batch-info";
    const rarity=document.createElement("p");rarity.className="batch-rarity";rarity.textContent=info.label;
    const name=document.createElement("h3");name.textContent=card.name;
    const movie=document.createElement("p");movie.className="batch-movie";movie.textContent=[card.movie||"Năm sinh chưa rõ",card.photoYear?("Năm chụp "+card.photoYear):""].filter(Boolean).join(" · ");
    const role=document.createElement("p");role.className="batch-role";role.textContent=card.role||displayStyleLabel(card.style)||"Thẻ ngôi sao";
    const copy=document.createElement("span");copy.className="batch-copy"+(result.duplicate?" is-duplicate":"");copy.textContent=result.duplicate?"↻ Trùng · ×"+result.copyNumber:"✦ Mới sở hữu";
    content.append(rarity,name,movie,role,copy);article.appendChild(content);grid.appendChild(article);
  }
}
function closeBatchExperience(){
  resetBatchExperience();$("page-open").scrollTop=0;showAppPage("open");
  $("revealHint").textContent="Tập trung năng lượng… ngôi sao đang chờ bạn.";
}
$("openThreeBtn").addEventListener("click",openThreeCards);
$("skipBatchBtn").addEventListener("click",()=>{if(skipBatchFlow)skipBatchFlow();});
$("batchShowAllBtn").addEventListener("click",()=>{if(skipBatchFlow)skipBatchFlow();});
$("batchCloseBtn").addEventListener("click",closeBatchExperience);
$("batchCollectionBtn").addEventListener("click",()=>{closeBatchExperience();showAppPage("collection");});
$("batchAgainBtn").addEventListener("click",()=>{closeBatchExperience();openThreeCards();});

loadTicketState();updateDrawControls();window.setInterval(updateDrawControls,1000);