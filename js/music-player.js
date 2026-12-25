/* music-player.js — Thư viện nghe nhạc mở rộng, dùng chung dữ liệu audio của trò Đoán bài hát. */
let musicPlayerObjectUrl=null;
let musicPlayerCurrentId=null;
function getMusicPlayerArtwork(song){
  if(!song?.sourceCardId)return "";
  const card=(Array.isArray(characters)?characters:[]).find(item=>String(item.id)===String(song.sourceCardId));
  return typeof card?.photo==="string"&&card.photo?card.photo:(typeof card?.photoFallback==="string"?card.photoFallback:"");
}
function getMusicPlayerSongs(){
  const list=Array.isArray(songGameData?.songs)?songGameData.songs:[];
  return list.filter(song=>song&&song.id&&(getSongAudioData(song)||song.audioBlob instanceof Blob));
}
function renderMusicPlayerResults(query=""){
  const target=$("musicSearchResults");if(!target)return;
  const key=String(query||"").trim().toLocaleLowerCase("vi");
  const songs=getMusicPlayerSongs().filter(song=>!key||String(song.title||"").toLocaleLowerCase("vi").includes(key)||String(song.artist||"").toLocaleLowerCase("vi").includes(key));
  if(!songs.length){
    target.innerHTML='<div class="music-search-empty">'+(key?'Không tìm thấy bài hát hoặc nghệ sĩ phù hợp.':'Chưa có audio trong thư viện. Hãy thêm audio vào thẻ hoặc thư viện Đoán bài hát.')+'</div>';
    return;
  }
  target.innerHTML=songs.map(song=>{
    const artwork=getMusicPlayerArtwork(song);
    return '<button type="button" class="music-result-item" data-music-song="'+escapeSongHtml(song.id)+'"><span class="music-result-art">'+(artwork?'<img src="'+escapeSongHtml(artwork)+'" alt="">':'<span>♫</span>')+'</span><span class="music-result-copy"><strong>'+escapeSongHtml(song.title)+'</strong><small>'+escapeSongHtml(song.artist||"Chưa rõ nghệ sĩ")+'</small></span><span class="music-result-play">▶</span></button>';
  }).join("");
}
function setMusicPlayerArtwork(song){
  const label=$("musicRecordLabel"),art=getMusicPlayerArtwork(song);
  label.replaceChildren();
  if(art){const img=document.createElement("img");img.src=art;img.alt="";label.append(img);}
  else{const icon=document.createElement("span");icon.textContent="♫";label.append(icon);}
}
function clearMusicPlayerObjectUrl(){
  if(musicPlayerObjectUrl){URL.revokeObjectURL(musicPlayerObjectUrl);musicPlayerObjectUrl=null;}
}
function formatMusicPlayerTime(seconds){
  if(!Number.isFinite(seconds)||seconds<0)return "0:00";
  const value=Math.floor(seconds),minutes=Math.floor(value/60),remainder=value%60;
  return minutes+":"+String(remainder).padStart(2,"0");
}
function updateMusicPlayerProgress(){
  const audio=$("musicPlayerAudio"),bar=$("musicProgressBar");
  if(!audio||!bar)return;
  const duration=Number.isFinite(audio.duration)?audio.duration:0,current=audio.currentTime||0;
  const progress=duration?current/duration*100:0;
  bar.value=Math.round(progress*10);
  bar.style.setProperty("--music-progress",progress+"%");
  bar.disabled=!musicPlayerCurrentId||!duration;
  $("musicCurrentTime").textContent=formatMusicPlayerTime(current);
  $("musicRemainingTime").textContent="-"+formatMusicPlayerTime(Math.max(0,duration-current));
}
function updateMusicPlayerState(){
  const audio=$("musicPlayerAudio"),playing=!!audio&&!audio.paused&&!audio.ended;
  const toggle=$("musicToggleBtn");
  $("musicRecord")?.classList.toggle("is-spinning",playing);
  toggle.disabled=!musicPlayerCurrentId;
  toggle.textContent=playing?"Ⅱ":"▶";
  toggle.setAttribute("aria-label",playing?"Tạm dừng nhạc":"Phát nhạc");
  toggle.title=playing?"Tạm dừng nhạc":"Phát nhạc";
  $("musicPlaybackStatus").textContent=playing?"ĐANG PHÁT":musicPlayerCurrentId?(audio.ended?"ĐÃ PHÁT XONG":"TẠM DỪNG"):"SẴN SÀNG";
  updateMusicPlayerProgress();
}
async function playMusicLibrarySong(id){
  const song=getMusicPlayerSongs().find(item=>String(item.id)===String(id));if(!song)return;
  const audio=$("musicPlayerAudio");
  audio.pause();audio.removeAttribute("src");audio.load();clearMusicPlayerObjectUrl();
  const data=getSongAudioData(song);
  if(data)audio.src=data;
  else if(song.audioBlob instanceof Blob){musicPlayerObjectUrl=URL.createObjectURL(song.audioBlob);audio.src=musicPlayerObjectUrl;}
  else{showToast("Không tìm thấy dữ liệu audio của bài hát này.");return;}
  musicPlayerCurrentId=String(song.id);
  $("musicNowTitle").textContent=song.title||"Không rõ tên bài hát";
  $("musicNowArtist").textContent=song.artist||"Chưa rõ nghệ sĩ";
  setMusicPlayerArtwork(song);
  updateMusicPlayerState();
  try{await audio.play();}catch(error){updateMusicPlayerState();showToast("Trình duyệt chưa cho phép phát nhạc. Hãy nhấn nút Phát để thử lại.");}
}
function initMusicPlayer(){
  const audio=$("musicPlayerAudio");if(!audio)return;
  $("musicSearchInput").addEventListener("input",event=>renderMusicPlayerResults(event.target.value));
  $("musicSearchResults").addEventListener("click",event=>{
    const item=event.target.closest("[data-music-song]");if(item)playMusicLibrarySong(item.dataset.musicSong);
  });
  $("musicToggleBtn").addEventListener("click",()=>{
    if(!audio.src)return;
    if(!audio.paused&&!audio.ended)audio.pause();
    else{if(audio.ended)audio.currentTime=0;audio.play().catch(()=>showToast("Không thể phát bài hát này."));}
  });
  $("musicProgressBar").addEventListener("input",event=>{
    if(Number.isFinite(audio.duration)&&audio.duration>0)audio.currentTime=(Number(event.target.value)/1000)*audio.duration;
    updateMusicPlayerProgress();
  });
  ["play","playing","pause","ended","emptied","durationchange","loadedmetadata","seeking","seeked"].forEach(name=>audio.addEventListener(name,updateMusicPlayerState));
  audio.addEventListener("timeupdate",updateMusicPlayerProgress);
  window.addEventListener("beforeunload",clearMusicPlayerObjectUrl);
  renderMusicPlayerResults();
}
document.addEventListener("DOMContentLoaded",initMusicPlayer);
