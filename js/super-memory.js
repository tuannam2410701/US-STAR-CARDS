/* super-memory.js — Trò chơi Siêu trí nhớ: ghi nhớ vị trí thẻ rồi tìm nghệ sĩ được gọi tên. */
const SUPER_MEMORY_BEST_KEY="usStarCardsSuperMemoryBest";
const SUPER_MEMORY_CARD_COUNT=6;
const SUPER_MEMORY_PREVIEW_MS=5000;
let superMemoryRound=[];
let superMemoryTargetIndex=-1;
let superMemoryPhase="idle";
let superMemoryScore=0;
let superMemoryStreak=0;
let superMemoryBest=0;
let superMemoryTimer=null;

function superMemoryShuffle(items){
  const result=items.slice();
  for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
  return result;
}
function superMemorySetMessage(message){const node=$("superMemoryMessage");if(node)node.textContent=message;}
function superMemoryUpdateStats(){
  $("superMemoryScore").textContent=superMemoryScore.toLocaleString("vi-VN");
  $("superMemoryStreak").textContent=superMemoryStreak.toLocaleString("vi-VN");
  $("superMemoryBest").textContent=superMemoryBest.toLocaleString("vi-VN");
}
function superMemoryMakeTile(card,index,faceUp){
  const button=document.createElement("button");
  button.type="button";button.className="super-memory-tile"+(faceUp?" is-face-up":" is-face-down");
  button.dataset.index=String(index);button.disabled=superMemoryPhase==="preview";
  button.setAttribute("aria-label",faceUp?"Thẻ của "+card.name:"Thẻ bí ẩn "+(index+1));
  const art=document.createElement("span");art.className="super-memory-art";
  art.style.setProperty("--memory-art1",card.art1||"#4b355f");
  art.style.setProperty("--memory-art2",card.art2||"#171827");
  art.style.setProperty("--memory-accent",card.accent||"#e7c58c");
  const initials=document.createElement("span");initials.className="super-memory-initials";initials.textContent=card.initials||makeInitials(card.chinese,card.name);art.append(initials);
  if(faceUp&&card.photo)setCardImage(art,card,"super-memory-photo","Ảnh của "+card.name);
  const name=document.createElement("strong");name.className="super-memory-name";name.textContent=faceUp?card.name:"✦";
  const meta=document.createElement("small");meta.className="super-memory-meta";meta.textContent=faceUp?(card.role||card.style||"US STAR"):"US STARS";
  button.append(art,name,meta);
  if(faceUp)button.disabled=true;
  return button;
}
function superMemoryRenderBoard(faceUp){
  const board=$("superMemoryBoard");board.replaceChildren();
  superMemoryRound.forEach((card,index)=>board.append(superMemoryMakeTile(card,index,faceUp)));
}
function superMemoryStartRound(){
  if(superMemoryTimer){clearTimeout(superMemoryTimer);superMemoryTimer=null;}
  const pool=Array.isArray(characters)?characters.filter(card=>card&&card.id&&card.name):[];
  if(pool.length<SUPER_MEMORY_CARD_COUNT){
    superMemorySetMessage("Cần ít nhất "+SUPER_MEMORY_CARD_COUNT+" thẻ trong kho để bắt đầu trò chơi.");
    $("superMemoryStartBtn").hidden=false;$("superMemoryStartBtn").textContent="↻ Thử lại";return;
  }
  superMemoryRound=superMemoryShuffle(pool).slice(0,SUPER_MEMORY_CARD_COUNT);
  superMemoryTargetIndex=Math.floor(Math.random()*superMemoryRound.length);
  superMemoryPhase="preview";
  $("superMemoryRoundLabel").textContent="GHI NHỚ VỊ TRÍ";
  $("superMemoryCountdown").textContent="5 giây";
  $("superMemoryStartBtn").hidden=true;$("superMemoryNextBtn").hidden=true;
  superMemorySetMessage("Hãy ghi nhớ vị trí của từng nghệ sĩ. Các thẻ sẽ úp lại sau 5 giây!");
  superMemoryRenderBoard(true);
  let seconds=5;
  const tick=()=>{
    seconds--;
    if(seconds>0){$("superMemoryCountdown").textContent=seconds+" giây";superMemoryTimer=setTimeout(tick,1000);return;}
    superMemoryTimer=null;superMemoryPhase="answer";
    $("superMemoryRoundLabel").textContent="TÌM NGHỆ SĨ";
    $("superMemoryCountdown").textContent="Chọn vị trí";
    $("superMemoryTargetName").textContent=superMemoryRound[superMemoryTargetIndex].name;
    $("superMemoryTarget").hidden=false;
    superMemorySetMessage("Ai đang ẩn sau vị trí bạn vừa ghi nhớ? Hãy chọn một thẻ.");
    superMemoryRenderBoard(false);
  };
  superMemoryTimer=setTimeout(tick,1000);
}
function superMemoryChooseTile(index){
  if(superMemoryPhase!=="answer"||!Number.isInteger(index)||!superMemoryRound[index])return;
  superMemoryPhase="result";
  const correct=index===superMemoryTargetIndex;
  const board=$("superMemoryBoard");
  Array.from(board.children).forEach((tile,tileIndex)=>{
    tile.disabled=true;
    if(tileIndex===superMemoryTargetIndex)tile.classList.add("is-correct-answer");
    if(tileIndex===index&&!correct)tile.classList.add("is-wrong-answer");
  });
  if(correct){
    superMemoryScore++;superMemoryStreak++;
    if(superMemoryStreak>superMemoryBest){
      superMemoryBest=superMemoryStreak;
      try{localStorage.setItem(SUPER_MEMORY_BEST_KEY,String(superMemoryBest));}catch(error){}
    }
    superMemorySetMessage("Chính xác! Bạn đã ghi nhớ đúng vị trí của "+superMemoryRound[index].name+".");
  }else{
    superMemoryStreak=0;
    superMemorySetMessage("Chưa chính xác! "+superMemoryRound[superMemoryTargetIndex].name+" nằm ở vị trí "+(superMemoryTargetIndex+1)+".");
  }
  $("superMemoryRoundLabel").textContent=correct?"GHI NHỚ THÀNH CÔNG":"THỬ LẠI NHÉ";
  $("superMemoryCountdown").textContent=correct?"✦ Chính xác":"↻ Sai vị trí";
  $("superMemoryNextBtn").hidden=false;$("superMemoryNextBtn").textContent="Vòng tiếp theo →";
  $("superMemoryTarget").hidden=false;
  superMemoryUpdateStats();
}
function initSuperMemoryGame(){
  try{superMemoryBest=Math.max(0,Number(localStorage.getItem(SUPER_MEMORY_BEST_KEY))||0);}catch(error){superMemoryBest=0;}
  superMemoryUpdateStats();
  $("superMemoryBoard")?.addEventListener("click",event=>{
    const tile=event.target.closest("[data-index]");
    if(tile)superMemoryChooseTile(Number(tile.dataset.index));
  });
  $("superMemoryStartBtn")?.addEventListener("click",()=>{
    superMemoryScore=0;superMemoryStreak=0;superMemoryUpdateStats();
    $("superMemoryTarget").hidden=true;superMemoryStartRound();
  });
  $("superMemoryNextBtn")?.addEventListener("click",()=>{
    $("superMemoryTarget").hidden=true;superMemoryStartRound();
  });
  const pool=Array.isArray(characters)?characters.filter(card=>card&&card.id&&card.name):[];
  if(pool.length<SUPER_MEMORY_CARD_COUNT){
    superMemorySetMessage("Cần ít nhất "+SUPER_MEMORY_CARD_COUNT+" thẻ trong kho để bắt đầu trò chơi.");
    $("superMemoryStartBtn").disabled=true;
  }
}
