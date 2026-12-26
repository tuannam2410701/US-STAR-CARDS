/* music-player.js — Thư viện nghe nhạc mở rộng, dùng chung dữ liệu audio của trò Đoán bài hát. */
let musicPlayerObjectUrl=null;
let musicPlayerCurrentId=null;
let musicPlaybackHistory=[];
let musicPlaybackHistoryIndex=-1;
let musicPlayerShuffleEnabled=localStorage.getItem("musicPlayerShuffleEnabled")==="true";
let musicShuffleQueue=[];
let musicShuffleQueueScopeKey="";
let musicPlayerRepeatMode=["off","all","one"].includes(localStorage.getItem("musicPlayerRepeatMode"))?localStorage.getItem("musicPlayerRepeatMode"):"off";
const MUSIC_REPEAT_SCOPE_KEY="musicPlayerRepeatScope";
const MUSIC_REPEAT_ARTISTS_KEY="musicPlayerRepeatArtists";
let musicRepeatScope=localStorage.getItem(MUSIC_REPEAT_SCOPE_KEY)==="selected"?"selected":"all";
let musicRepeatArtists=[];
try{const parsed=JSON.parse(localStorage.getItem(MUSIC_REPEAT_ARTISTS_KEY)||"[]");if(Array.isArray(parsed))musicRepeatArtists=parsed.map(String);}catch(error){}
const MUSIC_PLAYER_ROTATION_SPEED_KEY="musicPlayerRotationSpeed";
const savedMusicPlayerRotationSpeed=Number(localStorage.getItem(MUSIC_PLAYER_ROTATION_SPEED_KEY));
let musicPlayerRotationSpeed=Number.isFinite(savedMusicPlayerRotationSpeed)&&savedMusicPlayerRotationSpeed>=0.1&&savedMusicPlayerRotationSpeed<=3?Math.round(savedMusicPlayerRotationSpeed*10)/10:1;
let musicPlayerReverseRotation=false;
let musicPlayerKeepRotationOnPause=localStorage.getItem("musicPlayerKeepRotationOnPause")==="true";
function getMusicPlayerArtwork(song){
  if(typeof song?.artworkData==="string"&&song.artworkData.startsWith("data:image/"))return song.artworkData;
  if(!song?.sourceCardId)return "";
  const card=(Array.isArray(characters)?characters:[]).find(item=>String(item.id)===String(song.sourceCardId));
  return typeof card?.photo==="string"&&card.photo?card.photo:(typeof card?.photoFallback==="string"?card.photoFallback:"");
}
function normalizeMusicArtistName(value){
  return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("vi").replace(/[^a-z0-9]+/g," ").trim();
}
function detectMusicArtistFromFilename(filename){
  const normalized=normalizeMusicArtistName(String(filename||"").replace(/\.[^.]+$/,""));
  if(!normalized)return "";
  const known=new Set();
  (Array.isArray(characters)?characters:[]).forEach(card=>{if(card?.name)known.add(String(card.name).trim());});
  (Array.isArray(songGameData?.songs)?songGameData.songs:[]).forEach(song=>{if(song?.artist)known.add(String(song.artist).trim());});
  return Array.from(known).filter(Boolean).sort((a,b)=>b.length-a.length).find(name=>{
    const candidate=normalizeMusicArtistName(name);
    return candidate&&(" "+normalized+" ").includes(" "+candidate+" ");
  })||"";
}
function getMusicPlayerSongs(){
  const list=Array.isArray(songGameData?.songs)?songGameData.songs:[];
  return list.filter(song=>song&&song.id&&(getSongAudioData(song)||song.audioBlob instanceof Blob));
}
function getUserCreatedMusicDiscs(){
  // "Đĩa" là mọi bài hát trong thư viện không gắn với một thẻ nghệ sĩ.
  return (Array.isArray(songGameData?.songs)?songGameData.songs:[]).filter(song=>
    song&&!song.sourceCardId&&(getSongAudioData(song)||song.audioBlob instanceof Blob)
  );
}
function renderMusicDiscLibrary(){
  const target=$("musicDiscLibraryList");if(!target)return;
  const discs=getUserCreatedMusicDiscs();
  if(!discs.length){target.innerHTML='<div class="music-search-empty">Chưa có đĩa nào do bạn tạo. Hãy thêm nhạc ở phía trên để tạo đĩa đầu tiên.</div>';return;}
  target.innerHTML=discs.map(song=>{
    const artwork=getMusicPlayerArtwork(song);
    return '<article class="music-disc-library-item"><span class="music-disc-library-art">'+(artwork?'<img src="'+escapeSongHtml(artwork)+'" alt="">':'<span>♫</span>')+'</span><span class="music-disc-library-copy"><strong>'+escapeSongHtml(song.title||"Không rõ tên đĩa")+'</strong><small>'+escapeSongHtml(song.artist||"Chưa rõ nghệ sĩ")+' <span class="music-source-tag">Đĩa</span></small></span><button type="button" class="music-disc-edit-btn" data-edit-music-disc="'+escapeSongHtml(song.id)+'" title="Sửa đĩa">Sửa</button><button type="button" class="music-disc-delete-btn" data-delete-music-disc="'+escapeSongHtml(song.id)+'" aria-label="Xóa '+escapeSongHtml(song.title||"đĩa nhạc")+'" title="Xóa đĩa">×</button></article>';
  }).join("");
}
async function deleteUserCreatedMusicDisc(id){
  const index=songGameData.songs.findIndex(item=>String(item.id)===String(id)&&!item.sourceCardId&&(getSongAudioData(item)||item.audioBlob instanceof Blob));
  if(index<0)return;
  const song=songGameData.songs[index];
  if(!confirm('Bạn có chắc muốn xóa đĩa "'+(song.title||"Không rõ tên")+'" khỏi thư viện không?'))return;
  const audio=$("musicPlayerAudio");
  if(audio&&String(musicPlayerCurrentId)===String(song.id)){
    audio.pause();audio.removeAttribute("src");audio.load();
    clearMusicPlayerObjectUrl();
    musicPlayerCurrentId=null;
    updateMusicPlayerState();
  }
  songGameData.songs.splice(index,1);
  if(!await saveSongGameData()){
    songGameData.songs.splice(index,0,song);
    return;
  }
  renderMusicDiscLibrary();
  renderMusicPlayerResults($("musicSearchInput")?.value||"");
  if(typeof renderSongGameLibrary==="function")renderSongGameLibrary();
  if(typeof updateStorageStats==="function")updateStorageStats();
  showToast('Đã xóa "'+(song.title||"đĩa nhạc")+'".');
}
let editingMusicDiscId=null;
function closeMusicDiscEditor(){
  const panel=$("musicDiscEditPanel");if(panel)panel.hidden=true;
  const form=$("musicDiscEditForm");form?.reset();
  editingMusicDiscId=null;
}
function openMusicDiscEditor(id){
  const song=songGameData.songs.find(item=>String(item.id)===String(id)&&!item.sourceCardId&&(getSongAudioData(item)||item.audioBlob instanceof Blob));
  if(!song)return;
  editingMusicDiscId=String(song.id);
  $("musicDiscEditTitle").value=song.title||"";
  $("musicDiscEditArtist").value=song.artist||"";
  $("musicDiscEditAudio").value="";
  $("musicDiscEditArtwork").value="";
  $("musicDiscEditFeedback").textContent="Audio và ảnh hiện tại sẽ được giữ nếu bạn không chọn tệp mới.";
  $("musicDiscEditPreviewTitle").textContent=song.title||"Tên audio";
  $("musicDiscEditPreviewArtist").textContent=song.artist||"Chưa rõ nghệ sĩ";
  const artwork=getMusicPlayerArtwork(song),preview=$("musicDiscEditArtworkPreview"),placeholder=$("musicDiscEditArtworkPlaceholder");
  if(artwork){preview.src=artwork;preview.hidden=false;placeholder.hidden=true;}
  else{preview.removeAttribute("src");preview.hidden=true;placeholder.hidden=false;}
  $("musicDiscEditPanel").hidden=false;
  $("musicDiscEditPanel").scrollIntoView({behavior:"smooth",block:"start"});
}
async function saveMusicDiscChanges(event){
  event.preventDefault();
  const song=songGameData.songs.find(item=>String(item.id)===String(editingMusicDiscId));
  if(!song)return closeMusicDiscEditor();
  const title=$("musicDiscEditTitle").value.trim(),artist=$("musicDiscEditArtist").value.trim();
  const audioFile=$("musicDiscEditAudio").files?.[0]||null,imageFile=$("musicDiscEditArtwork").files?.[0]||null;
  const feedback=$("musicDiscEditFeedback"),submit=$("musicDiscEditSave");
  if(!title){feedback.textContent="Tên audio không được để trống.";return;}
  if(audioFile&&!audioFile.type.startsWith("audio/")){feedback.textContent="Tệp thay thế phải là tệp audio hợp lệ.";return;}
  if(imageFile&&!imageFile.type.startsWith("image/")){feedback.textContent="Ảnh bìa thay thế phải là tệp hình ảnh.";return;}
  submit.disabled=true;feedback.textContent="Đang lưu thay đổi…";
  const previous={...song};
  try{
    let nextSha=song.sha256||"";
    if(audioFile){
      await ensureSongAudioHashes();
      nextSha=await calculateAudioSha256(audioFile);
      if(songGameData.songs.some(item=>String(item.id)!==String(song.id)&&item.sha256===nextSha)){
        feedback.textContent="Audio này đã tồn tại trong thư viện (trùng nội dung).";return;
      }
    }
    const artworkData=imageFile?await new Promise((resolve,reject)=>{
      const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||""));reader.onerror=()=>reject(new Error("Không đọc được ảnh bìa."));reader.readAsDataURL(imageFile);
    }):song.artworkData;
    song.title=title;song.artist=artist;
    if(audioFile){song.audioBlob=audioFile;song.audioData="";song.sourceFileName=audioFile.name;song.sourceFileSize=audioFile.size;song.sha256=nextSha;}
    if(imageFile)song.artworkData=artworkData;
    if(!await saveSongGameData()){
      Object.assign(song,previous);feedback.textContent="Không lưu được thay đổi. Hãy kiểm tra dung lượng trình duyệt.";return;
    }
    if(String(musicPlayerCurrentId)===String(song.id)){
      const audio=$("musicPlayerAudio");audio.pause();audio.removeAttribute("src");audio.load();clearMusicPlayerObjectUrl();musicPlayerCurrentId=null;updateMusicPlayerState();
    }
    renderMusicDiscLibrary();renderMusicPlayerResults($("musicSearchInput")?.value||"");
    if(typeof renderSongGameLibrary==="function")renderSongGameLibrary();
    feedback.textContent="Đã lưu thay đổi cho đĩa.";
    showToast("Đã cập nhật đĩa.");
    closeMusicDiscEditor();
  }catch(error){
    Object.assign(song,previous);
    feedback.textContent=error.message||"Không thể lưu thay đổi.";
  }finally{submit.disabled=false;}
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
    const sourceLabel=song.sourceCardId?"Thẻ":"Đĩa";
    return '<button type="button" class="music-result-item" data-music-song="'+escapeSongHtml(song.id)+'"><span class="music-result-art">'+(artwork?'<img src="'+escapeSongHtml(artwork)+'" alt="">':'<span>♫</span>')+'</span><span class="music-result-copy"><strong>'+escapeSongHtml(song.title)+'</strong><small>'+escapeSongHtml(song.artist||"Chưa rõ nghệ sĩ")+' <span class="music-source-tag">'+sourceLabel+'</span></small></span><span class="music-result-play">▶</span></button>';
  }).join("");
  updateMusicRouletteAvailability();
}
let musicRouletteTimer=null;
let musicRouletteFrameId=null;
let musicRouletteRunning=false;
let musicRouletteTarget=null;
const MUSIC_RANDOM_MODE_KEY="musicPlayerRandomMode";
const MUSIC_RANDOM_ARTISTS_KEY="musicPlayerRandomArtists";
let musicRandomMode=localStorage.getItem(MUSIC_RANDOM_MODE_KEY)==="selected"?"selected":"all";
let musicRandomArtists=[];
try{const parsed=JSON.parse(localStorage.getItem(MUSIC_RANDOM_ARTISTS_KEY)||"[]");if(Array.isArray(parsed))musicRandomArtists=parsed.map(String);}catch(error){}
function getMusicRandomArtists(){
  return [...new Set(getMusicPlayerSongs().map(song=>String(song.artist||"").trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"vi"));
}
function getMusicRandomEligibleSongs(){
  const songs=getMusicPlayerSongs();
  if(musicRandomMode!=="selected")return songs;
  const selected=new Set(musicRandomArtists);
  return songs.filter(song=>selected.has(String(song.artist||"").trim()));
}
function renderMusicRandomSettings(){
  const list=$("musicRandomArtistList"),note=$("musicRandomSettingsNote");
  if(!list)return;
  const artists=getMusicRandomArtists();
  list.innerHTML=artists.length?artists.map(artist=>'<label class="music-random-artist-option"><input type="checkbox" value="'+escapeSongHtml(artist)+'" '+(musicRandomArtists.includes(artist)?"checked":"")+'><span>'+escapeSongHtml(artist)+'</span></label>').join(""):'<p class="music-random-settings-empty">Chưa có nghệ sĩ được ghi tên trong thư viện nhạc.</p>';
  list.hidden=musicRandomMode!=="selected";
  document.querySelectorAll('input[name="musicRandomMode"]').forEach(input=>{input.checked=input.value===musicRandomMode;});
  if(note)note.textContent=musicRandomMode==="selected"?(musicRandomArtists.length?"Vòng quay chỉ chọn bài hát của nghệ sĩ đã tích chọn.":"Hãy tích chọn ít nhất một nghệ sĩ để bắt đầu."):"Vòng quay có thể chọn bài hát từ toàn bộ thư viện.";
}
function saveMusicRandomSettings(){
  localStorage.setItem(MUSIC_RANDOM_MODE_KEY,musicRandomMode);
  localStorage.setItem(MUSIC_RANDOM_ARTISTS_KEY,JSON.stringify(musicRandomArtists));
  renderMusicRandomSettings();
  updateMusicRouletteAvailability();
}
function updateMusicRouletteAvailability(){
  const button=$("musicRandomPlayBtn"),search=$("musicSearchInput");
  if(button){button.disabled=musicRouletteRunning||!getMusicRandomEligibleSongs().length;button.textContent=musicRouletteRunning?"✦ ĐANG QUAY DANH SÁCH…":"✦ QUAY DANH SÁCH";}
  if(search)search.disabled=musicRouletteRunning;
}
function finishMusicRoulette(song){
  if(musicRouletteTimer){clearTimeout(musicRouletteTimer);musicRouletteTimer=null;}
  if(musicRouletteFrameId!==null){cancelAnimationFrame(musicRouletteFrameId);musicRouletteFrameId=null;}
  const target=musicRouletteTarget;
  if(target){
    target.querySelectorAll('[data-roulette-clone="true"]').forEach(node=>node.remove());
    target.querySelectorAll(".music-result-item.is-roulette-active").forEach(node=>node.classList.remove("is-roulette-active"));
    if(song){
      const selected=Array.from(target.querySelectorAll("[data-music-song]")).find(node=>String(node.dataset.musicSong)===String(song.id));
      if(selected){selected.classList.add("is-roulette-active");const itemRect=selected.getBoundingClientRect(),targetRect=target.getBoundingClientRect();target.scrollTop+=itemRect.top-targetRect.top-(target.clientHeight-itemRect.height)/2;}
    }
  }
  musicRouletteTarget=null;musicRouletteRunning=false;
  updateMusicRouletteAvailability();
  if(song)playMusicLibrarySong(song.id);
}
function animateMusicRouletteScroll(target,destination,duration,done){
  const from=target.scrollTop,started=performance.now();
  const to=Math.max(0,Math.min(target.scrollHeight-target.clientHeight,destination));
  const frame=now=>{
    if(!musicRouletteRunning)return;
    const progress=Math.min(1,(now-started)/duration);
    const eased=1-Math.pow(1-progress,3);
    target.scrollTop=from+(to-from)*eased;
    if(progress<1)musicRouletteFrameId=requestAnimationFrame(frame);
    else{musicRouletteFrameId=null;done();}
  };
  musicRouletteFrameId=requestAnimationFrame(frame);
}
function startMusicRoulette(){
  if(musicRouletteRunning)return;
  const target=$("musicSearchResults"),button=$("musicRandomPlayBtn");
  const songs=getMusicPlayerSongs();
  const eligibleIds=new Set(getMusicRandomEligibleSongs().map(song=>String(song.id)));
  const items=Array.from(target.querySelectorAll("[data-music-song]")).filter(item=>eligibleIds.has(String(item.dataset.musicSong)));
  const visibleSongs=items.map(item=>songs.find(song=>String(song.id)===String(item.dataset.musicSong))).filter(Boolean);
  if(!visibleSongs.length){showToast("Không có bài hát phù hợp trong danh sách hiện tại.");return;}
  musicRouletteRunning=true;musicRouletteTarget=target;updateMusicRouletteAvailability();
  const totalSteps=32+Math.floor(Math.random()*9);
  const startIndex=Math.floor(Math.random()*visibleSongs.length);
  const copiesEachSide=Math.ceil(totalSteps/visibleSongs.length)+1;
  const before=document.createDocumentFragment(),after=document.createDocumentFragment();
  for(let copy=0;copy<copiesEachSide;copy++){
    items.forEach(item=>{const clone=item.cloneNode(true);clone.dataset.rouletteClone="true";clone.classList.remove("is-roulette-active");before.append(clone);});
    items.forEach(item=>{const clone=item.cloneNode(true);clone.dataset.rouletteClone="true";clone.classList.remove("is-roulette-active");after.append(clone);});
  }
  target.prepend(before);target.append(after);
  const visualItems=Array.from(target.querySelectorAll("[data-music-song]"));
  const middleStart=copiesEachSide*visibleSongs.length;
  const firstItem=visualItems[middleStart+startIndex];
  if(firstItem){const rect=firstItem.getBoundingClientRect(),viewport=target.getBoundingClientRect();target.scrollTop+=rect.top-viewport.top-(target.clientHeight-rect.height)/2;}
  let step=0;
  const tick=()=>{
    if(!musicRouletteRunning)return;
    const songIndex=(startIndex+step)%visibleSongs.length;
    const item=visualItems[middleStart+startIndex+step];
    if(!item){finishMusicRoulette(null);return;}
    target.querySelectorAll(".music-result-item.is-roulette-active").forEach(node=>node.classList.remove("is-roulette-active"));
    item.classList.add("is-roulette-active");
    const itemRect=item.getBoundingClientRect(),targetRect=target.getBoundingClientRect();
    const destination=target.scrollTop+itemRect.top-targetRect.top-(target.clientHeight-itemRect.height)/2;
    const progress=step/Math.max(1,totalSteps-1);
    const duration=48+Math.pow(progress,2.2)*205;
    step++;
    animateMusicRouletteScroll(target,destination,duration,()=>{
      if(step>=totalSteps){finishMusicRoulette(visibleSongs[songIndex]);return;}
      musicRouletteTimer=setTimeout(tick,5);
    });
  };
  if(button)button.blur();
  tick();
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
  const record=$("musicRecord");
  if(playing){
    record?.classList.add("is-spinning");
    record?.classList.remove("is-paused");
  }else if(audio&&musicPlayerCurrentId&&!audio.ended&&musicPlayerKeepRotationOnPause){
    record?.classList.add("is-spinning","is-paused");
  }else{
    record?.classList.remove("is-spinning","is-paused");
  }
  record?.classList.toggle("is-reversed",musicPlayerReverseRotation);
  record?.style.setProperty("--music-rotation-duration",(3.2/musicPlayerRotationSpeed)+"s");
  toggle.disabled=!musicPlayerCurrentId;
  toggle.textContent=playing?"Ⅱ":"▶";
  toggle.setAttribute("aria-label",playing?"Tạm dừng nhạc":"Phát nhạc");
  toggle.title=playing?"Tạm dừng nhạc":"Phát nhạc";
  const statusLabel=$("musicPlayerStatusLabel");
  if(statusLabel)statusLabel.textContent=playing?"ĐANG PHÁT":musicPlayerCurrentId?(audio.ended?"ĐÃ PHÁT XONG":"TẠM DỪNG"):"SẴN SÀNG";
  updateMusicPlayerProgress();
  updateMusicPlaybackControls();
}
async function playMusicLibrarySong(id,options={}){
  const song=getMusicPlayerSongs().find(item=>String(item.id)===String(id));if(!song)return;
  const audio=$("musicPlayerAudio");
  audio.pause();audio.removeAttribute("src");audio.load();clearMusicPlayerObjectUrl();
  $("musicRecord")?.classList.remove("is-spinning","is-paused");
  const data=getSongAudioData(song);
  if(data)audio.src=data;
  else if(song.audioBlob instanceof Blob){musicPlayerObjectUrl=URL.createObjectURL(song.audioBlob);audio.src=musicPlayerObjectUrl;}
  else{showToast("Không tìm thấy dữ liệu audio của bài hát này.");return;}
  const selectedId=String(song.id);
  if(Number.isInteger(options.historyIndex)){
    musicPlaybackHistoryIndex=Math.max(0,Math.min(options.historyIndex,musicPlaybackHistory.length-1));
  }else if(selectedId!==String(musicPlayerCurrentId)){
    if(musicPlaybackHistoryIndex<musicPlaybackHistory.length-1)musicPlaybackHistory.splice(musicPlaybackHistoryIndex+1);
    musicPlaybackHistory.push(selectedId);
    musicPlaybackHistoryIndex=musicPlaybackHistory.length-1;
  }
  musicPlayerCurrentId=selectedId;
  if(musicPlayerShuffleEnabled){
    const queuedIndex=musicShuffleQueue.indexOf(selectedId);
    if(queuedIndex>=0)musicShuffleQueue.splice(queuedIndex,1);
  }
  $("musicNowTitle").textContent=song.title||"Không rõ tên bài hát";
  $("musicNowArtist").textContent=song.artist||"Chưa rõ nghệ sĩ";
  setMusicPlayerArtwork(song);
  updateMusicPlayerState();
  try{await audio.play();}catch(error){updateMusicPlayerState();showToast("Trình duyệt chưa cho phép phát nhạc. Hãy nhấn nút Phát để thử lại.");}
}


function getMusicRepeatEligibleSongs(){
  const songs=getMusicPlayerSongs();
  if(musicRepeatScope!=="selected")return songs;
  const selected=new Set(musicRepeatArtists);
  return songs.filter(song=>selected.has(String(song.artist||"").trim()));
}
function renderMusicRepeatSettings(){
  const list=$("musicRepeatArtistList"),note=$("musicRepeatSettingsNote");
  if(!list)return;
  const artists=getMusicRandomArtists();
  list.innerHTML=artists.length?artists.map(artist=>'<label class="music-random-artist-option"><input type="checkbox" value="'+escapeSongHtml(artist)+'" '+(musicRepeatArtists.includes(artist)?"checked":"")+'><span>'+escapeSongHtml(artist)+'</span></label>').join(""):'<p class="music-random-settings-empty">Chưa có nghệ sĩ được ghi tên trong thư viện nhạc.</p>';
  list.hidden=musicRepeatScope!=="selected";
  document.querySelectorAll('input[name="musicRepeatScope"]').forEach(input=>{input.checked=input.value===musicRepeatScope;});
  if(note)note.textContent=musicRepeatScope==="selected"?(musicRepeatArtists.length?"Chỉ lặp các bài hát thuộc nghệ sĩ đã chọn.":"Hãy chọn ít nhất một nghệ sĩ để sử dụng chế độ lặp này."):"Khi bật lặp, trình phát sẽ lặp qua toàn bộ danh sách bài hát.";
}
function saveMusicRepeatSettings(){
  localStorage.setItem(MUSIC_REPEAT_SCOPE_KEY,musicRepeatScope);
  localStorage.setItem(MUSIC_REPEAT_ARTISTS_KEY,JSON.stringify(musicRepeatArtists));
  renderMusicRepeatSettings();
}

function updateMusicPlaybackControls(){
  const hasSong=!!musicPlayerCurrentId;
  const shuffle=$("musicShuffleBtn"),previous=$("musicPreviousBtn"),next=$("musicNextBtn"),repeat=$("musicRepeatBtn");
  if(shuffle){shuffle.classList.toggle("is-active",musicPlayerShuffleEnabled);shuffle.setAttribute("aria-pressed",String(musicPlayerShuffleEnabled));shuffle.title=musicPlayerShuffleEnabled?"Tắt phát ngẫu nhiên":"Bật phát ngẫu nhiên";}
  if(previous)previous.disabled=!hasSong||musicPlaybackHistoryIndex<=0;
  if(next)next.disabled=!hasSong||musicPlaybackHistoryIndex<0||musicPlaybackHistoryIndex>=musicPlaybackHistory.length-1;
  if(repeat){repeat.classList.toggle("is-active",musicPlayerRepeatMode!=="off");repeat.setAttribute("aria-pressed",String(musicPlayerRepeatMode!=="off"));repeat.textContent=musicPlayerRepeatMode==="one"?"↻¹":"↻";repeat.title=musicPlayerRepeatMode==="off"?"Bật lặp lại":"Chế độ lặp: "+(musicPlayerRepeatMode==="one"?"Một bài":"Toàn bộ danh sách");}
  const repeatSettingsBtn=$("musicRepeatSettingsBtn");
  if(repeatSettingsBtn){repeatSettingsBtn.classList.toggle("is-active",musicRepeatScope==="selected");repeatSettingsBtn.setAttribute("aria-label",musicRepeatScope==="selected"?"Cài đặt lặp lại theo nghệ sĩ đã chọn":"Cài đặt phạm vi lặp lại");repeatSettingsBtn.title=musicRepeatScope==="selected"?"Lặp theo nghệ sĩ đã chọn":"Cài đặt phạm vi lặp lại";}
}
function getMusicPlayerNextSong(direction=1,automatic=false){
  const songs=getMusicPlayerSongs();
  if(!songs.length)return null;
  const currentIndex=songs.findIndex(song=>String(song.id)===String(musicPlayerCurrentId));
  if(musicPlayerShuffleEnabled&&songs.length>1){
    const choices=songs.filter(song=>String(song.id)!==String(musicPlayerCurrentId));
    return choices[Math.floor(Math.random()*choices.length)]||songs[0];
  }
  let nextIndex=currentIndex<0?(direction>0?0:songs.length-1):currentIndex+direction;
  if(nextIndex<0||nextIndex>=songs.length){
    if(automatic&&musicPlayerRepeatMode!=="all")return null;
    nextIndex=(nextIndex+songs.length)%songs.length;
  }
  return songs[nextIndex]||null;
}
function playNextMusicSong(automatic=false){
  const song=getMusicPlayerNextSong(1,automatic);
  if(song)playMusicLibrarySong(song.id);
}
function playMusicHistoryEntry(index){
  if(index<0||index>=musicPlaybackHistory.length)return;
  const songId=musicPlaybackHistory[index];
  if(!getMusicPlayerSongs().some(song=>String(song.id)===String(songId))){
    musicPlaybackHistory.splice(index,1);
    musicPlaybackHistoryIndex=Math.min(musicPlaybackHistoryIndex,musicPlaybackHistory.length-1);
    updateMusicPlaybackControls();
    return;
  }
  playMusicLibrarySong(songId,{historyIndex:index});
}
function playPreviousMusicSong(){
  if(musicPlaybackHistoryIndex>0)playMusicHistoryEntry(musicPlaybackHistoryIndex-1);
}
function playForwardMusicSong(){
  if(musicPlaybackHistoryIndex>=0&&musicPlaybackHistoryIndex<musicPlaybackHistory.length-1)playMusicHistoryEntry(musicPlaybackHistoryIndex+1);
}
function getMusicShuffleEligibleSongs(){
  return musicPlayerRepeatMode==="all"?getMusicRepeatEligibleSongs():getMusicPlayerSongs();
}
function getMusicShuffleScopeKey(songs){
  return songs.map(song=>String(song.id)).sort().join("|");
}
function refillMusicShuffleQueue(songs,excludeCurrent=true){
  const scopeKey=getMusicShuffleScopeKey(songs);
  const currentId=String(musicPlayerCurrentId||"");
  const pool=songs.filter(song=>!excludeCurrent||songs.length<=1||String(song.id)!==currentId);
  for(let i=pool.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [pool[i],pool[j]]=[pool[j],pool[i]];
  }
  musicShuffleQueue=pool.map(song=>String(song.id));
  musicShuffleQueueScopeKey=scopeKey;
}
function getNextMusicShuffleSong(){
  const eligible=getMusicShuffleEligibleSongs();
  if(!eligible.length){musicShuffleQueue=[];musicShuffleQueueScopeKey="";return null;}
  const scopeKey=getMusicShuffleScopeKey(eligible);
  if(scopeKey!==musicShuffleQueueScopeKey){
    refillMusicShuffleQueue(eligible,true);
  }
  if(!musicShuffleQueue.length)refillMusicShuffleQueue(eligible,true);
  const nextId=musicShuffleQueue.shift();
  return eligible.find(song=>String(song.id)===nextId)||null;
}
function handleMusicTrackEnded(){
  if(musicPlayerRepeatMode==="one"&&musicPlayerCurrentId){
    const audio=$("musicPlayerAudio");audio.currentTime=0;audio.play().catch(()=>updateMusicPlayerState());return;
  }
  // Shuffle uses a no-repeat bag: every eligible song is played once per cycle.
  if(musicPlayerShuffleEnabled){
    const nextSong=getNextMusicShuffleSong();
    if(nextSong)playMusicLibrarySong(nextSong.id);
    else updateMusicPlayerState();
    return;
  }
  if(musicPlayerRepeatMode==="all"){
    const eligible=getMusicRepeatEligibleSongs();
    if(!eligible.length){updateMusicPlayerState();return;}
    const index=eligible.findIndex(song=>String(song.id)===String(musicPlayerCurrentId));
    const nextSong=eligible[index<0?0:(index+1)%eligible.length];
    if(nextSong)playMusicLibrarySong(nextSong.id);
    else updateMusicPlayerState();
    return;
  }
  updateMusicPlayerState();
}

function initMusicPlayer(){
  const audio=$("musicPlayerAudio");if(!audio)return;
  $("musicSearchInput").addEventListener("input",event=>renderMusicPlayerResults(event.target.value));
  $("musicSearchResults").addEventListener("click",event=>{
    const item=event.target.closest("[data-music-song]");if(item)playMusicLibrarySong(item.dataset.musicSong);
  });
  $("musicRandomPlayBtn")?.addEventListener("click",startMusicRoulette);
  const randomSettingsBtn=$("musicRandomSettingsBtn"),randomSettingsPanel=$("musicRandomSettingsPanel");
  randomSettingsBtn?.addEventListener("click",()=>{
    const opening=randomSettingsPanel.hidden;
    randomSettingsPanel.hidden=!opening;
    randomSettingsBtn.setAttribute("aria-expanded",String(opening));
    if(opening)renderMusicRandomSettings();
  });
  const repeatSettingsBtn=$("musicRepeatSettingsBtn"),repeatSettingsPanel=$("musicRepeatSettingsPanel");
  repeatSettingsBtn?.addEventListener("click",()=>{
    const opening=repeatSettingsPanel.hidden;
    repeatSettingsPanel.hidden=!opening;
    repeatSettingsBtn.setAttribute("aria-expanded",String(opening));
    if(opening)renderMusicRepeatSettings();
  });
  document.querySelectorAll('input[name="musicRepeatScope"]').forEach(input=>input.addEventListener("change",()=>{
    if(!input.checked)return;
    musicRepeatScope=input.value==="selected"?"selected":"all";
    saveMusicRepeatSettings();
  }));
  $("musicRepeatArtistList")?.addEventListener("change",event=>{
    const input=event.target.closest('input[type="checkbox"]');if(!input)return;
    if(input.checked){if(!musicRepeatArtists.includes(input.value))musicRepeatArtists.push(input.value);}
    else musicRepeatArtists=musicRepeatArtists.filter(name=>name!==input.value);
    saveMusicRepeatSettings();
  });
  renderMusicRepeatSettings();
  document.querySelectorAll('input[name="musicRandomMode"]').forEach(input=>input.addEventListener("change",()=>{
    if(!input.checked)return;
    musicRandomMode=input.value==="selected"?"selected":"all";
    saveMusicRandomSettings();
  }));
  $("musicRandomArtistList")?.addEventListener("change",event=>{
    const input=event.target.closest('input[type="checkbox"]');if(!input)return;
    if(input.checked){if(!musicRandomArtists.includes(input.value))musicRandomArtists.push(input.value);}
    else musicRandomArtists=musicRandomArtists.filter(name=>name!==input.value);
    saveMusicRandomSettings();
  });
  renderMusicRandomSettings();
  $("musicDiscLibraryList")?.addEventListener("click",event=>{
    const deleteButton=event.target.closest("[data-delete-music-disc]");
    if(deleteButton){deleteUserCreatedMusicDisc(deleteButton.dataset.deleteMusicDisc);return;}
    const editButton=event.target.closest("[data-edit-music-disc]");
    if(editButton)openMusicDiscEditor(editButton.dataset.editMusicDisc);
  });
  $("musicDiscEditForm")?.addEventListener("submit",saveMusicDiscChanges);
  $("musicDiscEditClose")?.addEventListener("click",closeMusicDiscEditor);
  $("musicDiscEditAudio")?.addEventListener("change",event=>{
    const file=event.target.files?.[0];if(file)$("musicDiscEditFeedback").textContent="Audio thay thế: "+file.name;
  });
  $("musicDiscEditArtwork")?.addEventListener("change",async event=>{
    const file=event.target.files?.[0];if(!file)return;
    if(!file.type.startsWith("image/")){event.target.value="";showToast("Hãy chọn tệp hình ảnh.");return;}
    try{
      const reader=new FileReader();reader.onload=()=>{$("musicDiscEditArtworkPreview").src=String(reader.result||"");$("musicDiscEditArtworkPreview").hidden=false;$("musicDiscEditArtworkPlaceholder").hidden=true;};reader.readAsDataURL(file);
    }catch(error){showToast("Không đọc được ảnh bìa.");}
  });
  $("musicDiscEditTitle")?.addEventListener("input",event=>{$("musicDiscEditPreviewTitle").textContent=event.target.value.trim()||"Tên audio";});
  $("musicDiscEditArtist")?.addEventListener("input",event=>{$("musicDiscEditPreviewArtist").textContent=event.target.value.trim()||"Chưa rõ nghệ sĩ";});
  const record=$("musicRecord"),adjustBtn=$("musicDiscAdjustBtn"),adjustPanel=$("musicDiscAdjustPanel"),speedInput=$("musicDiscSpeed"),speedValue=$("musicDiscSpeedValue"),keepRotationInput=$("musicDiscKeepRotation");
  if(keepRotationInput){
    keepRotationInput.checked=musicPlayerKeepRotationOnPause;
    keepRotationInput.addEventListener("change",()=>{
      musicPlayerKeepRotationOnPause=keepRotationInput.checked;
      localStorage.setItem("musicPlayerKeepRotationOnPause",String(musicPlayerKeepRotationOnPause));
      updateMusicPlayerState();
    });
  }
  const toggleRotationDirection=()=>{musicPlayerReverseRotation=!musicPlayerReverseRotation;record.classList.toggle("is-reversed",musicPlayerReverseRotation);record.setAttribute("aria-label",musicPlayerReverseRotation?"Đĩa nhạc đang xoay ngược chiều":"Đĩa nhạc đang xoay thuận chiều");};
  record?.addEventListener("click",toggleRotationDirection);
  record?.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();toggleRotationDirection();}});
  if(speedInput){speedInput.min="0.1";speedInput.max="3";speedInput.step="0.1";speedInput.value=String(musicPlayerRotationSpeed);}
  if(speedValue)speedValue.textContent=musicPlayerRotationSpeed.toFixed(1)+"×";
  record?.style.setProperty("--music-rotation-duration",(3.2/musicPlayerRotationSpeed)+"s");
  adjustBtn?.addEventListener("click",()=>{const opening=adjustPanel.hidden;adjustPanel.hidden=!opening;adjustBtn.setAttribute("aria-expanded",String(opening));});
  speedInput?.addEventListener("input",()=>{musicPlayerRotationSpeed=Math.min(3,Math.max(0.1,Number(speedInput.value)||1));speedValue.textContent=musicPlayerRotationSpeed.toFixed(1)+"×";localStorage.setItem(MUSIC_PLAYER_ROTATION_SPEED_KEY,String(musicPlayerRotationSpeed));record?.style.setProperty("--music-rotation-duration",(3.2/musicPlayerRotationSpeed)+"s");});
  $("musicToggleBtn").addEventListener("click",()=>{
    if(!audio.src)return;
    if(!audio.paused&&!audio.ended)audio.pause();
    else{if(audio.ended)audio.currentTime=0;audio.play().catch(()=>showToast("Không thể phát bài hát này."));}
  });
  $("musicShuffleBtn")?.addEventListener("click",()=>{
    musicPlayerShuffleEnabled=!musicPlayerShuffleEnabled;
    musicShuffleQueue=[];
    musicShuffleQueueScopeKey="";
    if(musicPlayerShuffleEnabled)refillMusicShuffleQueue(getMusicShuffleEligibleSongs(),true);
    localStorage.setItem("musicPlayerShuffleEnabled",String(musicPlayerShuffleEnabled));
    updateMusicPlaybackControls();
  });
  $("musicPreviousBtn")?.addEventListener("click",playPreviousMusicSong);
  $("musicNextBtn")?.addEventListener("click",playForwardMusicSong);
  $("musicRepeatBtn")?.addEventListener("click",()=>{
    musicPlayerRepeatMode=musicPlayerRepeatMode==="off"?"all":musicPlayerRepeatMode==="all"?"one":"off";
    localStorage.setItem("musicPlayerRepeatMode",musicPlayerRepeatMode);
    updateMusicPlaybackControls();
  });
  $("musicProgressBar").addEventListener("input",event=>{
    if(Number.isFinite(audio.duration)&&audio.duration>0)audio.currentTime=(Number(event.target.value)/1000)*audio.duration;
    updateMusicPlayerProgress();
  });
  ["play","playing","pause","ended","emptied","durationchange","loadedmetadata","seeking","seeked"].forEach(name=>audio.addEventListener(name,updateMusicPlayerState));
  audio.addEventListener("ended",handleMusicTrackEnded);
  audio.addEventListener("timeupdate",updateMusicPlayerProgress);
  updateMusicPlaybackControls();
  window.addEventListener("beforeunload",clearMusicPlayerObjectUrl);
  const addForm=$("musicAddForm");
  if(addForm){
    const artworkInput=$("musicAddArtwork"),preview=$("musicAddArtworkPreview"),placeholder=$("musicAddArtworkPlaceholder");
    const titleInput=$("musicAddTitle"),audioInput=$("musicAddAudio"),artistInput=$("musicAddArtist"),artistHint=$("musicAddArtistHint"),autoTitleInput=$("musicAddAutoTitle"),openButton=$("musicAddOpenBtn"),addPanel=$("musicAddPanel");
    const syncTitleFromAudio=()=>{
      const file=audioInput?.files?.[0];if(!file)return;
      const filename=String(file.name||"").replace(/\\.[^.]+$/,"").trim();
      const detectedArtist=detectMusicArtistFromFilename(file.name);
      if(autoTitleInput?.checked&&filename){titleInput.value=filename;refreshPreview();}
      if(detectedArtist){artistInput.value=detectedArtist;artistHint.textContent="Đã nhận diện nghệ sĩ: "+detectedArtist+" (bạn có thể chỉnh sửa).";}
      else artistHint.textContent="Chưa nhận diện được nghệ sĩ từ tên tệp. Bạn có thể nhập thủ công.";
    };
    audioInput?.addEventListener("change",syncTitleFromAudio);
    autoTitleInput?.addEventListener("change",syncTitleFromAudio);
    addForm.addEventListener("paste",event=>{
      const items=Array.from(event.clipboardData?.items||[]);
      const imageItem=items.find(item=>item.type&&item.type.startsWith("image/"));
      if(!imageItem)return;
      const file=imageItem.getAsFile();if(!file)return;
      event.preventDefault();
      try{
        const transfer=new DataTransfer();transfer.items.add(new File([file],"pasted-artwork.png",{type:file.type||"image/png"}));
        artworkInput.files=transfer.files;artworkInput.dispatchEvent(new Event("change",{bubbles:true}));
      }catch(error){showToast("Không thể nhận ảnh từ clipboard. Hãy thử chọn tệp ảnh.");}
    });
    openButton?.addEventListener("click",()=>{const opening=addPanel.hidden;addPanel.hidden=!opening;openButton.setAttribute("aria-expanded",String(opening));openButton.textContent=opening?"× Đóng":"＋ Thêm nhạc";if(opening)addPanel.scrollIntoView({behavior:"smooth",block:"nearest"});});
    const readImage=file=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||""));reader.onerror=()=>reject(new Error("Không đọc được ảnh bìa."));reader.readAsDataURL(file);});
    const refreshPreview=()=>{$("musicAddPreviewTitle").textContent=titleInput.value.trim()||"Tên audio";};
    titleInput.addEventListener("input",refreshPreview);
    artworkInput.addEventListener("change",async()=>{
      const file=artworkInput.files?.[0];if(!file)return;
      if(!file.type.startsWith("image/")){artworkInput.value="";showToast("Hãy chọn một tệp hình ảnh.");return;}
      try{preview.src=await readImage(file);preview.hidden=false;placeholder.hidden=true;}
      catch(error){showToast(error.message);}
    });
    addForm.addEventListener("submit",async event=>{
      event.preventDefault();
      const title=titleInput.value.trim(),audioFile=audioInput.files?.[0],imageFile=artworkInput.files?.[0],feedback=$("musicAddFeedback"),submit=$("musicAddSubmit");
      if(!title||!audioFile||!imageFile){feedback.textContent="Vui lòng nhập tên bài hát và chọn đủ file audio, ảnh bìa (hoặc dán ảnh từ clipboard).";return;}
      if(!audioFile.type.startsWith("audio/")||!imageFile.type.startsWith("image/")){feedback.textContent="Định dạng file không hợp lệ.";return;}
      submit.disabled=true;feedback.textContent="Đang kiểm tra và lưu bài hát…";
      try{
        await ensureSongAudioHashes();
        const sha256=await calculateAudioSha256(audioFile);
        if(songGameData.songs.some(song=>song.sha256===sha256)){feedback.textContent="Bài hát này đã có trong thư viện (trùng nội dung audio).";return;}
        const artworkData=await readImage(imageFile);
        const song={id:"custom-music-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8),title,artist:String(artistInput?.value||"").trim()||detectMusicArtistFromFilename(audioFile.name)||"",audioBlob:audioFile,audioData:"",artworkData,sourceCardId:"",sourceFileName:audioFile.name,sourceFileSize:audioFile.size,sha256,correctCount:0,lastAskedDate:""};
        songGameData.songs.push(song);
        if(!await saveSongGameData()){songGameData.songs.pop();feedback.textContent="Không lưu được bài hát. Hãy kiểm tra dung lượng trình duyệt.";return;}
        renderMusicPlayerResults($("musicSearchInput").value);
        renderMusicDiscLibrary();
        renderSongGameLibrary();
        feedback.textContent="Đã thêm “"+title+"” vào thư viện nhạc."+(song.artist?" Đã nhận diện nghệ sĩ: "+song.artist+".":"");
        addForm.reset();preview.removeAttribute("src");preview.hidden=true;placeholder.hidden=false;refreshPreview();addPanel.hidden=true;openButton?.setAttribute("aria-expanded","false");if(openButton)openButton.textContent="＋ Thêm nhạc";
      }catch(error){console.error("Không thể thêm nhạc:",error);feedback.textContent=error.message||"Không thể thêm bài hát.";}
      finally{submit.disabled=false;}
    });
  }
  renderMusicPlayerResults();
  renderMusicDiscLibrary();
  updateMusicRouletteAvailability();
}
document.addEventListener("DOMContentLoaded",initMusicPlayer);
