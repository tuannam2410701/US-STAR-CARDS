/* gacha.js — Tự cộng 3 vé mỗi giờ, không giới hạn số dư. */

const TICKET_STATE_KEY = "starry-hollywood-ticket-state-v1";
const TICKET_INTERVAL_MS = 60 * 60 * 1000;
let drawAnimationInProgress = false;
let ticketState = null;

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
  const hasRareCards=Array.isArray(characters)&&characters.some(card=>isPityRarity(card.rarity));
  if(!hasRareCards||isPityRarity(rarity))ticketState.missedRareDraws=0;
  else ticketState.missedRareDraws=Math.min(PITY_GUARANTEE_AFTER_MISSES-1,getConsecutiveRareMisses()+1);
  saveTicketState();if(typeof renderRarityOdds==="function")renderRarityOdds();
}

// Give a one-time 15-ticket reward when a movie collection becomes complete.
function movieCompletionSnapshot(movieName){
  const key=normalizedSearchKey(movieName);
  if(!key||isGenericCollectionTitle(movieName))return {key,complete:false};
  const movieCards=characters.filter(card=>normalizedSearchKey(card.movie)===key);
  return {key,complete:movieCards.length>0&&movieCards.every(card=>(Number(state.owned[card.id])||0)>0)};
}
function rewardNewMovieCompletions(previousByKey){
  if(!ticketState||!(previousByKey instanceof Map))return [];
  if(!ticketState.completedMovies||typeof ticketState.completedMovies!=="object"||Array.isArray(ticketState.completedMovies))ticketState.completedMovies={};
  const rewarded=[];
  for(const [key,wasComplete] of previousByKey){
    if(!key||wasComplete||ticketState.completedMovies[key])continue;
    const movieName=characters.find(card=>normalizedSearchKey(card.movie)===key)?.movie||key;
    if(!movieCompletionSnapshot(movieName).complete)continue;
    ticketState.tickets+=15;
    ticketState.completedMovies[key]=true;
    rewarded.push(movieName);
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
  const tickets=ticketState?ticketState.tickets:0;
  const locked=drawAnimationInProgress;
  ["openBtn","openThreeBtn","againBtn","batchAgainBtn"].forEach(id=>{const button=$(id);if(button)button.disabled=locked||tickets< (id==="openThreeBtn"||id==="batchAgainBtn"?3:1);});
  const status=$("drawCooldownStatus");
  if(status){
    let text="Vé hiện có: "+tickets+" · Hôm nay đã nhận "+(ticketState?.earnedToday||0)+" vé";
    if(drawAnimationInProgress)text+=" · Đang mở thẻ…";
    else text+=" · +3 vé mỗi giờ · Vé tiếp theo sau "+formatTicketTime(nextTicketRemaining());
    status.textContent=text;
    status.classList.toggle("is-cooldown",tickets===0);
  }
}
function canStartDraw(cost=1){
  if(!ticketState)loadTicketState();
  accrueHourlyTickets();
  if(drawAnimationInProgress)return false;
  if(ticketState.tickets<cost){
    showToast(cost===3?"Cần 3 vé để mở 3 thẻ.":"Hết vé · Lượt tiếp theo sau mỗi giờ.");
    updateDrawControls();return false;
  }
  return true;
}
function consumeTickets(count){
  accrueHourlyTickets();
  if(!ticketState||ticketState.tickets<count)return false;
  ticketState.tickets-=count;
  saveTicketState();updateDrawControls();return true;
}
function displayMainCard(card){
  const info=rarityInfo[card.rarity]||rarityInfo.SR;
  lastCharacter=card;
  $("cardRarity").textContent=info.label;$("cardRarity").style.setProperty("--rarity",info.color);
  $("cardName").textContent=card.name;$("cardChinese").textContent=card.chinese||"";
  $("cardGender").textContent=genderLabel(card.gender);$("cardStyle").textContent=displayStyleLabel(card.style);
  $("cardMovie").textContent=card.movie+(card.role?" · "+card.role:"");
  $("artSymbol").textContent=card.symbol||"✦";
  $("artCaption").textContent=card.movie.toUpperCase();$("portraitInitials").textContent=card.initials||makeInitials(card.chinese,card.name);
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
function openCard(){
  if(!canStartDraw(1))return;
  stopCardAudio();
  if(!characters.length){showToast("Kho thẻ đang trống. Hãy thêm thẻ hoặc khôi phục thẻ mẫu.");return;}
  resetBatchExperience();
  const btn=$("openBtn"),threeBtn=$("openThreeBtn");btn.disabled=true;if(threeBtn)threeBtn.disabled=true;$("againBtn").hidden=true;
  $("revealHint").textContent="Ánh sao đang hội tụ…";
  $("characterCard").classList.add("hidden");$("cardBack").classList.remove("hidden");$("cardBack").style.opacity="1";$("cardBack").style.transform="rotateY(0)";
  const card=weightedRandom();
  if(!card){btn.disabled=false;if(threeBtn)threeBtn.disabled=false;updateDrawControls();return;}
  const completionBefore=movieCompletionSnapshot(card.movie);
   prepareCardAudio(card);
  if(!consumeTickets(1)){drawAnimationInProgress=false;updateDrawControls();return;}
  recordPityResult(card.rarity);
  drawAnimationInProgress=true;updateDrawControls();
  const stage=document.querySelector(".stage");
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
    const isDuplicate=(Number(state.owned[card.id])||0)>0;
    $("revealHint").textContent=isDuplicate?"Bản trùng · dùng làm phôi":"Đã nhận thẻ mới";
    state.owned[card.id]=(Number(state.owned[card.id])||0)+1;
    const rewardedMovies=rewardNewMovieCompletions(new Map([[completionBefore.key,completionBefore.complete]]));
    saveState();renderCollection();updateStats();
    $("luckLabel").textContent=card.rarity;$("luckBar").style.width=info.luck+"%";$("againBtn").hidden=false;drawAnimationInProgress=false;updateDrawControls();
    showToast(info.toastPrefix+card.name+" · "+card.movie+(isDuplicate?" · bản trùng":"")+(rewardedMovies.length?" · Hoàn thành bộ sưu tập +15 vé: "+rewardedMovies.join(", "):""));
  },revealDelay);
}
function renderBatchSpotlight(card,result){
  const info=rarityInfo[card.rarity]||rarityInfo.R,art=$("batchSpotlightArt"),spotlight=$("batchSpotlight");
  spotlight.className="batch-spotlight rarity-"+rarityCssKey(card.rarity);spotlight.style.setProperty("--rarity",info.color);
  art.className="spotlight-art rarity-"+rarityCssKey(card.rarity);
  art.style.setProperty("--rarity",info.color);art.style.setProperty("--art1",card.art1||info.art[0]);art.style.setProperty("--art2",card.art2||info.art[1]);art.style.setProperty("--accent",card.accent||info.art[2]);
  art.querySelectorAll("img.spotlight-photo").forEach(image=>image.remove());art.classList.remove("has-photo");
  $("batchSpotlightInitials").textContent=card.initials||makeInitials(card.chinese,card.name);
  $("batchSpotlightTier").textContent=card.rarity;$("batchSpotlightRarity").textContent=info.label;$("batchSpotlightRarity").style.color=info.color;
  $("batchSpotlightName").textContent=card.name;$("batchSpotlightMovie").textContent=card.movie+(card.role?" · "+card.role:"");
  
  $("batchSpotlightCopy").textContent=result.duplicate?"↻ Bản trùng · ×"+result.copyNumber+" · dùng làm phôi nâng cấp":"✦ Lần đầu sở hữu thẻ này";
  setCardImage(art,card,"spotlight-photo","Ảnh nổi bật của "+card.name+" trong "+card.movie);
}
function openThreeCards(){
  if(!canStartDraw(3))return;
  stopCardAudio();
  if(!characters.length){showToast("Kho thẻ đang trống. Hãy thêm thẻ hoặc khôi phục thẻ mẫu.");return;}
  resetBatchExperience();
  const buttons=[$("openBtn"),$("openThreeBtn")];buttons.forEach(button=>{if(button)button.disabled=true;});
  $("againBtn").hidden=true;$("characterCard").classList.add("hidden");$("cardBack").classList.remove("hidden");$("cardBack").style.opacity="1";$("cardBack").style.transform="rotateY(0)";
  $("revealHint").textContent="Ba lá bài đang được gọi về…";$("summonKicker").hidden=false;$("skipBatchBtn").hidden=false;lastBatchCards=[];
  const pulled=[];
  for(let drawIndex=0;drawIndex<3;drawIndex++){
    const card=weightedRandom();if(!card)continue;
    pulled.push(card);recordPityResult(card.rarity);
  }
  const completionBefore=new Map([...new Set(pulled.map(card=>normalizedSearchKey(card.movie)))].map(key=>{const movieName=pulled.find(card=>normalizedSearchKey(card.movie)===key)?.movie||key;const snapshot=movieCompletionSnapshot(movieName);return [snapshot.key,snapshot.complete];}));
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
    saveState();renderCollection();updateStats();
    $("luckLabel").textContent=highlight.rarity;$("luckBar").style.width=bestInfo.luck+"%";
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
    showToast("✦ Mở 3 thẻ hoàn tất · "+highlight.rarity+" là cấp cao nhất."+(rewardedMovies.length?" · Hoàn thành bộ sưu tập +15 vé: "+rewardedMovies.join(", "):""));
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
    const tier=document.createElement("span");tier.className="batch-art-tier";tier.textContent=card.rarity;
    const glow=document.createElement("span");glow.className="batch-starfield";glow.setAttribute("aria-hidden","true");art.append(initials,tier,glow);
    setCardImage(art,card,"batch-photo","Ảnh "+card.name+" trong "+card.movie);article.appendChild(art);
    const content=document.createElement("div");content.className="batch-info";
    const rarity=document.createElement("p");rarity.className="batch-rarity";rarity.textContent=info.label;
    const name=document.createElement("h3");name.textContent=card.name;
    const movie=document.createElement("p");movie.className="batch-movie";movie.textContent=card.movie;
    const role=document.createElement("p");role.className="batch-role";role.textContent=card.role||displayStyleLabel(card.style)||"Thẻ ngôi sao";
    const copy=document.createElement("span");copy.className="batch-copy"+(result.duplicate?" is-duplicate":"");copy.textContent=result.duplicate?"↻ Trùng · ×"+result.copyNumber:"✦ Mới sở hữu";
    content.append(rarity,name,movie,role,copy);article.appendChild(content);grid.appendChild(article);
  }
}
function closeBatchExperience(){
  stopCardAudio();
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
