/* song-game.js — Trò chơi đoán tên bài hát, lưu tệp âm thanh và tiến độ trong IndexedDB. */
const SONG_GAME_DB_KEY="songGameData";
const SONG_MASTERY_TARGET=5;
let songGameData={songs:[],listenOnlySongs:[]};
let currentSongQuestionId=null;
let currentSongQuestionUrl=null;
let songAnswerRevealed=false;
let songQuestionCount=0;
function normalizeSongGameData(value){
  const raw=value&&typeof value==="object"?value:{};
  return {listenOnlySongs:Array.isArray(raw.listenOnlySongs)?raw.listenOnlySongs.filter(song=>song&&song.id&&song.title&&(song.audioBlob instanceof Blob||typeof song.audioData==="string"&&song.audioData.startsWith("data:audio/"))).map(song=>({id:String(song.id),title:String(song.title).slice(0,160),audioBlob:song.audioBlob||null,audioData:typeof song.audioData==="string"?song.audioData:"",sourceFileName:String(song.sourceFileName||""),sourceFileSize:Number(song.sourceFileSize)||0,sha256:String(song.sha256||"")})):[],songs:Array.isArray(raw.songs)?raw.songs.filter(song=>song&&song.id&&song.title&&(song.sourceCardId||song.audioBlob instanceof Blob||typeof song.audioData==="string"&&song.audioData.startsWith("data:audio/"))).map(song=>({
    id:String(song.id),title:String(song.title).slice(0,160),artist:String(song.artist||"").slice(0,100),
    audioBlob:song.audioBlob||null,audioData:typeof song.audioData==="string"?song.audioData:"",sourceCardId:String(song.sourceCardId||""),sourceFileName:String(song.sourceFileName||""),sourceFileSize:Number(song.sourceFileSize)||0,sha256:String(song.sha256||""),correctCount:Math.max(0,Math.min(SONG_MASTERY_TARGET,Number(song.correctCount)||0)),lastAskedDate:/^\d{4}-\d{2}-\d{2}$/.test(String(song.lastAskedDate||""))?String(song.lastAskedDate):""
  })) : []};
}
async function calculateAudioSha256(blob){
  if(!blob||typeof blob.arrayBuffer!=="function")throw new Error("Không đọc được dữ liệu audio để kiểm tra SHA-256.");
  if(!globalThis.crypto?.subtle)throw new Error("Trình duyệt không hỗ trợ SHA-256. Hãy mở trò chơi bằng kết nối HTTPS trên trình duyệt hiện đại.");
  const digest=await globalThis.crypto.subtle.digest("SHA-256",await blob.arrayBuffer());
  return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,"0")).join("");
}
function getSongCardSource(song){
  if(!song?.sourceCardId)return null;
  return (Array.isArray(characters)?characters:[]).find(card=>String(card?.id)===String(song.sourceCardId)&&typeof card.audioData==="string"&&/^data:audio\//i.test(card.audioData))||null;
}
function getSongAudioData(song){
  if(song?.sourceCardId){const card=getSongCardSource(song);return card?String(card.audioData):"";}
  return typeof song?.audioData==="string"?song.audioData:"";
}
async function getSongAudioBlob(song){
  if(song.audioBlob instanceof Blob)return song.audioBlob;
  const linkedData=getSongAudioData(song);
  if(linkedData.startsWith("data:audio/")){const response=await fetch(linkedData);if(!response.ok)throw new Error("Không đọc được audio gốc của thẻ.");return await response.blob();}
  if(typeof song.audioData==="string"&&song.audioData.startsWith("data:audio/")){
    const response=await fetch(song.audioData);
    if(!response.ok)throw new Error("Không đọc được audio trong thư viện.");
    return await response.blob();
  }
  throw new Error("Không tìm thấy dữ liệu audio hợp lệ.");
}
async function ensureSongAudioHashes(){
  let changed=false;
  for(const song of songGameData.songs){
    if(song.sha256)continue;
    try{song.sha256=await calculateAudioSha256(await getSongAudioBlob(song));changed=true;}
    catch(error){console.warn("Không thể tạo SHA-256 cho bài hát:",song.title,error);}
  }
  if(changed)await saveSongGameData();
}
async function saveSongGameData(){
  try{await dbPut(SONG_GAME_DB_KEY,songGameData);return true;}
  catch(error){console.error("Không thể lưu thư viện bài hát:",error);showToast("Không lưu được bài hát. Hãy kiểm tra dung lượng trình duyệt.");return false;}
}
function getSongMasteredCount(){return songGameData.songs.filter(song=>song.correctCount>=SONG_MASTERY_TARGET).length;}
function renderSongGameLibrary(){
  const list=$("songLibraryList");if(!list)return;
  const songs=songGameData.songs;
  $("songTotalCount").textContent=songs.length;
  $("songMasteredCount").textContent=getSongMasteredCount();
  $("songRemainingCount").textContent=songs.length-getSongMasteredCount();
  $("songLibraryCount").textContent=songs.length;
  if(!songs.length){list.innerHTML='<div class="song-library-empty">Chưa có bài hát nào. Hãy thêm tệp âm thanh đầu tiên.</div>';return;}
  list.innerHTML=songs.map(song=>{
    const mastered=song.correctCount>=SONG_MASTERY_TARGET;
    return '<article class="song-library-item" data-song-id="'+escapeSongHtml(song.id)+'"><div class="song-library-item-main"><span class="song-library-note">♫</span><div class="song-library-meta"><strong>'+escapeSongHtml(song.title)+'</strong><small>'+escapeSongHtml(song.artist||"Chưa có nghệ sĩ")+'</small><div class="song-progress-track"><span style="width:'+(song.correctCount/SONG_MASTERY_TARGET*100)+'%"></span></div><small>'+(mastered?'✦ Đã thành thạo':song.correctCount+'/'+SONG_MASTERY_TARGET+' lần đúng')+'</small></div></div><button type="button" class="song-delete-btn" data-delete-song="'+escapeSongHtml(song.id)+'" aria-label="Xóa bài hát">×</button></article>';
  }).join("");
}
function escapeSongHtml(value){
  return String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function clearSongQuestionAudio(){
  const audio=$("songQuizAudio");if(audio){audio.pause();audio.removeAttribute("src");audio.load();}
  if(currentSongQuestionUrl){URL.revokeObjectURL(currentSongQuestionUrl);currentSongQuestionUrl=null;}
}
function getSongAudioSizeBytes(song){
  if(!song)return 0;
  if(song.audioBlob instanceof Blob)return song.audioBlob.size;
  if(Number(song.sourceFileSize)>0)return Number(song.sourceFileSize);
  const data=getSongAudioData(song);
  if(!data.startsWith("data:audio/"))return 0;
  const comma=data.indexOf(",");
  if(comma<0)return 0;
  const header=data.slice(0,comma),payload=data.slice(comma+1);
  if(/;base64/i.test(header)){
    const clean=payload.replace(/\s/g,"");
    const padding=clean.endsWith("==")?2:clean.endsWith("=")?1:0;
    return Math.max(0,Math.floor(clean.length*3/4)-padding);
  }
  try{return new TextEncoder().encode(decodeURIComponent(payload)).length;}
  catch{return 0;}
}
function formatSongBytes(bytes){
  const value=Math.max(0,Number(bytes)||0);
  if(value<1024)return Math.round(value)+" B";
  if(value<1024*1024)return (value/1024).toFixed(1)+" KB";
  if(value<1024*1024*1024)return (value/(1024*1024)).toFixed(2)+" MB";
  return (value/(1024*1024*1024)).toFixed(2)+" GB";
}
function updateSongStorageStats(song=null){
  const current=$("songCurrentSize"),total=$("songLibrarySize");
  if(current)current.textContent=song?formatSongBytes(getSongAudioSizeBytes(song)):"—";
  if(total)total.textContent=formatSongBytes(songGameData.songs.filter(item=>!item.sourceCardId).reduce((sum,item)=>sum+getSongAudioSizeBytes(item),0));
}
function setSongQuizMessage(message){$("songQuizHint").textContent=message;}
function getSongGameLocalDateKey(date=new Date()){
  const year=date.getFullYear(),month=String(date.getMonth()+1).padStart(2,"0"),day=String(date.getDate()).padStart(2,"0");
  return year+"-"+month+"-"+day;
}
async function chooseSongQuestion(){
  const unfinished=songGameData.songs.filter(song=>song.correctCount<SONG_MASTERY_TARGET);
  const today=getSongGameLocalDateKey();
  const candidates=unfinished.filter(song=>song.lastAskedDate!==today);
  if(!candidates.length){
    clearSongQuestionAudio();currentSongQuestionId=null;updateSongStorageStats(null);
    $("songAnswerArea").hidden=true;$("songRevealPanel").hidden=true;$("songStartBtn").hidden=false;$("songNextBtn").hidden=true;
    $("songStartBtn").disabled=false;
    $("songStartBtn").textContent=unfinished.length?"✦ Hôm nay đã hết câu hỏi":"✦ Đã thành thạo tất cả";
    $("songQuestionNumber").textContent=unfinished.length?"HẸN NGÀY MAI":"HOÀN THÀNH";
    setSongQuizMessage(unfinished.length?"Bạn đã làm hết các câu hỏi có thể chơi hôm nay. Hãy quay lại vào ngày mai để tiếp tục.":"Tuyệt vời! Bạn đã thành thạo tất cả bài hát trong thư viện.");
    return;
  }
  const song=candidates[Math.floor(Math.random()*candidates.length)];
  clearSongQuestionAudio();currentSongQuestionId=song.id;songAnswerRevealed=false;songQuestionCount++;
  const audio=$("songQuizAudio");currentSongQuestionUrl=song.audioBlob?URL.createObjectURL(song.audioBlob):null;audio.src=getSongAudioData(song)||currentSongQuestionUrl||"";audio.load();updateSongStorageStats(song);
  $("songQuestionNumber").textContent="LƯỢT "+songQuestionCount;
  $("songAnswerArea").hidden=false;$("songRevealPanel").hidden=true;$("songNextBtn").hidden=true;$("songStartBtn").hidden=true;
  $("songGuessInput").value="";$("songCheckBtn").disabled=false;
  $("songCorrectBtn").disabled=false;$("songWrongBtn").disabled=false;
  $("songFeedback").textContent="";
  setSongQuizMessage("Nghe đoạn nhạc và nhập tên bài hát bạn nhận ra.");
  $("songGuessInput").focus();
}
function revealSongAnswer(){
  if(!currentSongQuestionId||songAnswerRevealed)return;
  const guess=$("songGuessInput").value.trim();if(!guess){$("songGuessInput").focus();showToast("Hãy nhập câu trả lời trước khi kiểm tra.");return;}
  const song=songGameData.songs.find(item=>item.id===currentSongQuestionId);if(!song)return;
  songAnswerRevealed=true;$("songCorrectAnswer").textContent=song.title+ (song.artist?" — "+song.artist:"");$("songPlayerAnswer").textContent=guess;
  $("songRevealPanel").hidden=false;$("songCheckBtn").disabled=true;
  $("songSelfCheckHint").textContent="Hãy tự xác nhận: câu trả lời của bạn có đúng không?";
}
async function confirmSongAnswer(isCorrect){
  if(!songAnswerRevealed)return;
  const song=songGameData.songs.find(item=>item.id===currentSongQuestionId);if(!song)return;
  songAnswerRevealed=false;
  $("songCorrectBtn").disabled=true;$("songWrongBtn").disabled=true;
  // Count the daily attempt only after the player confirms their result.
  song.lastAskedDate=getSongGameLocalDateKey();
  if(isCorrect){
    song.correctCount=Math.min(SONG_MASTERY_TARGET,song.correctCount+1);
    const mastered=song.correctCount>=SONG_MASTERY_TARGET;
    $("songFeedback").textContent=mastered?"✦ Thành thạo! Bạn đã nhận diện đúng bài hát này 5/5 lần.":"Chính xác! Tiến độ bài hát: "+song.correctCount+"/"+SONG_MASTERY_TARGET+" lần đúng.";
    $("songSelfCheckHint").textContent=mastered?"Bài hát đã được đánh dấu Đã thành thạo.":"Đã ghi nhận xác nhận Đúng.";
  }else{
    $("songFeedback").textContent="Đã ghi nhận câu trả lời Sai. Tiến độ thành thạo không thay đổi.";
    $("songSelfCheckHint").textContent="Đã ghi nhận xác nhận Sai.";
  }
  await saveSongGameData();renderSongGameLibrary();if(typeof updateStats==="function")updateStats();
  // Keep both self-check buttons disabled after one confirmation.
  // chooseSongQuestion() re-enables them for the next question.
  $("songNextBtn").hidden=false;$("songNextBtn").textContent="Bài tiếp theo →";
}
function setSongImportMode(mode){
  const includeFiles=mode==="cards-and-files";
  $("songModeCardsBtn")?.classList.toggle("active",!includeFiles);
  $("songModeAllBtn")?.classList.toggle("active",includeFiles);
  $("songModeCardsBtn")?.setAttribute("aria-pressed",String(!includeFiles));
  $("songModeAllBtn")?.setAttribute("aria-pressed",String(includeFiles));
  const filePanel=$("songExternalFilesPanel");if(filePanel)filePanel.hidden=!includeFiles;
}
async function importSongFiles(fileList){
  const files=Array.from(fileList||[]).filter(file=>file&&file.type.startsWith("audio/"));
  if(!files.length){showToast("Hãy chọn tệp âm thanh hợp lệ.");return;}
  try{
    await ensureSongAudioHashes();
    let added=0,skipped=0;
    for(const file of files){
      const sha256=await calculateAudioSha256(file);
      if(songGameData.songs.some(song=>song.sha256===sha256)){skipped++;continue;}
      const title=file.name.replace(/\.[^.]+$/,"").replace(/[_-]+/g," ").trim()||"Bài hát mới";
      songGameData.songs.push({
        id:"file-audio-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,9),
        title,artist:"Từ tệp âm thanh",audioBlob:file,audioData:"",
        sourceCardId:"",sourceFileName:file.name,sourceFileSize:file.size,sha256,correctCount:0
      });
      added++;
    }
    if(added&&await saveSongGameData()){
      renderSongGameLibrary();updateSongStorageStats(currentSongQuestionId?songGameData.songs.find(item=>item.id===currentSongQuestionId):null);
      $("songStartBtn").disabled=false;$("songStartBtn").textContent="✦ Bắt đầu chơi";
      showToast("Đã thêm "+added+" file nhạc"+(skipped?", bỏ qua "+skipped+" file có nội dung trùng":"")+".");
      if(!currentSongQuestionId)chooseSongQuestion();
    }else if(!added)showToast("Các file bạn chọn đều đã có nội dung trong thư viện.");
  }catch(error){
    console.error("Không thể kiểm tra SHA-256 cho audio:",error);
    showToast(error.message||"Không thể kiểm tra trùng lặp audio bằng SHA-256.");
  }
  $("songExternalFilesInput").value="";
}
function songTitleFromCardAudio(card){
  const raw=String(card.audioName||"").split(/[\\/]/).pop().trim();
  const title=raw.replace(/\\.(mp3|wav|m4a|ogg|aac|flac|webm)$/i,"").replace(/[_-]+/g," ").trim();
  return title&&title.toLowerCase()!=="audio"?title:(String(card.name||"Bài hát")+" (audio)");
}
async function syncSongCards(){
  await syncCardAudiosToSongLibrary();
}
async function deleteSongFromLibrary(id){
  const song=songGameData.songs.find(item=>item.id===id);if(!song)return;
  if(!confirm('Xóa bài hát "'+song.title.replace(/"/g,'\"')+'" và tiến độ thành thạo của bài này?'))return;
  if(currentSongQuestionId===id){clearSongQuestionAudio();currentSongQuestionId=null;$("songAnswerArea").hidden=true;$("songRevealPanel").hidden=true;$("songNextBtn").hidden=true;$("songStartBtn").hidden=false;}
  const previous=songGameData.songs;songGameData.songs=previous.filter(item=>item.id!==id);
  if(await saveSongGameData()){renderSongGameLibrary();updateSongStorageStats(currentSongQuestionId?songGameData.songs.find(item=>item.id===currentSongQuestionId):null);if(!currentSongQuestionId){$("songStartBtn").disabled=false;$("songStartBtn").textContent="✦ Bắt đầu chơi";setSongQuizMessage("Bài hát đã được xóa khỏi thư viện.");}}
  else songGameData.songs=previous;
}

async function syncCardAudiosToSongLibrary(){
  const cards=Array.isArray(characters)?characters:[];
  const linked=cards.filter(card=>card&&card.id&&typeof card.audioData==="string"&&/^data:audio\//i.test(card.audioData));
  const byCardId=new Map(songGameData.songs.filter(song=>song.sourceCardId).map(song=>[String(song.sourceCardId),song]));
  const validIds=new Set(linked.map(card=>String(card.id)));
  // Remove stale card references, but preserve imported standalone audio files.
  songGameData.songs=songGameData.songs.filter(song=>!song.sourceCardId||validIds.has(String(song.sourceCardId)));
  for(const card of linked){
    const id=String(card.id),filename=String(card.audioName||"").replace(/\.[^.]+$/,"").trim();
    const title=filename||String(card.name||"Bài hát");
    const existing=byCardId.get(id);
    if(existing){
      existing.sourceCardId=id;existing.audioBlob=null;existing.audioData="";
      existing.title=title;existing.artist=String(card.name||"");
    }else{
      songGameData.songs.push({id:"card-audio-"+id,sourceCardId:id,title,artist:String(card.name||""),audioBlob:null,audioData:"",sourceFileName:"",sourceFileSize:0,sha256:"",correctCount:0,lastAskedDate:""});
    }
  }
  await ensureSongAudioHashes();
  await saveSongGameData();
}

let songListenOnlyCurrentUrl=null;
function clearSongListenOnlyPlayer(){
  const player=$("songListenOnlyPlayer");
  if(player){player.pause();player.removeAttribute("src");player.load();}
  if(songListenOnlyCurrentUrl){URL.revokeObjectURL(songListenOnlyCurrentUrl);songListenOnlyCurrentUrl=null;}
}
function renderSongListenOnlyLibrary(){
  const list=$("songListenOnlyList");if(!list)return;
  const songs=songGameData.listenOnlySongs||[];
  $("songListenOnlyCount").textContent=songs.length;
  if(!songs.length){list.innerHTML='<div class="song-library-empty">Chưa có bài hát nào trong danh sách nghe riêng.</div>';return;}
  list.innerHTML=songs.map(song=>'<article class="song-library-item"><div class="song-library-item-main"><span class="song-library-note">♫</span><div class="song-library-meta"><strong>'+escapeSongHtml(song.title)+'</strong><small>'+escapeSongHtml(song.sourceFileName||"Tệp âm thanh")+'</small></div></div><div class="song-listen-only-actions"><button type="button" class="song-listen-play-btn" data-play-listen-song="'+escapeSongHtml(song.id)+'" aria-label="Phát '+escapeSongHtml(song.title)+'">▶</button><button type="button" class="song-delete-btn" data-delete-listen-song="'+escapeSongHtml(song.id)+'" aria-label="Xóa bài hát">×</button></div></article>').join("");
}
async function importListenOnlyFiles(fileList){
  const files=Array.from(fileList||[]).filter(file=>file&&file.type.startsWith("audio/"));
  if(!files.length){showToast("Hãy chọn tệp âm thanh hợp lệ.");return;}
  try{
    let added=0,skipped=0;
    for(const file of files){
      const sha256=await calculateAudioSha256(file);
      if((songGameData.listenOnlySongs||[]).some(song=>song.sha256===sha256)){skipped++;continue;}
      const title=file.name.replace(/\.[^.]+$/,"").replace(/[_-]+/g," ").trim()||"Bài hát mới";
      songGameData.listenOnlySongs.push({id:"listen-only-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,9),title,audioBlob:file,audioData:"",sourceFileName:file.name,sourceFileSize:file.size,sha256});
      added++;
    }
    if(added&&await saveSongGameData()){renderSongListenOnlyLibrary();showToast("Đã thêm "+added+" bài hát vào danh sách nghe riêng"+(skipped?", bỏ qua "+skipped+" tệp trùng nội dung":"")+".");}
    else if(!added)showToast("Các tệp bạn chọn đều đã có trong danh sách nghe riêng.");
  }catch(error){console.error("Không thể thêm nhạc nghe riêng:",error);showToast(error.message||"Không thể thêm tệp âm thanh.");}
  $("songListenOnlyFiles").value="";
}
function playListenOnlySong(id){
  const song=(songGameData.listenOnlySongs||[]).find(item=>item.id===id);if(!song)return;
  clearSongListenOnlyPlayer();
  const player=$("songListenOnlyPlayer");
  if(song.audioBlob instanceof Blob)songListenOnlyCurrentUrl=URL.createObjectURL(song.audioBlob);
  player.src=song.audioData||songListenOnlyCurrentUrl||"";player.load();
  player.play().catch(()=>{});
  $("songListenOnlyNow").textContent="Đang nghe: "+song.title;
}
async function deleteListenOnlySong(id){
  const song=(songGameData.listenOnlySongs||[]).find(item=>item.id===id);if(!song)return;
  if(!confirm('Xóa "'+song.title.replace(/"/g,'\\"')+'" khỏi danh sách nghe riêng?'))return;
  const wasPlaying=$("songListenOnlyNow").textContent==="Đang nghe: "+song.title;
  songGameData.listenOnlySongs=songGameData.listenOnlySongs.filter(item=>item.id!==id);
  if(wasPlaying){clearSongListenOnlyPlayer();$("songListenOnlyNow").textContent="Chọn một bài hát trong danh sách để nghe.";}
  if(await saveSongGameData())renderSongListenOnlyLibrary();
}
function initSongListenOnlyMobile(){
  if(!window.matchMedia("(max-width: 760px) and (hover: none) and (pointer: coarse)").matches)return;
  renderSongListenOnlyLibrary();
  $("songListenOnlyChooseBtn")?.addEventListener("click",()=>$("songListenOnlyFiles")?.click());
  $("songListenOnlyFiles")?.addEventListener("change",event=>importListenOnlyFiles(event.target.files));
  $("songListenOnlyList")?.addEventListener("click",event=>{
    const play=event.target.closest("[data-play-listen-song]");if(play){playListenOnlySong(play.dataset.playListenSong);return;}
    const remove=event.target.closest("[data-delete-listen-song]");if(remove)deleteListenOnlySong(remove.dataset.deleteListenSong);
  });
}

async function initSongGame(){
  try{songGameData=normalizeSongGameData(await dbGet(SONG_GAME_DB_KEY));}
  catch(error){console.warn("Không đọc được dữ liệu game âm nhạc:",error);songGameData={songs:[],listenOnlySongs:[]};}
  await syncCardAudiosToSongLibrary();
  renderSongGameLibrary();updateSongStorageStats(null);
  initSongListenOnlyMobile();
  if(typeof updateStats==="function")updateStats();
  $("songModeCardsBtn")?.addEventListener("click",()=>setSongImportMode("cards"));
  $("songModeAllBtn")?.addEventListener("click",()=>setSongImportMode("cards-and-files"));
  $("songExternalFilesInput")?.addEventListener("change",event=>importSongFiles(event.target.files));
  $("songChooseFilesBtn")?.addEventListener("click",()=>$("songExternalFilesInput")?.click());
  setSongImportMode("cards");
  $("songStartBtn")?.addEventListener("click",chooseSongQuestion);
  $("songNextBtn")?.addEventListener("click",chooseSongQuestion);
  $("songCheckBtn")?.addEventListener("click",revealSongAnswer);
  $("songGuessInput")?.addEventListener("keydown",event=>{if(event.key==="Enter")revealSongAnswer();});
  $("songCorrectBtn")?.addEventListener("click",()=>confirmSongAnswer(true));
  $("songWrongBtn")?.addEventListener("click",()=>confirmSongAnswer(false));
  $("songLibraryList")?.addEventListener("click",event=>{const button=event.target.closest("[data-delete-song]");if(button)deleteSongFromLibrary(button.dataset.deleteSong);});
  if(songGameData.songs.length){$("songStartBtn").disabled=false;$("songStartBtn").textContent="✦ Bắt đầu chơi";setSongQuizMessage("Có "+songGameData.songs.length+" bài hát trong thư viện. Nhấn bắt đầu để chơi.");}
}
