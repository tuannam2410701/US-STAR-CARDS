/* manager.js — Quản lý thẻ: form thêm/sửa, gợi ý tên, ảnh, xóa, sao lưu/khôi phục JSON

*/

function buildPreview(photo,label){
  const preview=$("photoPreview");preview.innerHTML="";
  if(!photo){const span=document.createElement("span");span.textContent="Ảnh xem trước";preview.appendChild(span);return;}
  const img=document.createElement("img");img.src=photo;img.alt=label||"Ảnh xem trước";img.onerror=()=>{preview.innerHTML="";const span=document.createElement("span");span.textContent="Không tải được ảnh xem trước";preview.appendChild(span);};preview.appendChild(img);
}
function clearCharacterForm(){
  activePhotoYearArtistKey="";
  $("characterForm").reset();$("characterId").value="";$("photoYearAuto").checked=readPhotoYearAutoPreference();$("photoYearAutoRow").hidden=true;$("fieldPhotoYear").readOnly=$("photoYearAuto").checked;$("fieldPhotoYear").value="";$("fieldStyle").value="";$("fieldRarity").value="R";editingId=null;pendingPhotoData=null;cachedEditPhoto=null;pendingAudioData=null;audioRemoved=false;
  for(const fieldId of ["fieldName","fieldMovie","fieldRole"]){
    const config=AUTOCOMPLETE_CONFIG[fieldId];if(config){closeAutocomplete(fieldId);const note=$(config.noteId);note.textContent="";note.classList.remove("has-match");}
  }
  $("formTitle").textContent="Thêm thẻ mới";$("saveCharacterBtn").textContent="Lưu thẻ";$("imageRequiredLabel").textContent="(bắt buộc khi thêm)";$("photoStatus").textContent="Ảnh đại diện thuộc về thẻ này.";buildPreview(null);$("fieldAudio").value="";$("fieldAudioArtist").value="";$("fieldAudioArtistHint").textContent="Có thể tự nhận diện từ tên tệp audio nếu trùng với nghệ sĩ đã có.";stopAudioPreview();$("audioPreview").removeAttribute("src");$("audioPreview").load();$("audioPreviewWrap").hidden=true;$("characterForm").hidden=true;$("managerToggle").textContent="＋ Thêm thẻ";
}
function startAddCharacter(){clearCharacterForm();$("characterForm").hidden=false;$("managerToggle").textContent="＋ Đang thêm thẻ";$("characterForm").scrollIntoView({behavior:"smooth",block:"start"});$("fieldName").focus();}
function getNextPhotoYearForArtist(artistName){
  const key=normalizedSearchKey(artistName);
  if(!key)return String(new Date().getFullYear());
  const years=(Array.isArray(characters)?characters:[]).filter(card=>normalizedSearchKey(card.name)===key).map(card=>Number(card.photoYear)).filter(year=>Number.isInteger(year)&&year>=1000&&year<=9998);
  return String(years.length?Math.max(...years)+1:new Date().getFullYear());
}
const PHOTO_YEAR_AUTO_PREFERENCE_KEY="starry-hollywood-photo-year-auto";
const PHOTO_YEAR_AUTO_ARTIST_KEY="starry-hollywood-photo-year-auto-by-artist";
const PHOTO_YEAR_MOBILE_QUERY="(max-width: 767px)";
let activePhotoYearArtistKey="";
function isPhotoYearMobileMode(){
  return Boolean(window.matchMedia?.(PHOTO_YEAR_MOBILE_QUERY).matches);
}
function readPhotoYearAutoPreference(){
  try{return localStorage.getItem(PHOTO_YEAR_AUTO_PREFERENCE_KEY)==="true";}catch(error){return false;}
}
function readPhotoYearArtistPreferences(){
  try{
    const value=JSON.parse(localStorage.getItem(PHOTO_YEAR_AUTO_ARTIST_KEY)||"{}");
    return value&&typeof value==="object"&&!Array.isArray(value)?value:{};
  }catch(error){return {};}
}
function savePhotoYearAutoPreference(enabled){
  try{localStorage.setItem(PHOTO_YEAR_AUTO_PREFERENCE_KEY,enabled?"true":"false");}catch(error){console.warn("Không lưu được tùy chọn tự động năm chụp:",error);}
}
function savePhotoYearArtistPreference(artistName,enabled){
  const key=normalizedSearchKey(artistName);
  if(!key)return;
  try{
    const preferences=readPhotoYearArtistPreferences();
    preferences[key]=Boolean(enabled);
    localStorage.setItem(PHOTO_YEAR_AUTO_ARTIST_KEY,JSON.stringify(preferences));
  }catch(error){console.warn("Không lưu được tùy chọn đồng bộ năm chụp theo nghệ sĩ:",error);}
}
function refreshAutoPhotoYear(){
  const toggle=$("photoYearAuto"),field=$("fieldPhotoYear"),row=$("photoYearAutoRow");
  if(!toggle||!field||!row)return;
  const artistName=String($("fieldName").value||"").trim();
  const artistKey=normalizedSearchKey(artistName);
  const hasArtistName=Boolean(artistKey);
  row.hidden=!hasArtistName||Boolean(editingId);
  if(!editingId&&artistKey&&artistKey!==activePhotoYearArtistKey){
    const preferences=readPhotoYearArtistPreferences();
    if(!activePhotoYearArtistKey&&toggle.checked){
      // Keep an enabled checkbox when the artist name is entered afterward.
      savePhotoYearArtistPreference(artistName,true);
    }else{
      toggle.checked=Object.prototype.hasOwnProperty.call(preferences,artistKey)?Boolean(preferences[artistKey]):readPhotoYearAutoPreference();
    }
    activePhotoYearArtistKey=artistKey;
  }else if(!hasArtistName){
    activePhotoYearArtistKey="";
  }
  field.readOnly=toggle.checked&&!editingId;
  if(toggle.checked&&hasArtistName&&!editingId){
    field.value=getNextPhotoYearForArtist(artistName);
    // Auto-filling the photo year immediately marks this new card as Special on both desktop and mobile.
    $("fieldRarity").value="SSR";
  }
}
$("photoYearAuto").checked=readPhotoYearAutoPreference();
$("photoYearAutoRow").hidden=true;
$("photoYearAuto").addEventListener("change",()=>{
  const artistName=String($("fieldName").value||"").trim();
  if(!editingId){
    // Keep the checkbox choice even when it is enabled before an artist name is entered.
    savePhotoYearAutoPreference($("photoYearAuto").checked);
    if(artistName)savePhotoYearArtistPreference(artistName,$("photoYearAuto").checked);
  }else{
    savePhotoYearAutoPreference($("photoYearAuto").checked);
  }
  refreshAutoPhotoYear();
});
$("fieldName").addEventListener("input",refreshAutoPhotoYear);
function editCharacter(id){
  const card=getAnyCharacter(id);if(!card)return;
  editingId=id;cachedEditPhoto=card.photo||null;pendingPhotoData=null;pendingAudioData=null;audioRemoved=false;$("photoYearAutoRow").hidden=true;$("photoYearAuto").checked=readPhotoYearAutoPreference();$("fieldPhotoYear").readOnly=false;
  $("characterId").value=id;$("fieldName").value=card.name||"";$("fieldChinese").value=card.chinese||"";$("fieldMovie").value=card.movie||"";$("fieldPhotoYear").value=card.photoYear||"";$("fieldRole").value=card.role||"";
  for(const fieldId of ["fieldName","fieldMovie","fieldRole"]){const config=AUTOCOMPLETE_CONFIG[fieldId];if(config){closeAutocomplete(fieldId);const note=$(config.noteId);note.textContent="";note.classList.remove("has-match");}}
  $("fieldGender").value=card.gender||"female";
  $("fieldStyle").value=card.style||"";
  $("fieldRarity").value=card.rarity||"R";$("fieldPhoto").value="";$("fieldAudio").value="";$("fieldAudioArtist").value=card.audioArtist||card.name||"";$("fieldAudioArtistHint").textContent=card.audioArtist?"Tên nghệ sĩ đã lưu cho audio.":"Có thể tự nhận diện từ tên tệp audio nếu trùng với nghệ sĩ đã có.";
  $("formTitle").textContent="Sửa thẻ: "+card.name;$("saveCharacterBtn").textContent="Lưu thay đổi";$("imageRequiredLabel").textContent="(để trống nếu giữ ảnh hiện tại)";$("photoStatus").textContent=card.photo?"Đang dùng ảnh của thẻ này. Chọn ảnh mới nếu muốn thay.":"Chưa có ảnh; bạn có thể thêm ở đây.";
  buildPreview(card.photo,card.name);
  if(card.audioData&&!card.audioData.startsWith("youtube:")){
    $("audioPreviewWrap").hidden=false;$("audioPreview").hidden=false;
    $("audioPreview").src=card.audioData;$("audioStatus").textContent="Đang dùng: "+(card.audioName||"Âm thanh đã lưu");
  }else{
    $("audioPreviewWrap").hidden=Boolean(card.audioData);
    $("audioPreview").hidden=false;$("audioPreview").removeAttribute("src");$("audioPreview").load();
    if(card.audioData?.startsWith("youtube:"))$("audioStatus").textContent="Âm thanh YouTube cũ không còn hỗ trợ. Hãy chọn tệp MP3/WAV để thay thế.";
  }
  $("characterForm").hidden=false;$("managerToggle").textContent="✎ Đang sửa thẻ";$("characterForm").scrollIntoView({behavior:"smooth",block:"start"});
}
function renderManagerList(){
  const list=$("managerList");if(!list)return;list.innerHTML="";
  const entries=baseCharacters.filter(base=>!managerData.deleted.includes(base.id)).map(base=>({...normalizeCard({...base,...(managerData.overrides[base.id]||{})},base),_builtIn:true,_hidden:managerData.hidden.includes(base.id)})).concat(managerData.custom.map(card=>({...normalizeCard(card),_builtIn:false,_hidden:false})));
  const search=normalizedSearchKey($("managerSearch")?.value||"");
  const gender=uiPreferences?.artistGender||"all";
  const visibleEntries=entries.filter(card=>(gender==="all"||card.gender===gender)&&normalizedSearchKey([card.name,card.chinese,card.movie,card.role,card.style,card.rarity].filter(Boolean).join(" ")).includes(search));
  const genderEntries=entries.filter(card=>gender==="all"||card.gender===gender);
  $("managerCount").textContent=genderEntries.filter(card=>!card._hidden).length+" thẻ đang dùng · "+genderEntries.length+" hồ sơ";
  if(!visibleEntries.length){const empty=document.createElement("p");empty.className="manager-empty";empty.textContent="Không tìm thấy thẻ phù hợp.";list.appendChild(empty);return;}

  // Group every card under its artist name; normalized keys keep spelling/case variants together.
  const artistGroups=new Map();
  visibleEntries.forEach(card=>{
    const artistName=String(card.name||"Chưa xác định nghệ sĩ").trim()||"Chưa xác định nghệ sĩ";
    const artistKey=normalizedSearchKey(artistName)||artistName.toLocaleLowerCase("vi");
    if(!artistGroups.has(artistKey))artistGroups.set(artistKey,{name:artistName,cards:[]});
    artistGroups.get(artistKey).cards.push(card);
  });

  const sortedGroups=[...artistGroups.values()].sort((a,b)=>a.name.localeCompare(b.name,"vi"));
  sortedGroups.forEach(group=>{
    const section=document.createElement("details");section.className="manager-artist-group";section.open=true;
    const heading=document.createElement("summary");heading.className="manager-artist-heading";
    const artist=document.createElement("strong");artist.textContent=group.name;
    const count=document.createElement("span");count.className="manager-artist-count";count.textContent=group.cards.length+" thẻ";
    heading.append(artist,count);section.appendChild(heading);

    group.cards.forEach(card=>{
      const row=document.createElement("article");row.className="manager-item"+(card._hidden?" is-hidden":"");
      const thumb=document.createElement("div");thumb.className="manager-thumb";
      if(card.photo){const img=document.createElement("img");img.src=card.photo;img.alt="";img.loading="lazy";img.onerror=()=>{img.remove();thumb.textContent=card.initials||"✦";};thumb.appendChild(img);}else thumb.textContent=card.initials||"✦";
      const detail=document.createElement("div");detail.className="manager-item-detail";
      const title=document.createElement("strong");title.textContent=card.name;
      const meta=document.createElement("small");meta.textContent=[card.photoYear,card.role,card.chinese,card.rarity==="SSR"?"Đặc biệt":"Bình thường",displayStyleLabel(card.style)].filter(Boolean).join(" · ");
      const status=document.createElement("span");status.className="manager-status";status.textContent=card._hidden?"Đang ẩn":(card._builtIn?"Thẻ mẫu":"Thẻ của bạn");detail.append(title,meta,status);
      const actions=document.createElement("div");actions.className="manager-item-actions";
      const edit=document.createElement("button");edit.className="outline-btn compact-btn";edit.type="button";edit.textContent="Sửa";edit.addEventListener("click",()=>editCharacter(card.id));actions.appendChild(edit);
      const toggle=document.createElement("button");toggle.className="outline-btn compact-btn";toggle.type="button";toggle.textContent=card._hidden?"Hiện":"Ẩn";toggle.addEventListener("click",()=>toggleCharacterVisibility(card.id));actions.appendChild(toggle);
      const del=document.createElement("button");del.className="outline-btn compact-btn danger-btn";del.type="button";del.textContent="Xóa hẳn";del.title="Xóa thẻ khỏi trò chơi và bộ sưu tập";del.addEventListener("click",()=>deleteCharacter(card.id));actions.appendChild(del);
      row.append(thumb,detail,actions);section.appendChild(row);
    });
    list.appendChild(section);
  });
}
async function toggleCharacterVisibility(id){
  const wasHidden=managerData.hidden.includes(id);const previous=JSON.parse(JSON.stringify(managerData));
  managerData.hidden=wasHidden?managerData.hidden.filter(item=>item!==id):[...managerData.hidden,id];
  if(await persistManagerData()){
    if(!wasHidden){delete state.owned[id];state.favorites=state.favorites.filter(item=>item!==id);if(state.cardProgress)delete state.cardProgress[id];saveState();}
    rebuildCharacters();showToast(wasHidden?"Đã hiện lại thẻ.":"Đã ẩn thẻ và xóa tiến độ sở hữu của thẻ này.");
  }else managerData=normalizeManagerData(previous);
}
async function deleteCharacter(id){
  const card=getAnyCharacter(id);if(!card)return;
  const label='"'+card.name+'"'+(card.movie?" trong bộ sưu tập "+card.movie:"");
  if(!confirm("XÓA HẲN thẻ "+label+"?\n\nThẻ sẽ bị loại khỏi danh sách mở thẻ và bộ sưu tập; số lượng sở hữu, yêu thích và ảnh riêng của thẻ cũng bị xóa. Thao tác này không thể hoàn tác bằng Sửa."))return;
  const previous=JSON.parse(JSON.stringify(managerData));
  const isBuiltIn=baseCharacters.some(item=>item.id===id);
  if(isBuiltIn){managerData.deleted=[...new Set([...managerData.deleted,id])];managerData.hidden=managerData.hidden.filter(item=>item!==id);delete managerData.overrides[id];}
  else managerData.custom=managerData.custom.filter(item=>item.id!==id);
  if(!(await persistManagerData())){managerData=normalizeManagerData(previous);return;}
  delete state.owned[id];state.favorites=state.favorites.filter(item=>item!==id);if(state.cardProgress)delete state.cardProgress[id];saveState();
  if(editingId===id)clearCharacterForm();
  if(currentDetailId===id)closeCharacterDetails();
  if(lastCharacter?.id===id){lastCharacter=null;$("characterCard").classList.add("hidden");$("cardBack").classList.remove("hidden");$("againBtn").hidden=true;$("revealHint").textContent="Thẻ đã được xóa khỏi kho.";}
  if(lastBatchCards.some(card=>card.id===id)){$("batchReveal").hidden=true;lastBatchCards=[];}
  rebuildCharacters();showToast("Đã xóa hẳn thẻ "+card.name+".");
}
function fileToCompressedDataUrl(file){
  return new Promise((resolve,reject)=>{
    if(!file||!file.type.startsWith("image/")){reject(new Error("Hãy chọn một tệp ảnh."));return;}
    if(file.size>12*1024*1024){reject(new Error("Ảnh gốc lớn hơn 12 MB. Hãy chọn ảnh nhỏ hơn."));return;}
    const reader=new FileReader();reader.onerror=()=>reject(new Error("Không đọc được ảnh."));reader.onload=()=>{
      const img=new Image();img.onerror=()=>reject(new Error("Tệp này không phải ảnh hợp lệ."));img.onload=()=>{
        const maxW=1000,maxH=1400,scale=Math.min(1,maxW/img.naturalWidth,maxH/img.naturalHeight);const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
        const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
        try{resolve(canvas.toDataURL("image/jpeg",0.84));}catch(error){reject(new Error("Không chuyển đổi được ảnh."));}
      };img.src=reader.result;
    };reader.readAsDataURL(file);
  });
}

async function usePastedPhoto(file){
  if(!file)return false;
  $("photoStatus").textContent="Đang xử lý ảnh dán…";
  try{
    pendingPhotoData=await fileToCompressedDataUrl(file);
    buildPreview(pendingPhotoData,file.name||"Ảnh dán từ clipboard");
    $("photoStatus").textContent="Ảnh đã dán sẵn sàng để lưu cho thẻ này.";
    $("fieldPhoto").value="";
    return true;
  }catch(error){
    $("photoStatus").textContent=error.message;
    showToast(error.message);
    return false;
  }
}
function fileToAudioDataUrl(file,mimeOverride=""){
  return new Promise((resolve,reject)=>{
    if(!file){reject(new Error("Hãy chọn một tệp âm thanh."));return;}
    const extension=String(file.name||"").split(".").pop().toLowerCase();
    const mimeByExtension={
      mp3:"audio/mpeg",m4a:"audio/mp4",mp4:"audio/mp4",aac:"audio/aac",
      wav:"audio/wav",wave:"audio/wav",flac:"audio/flac",ogg:"audio/ogg",
      oga:"audio/ogg",opus:"audio/ogg",aif:"audio/aiff",aiff:"audio/aiff",
      caf:"audio/x-caf",wma:"audio/x-ms-wma"
    };
    const inferredMime=mimeByExtension[extension]||"";
    const suppliedMime=String(file.type||"").toLowerCase();
    if(!suppliedMime.startsWith("audio/")&&!inferredMime&&!mimeOverride){
      reject(new Error("Tệp này không được nhận diện là âm thanh. Hãy chọn một định dạng âm thanh phổ biến."));
      return;
    }
    const mime=mimeOverride||(suppliedMime.startsWith("audio/")?suppliedMime:inferredMime);
    const reader=new FileReader();
    reader.onerror=()=>reject(new Error("Không đọc được file âm thanh."));
    reader.onload=()=>resolve(String(reader.result||"").replace(/^data:[^;,]*/, "data:"+mime));
    reader.readAsDataURL(file);
  });
}
function mp3IsFixed128(arrayBuffer){
  const bytes=new Uint8Array(arrayBuffer);let offset=0;
  if(bytes.length>=10&&String.fromCharCode(...bytes.subarray(0,3))==="ID3"){
    offset=10+((bytes[6]&127)<<21)+((bytes[7]&127)<<14)+((bytes[8]&127)<<7)+(bytes[9]&127);
  }
  const mpeg1Layer3=[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320];
  const mpeg2Layer3=[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160];
  let pos=-1,version=0,sampleRate=0,frameLength=0,count=0;
  for(let i=offset;i+4<bytes.length&&i<offset+65536;i++){
    const h=(bytes[i]*0x1000000)+(bytes[i+1]<<16)+(bytes[i+2]<<8)+bytes[i+3];
    if((h>>>21)!==0x7ff)continue;
    const v=(h>>>19)&3,layer=(h>>>17)&3,bitIndex=(h>>>12)&15,sampleIndex=(h>>>10)&3;
    if(v===1||layer!==1||bitIndex===0||bitIndex===15||sampleIndex===3)continue;
    const rates=v===3?mpeg1Layer3:mpeg2Layer3,bitrate=rates[bitIndex];
    const sampleRates=v===3?[44100,48000,32000]:v===2?[22050,24000,16000]:[11025,12000,8000];
    sampleRate=sampleRates[sampleIndex];version=v;
    frameLength=Math.floor((v===3?144:72)*bitrate*1000/sampleRate)+((h>>>9)&1);
    pos=i;break;
  }
  if(pos<0||!frameLength)return false;
  let cursor=pos;
  while(cursor+4<=bytes.length&&count<16){
    const h=(bytes[cursor]*0x1000000)+(bytes[cursor+1]<<16)+(bytes[cursor+2]<<8)+bytes[cursor+3];
    if((h>>>21)!==0x7ff)return false;
    const v=(h>>>19)&3,layer=(h>>>17)&3,bi=(h>>>12)&15,si=(h>>>10)&3;
    if(v!==version||layer!==1||si===3||bi===0||bi===15)return false;
    const bitrate=(v===3?mpeg1Layer3:mpeg2Layer3)[bi];
    if(bitrate!==128)return false;
    const sr=(v===3?[44100,48000,32000]:v===2?[22050,24000,16000]:[11025,12000,8000])[si];
    const length=Math.floor((v===3?144:72)*bitrate*1000/sr)+((h>>>9)&1);
    if(!length)return false;
    count++;cursor+=length;
  }
  return count>=3;
}
function floatTo16BitPCM(channel){
  const output=new Int16Array(channel.length);
  for(let i=0;i<channel.length;i++){
    const sample=Math.max(-1,Math.min(1,channel[i]));
    output[i]=sample<0?sample*32768:sample*32767;
  }
  return output;
}
async function normalizeAudioTo128(file){
  if(!file)throw new Error("Hãy chọn một tệp âm thanh.");
  const sourceBuffer=await file.arrayBuffer();
  if(/\.mp3$/i.test(file.name||"")&&mp3IsFixed128(sourceBuffer)){
    return {dataUrl:await fileToAudioDataUrl(file,"audio/mpeg"),converted:false};
  }
  if(!window.lamejs?.Mp3Encoder)throw new Error("Không tải được bộ chuyển đổi MP3. Hãy tải lại trang và thử lại.");
  const AudioContextClass=window.AudioContext||window.webkitAudioContext;
  const OfflineContextClass=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  if(!AudioContextClass||!OfflineContextClass)throw new Error("Trình duyệt này chưa hỗ trợ chuyển đổi âm thanh. Hãy thử Safari phiên bản mới.");
  let audioContext;
  try{
    audioContext=new AudioContextClass();
    const decoded=await audioContext.decodeAudioData(sourceBuffer.slice(0));
    const channels=Math.min(2,decoded.numberOfChannels||1),targetRate=44100;
    const offline=new OfflineContextClass(channels,Math.ceil(decoded.duration*targetRate),targetRate);
    const source=offline.createBufferSource();source.buffer=decoded;source.connect(offline.destination);source.start(0);
    const pcmBuffer=await offline.startRendering();
    const left=floatTo16BitPCM(pcmBuffer.getChannelData(0));
    const right=channels>1?floatTo16BitPCM(pcmBuffer.getChannelData(1)):left;
    const encoder=new window.lamejs.Mp3Encoder(channels,targetRate,128);
    const chunks=[];
    const blockSize=1152;
    for(let offset=0;offset<left.length;offset+=blockSize){
      const l=left.subarray(offset,Math.min(offset+blockSize,left.length));
      const r=channels>1?right.subarray(offset,Math.min(offset+blockSize,right.length)):l;
      const encoded=encoder.encodeBuffer(l,r);
      if(encoded.length)chunks.push(encoded);
      if((offset/blockSize)%120===0){
        $("audioStatus").textContent="Đang chuyển đổi sang MP3 128 kbps… "+Math.min(99,Math.round(offset/left.length*100))+"%";
        await new Promise(resolve=>setTimeout(resolve,0));
      }
    }
    const tail=encoder.flush();if(tail.length)chunks.push(tail);
    const blob=new Blob(chunks,{type:"audio/mpeg"});
    const convertedFile=new File([blob],(file.name||"audio").replace(/\.[^.]+$/,"")+".mp3",{type:"audio/mpeg"});
    return {dataUrl:await fileToAudioDataUrl(convertedFile,"audio/mpeg"),converted:true};
  }finally{
    if(audioContext)await audioContext.close().catch(()=>{});
  }
}

async function convertAllSavedAudioTo128(){
  const button=$("convertSavedAudioBtn"),status=$("convertSavedAudioStatus");
  if(!button||!status)return;
  const targets=[];
  for(const base of baseCharacters){
    if(managerData.deleted.includes(base.id)||managerData.hidden.includes(base.id))continue;
    const card={...base,...(managerData.overrides[base.id]||{})};
    if(card.audioData&&!String(card.audioData).startsWith("youtube:"))targets.push({id:base.id,builtIn:true,card});
  }
  for(const card of managerData.custom){
    if(card.audioData&&!String(card.audioData).startsWith("youtube:"))targets.push({id:card.id,builtIn:false,card});
  }
  const candidates=targets.filter(item=>String(item.card.audioData||"").startsWith("data:"));
  const skippedUnsupported=targets.length-candidates.length;
  if(!candidates.length){
    status.textContent="Không tìm thấy audio cũ dạng tệp có thể chuyển đổi. Audio YouTube hoặc nguồn ngoài được giữ nguyên.";
    return;
  }
  if(!confirm("Game sẽ quét "+candidates.length+" file audio đã lưu và tự chuyển các file chưa phải MP3 128 kbps. File YouTube/nguồn ngoài sẽ được bỏ qua. Chuyển đổi có thể làm giảm chất lượng âm thanh và không thể hoàn tác; hãy sao lưu dữ liệu trước khi tiếp tục. Bạn muốn bắt đầu?"))return;
  button.disabled=true;
  const originalLabel=button.textContent;
  button.textContent="Đang chuyển đổi…";
  let converted=0,already128=0,failed=0,completed=0,savedBytes=0;
  const cache=new Map(),errors=[];
  status.textContent="Đang chuẩn bị kiểm tra "+candidates.length+" file audio…";
  try{
    for(const item of candidates){
      const source=String(item.card.audioData||"");
      try{
        let result=cache.get(source);
        if(!result){
          const response=await fetch(source);
          if(!response.ok)throw new Error("Không đọc được dữ liệu audio.");
          const blob=await response.blob();
          const extension=(item.card.audioName||"audio.mp3").split(".").pop().toLowerCase();
          const mime=blob.type||"audio/mpeg";
          const sourceIsMp3=/^data:audio\/mpeg/i.test(source)||mime==="audio/mpeg";
          const inputName=sourceIsMp3?(item.card.audioName||"audio").replace(/\.[^.]+$/,"")+".mp3":(item.card.audioName||("audio."+extension));
          const file=new File([blob],inputName,{type:mime});
          result=await normalizeAudioTo128(file);
          cache.set(source,result);
        }
        if(!result.converted){
          already128++;
        }else{
          const previousSize=Math.round(source.length*3/4);
          const nextSize=Math.round(result.dataUrl.length*3/4);
          const updated={...item.card,audioData:result.dataUrl,audioName:(item.card.audioName||"audio").replace(/\.[^.]+$/,"")+".mp3"};
          let customIndex=-1,previousOverride=managerData.overrides[item.id],hadOverride=Object.prototype.hasOwnProperty.call(managerData.overrides,item.id),previousCustom=null;
          if(item.builtIn)managerData.overrides[item.id]=updated;
          else{
            customIndex=managerData.custom.findIndex(card=>card.id===item.id);
            if(customIndex<0)throw new Error("Không tìm thấy thẻ để lưu.");
            previousCustom=managerData.custom[customIndex];
            managerData.custom[customIndex]=updated;
          }
          if(!(await persistManagerData())){
            if(item.builtIn){if(hadOverride)managerData.overrides[item.id]=previousOverride;else delete managerData.overrides[item.id];}
            else if(customIndex>=0)managerData.custom[customIndex]=previousCustom;
            throw new Error("Không lưu được dữ liệu mới; audio cũ đã được giữ lại.");
          }
          converted++;
          savedBytes+=Math.max(0,previousSize-nextSize);
        }
      }catch(error){
        failed++;
        errors.push((item.card.name||item.id)+": "+(error.message||"Lỗi không xác định"));
      }
      completed++;
      status.textContent="Đã kiểm tra "+completed+"/"+candidates.length+" · Đã chuyển "+converted+" · Đã là 128 kbps "+already128+" · Lỗi/bỏ qua "+(failed+skippedUnsupported)+".";
      await new Promise(resolve=>setTimeout(resolve,0));
    }
    rebuildCharacters();
    const summary="Hoàn tất: "+converted+" file đã chuyển sang MP3 128 kbps; "+already128+" file đã đúng chuẩn; "+failed+" file không thể chuyển đổi hoặc lưu; "+skippedUnsupported+" nguồn không phải tệp audio đã được bỏ qua. Dung lượng ước tính tiết kiệm: "+(savedBytes/1024/1024).toFixed(2)+" MB.";
    status.textContent=summary+(errors.length?" Chi tiết: "+errors.slice(0,5).join(" | ")+(errors.length>5?" …":""):"");
    showToast("Đã hoàn tất chuyển đổi audio cũ.");
  }finally{
    button.disabled=false;
    button.textContent=originalLabel;
  }
}
function stopAudioPreview(){const audio=$("audioPreview");if(audio){audio.pause();audio.currentTime=0;}}

$("managerToggle").addEventListener("click",()=>{if($("characterForm").hidden)startAddCharacter();else clearCharacterForm();});
$("cancelEditBtn").addEventListener("click",clearCharacterForm);
$("clearFormBtn").addEventListener("click",()=>{if(editingId)editCharacter(editingId);else clearCharacterForm();});
$("managerSearch").addEventListener("input",renderManagerList);
$("convertSavedAudioBtn")?.addEventListener("click",convertAllSavedAudioTo128);
const AUTOCOMPLETE_CONFIG={
  fieldName:{suggestionId:"fieldNameSuggestions",noteId:"fieldNameSuggestionNote",label:"nghệ sĩ",value:card=>card.name,meta:card=>[card.movie,card.role].filter(Boolean).join(" · ")},
  fieldRole:{suggestionId:"fieldRoleSuggestions",noteId:"fieldRoleSuggestionNote",label:"sản phẩm",value:card=>card.role,meta:card=>card.name+" · "+card.movie}
};
function getAutocompleteEntries(fieldId){
  const config=AUTOCOMPLETE_CONFIG[fieldId],entries=new Map();
  for(const card of characters){
    const value=String(config.value(card)||"").trim();if(!value)continue;
    const key=normalizedSearchKey(value);if(!key)continue;
    if(!entries.has(key))entries.set(key,{value,count:0,meta:config.meta(card),card:{...card}});
    const entry=entries.get(key);entry.count+=1;if(!entry.meta)entry.meta=config.meta(card);
    // Reuse the first available artist details across all of that artist's cards.
    for(const field of ["chinese","movie","style","gender"]){
      if(!entry.card[field]&&card[field])entry.card[field]=card[field];
    }
  }
  return [...entries.values()].sort((a,b)=>a.value.localeCompare(b.value,"vi"));
}
function closeAutocomplete(fieldId){
  const config=AUTOCOMPLETE_CONFIG[fieldId];if(!config)return;
  const list=$(config.suggestionId),input=$(fieldId);list.hidden=true;list.replaceChildren();input.setAttribute("aria-expanded","false");
}
function renderAutocomplete(fieldId){
  const config=AUTOCOMPLETE_CONFIG[fieldId],input=$(fieldId),list=$(config.suggestionId),note=$(config.noteId),query=normalizedSearchKey(input.value);
  list.replaceChildren();note.textContent="";note.classList.remove("has-match");
  if(!query){closeAutocomplete(fieldId);return;}
  const entries=getAutocompleteEntries(fieldId),exact=entries.find(entry=>normalizedSearchKey(entry.value)===query);
  const matches=entries.map(entry=>({...entry,key:normalizedSearchKey(entry.value)}))
    .filter(entry=>entry.key.includes(query))
    .sort((a,b)=>(a.key.startsWith(query)?0:1)-(b.key.startsWith(query)?0:1)||a.value.localeCompare(b.value,"vi"))
    .slice(0,6);
  if(exact){
    note.classList.add("has-match");
    note.textContent=fieldId==="fieldName"?`Đã có ${exact.count} thẻ dùng tên này. Có thể chọn gợi ý để điền nhanh hoặc tiếp tục tạo thẻ khác.`:fieldId==="fieldMovie"?`Đã có ${exact.count} thẻ gắn với năm sinh này.`:`Sản phẩm này đã xuất hiện ở ${exact.count} thẻ.`;
  }
  for(const entry of matches){
    const button=document.createElement("button");button.type="button";button.className="field-suggestion";button.setAttribute("role","option");button.setAttribute("aria-selected","false");
    const main=document.createElement("span");main.className="field-suggestion-main";main.textContent=entry.value;
    const meta=document.createElement("small");meta.className="field-suggestion-meta";
    meta.textContent=fieldId==="fieldName"?`${entry.count} thẻ · ${entry.meta||"đã có trong kho"}`:fieldId==="fieldMovie"?`${entry.count} thẻ · ${entry.meta||"bộ sưu tập đã có"}`:`${entry.count} thẻ · ${entry.meta||"đã có trong kho"}`;
    button.append(main,meta);
    // Keep mouse focus on the input until click selects the option; click also supports keyboard activation.
    button.addEventListener("pointerdown",event=>{if(event.pointerType==="mouse")event.preventDefault();});
    button.addEventListener("click",event=>{event.preventDefault();selectAutocompleteEntry(fieldId,entry);});
    list.appendChild(button);
  }
  list.hidden=!matches.length;input.setAttribute("aria-expanded",String(matches.length>0));
}
function selectAutocompleteEntry(fieldId,entry){
  const config=AUTOCOMPLETE_CONFIG[fieldId];$(fieldId).value=entry.value;closeAutocomplete(fieldId);
  if(fieldId==="fieldName")refreshAutoPhotoYear();
  if(fieldId==="fieldName"&&entry.card){
    const autofillFields=[["fieldChinese","chinese"],["fieldMovie","movie"],["fieldStyle","style"]];
    for(const [inputId,cardField] of autofillFields){
      if(!$(inputId).value.trim()&&entry.card[cardField])$(inputId).value=entry.card[cardField];
    }
    $('fieldGender').value=entry.card.gender||$('fieldGender').value;
    $(config.noteId).textContent=`Đã chọn nghệ sĩ có sẵn (${entry.count} thẻ). Đã tự điền các thông tin còn trống; bạn vẫn có thể chỉnh sửa.`;
  }else if(fieldId==="fieldMovie"){
    $(config.noteId).textContent=`Đã chọn bộ sưu tập có ${entry.count} thẻ. Liên kết bạn diễn sẽ được tạo tự động dựa trên tên bộ sưu tập này.`;
  }else $(config.noteId).textContent=`Đã điền tác phẩm có sẵn từ ${entry.count} thẻ.`;
  $(config.noteId).classList.add("has-match");
}
for(const fieldId of Object.keys(AUTOCOMPLETE_CONFIG)){
  $(fieldId).setAttribute("autocomplete","off");if(fieldId==="fieldRole")$(fieldId).setAttribute("autocapitalize","off");$(fieldId).setAttribute("aria-autocomplete","list");$(fieldId).setAttribute("aria-controls",AUTOCOMPLETE_CONFIG[fieldId].suggestionId);$(fieldId).setAttribute("aria-expanded","false");
  $(fieldId).addEventListener("input",()=>renderAutocomplete(fieldId));
  $(fieldId).addEventListener("focus",()=>{if($(fieldId).value.trim())renderAutocomplete(fieldId);});
  $(fieldId).addEventListener("blur",event=>{
    if(fieldId==="fieldRole"){event.target.value=String(event.target.value||"").trim();}else{event.target.value=titleCaseName(event.target.value);}
    window.setTimeout(()=>closeAutocomplete(fieldId),160);
  });
}
$("fieldPhoto").addEventListener("change",async event=>{
  const file=event.target.files?.[0];if(!file)return;
  if(!(await usePastedPhoto(file)))event.target.value="";
});
$("characterForm").addEventListener("paste",async event=>{
  const items=Array.from(event.clipboardData?.items||[]);
  const imageItem=items.find(item=>item.type.startsWith("image/"));
  const file=imageItem?.getAsFile();
  if(!file)return;
  event.preventDefault();
  await usePastedPhoto(file);
});
function isSingerCard(card){
  return normalizedSearchKey(card?.style).includes("ca si");
}
function isLatestPhotoYear(value){
  const text=String(value||"").trim();
  if(!/^\d{4}$/.test(text))return false;
  const year=Number(text),nameKey=normalizedSearchKey($("fieldName").value);
  if(!nameKey||!isSingerCard({style:$("fieldStyle").value}))return false;
  const sameSinger=characters.filter(card=>card.id!==editingId&&isSingerCard(card)&&normalizedSearchKey(card.name)===nameKey);
  const maxExisting=sameSinger.reduce((max,card)=>Math.max(max,Number(card.photoYear)||0),0);
  if(year<maxExisting)return false;
  if(year>maxExisting)return true;
  return !sameSinger.some(card=>Number(card.photoYear)===year&&card.rarity==="SSR");
}
$("fieldPhotoYear").addEventListener("input",()=>{
  if(isLatestPhotoYear($("fieldPhotoYear").value))$("fieldRarity").value="SSR";
  else if($("fieldPhotoYear").value.trim()&&isSingerCard({style:$("fieldStyle").value}))$("fieldRarity").value="R";
});
function detectCardAudioArtist(filename){
  const normalized=normalizedSearchKey(String(filename||"").replace(/\.[^.]+$/,""));
  if(!normalized)return "";
  const currentArtist=String($("fieldName")?.value||"").trim();
  const artistNames=[...(Array.isArray(characters)?characters:[]).map(card=>card?.name),currentArtist].filter(Boolean);
  const known=[...new Map(artistNames.map(name=>[normalizedSearchKey(name),String(name).trim()])).values()];
  return known.sort((a,b)=>normalizedSearchKey(b).length-normalizedSearchKey(a).length).find(name=>{
    const key=normalizedSearchKey(name);return key&&(" "+normalized+" ").includes(" "+key+" ");
  })||"";
}
$("fieldAudio").addEventListener("change",async event=>{
  const file=event.target.files?.[0];if(!file)return;
  const detectedArtist=detectCardAudioArtist(file.name);
  if(detectedArtist){$("fieldAudioArtist").value=detectedArtist;$("fieldAudioArtistHint").textContent="Đã nhận diện nghệ sĩ từ tên audio: "+detectedArtist+".";}
  else $("fieldAudioArtistHint").textContent="Chưa nhận diện được nghệ sĩ từ tên tệp. Bạn có thể nhập thủ công.";
  $("audioStatus").textContent="Đang phân tích bitrate âm thanh…";
  try{
    const result=await normalizeAudioTo128(file);
    pendingAudioData=result.dataUrl;audioRemoved=false;
    $("audioPreview").hidden=false;
    $("audioPreview").src=pendingAudioData;$("audioPreviewWrap").hidden=false;
    $("audioStatus").textContent=result.converted?"Đã chuyển thành MP3 128 kbps: "+file.name:"Đã xác nhận MP3 128 kbps: "+file.name;
  }catch(error){pendingAudioData=null;event.target.value="";$("audioStatus").textContent=error.message;showToast(error.message);}
});
$("removeAudioBtn").addEventListener("click",()=>{
  pendingAudioData=null;audioRemoved=true;$("fieldAudio").value="";stopAudioPreview();$("audioPreview").removeAttribute("src");$("audioPreview").load();$("audioPreviewWrap").hidden=true;
});
async function resetGameProgressForNewArtist(artistName){
  // Keep the artist/card catalogue and all music-player library/settings intact.
  // Reset game progress as if every available card had never been opened.
  state={owned:{},favorites:[],cardProgress:{},productGuessCorrect:{}};
  saveState();

  const now=Date.now(),today=localDayKey(now);
  ticketState={tickets:1,earnedToday:1,day:today,lastAccrualAt:now,missedRareDraws:0,completedMovies:{}};
  saveTicketState();

  const drawPool=getGenderFilteredCharacters();
  try{localStorage.setItem(DRAW_CYCLE_KEY,JSON.stringify({signature:drawPool.map(card=>card.id).sort().join("|"),remainingIds:drawPool.map(card=>card.id)}));}catch(error){}

  // Preserve all song-game data and progress when a new artist is added.
  // Audio assets, imported tracks, correct counts, mastery, and daily question history remain unchanged.
  // Preserve the Super Memory record when a new artist is added.

  if(typeof renderCollection==="function")renderCollection();
  if(typeof updateStats==="function")updateStats();
  if(typeof renderRarityOdds==="function")renderRarityOdds();
  if(typeof updateDrawControls==="function")updateDrawControls();
  if(typeof renderLeaderboard==="function")renderLeaderboard();
  console.info("Đã đặt lại tiến độ trò chơi sau khi thêm nghệ sĩ mới:",artistName);
}

$("characterForm").addEventListener("submit",async event=>{
  event.preventDefault();
  const name=titleCaseName($("fieldName").value),movie=String($("fieldMovie").value||"").trim(),photoYear=$("photoYearAuto").checked&&!editingId?getNextPhotoYearForArtist(name):String($("fieldPhotoYear").value||"").trim(),role=String($("fieldRole").value||"").trim(),style=titleCaseName($("fieldStyle").value);
  $("fieldName").value=name;$("fieldMovie").value=movie;$("fieldPhotoYear").value=photoYear;$("fieldRole").value=role;$("fieldStyle").value=style;
  if(!name){showToast("Hãy nhập tên nghệ sĩ.");return;}
  if(movie&&!/^\d{4}$/.test(movie)){showToast("Năm sinh cần gồm 4 chữ số, hoặc để trống nếu chưa rõ.");return;}
  if(photoYear&&!/^\d{4}$/.test(photoYear)){showToast("Năm chụp cần gồm 4 chữ số, hoặc để trống nếu chưa rõ.");return;}
  if(!style){showToast("Hãy nhập lĩnh vực của nghệ sĩ.");return;}
  if(!editingId&&!pendingPhotoData){showToast("Hãy chọn ảnh đại diện khi thêm thẻ mới.");return;}
  if(!editingId){
    const sameCard=characters.some(card=>normalizedSearchKey(card.name)===normalizedSearchKey(name)&&String(card.movie||"")===movie&&normalizedSearchKey(card.role)===normalizedSearchKey(role)&&String(card.rarity||"")===String($("fieldRarity").value||""));
    if(sameCard&&!confirm(`Đã có thẻ ${name}${movie?" · "+movie:""}${role?" · "+role:""} · ${$("fieldRarity").value}. Bạn vẫn muốn thêm một thẻ trùng thông tin?`))return;
  }
  if(!editingId&&$("photoYearAuto").checked){
    $("fieldRarity").value="SSR";
  }else if(isSingerCard({style})){
    $("fieldRarity").value=isLatestPhotoYear(photoYear)?"SSR":"R";
  }
  const wasEditing=Boolean(editingId),rarity=$("fieldRarity").value,current=editingId?getAnyCharacter(editingId):null,art=makeArt(rarity);
  const artistKey=normalizedSearchKey(name),isNewArtist=!wasEditing&&!characters.some(card=>normalizedSearchKey(card.name)===artistKey);
  const changedPhoto=Boolean(pendingPhotoData);
  const fields={name,chinese:$("fieldChinese").value.trim(),movie,photoYear,role,gender:$("fieldGender").value,style,rarity,initials:makeInitials($("fieldChinese").value,name),photo:pendingPhotoData||current?.photo||"",photoFallback:changedPhoto?null:(current?.photoFallback||null),audioData:pendingAudioData||(audioRemoved||current?.audioData?.startsWith("youtube:")?"":(current?.audioData||"")),audioName:pendingAudioData?($("fieldAudio").files?.[0]?.name||"audio"):(audioRemoved||current?.audioData?.startsWith("youtube:")?"":(current?.audioName||"")),audioArtist:String($("fieldAudioArtist").value||"").trim()||name,...art};
  const previous=JSON.parse(JSON.stringify(managerData));
  if(editingId){
    if(managerData.custom.some(card=>card.id===editingId))managerData.custom=managerData.custom.map(card=>{
      if(card.id!==editingId)return card;const updated={...card,...fields,...(changedPhoto?{photoCredit:"Ảnh do người dùng thêm",photoLicense:"Ảnh cá nhân",photoSource:""}:{})};delete updated.costume;return updated;
    });
    else {const updated={...(current||{}),...fields,...(changedPhoto?{photoCredit:"Ảnh do người dùng thêm",photoLicense:"Ảnh cá nhân",photoSource:""}:{})};delete updated.costume;managerData.overrides[editingId]=updated;}
  }else{
    const randomId=globalThis.crypto?.randomUUID?.()||(Date.now().toString(36)+Math.random().toString(36).slice(2,10));
    managerData.custom.push({id:"card-"+randomId,...fields,photoCredit:"Ảnh do người dùng thêm",photoLicense:"Ảnh cá nhân",photoSource:""});
  }
  if(await persistManagerData()){clearCharacterForm();rebuildCharacters();if(isNewArtist)await resetGameProgressForNewArtist(name);showToast(wasEditing?"Đã cập nhật thẻ.":(isNewArtist?"Đã thêm nghệ sĩ mới "+name+" và đặt lại tiến độ trò chơi.":"Đã thêm thẻ mới của "+name+"."));}
  else managerData=normalizeManagerData(previous);
});
$("restoreDefaultsBtn").addEventListener("click",async()=>{
  if(!managerData.hidden.length&&!Object.keys(managerData.overrides).length&&!managerData.deleted.length){showToast("Các thẻ mẫu đang ở trạng thái ban đầu.");return;}
  if(!confirm("Khôi phục toàn bộ thẻ mẫu đã ẩn / xóa và hoàn tác chỉnh sửa của thẻ mẫu? Thẻ do bạn tự thêm và tiến độ sở hữu của thẻ mẫu đã xóa sẽ không được khôi phục."))return;
  const previous=JSON.parse(JSON.stringify(managerData));managerData.hidden=[];managerData.overrides={};managerData.deleted=[];
  if(await persistManagerData()){rebuildCharacters();showToast("Đã khôi phục các thẻ mẫu.");}else managerData=normalizeManagerData(previous);
});
function summarizeBackupForRestore(backup){
  const raw=backup.managerData||{},custom=Array.isArray(raw.custom)?raw.custom:[],ids=new Set(),duplicateIds=new Set(),signatures=new Set(),duplicateEntries=new Set();
  custom.forEach(card=>{
    const id=String(card?.id||"");
    if(id&&(ids.has(id)||baseCharacters.some(base=>base.id===id)))duplicateIds.add(id);
    if(id)ids.add(id);
    const signature=normalizedSearchKey([card?.name,card?.movie,card?.role,card?.rarity].join("|"));
    if(signature&&signatures.has(signature))duplicateEntries.add(signature);
    if(signature)signatures.add(signature);
  });
  const owned=backup.state?.owned&&typeof backup.state.owned==="object"&&!Array.isArray(backup.state.owned)?backup.state.owned:{};
  const copies=Object.values(owned).reduce((sum,value)=>sum+Math.max(0,Number(value)||0),0);
  const unique=Object.values(owned).filter(value=>(Number(value)||0)>0).length;
  const hidden=new Set(Array.isArray(raw.hidden)?raw.hidden:[]),deleted=new Set(Array.isArray(raw.deleted)?raw.deleted:[]);
  const allowedIds=new Set(baseCharacters.filter(card=>!hidden.has(card.id)&&!deleted.has(card.id)).map(card=>card.id));
  custom.forEach(card=>{if(card?.id)allowedIds.add(String(card.id));});
  const staleOwned=Object.entries(owned).filter(([id,value])=>(Number(value)||0)>0&&!allowedIds.has(id)).length;
  return {customCount:custom.length,metadataCount:Object.keys(raw.movieMetadata&&typeof raw.movieMetadata==="object"?raw.movieMetadata:{}).length,
    preferenceCount:Object.keys(raw.moviePreferences&&typeof raw.moviePreferences==="object"?raw.moviePreferences:{}).length,
    presetCount:Array.isArray(raw.collectionPresets)?raw.collectionPresets.length:0,copies,unique,duplicateIds:duplicateIds.size,
    duplicateEntries:duplicateEntries.size,staleOwned};
}
async function getCompleteBackupManagerData(){
  const saved=await dbGet("managerData");
  if(!saved||typeof saved!=="object")return normalizeManagerData(managerData);
  const raw={...saved,custom:Array.isArray(saved.custom)?saved.custom.map(card=>({...card})):[],overrides:{...(saved.overrides||{})}};
  const manifest=Array.isArray(raw.__mediaManifest)?raw.__mediaManifest:[];
  delete raw.__mediaManifest;
  for(const item of manifest){
    if(!item||!["custom","overrides"].includes(item.bucket)||!item.id||!item.field||!item.key)continue;
    const media=await dbMediaGet(item.key);
    if(typeof media!=="string"||!media)throw new Error("Thiếu ảnh/audio của thẻ "+item.id+". Không tạo bản sao lưu để tránh mất dữ liệu.");
    const card=item.bucket==="custom"?raw.custom.find(entry=>String(entry?.id||"")===String(item.id)):raw.overrides[item.id];
    if(!card)throw new Error("Không tìm thấy hồ sơ thẻ chứa media "+item.id+".");
    card[item.field]=media;
  }
  return normalizeManagerData(raw);
}
async function createBackupWithoutAudio(){
  const cleanManagerData=await getCompleteBackupManagerData();
  const stripAudio=card=>{
    if(!card||typeof card!=="object")return;
    delete card.audioData;
    delete card.audioName;
  };
  if(Array.isArray(cleanManagerData.custom))cleanManagerData.custom.forEach(stripAudio);
  if(cleanManagerData.overrides&&typeof cleanManagerData.overrides==="object")Object.values(cleanManagerData.overrides).forEach(stripAudio);
  return {app:"Starry Hollywood Cards",version:5,createdAt:new Date().toISOString(),managerData:cleanManagerData,state:JSON.parse(JSON.stringify(state)),uiPreferences:JSON.parse(JSON.stringify(uiPreferences))};
}
function downloadBackupFile(backup,filename,message){
  const blob=new Blob([JSON.stringify(backup,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);showToast(message);
}
$("exportNoAudioBtn").addEventListener("click",async()=>{
  const button=$("exportNoAudioBtn");button.disabled=true;
  try{
    const backup=await createBackupWithoutAudio();
    downloadBackupFile(backup,"starry-hollywood-backup-no-audio-"+new Date().toISOString().slice(0,10)+".json","Đã tạo bản sao lưu đầy đủ ảnh, không kèm Audio.");
  }catch(error){console.error("Không thể tạo bản sao lưu không audio:",error);showToast("Không thể tạo bản sao lưu: "+(error.message||"Lỗi đọc dữ liệu."));}
  finally{button.disabled=false;}
});
$("exportBtn").addEventListener("click",async()=>{
  const button=$("exportBtn");button.disabled=true;
  try{
    const backup={app:"Starry Hollywood Cards",version:5,createdAt:new Date().toISOString(),managerData:await getCompleteBackupManagerData(),state:JSON.parse(JSON.stringify(state)),uiPreferences:JSON.parse(JSON.stringify(uiPreferences))};
    downloadBackupFile(backup,"starry-hollywood-backup-"+new Date().toISOString().slice(0,10)+".json","Đã tạo bản sao lưu đầy đủ ảnh và Audio.");
  }catch(error){console.error("Không thể tạo bản sao lưu:",error);showToast("Không thể tạo bản sao lưu: "+(error.message||"Lỗi đọc dữ liệu."));}
  finally{button.disabled=false;}
});
async function readRestoreFile(file){
  if(typeof file.text==="function")return file.text();
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result||""));
    reader.onerror=()=>reject(reader.error||new Error("Không đọc được tệp trên thiết bị này."));
    reader.readAsText(file,"UTF-8");
  });
}
$("importBtn").addEventListener("click",()=>$("importFile").click());
$("importFile").addEventListener("change",async event=>{
  const file=event.target.files?.[0];if(!file)return;
  const previousManagerData=managerData,previousState=state,previousPreferences=uiPreferences;
  let previousStateRaw=null,previousPreferencesRaw=null,storageSnapshotTaken=false,managerCommitted=false;
  try{
    const backup=JSON.parse(await readRestoreFile(file));
    if(backup.app!=="Starry Hollywood Cards"||!backup.managerData||typeof backup.managerData!=="object"||Array.isArray(backup.managerData)||!backup.state||typeof backup.state!=="object"||Array.isArray(backup.state))
      throw new Error("Tệp không đúng định dạng sao lưu của game.");
    const report=summarizeBackupForRestore(backup);
    const created=backup.createdAt?new Date(backup.createdAt).toLocaleString():"Không rõ";
    const summary="BẢN XEM TRƯỚC KHÔI PHỤC\n\nNgày tạo: "+created+
      "\nThẻ tự thêm: "+report.customCount+"\nHồ sơ metadata bộ sưu tập: "+report.metadataCount+
      "\nPhim yêu thích/ghim: "+report.preferenceCount+"\nBộ lọc đã lưu: "+report.presetCount+
      "\nThẻ sở hữu khác nhau: "+report.unique+"\nTổng bản sao: "+report.copies+
      "\nID thẻ trùng: "+report.duplicateIds+"\nThẻ tự thêm trùng thông tin: "+report.duplicateEntries+
      "\nMục sở hữu không khớp danh mục trong tệp: "+report.staleOwned+
      "\n\nKhôi phục sẽ thay thế dữ liệu hiện tại. Dữ liệu cũ được giữ lại nếu ghi dữ liệu mới thất bại.";
    if(!confirm(summary))return;
    if(report.duplicateIds||report.duplicateEntries||report.staleOwned){
      const warning="CẢNH BÁO KIỂM TRA\n"+
        (report.duplicateIds?"• Có "+report.duplicateIds+" ID thẻ bị trùng.\n":"")+
        (report.duplicateEntries?"• Có "+report.duplicateEntries+" thẻ tự thêm trùng thông tin.\n":"")+
        (report.staleOwned?"• Có "+report.staleOwned+" mục sở hữu không khớp danh mục.\n":"")+
        "\nBạn vẫn muốn tiếp tục khôi phục?";
      if(!confirm(warning))return;
    }

    previousStateRaw=localStorage.getItem(STORAGE_KEY);
    previousPreferencesRaw=localStorage.getItem(UI_PREFERENCES_KEY);
    storageSnapshotTaken=true;
    const nextManagerData=normalizeManagerData(backup.managerData);
    const rawOwned=backup.state.owned&&typeof backup.state.owned==="object"&&!Array.isArray(backup.state.owned)?backup.state.owned:{};
    const nextState={
      owned:rawOwned,
      favorites:Array.isArray(backup.state.favorites)?backup.state.favorites:[],
      cardProgress:backup.state.cardProgress&&typeof backup.state.cardProgress==="object"&&!Array.isArray(backup.state.cardProgress)?backup.state.cardProgress:{},
      productGuessCorrect:backup.state.productGuessCorrect&&typeof backup.state.productGuessCorrect==="object"&&!Array.isArray(backup.state.productGuessCorrect)?backup.state.productGuessCorrect:{}
    };
    const hasNewPreferences=backup.uiPreferences&&typeof backup.uiPreferences==="object";
    const nextPreferences=hasNewPreferences?normalizeUiPreferences(backup.uiPreferences):previousPreferences;

    // Yêu cầu iPhone giữ dữ liệu website lâu dài và đọc lại trạng thái thực tế.
    let persistentStorageGranted=null;
    try{
      if(navigator.storage?.persist)await navigator.storage.persist();
      if(navigator.storage?.persisted)persistentStorageGranted=await navigator.storage.persisted();
    }catch(storageError){console.warn("Không kiểm tra được trạng thái lưu trữ bền vững:",storageError);}
    // Ghi state nhỏ trước. Nếu IndexedDB thất bại, localStorage sẽ được hoàn tác.
    const serializedState=JSON.stringify(nextState);
    localStorage.setItem(STORAGE_KEY,serializedState);
    if(localStorage.getItem(STORAGE_KEY)!==serializedState)throw new Error("Không xác nhận được dữ liệu bộ sưu tập sau khi ghi.");
    if(hasNewPreferences){
      localStorage.setItem(UI_PREFERENCES_KEY,JSON.stringify(nextPreferences));
      const savedPreferences=localStorage.getItem(UI_PREFERENCES_KEY);
      if(savedPreferences!==JSON.stringify(nextPreferences))throw new Error("Không xác nhận được thiết lập sau khi ghi.");
    }

    managerData=nextManagerData;
    if(!await persistManagerData()){
      const storageError=managerStorageError;
      throw new Error("IndexedDB không ghi được kho thẻ"+(storageError?" ("+[storageError.name,storageError.message].filter(Boolean).join(": ")+")":"")+". Dữ liệu cũ đã được giữ lại.");
    }
    // Đọc ngược từ IndexedDB và xác minh từng tệp media trước khi báo thành công.
    const expectedMedia=getManagerMediaLocations(nextManagerData).reduce((sum,{card})=>sum+["photo","photoFallback","audioData"].filter(field=>typeof card[field]==="string"&&card[field]).length,0);
    const storedManager=await dbGet("managerData");
    if(!storedManager||typeof storedManager!=="object")throw new Error("Không đọc lại được dữ liệu thẻ sau khi lưu.");
    const storedLocations=getManagerMediaLocations(storedManager);
    const storedMedia=storedLocations.reduce((sum,location)=>sum+["photo","photoFallback","audioData"].filter(field=>typeof location.card[field]==="string"&&location.card[field]).length,0);
    if(storedMedia!==expectedMedia)throw new Error("Đã ghi hồ sơ nhưng số lượng ảnh/audio lưu trực tiếp không khớp. Chưa thể xác nhận khôi phục thành công.");
    for(const location of getManagerMediaLocations(nextManagerData)){
      const savedLocation=storedLocations.find(item=>item.bucket===location.bucket&&item.id===location.id);
      if(!savedLocation)throw new Error("Không tìm thấy thẻ sau khi lưu: "+location.id);
      for(const field of ["photo","photoFallback","audioData"]){
        const expected=location.card[field];
        if(typeof expected==="string"&&expected&&savedLocation.card[field]!==expected)throw new Error("Không đọc lại được ảnh/audio sau khi lưu: "+location.id+" ("+field+").");
      }
    }
    managerCommitted=true;
    // Để lần khởi động kế tiếp kiểm tra lại dữ liệu thực sự còn đọc được trong IndexedDB.
    try{localStorage.setItem("starry-hollywood-restore-check",JSON.stringify({
      createdAt:new Date().toISOString(),mediaCount:expectedMedia,persistentStorageGranted
    }));}catch(markerError){console.warn("Không ghi được dấu kiểm tra khôi phục:",markerError);}
    state=nextState;
    uiPreferences=nextPreferences;
    try{
      applyUiPreferencesToPage();
      clearCharacterForm();
      rebuildCharacters();
    }catch(renderError){console.error("Đã khôi phục dữ liệu nhưng không thể dựng lại giao diện ngay:",renderError);}
    showRestoreResult(
      persistentStorageGranted===false
        ?"Cập nhật thành công. Lưu ý: iPhone chưa xác nhận chế độ lưu trữ lâu dài; hãy giữ bản sao lưu gốc."
        :"Cập nhật thành công",
      true
    );
  }catch(error){
    if(!managerCommitted){
      managerData=previousManagerData;state=previousState;uiPreferences=previousPreferences;
      if(storageSnapshotTaken)try{
        if(previousStateRaw===null)localStorage.removeItem(STORAGE_KEY);else localStorage.setItem(STORAGE_KEY,previousStateRaw);
        if(previousPreferencesRaw===null)localStorage.removeItem(UI_PREFERENCES_KEY);else localStorage.setItem(UI_PREFERENCES_KEY,previousPreferencesRaw);
        applyUiPreferencesToPage();
      }catch(rollbackError){console.error("Không thể hoàn tác localStorage:",rollbackError);}
    }
    console.error("Khôi phục bản sao lưu thất bại:",error);
    showRestoreResult("Cập nhật không thành công: "+(error.message||"Không thể đọc hoặc khôi phục tệp sao lưu."),false);
  }finally{event.target.value="";}
});