/* super-memory.js — Siêu trí nhớ: lật thẻ tìm các cặp giống nhau. */
const SUPER_MEMORY_BEST_KEY="usStarCardsSuperMemoryFewestMoves";
const SUPER_MEMORY_PAIR_COUNT=12;
let superMemoryCards=[];
let superMemoryOpen=[];
let superMemoryMatched=new Set();
let superMemoryMoves=0;
let superMemoryPairsFound=0;
let superMemoryBest=0;
let superMemoryGameActive=false;

function superMemoryShuffle(items){
  const result=items.slice();
  for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
  return result;
}
function superMemorySetMessage(message){const node=$("superMemoryMessage");if(node)node.textContent=message;}
function superMemoryUpdateStats(){
  $("superMemoryScore").textContent=superMemoryPairsFound.toLocaleString("vi-VN");
  $("superMemoryStreak").textContent=superMemoryMoves.toLocaleString("vi-VN");
  $("superMemoryBest").textContent=superMemoryBest.toLocaleString("vi-VN");
}
function superMemoryCreateTile(card,index){
  const button=document.createElement("button");
  button.type="button";
  button.className="super-memory-tile is-face-down";
  button.dataset.index=String(index);
  button.setAttribute("aria-label","Thẻ úp số "+(index+1));
  const back=document.createElement("span");back.className="super-memory-card-back";
  back.innerHTML='<span class="super-memory-back-star">✦</span><small>US STARS</small>';
  const front=document.createElement("span");front.className="super-memory-card-front";
  const art=document.createElement("span");art.className="super-memory-art";
  art.style.setProperty("--memory-art1",card.art1||"#4b355f");
  art.style.setProperty("--memory-art2",card.art2||"#171827");
  art.style.setProperty("--memory-accent",card.accent||"#e7c58c");
  const initials=document.createElement("span");initials.className="super-memory-initials";initials.textContent=card.initials||makeInitials(card.chinese,card.name);art.append(initials);
  if(card.photo)setCardImage(art,card,"super-memory-photo","Ảnh của "+card.name);
  const name=document.createElement("strong");name.className="super-memory-name";name.textContent=card.name;
  const meta=document.createElement("small");meta.className="super-memory-meta";meta.textContent=card.role||card.style||"US STAR";
  front.append(art,name,meta);button.append(back,front);
  return button;
}
function superMemoryRenderBoard(){
  const board=$("superMemoryBoard");board.replaceChildren();
  superMemoryCards.forEach((card,index)=>board.append(superMemoryCreateTile(card,index)));
}
function superMemoryStartGame(){
  const pool=Array.isArray(characters)?characters.filter(card=>card&&card.id&&card.name):[];
  if(pool.length<SUPER_MEMORY_PAIR_COUNT){
    superMemorySetMessage("Cần ít nhất "+SUPER_MEMORY_PAIR_COUNT+" thẻ nghệ sĩ khác nhau trong kho để bắt đầu.");
    return;
  }
  const selected=superMemoryShuffle(pool).slice(0,SUPER_MEMORY_PAIR_COUNT);
  superMemoryCards=superMemoryShuffle(selected.flatMap(card=>[
    {...card,memoryPairId:String(card.id)},
    {...card,memoryPairId:String(card.id)}
  ]));
  superMemoryOpen=[];superMemoryMatched=new Set();superMemoryMoves=0;superMemoryPairsFound=0;superMemoryGameActive=true;
  $("superMemoryRoundLabel").textContent="TÌM CÁC CẶP GIỐNG NHAU";
  $("superMemoryCountdown").textContent="0 / "+SUPER_MEMORY_PAIR_COUNT+" cặp";
  $("superMemoryStartBtn").hidden=true;$("superMemoryNextBtn").hidden=true;
  superMemorySetMessage("Lật hai thẻ mỗi lượt để tìm một cặp nghệ sĩ giống nhau. Nếu hai thẻ không khớp, hãy lật thẻ thứ ba để úp hai thẻ trước.");
  superMemoryRenderBoard();superMemoryUpdateStats();
}
function superMemoryFlipTile(index){
  if(!superMemoryGameActive||!Number.isInteger(index))return;
  const card=superMemoryCards[index];
  if(!card||superMemoryMatched.has(card.memoryPairId)||superMemoryOpen.includes(index))return;
  const board=$("superMemoryBoard");
  // Khi đã có hai thẻ đang mở nhưng không khớp, cú lật thứ ba sẽ úp chúng trước.
  if(superMemoryOpen.length===2){
    const [first,second]=superMemoryOpen;
    superMemoryOpen=[];
    [first,second].forEach(i=>{
      const tile=board.children[i];
      tile.classList.remove("is-face-up","is-mismatch");
      tile.classList.add("is-face-down");
      tile.disabled=false;
      tile.setAttribute("aria-label","Thẻ úp số "+(i+1));
    });
  }
  const tile=board.children[index];
  tile.classList.remove("is-face-down");tile.classList.add("is-face-up");tile.disabled=true;
  tile.setAttribute("aria-label","Thẻ của "+card.name);
  superMemoryOpen.push(index);
  if(superMemoryOpen.length===1){
    superMemorySetMessage("Đã lật thẻ thứ nhất. Hãy chọn thêm một thẻ nữa.");
    return;
  }
  superMemoryMoves++;
  const [firstIndex,secondIndex]=superMemoryOpen;
  const firstCard=superMemoryCards[firstIndex],secondCard=superMemoryCards[secondIndex];
  if(firstCard.memoryPairId===secondCard.memoryPairId){
    superMemoryMatched.add(firstCard.memoryPairId);
    superMemoryPairsFound++;
    [firstIndex,secondIndex].forEach(i=>{
      const matchedTile=board.children[i];
      matchedTile.classList.add("is-matched");matchedTile.disabled=true;
    });
    superMemoryOpen=[];
    $("superMemoryCountdown").textContent=superMemoryPairsFound+" / "+SUPER_MEMORY_PAIR_COUNT+" cặp";
    superMemorySetMessage("Chính xác! Bạn đã tìm được cặp "+firstCard.name+". Hãy tiếp tục tìm các cặp còn lại.");
    if(superMemoryPairsFound===SUPER_MEMORY_PAIR_COUNT){
      superMemoryGameActive=false;
      $("superMemoryRoundLabel").textContent="HOÀN THÀNH!";
      superMemorySetMessage("Tuyệt vời! Bạn đã tìm đủ "+SUPER_MEMORY_PAIR_COUNT+" cặp chỉ trong "+superMemoryMoves+" lượt.");
      if(superMemoryBest===0||superMemoryMoves<superMemoryBest){
        superMemoryBest=superMemoryMoves;
        try{localStorage.setItem(SUPER_MEMORY_BEST_KEY,String(superMemoryBest));}catch(error){}
      }
      $("superMemoryNextBtn").hidden=false;$("superMemoryNextBtn").textContent="Chơi ván mới ↻";
    }
  }else{
    [firstIndex,secondIndex].forEach(i=>board.children[i].classList.add("is-mismatch"));
    superMemorySetMessage("Chưa khớp! Hãy lật thẻ thứ ba để úp cả hai thẻ này rồi tiếp tục.");
  }
  superMemoryUpdateStats();
}
function resetSuperMemoryProgress(){
  superMemoryCards=[];superMemoryOpen=[];superMemoryMatched=new Set();
  superMemoryMoves=0;superMemoryPairsFound=0;superMemoryBest=0;superMemoryGameActive=false;
  try{localStorage.removeItem(SUPER_MEMORY_BEST_KEY);}catch(error){}
  const board=$("superMemoryBoard");if(board)board.replaceChildren();
  const start=$("superMemoryStartBtn"),next=$("superMemoryNextBtn");
  if(start){start.hidden=false;start.disabled=false;}
  if(next)next.hidden=true;
  const round=$("superMemoryRoundLabel"),count=$("superMemoryCountdown");
  if(round)round.textContent="TÌM CÁC CẶP GIỐNG NHAU";
  if(count)count.textContent="0 / "+SUPER_MEMORY_PAIR_COUNT+" cặp";
  superMemorySetMessage("Tiến độ Siêu trí nhớ đã được đặt lại. Nhấn bắt đầu để chơi ván mới.");
  superMemoryUpdateStats();
}

function initSuperMemoryGame(){
  try{superMemoryBest=Math.max(0,Number(localStorage.getItem(SUPER_MEMORY_BEST_KEY))||0);}catch(error){superMemoryBest=0;}
  superMemoryUpdateStats();
  $("superMemoryBoard")?.addEventListener("click",event=>{
    const tile=event.target.closest("[data-index]");
    if(tile)superMemoryFlipTile(Number(tile.dataset.index));
  });
  $("superMemoryStartBtn")?.addEventListener("click",superMemoryStartGame);
  $("superMemoryNextBtn")?.addEventListener("click",superMemoryStartGame);
  const pool=Array.isArray(characters)?characters.filter(card=>card&&card.id&&card.name):[];
  if(pool.length<SUPER_MEMORY_PAIR_COUNT){
    $("superMemoryStartBtn").disabled=true;
    superMemorySetMessage("Cần ít nhất "+SUPER_MEMORY_PAIR_COUNT+" thẻ nghệ sĩ khác nhau trong kho để chơi.");
  }
}
