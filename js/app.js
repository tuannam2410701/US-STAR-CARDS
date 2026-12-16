/* app.js — Khung ứng dụng: thống kê đầu trang, thông báo, chuyển trang, nút điều hướng, đặt lại tiến độ

*/

function updateStats(){
  const visibleCards=getGenderFilteredCharacters();
  const total=visibleCards.reduce((sum,card)=>sum+(Number(state.owned[card.id])||0),0);
  const unique=visibleCards.filter(card=>(Number(state.owned[card.id])||0)>0).length;
  $("totalOwned").textContent=total;$("uniqueOwned").textContent=unique;$("totalCards").textContent=visibleCards.length;
  if($("page-leaderboard")?.classList.contains("active"))renderLeaderboard();
}
function showToast(message){const toast=$("toast");toast.textContent=message;toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("show"),2800);}
function applyUiPreferencesToPage(){
  uiPreferences=normalizeUiPreferences(uiPreferences);
  document.body.dataset.uiTheme=uiPreferences.theme;document.body.dataset.cardDensity=uiPreferences.density;
  if($("uiThemeSelect"))$("uiThemeSelect").value=uiPreferences.theme;
  if($("uiDensitySelect"))$("uiDensitySelect").value=uiPreferences.density;
  if($("uiAutoPlayAudio"))$("uiAutoPlayAudio").checked=uiPreferences.autoPlayAudio;
  if($("uiArtistGenderSelect"))$("uiArtistGenderSelect").value=uiPreferences.artistGender;
}
function saveUiPreferencesFromControls(){
  uiPreferences=normalizeUiPreferences({theme:$("uiThemeSelect")?.value,density:$("uiDensitySelect")?.value,autoPlayAudio:$("uiAutoPlayAudio")?.checked,artistGender:$("uiArtistGenderSelect")?.value});
  if(persistUiPreferences()){
    if(!uiPreferences.autoPlayAudio)stopCardAudio();
    applyUiPreferencesToPage();renderCollection();renderLeaderboard();renderRarityOdds();updateStats();$("uiPreferencesNote").textContent="Đã lưu tùy chỉnh trên thiết bị này.";showToast("Đã áp dụng tùy chỉnh.");
  }else{$("uiPreferencesNote").textContent="Không thể lưu tùy chỉnh. Hãy kiểm tra dung lượng trình duyệt.";showToast("Không lưu được tùy chỉnh giao diện.");}
}
applyUiPreferencesToPage();


function showAppPage(pageName){
  const allowed=["open","collection","leaderboard","manager","info"];
  const page=allowed.includes(pageName)?pageName:"open";
  document.querySelectorAll("[data-app-page]").forEach(section=>{
    const active=section.dataset.appPage===page;
    section.hidden=!active;
    section.classList.toggle("active",active);
  });
  document.querySelectorAll(".nav-tab[data-page]").forEach(button=>{
    const active=button.dataset.page===page;
    button.classList.toggle("active",active);
    if(active)button.setAttribute("aria-current","page");else button.removeAttribute("aria-current");
  });
  // Keep the overall app frame still; reset only the newly selected page's
  // own scroll area instead of moving the browser window.
  const activeSection=document.querySelector(`[data-app-page="${page}"]`);
  if(activeSection)activeSection.scrollTop=0;
  if(page==="leaderboard")renderLeaderboard();
}
document.querySelectorAll(".nav-tab[data-page]").forEach(button=>button.addEventListener("click",()=>showAppPage(button.dataset.page)));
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
$("saveUiPrefsBtn").addEventListener("click",saveUiPreferencesFromControls);
$("resetUiPrefsBtn").addEventListener("click",()=>{
  uiPreferences={theme:"classic",density:"comfortable",autoPlayAudio:true,artistGender:"all"};
  if(persistUiPreferences()){applyUiPreferencesToPage();renderCollection();renderLeaderboard();renderRarityOdds();updateStats();$("uiPreferencesNote").textContent="Đã khôi phục tùy chỉnh mặc định.";showToast("Đã đặt lại tùy chỉnh.");}
  else showToast("Không thể lưu tùy chỉnh giao diện.");
});
$("resetBtn").addEventListener("click",()=>{
  if(!Object.keys(state.owned).length&&!state.favorites.length&&!Object.keys(state.cardProgress||{}).length){showToast("Bạn chưa có tiến độ nào cần đặt lại.");return;}
  if(confirm("Xóa toàn bộ tiến độ sưu tầm và yêu thích? Danh sách thẻ/bộ sưu tập sẽ được giữ nguyên.")){
    state={owned:{},favorites:[],cardProgress:{}};saveState();renderCollection();updateStats();resetBatchExperience();lastBatchCards=[];$("characterCard").classList.add("hidden");$("cardBack").classList.remove("hidden");$("againBtn").hidden=true;$("revealHint").textContent="Tập trung năng lượng… ngôi sao đang chờ bạn.";$("luckLabel").textContent="Đang chờ";$("luckBar").style.width="15%";showToast("Đã đặt lại tiến độ sưu tầm.");
  }
});
