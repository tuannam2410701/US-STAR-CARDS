/* detail.js — Hộp thoại hồ sơ thẻ, yêu thích

*/

function showCharacterDetails(id,allowUnowned=false){
  const card=characters.find(item=>item.id===id);if(!card||(!allowUnowned&&!(state.owned[id]>0)))return;
  if(activeCardAudio?._cardAudioData!==card.audioData)stopCardAudio();currentDetailId=id;const dialog=$("characterDetailDialog"),visual=$("detailVisual"),photo=$("detailPhoto"),initials=$("detailInitials");const info=rarityInfo[card.rarity]||rarityInfo.R;visual.classList.remove(...Object.values(rarityInfo).map(item=>"rarity-"+item.effect));visual.classList.add("rarity-"+info.effect);visual.style.setProperty("--rarity",info.color);
  $("detailName").textContent=card.name||"Chưa đặt tên";$("detailChinese").textContent=card.chinese||"Chưa có thể loại";
  $("detailGender").textContent=genderLabel(card.gender);$("detailStyle").textContent=displayStyleLabel(card.style);$("detailRarity").textContent=info.label;$("detailRarity").style.color=info.color;
  $("detailCount").textContent="×"+(state.owned[id]||0);
  $("detailMovie").textContent=card.movie||"Chưa rõ";$("detailPhotoYear").textContent=card.photoYear||"Chưa rõ";$("detailRole").textContent=card.role||"Chưa nhập";
  visual.style.setProperty("--art1",card.art1||"#292f46");visual.style.setProperty("--art2",card.art2||"#111522");visual.style.setProperty("--accent",card.accent||"#a1a8c9");
  initials.textContent=card.initials||makeInitials(card.chinese,card.name);photo.hidden=true;photo.removeAttribute("src");photo.dataset.fallbackTried="0";photo.alt="Ảnh "+card.name+" trong "+card.movie;visual.classList.remove("has-detail-photo");
  if(card.photo){photo.hidden=false;photo.src=card.photo;photo.onerror=()=>{if(card.photoFallback&&photo.dataset.fallbackTried!=="1"){photo.dataset.fallbackTried="1";photo.src=card.photoFallback;}else{photo.hidden=true;visual.classList.remove("has-detail-photo");}};photo.onload=()=>visual.classList.add("has-detail-photo");}
  const isOwned=(Number(state.owned[id])||0)>0;
  const favorite=$("detailFavoriteBtn");favorite.hidden=!isOwned;favorite.textContent=state.favorites.includes(id)?"♥ Đã yêu thích · Bỏ đánh dấu":"♡ Thêm yêu thích";favorite.classList.toggle("is-favorite",state.favorites.includes(id));
  $("detailDeleteBtn").hidden=!isOwned;
  $("detailCount").closest(".detail-owned").hidden=!isOwned;
  $("detailHint").textContent=isOwned?"Hồ sơ này được đồng bộ với thẻ trong bộ sưu tập của bạn.":"Đây là hồ sơ xem trước từ mạng lưới liên kết; bạn chưa sở hữu thẻ này.";
  renderCharacterRelations(card);
  if(typeof dialog.showModal==="function"){if(!dialog.open)dialog.showModal();}else dialog.setAttribute("open","");
  playCardAudio(card);
}
function toggleDetailCardAudio(){
  const card=characters.find(item=>item.id===currentDetailId);
  if(!card?.audioData||card.audioData.startsWith("youtube:"))return;
  if(activeCardAudio?._cardAudioData===card.audioData){toggleCardAudio();return;}
  stopCardAudio();
  const audio=new Audio(card.audioData);
  audio.loop=false;audio._cardAudioData=card.audioData;activeCardAudio=audio;
  bindCardAudioControls(audio);
  audio.play().catch(error=>{if(activeCardAudio===audio)activeCardAudio=null;updateCardAudioButton();console.info("Không thể phát audio:",error);});
  updateCardAudioButton();
}
function closeCharacterDetails(){stopCardAudio();const dialog=$("characterDetailDialog");if(typeof dialog.close==="function"&&dialog.open)dialog.close();else dialog.removeAttribute("open");currentDetailId=null;}
function toggleFavorite(id){state.favorites=state.favorites.includes(id)?state.favorites.filter(item=>item!==id):[...state.favorites,id];saveState();renderCollection();if($("characterDetailDialog").open&&currentDetailId===id)showCharacterDetails(id);}
$("detailAudioToggle").addEventListener("click",toggleDetailCardAudio);
$("detailCloseBtn").addEventListener("click",closeCharacterDetails);
$("characterDetailDialog").addEventListener("click",event=>{if(event.target===$("characterDetailDialog"))closeCharacterDetails();});
$("characterDetailDialog").addEventListener("cancel",()=>{stopCardAudio();currentDetailId=null;});
$("detailFavoriteBtn").addEventListener("click",()=>{if(currentDetailId)toggleFavorite(currentDetailId);});
$("detailDeleteBtn").addEventListener("click",()=>{if(currentDetailId)deleteCharacter(currentDetailId);});
$("detailOpenActorBtn").addEventListener("click",()=>{const id=currentDetailId;if(!id)return;openActorProfile(id,{returnToCard:id});});
