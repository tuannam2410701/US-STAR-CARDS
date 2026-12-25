/* app.js — Khung ứng dụng: thống kê đầu trang, thông báo, chuyển trang, nút điều hướng, đặt lại tiến độ

*/

function getCollectorLevel(uniqueOwned){
  const levels=[
    {name:"New Collector",min:0,next:50},
    {name:"Rising Collector",min:50,next:200},
    {name:"Star Hunter",min:200,next:600},
    {name:"Superstar Collector",min:600,next:1000},
    {name:"Legendary Collector",min:1000,next:null}
  ];
  const level=levels.slice().reverse().find(item=>uniqueOwned>=item.min)||levels[0];
  const progress=level.next===null?100:Math.min(100,Math.max(0,(uniqueOwned-level.min)/(level.next-level.min)*100));
  return {...level,progress};
}
function updateStats(){
  const visibleCards=getGenderFilteredCharacters();
  const total=visibleCards.reduce((sum,card)=>sum+(Number(state.owned[card.id])||0),0);
  const unique=visibleCards.filter(card=>(Number(state.owned[card.id])||0)>0).length;
  const masteredSongs=typeof getSongMasteredCount==="function"?getSongMasteredCount():0;
  const collector=getCollectorLevel(masteredSongs);
  $("totalOwned").textContent=total;$("uniqueOwned").textContent=unique;$("totalCards").textContent=visibleCards.length;
  const levelName=$("collectorLevelName"),levelProgress=$("collectorLevelProgress"),levelCount=$("collectorLevelCount"),levelTrack=$("collectorLevelTrack");
  if(levelName)levelName.textContent=collector.name;
  if(levelProgress)levelProgress.style.width=collector.progress.toFixed(2)+"%";
  if(levelCount)levelCount.textContent=collector.next===null?masteredSongs.toLocaleString("vi-VN")+" bài hát · Tối đa":masteredSongs.toLocaleString("vi-VN")+" / "+collector.next.toLocaleString("vi-VN")+" bài hát";
  if(levelTrack){levelTrack.setAttribute("aria-valuenow",String(Math.round(collector.progress)));levelTrack.setAttribute("aria-label",collector.name+": "+masteredSongs+" bài hát đã thành thạo");}
  if($("page-leaderboard")?.classList.contains("active"))renderLeaderboard();
}
function hideToast(){const toast=$("toast");if(!toast)return;toast.classList.remove("show","persistent");toast.replaceChildren();clearTimeout(toastTimer);}
function showToast(message){const toast=$("toast");if(!toast)return;toast.classList.remove("persistent");toast.textContent=message;toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("show"),2800);}
function showRestoreResult(message,success){const toast=$("toast");if(!toast)return;clearTimeout(toastTimer);toast.replaceChildren();const text=document.createElement("span");text.textContent=message;const dismiss=document.createElement("button");dismiss.type="button";dismiss.className="toast-dismiss";dismiss.textContent="Bỏ qua";dismiss.addEventListener("click",hideToast,{once:true});toast.append(text,dismiss);toast.classList.toggle("restore-success",!!success);toast.classList.toggle("restore-error",!success);toast.classList.add("show","persistent");}
function applyUiPreferencesToPage(){
  uiPreferences=normalizeUiPreferences(uiPreferences);
  document.body.dataset.uiTheme=uiPreferences.theme;
  if($("uiThemeSelect"))$("uiThemeSelect").value=uiPreferences.theme;
  if($("uiAutoPlayAudio"))$("uiAutoPlayAudio").checked=uiPreferences.autoPlayAudio;
  if($("uiAvoidDuplicates"))$("uiAvoidDuplicates").checked=uiPreferences.avoidDuplicates;
  if($("uiArtistGenderSelect"))$("uiArtistGenderSelect").value=uiPreferences.artistGender;
}
function saveUiPreferencesFromControls(){
  uiPreferences=normalizeUiPreferences({theme:$("uiThemeSelect")?.value,autoPlayAudio:$("uiAutoPlayAudio")?.checked,artistGender:$("uiArtistGenderSelect")?.value,avoidDuplicates:$("uiAvoidDuplicates")?.checked});
  if(persistUiPreferences()){
    if(!uiPreferences.autoPlayAudio)stopCardAudio();
    applyUiPreferencesToPage();
    renderCollection();renderLeaderboard();renderRarityOdds();updateStats();
    $("uiPreferencesNote").textContent="Đã lưu tùy chỉnh trên thiết bị này.";
    showToast("Đã áp dụng tùy chỉnh.");
  }else{
    $("uiPreferencesNote").textContent="Không thể lưu tùy chỉnh. Hãy kiểm tra dung lượng trình duyệt.";
    showToast("Không lưu được tùy chỉnh giao diện.");
  }
}

function formatStorageSize(bytes){
  const value=Math.max(0,Number(bytes)||0);
  return (value/1024**3).toLocaleString("vi-VN",{minimumFractionDigits:3,maximumFractionDigits:3})+" GB";
}
async function updateStorageUsage(){
  const usedText=$("storageUsageText"),quotaText=$("storageQuotaText"),freeText=$("storageFreeText"),usedBar=$("storageUsedSegment"),track=$("storageUsageTrack"),note=$("storageUsageNote"),button=$("refreshStorageBtn");
  if(!usedText||!quotaText||!freeText||!usedBar||!track)return;
  if(button)button.disabled=true;
  usedText.textContent="Đang kiểm tra…";quotaText.textContent="Đang kiểm tra…";freeText.textContent="Đang kiểm tra…";
  if(note)note.textContent="Đang lấy số liệu lưu trữ từ trình duyệt…";
  usedBar.style.width="0%";
  try{
    if(!navigator.storage?.estimate)throw new Error("Trình duyệt không hỗ trợ Storage Estimate API.");
    const estimate=await navigator.storage.estimate();
    if(!Number.isFinite(estimate.quota)||estimate.quota<=0)throw new Error("Không lấy được hạn mức lưu trữ.");
    const usage=Math.max(0,Number(estimate.usage)||0),quota=estimate.quota,free=Math.max(0,quota-usage),percent=Math.min(100,usage/quota*100);
    usedText.textContent=formatStorageSize(usage);
    quotaText.textContent=formatStorageSize(quota);
    freeText.textContent=formatStorageSize(free);
    usedBar.style.width=percent.toFixed(2)+"%";
    track.setAttribute("aria-label","Đã sử dụng "+formatStorageSize(usage)+" trên hạn mức trình duyệt "+formatStorageSize(quota)+", còn lại theo hạn mức "+formatStorageSize(free));
    if(note)note.textContent="Hạn mức và dung lượng đã dùng là số liệu ước tính do trình duyệt báo cáo cho website này, không phải dung lượng trống của toàn bộ thiết bị.";
  }catch(error){
    console.warn("Không thể đọc dung lượng lưu trữ:",error);
    usedText.textContent="Không khả dụng";
    quotaText.textContent="Không khả dụng";
    freeText.textContent="Không khả dụng";
    usedBar.style.width="0%";
    track.setAttribute("aria-label","Trình duyệt không cung cấp thông tin dung lượng lưu trữ");
    if(note)note.textContent="Trình duyệt này không cung cấp thông tin hạn mức lưu trữ cho website. Không có số liệu ước đoán thay thế.";
  }finally{if(button)button.disabled=false;}
}
applyUiPreferencesToPage();


function showAppPage(pageName){
  const allowed=["open","song-game","music-player","music-add","music-hub","super-memory","collection","leaderboard","manager","info"];
  const page=allowed.includes(pageName)?(pageName==="music-hub"?"song-game":pageName):"open";
  document.querySelectorAll("[data-app-page]").forEach(section=>{
    const active=section.dataset.appPage===page;
    section.hidden=!active;
    section.classList.toggle("active",active);
  });
  document.querySelectorAll(".nav-tab[data-page]").forEach(button=>{
    const active=button.dataset.page==="music-hub"?(page==="song-game"||page==="music-player"||page==="music-add"):button.dataset.page===page;
    button.classList.toggle("active",active);
    if(active)button.setAttribute("aria-current","page");else button.removeAttribute("aria-current");
  });
  // Keep the overall app frame still; reset only the newly selected page's
  // own scroll area instead of moving the browser window.
  const activeSection=document.querySelector(`[data-app-page="${page}"]`);
  if(activeSection)activeSection.scrollTop=0;
  document.querySelectorAll("[data-music-subpage]").forEach(button=>button.classList.toggle("active",button.dataset.musicSubpage===page));
  if(page==="leaderboard")renderLeaderboard();
  if(page==="info")updateStorageUsage();
}
document.querySelectorAll(".nav-tab[data-page]").forEach(button=>button.addEventListener("click",()=>showAppPage(button.dataset.page)));
document.querySelectorAll("[data-music-subpage]").forEach(button=>button.addEventListener("click",()=>showAppPage(button.dataset.musicSubpage)));
document.querySelector(".brand")?.addEventListener("click",event=>{event.preventDefault();showAppPage("open");});

$("openBtn").addEventListener("click",openCard);$("againBtn").addEventListener("click",openCard);
$("cardAudioToggle").addEventListener("click",toggleCardAudio);
$("emptyOpenBtn").addEventListener("click",()=>{showAppPage("open");openCard();});
const collectionSearchInput=$("collectionSearch");
let collectionSearchRenderTimer=0;
collectionSearchInput.addEventListener("input",()=>{
 window.clearTimeout(collectionSearchRenderTimer);
 collectionSearchRenderTimer=window.setTimeout(()=>window.requestAnimationFrame(()=>renderCollection()),100);
});
document.querySelectorAll("[data-collection-mode]").forEach(button=>button.addEventListener("click",()=>{
 collectionMode=button.dataset.collectionMode;renderCollection();
}));
$("refreshStorageBtn")?.addEventListener("click",updateStorageUsage);
$("saveUiPrefsBtn").addEventListener("click",saveUiPreferencesFromControls);
$("resetUiPrefsBtn").addEventListener("click",()=>{
  uiPreferences={theme:"classic",autoPlayAudio:true,artistGender:"all",avoidDuplicates:false};
  if(persistUiPreferences()){applyUiPreferencesToPage();renderCollection();renderLeaderboard();renderRarityOdds();updateStats();$("uiPreferencesNote").textContent="Đã khôi phục tùy chỉnh mặc định.";showToast("Đã đặt lại tùy chỉnh.");}
  else showToast("Không thể lưu tùy chỉnh giao diện.");
});
$("resetBtn").addEventListener("click",()=>{
  if(!Object.keys(state.owned).length&&!state.favorites.length&&!Object.keys(state.cardProgress||{}).length){showToast("Bạn chưa có tiến độ nào cần đặt lại.");return;}
  if(confirm("Xóa toàn bộ tiến độ sưu tầm và yêu thích? Danh sách thẻ/bộ sưu tập sẽ được giữ nguyên.")){
    state={owned:{},favorites:[],cardProgress:{}};saveState();renderCollection();updateStats();resetBatchExperience();lastBatchCards=[];$("characterCard").classList.add("hidden");$("cardBack").classList.remove("hidden");$("againBtn").hidden=true;$("revealHint").textContent="Tập trung năng lượng… ngôi sao đang chờ bạn.";$("luckLabel").textContent="Đang chờ";$("luckBar").style.width="15%";showToast("Đã đặt lại tiến độ sưu tầm.");
  }
});
