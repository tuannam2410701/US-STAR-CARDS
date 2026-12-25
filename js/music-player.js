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
function updateMusicPlayerState(){
  const audio=$("musicPlayerAudio"),playing=!!audio&&!audio.paused&&!audio.ended;
  $("musicRecord")?.classList.toggle("is-spinning",playing);
  $("musicPlayBtn").disabled=!musicPlayerCurrentId||playing;
  $("musicPauseBtn").disabled=!musicPlayerCurrentId||!playing;
  $("musicPlaybackStatus").textContent=playing?"ĐANG PHÁT":musicPlayerCurrentId?"TẠM DỪNG":"SẴN SÀNG";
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
  $("musicPlayBtn").addEventListener("click",()=>{if(audio.src)audio.play().catch(()=>showToast("Không thể phát bài hát này."));});
  $("musicPauseBtn").addEventListener("click",()=>audio.pause());
  ["play","playing","pause","ended","emptied"].forEach(name=>audio.addEventListener(name,updateMusicPlayerState));
  window.addEventListener("beforeunload",clearMusicPlayerObjectUrl);
  renderMusicPlayerResults();
}
document.addEventListener("DOMContentLoaded",initMusicPlayer);
