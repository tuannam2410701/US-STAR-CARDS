/* storage.js — IndexedDB: thẻ tùy chỉnh, chỉnh sửa thẻ mẫu, ẩn/xóa; dựng lại kho thẻ

*/

// IndexedDB stores custom cards, modified built-in cards, visibility and deleted built-ins.
function normalizeStoredRarity(card){if(card&&typeof card==="object"){const rarity=String(card.rarity||"R").toUpperCase();card.rarity=["SSR","UR","LR","MR","SP","SSR+"].includes(rarity)?"SSR":"R";}return card;}
function migrateLegacyRarity(card){
  if(!card||typeof card!=="object")return card;
  return normalizeStoredRarity(card);
}
function openDatabase(){
  if(dbPromise)return dbPromise;
  dbPromise=new Promise((resolve,reject)=>{
    if(!("indexedDB" in window)){reject(new Error("Trình duyệt không hỗ trợ IndexedDB"));return;}
    const request=indexedDB.open(DB_NAME,DB_VERSION);
    request.onupgradeneeded=()=>{
      const database=request.result;
      if(!database.objectStoreNames.contains(DB_STORE))database.createObjectStore(DB_STORE);
      if(!database.objectStoreNames.contains("cardMedia"))database.createObjectStore("cardMedia");
    };
    request.onsuccess=()=>{const database=request.result;database.onversionchange=()=>{database.close();dbPromise=null;};resolve(database);};
    request.onerror=()=>reject(request.error||new Error("Không mở được cơ sở dữ liệu"));
    request.onblocked=()=>reject(new Error("Cơ sở dữ liệu đang được mở ở tab khác. Hãy đóng các tab US-STAR-CARDS rồi thử lại."));
  });
  return dbPromise;
}
function dbGet(key){
  return openDatabase().then(database=>new Promise((resolve,reject)=>{
    const tx=database.transaction(DB_STORE,"readonly"),request=tx.objectStore(DB_STORE).get(key);
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error||tx.error||new Error("Không đọc được dữ liệu"));
    tx.onabort=()=>reject(tx.error||new Error("Giao dịch đọc dữ liệu bị hủy"));
  }));
}
function dbPut(key,value){
  return openDatabase().then(database=>new Promise((resolve,reject)=>{
    let tx;
    try{tx=database.transaction(DB_STORE,"readwrite");tx.objectStore(DB_STORE).put(value,key);}
    catch(error){reject(error);return;}
    tx.oncomplete=()=>resolve();
    tx.onerror=()=>reject(tx.error||new Error("Không thể lưu dữ liệu"));
    tx.onabort=()=>reject(tx.error||new Error("Đã hủy lưu dữ liệu"));
  }));
}
function dbMediaPut(key,value){
  return openDatabase().then(database=>new Promise((resolve,reject)=>{
    let tx;
    try{tx=database.transaction("cardMedia","readwrite");tx.objectStore("cardMedia").put(value,key);}
    catch(error){reject(error);return;}
    tx.oncomplete=()=>resolve();
    tx.onerror=()=>reject(tx.error||new Error("Không thể lưu tệp media"));
    tx.onabort=()=>reject(tx.error||new Error("Đã hủy lưu tệp media"));
  }));
}
function dbMediaGet(key){
  return openDatabase().then(database=>new Promise((resolve,reject)=>{
    const tx=database.transaction("cardMedia","readonly"),request=tx.objectStore("cardMedia").get(key);
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error||tx.error||new Error("Không đọc được tệp media"));
  }));
}
function dbMediaDelete(key){
  return openDatabase().then(database=>new Promise((resolve,reject)=>{
    const tx=database.transaction("cardMedia","readwrite");
    tx.objectStore("cardMedia").delete(key);
    tx.oncomplete=()=>resolve();
    tx.onerror=()=>reject(tx.error||new Error("Không thể dọn dữ liệu media cũ"));
    tx.onabort=()=>reject(tx.error||new Error("Đã hủy dọn dữ liệu media cũ"));
  }));
}
let managerStorageError=null;
const managerMediaCache=new Map();
function getManagerMediaLocations(data){
  const locations=[];
  (Array.isArray(data?.custom)?data.custom:[]).forEach(card=>{if(card&&typeof card==="object")locations.push({bucket:"custom",id:String(card.id||""),card});});
  Object.entries(data?.overrides&&typeof data.overrides==="object"?data.overrides:{}).forEach(([id,card])=>{if(card&&typeof card==="object")locations.push({bucket:"overrides",id:String(id),card});});
  return locations;
}
async function persistManagerDataValueNow(value){
  // Lưu ảnh/audio cùng bản ghi managerData như phiên bản ổn định trước đây.
  const next=typeof structuredClone==="function"?structuredClone(value):JSON.parse(JSON.stringify(value));
  delete next.__mediaManifest;
  await dbPut("managerData",next);
  const saved=await dbGet("managerData");
  if(!saved||typeof saved!=="object")throw new Error("Không đọc lại được dữ liệu sau khi lưu.");
  const countMedia=data=>getManagerMediaLocations(data).reduce((sum,location)=>sum+["photo","photoFallback","audioData"].filter(field=>typeof location.card[field]==="string"&&location.card[field]).length,0);
  if(countMedia(saved)!==countMedia(next))throw new Error("Số lượng ảnh/audio sau khi lưu không khớp.");
  for(const location of getManagerMediaLocations(next)){
    const savedLocation=getManagerMediaLocations(saved).find(item=>item.bucket===location.bucket&&item.id===location.id);
    if(!savedLocation)throw new Error("Không tìm thấy thẻ sau khi lưu: "+location.id);
    for(const field of ["photo","photoFallback","audioData"]){
      const expected=location.card[field];
      if(typeof expected==="string"&&expected&&savedLocation.card[field]!==expected)throw new Error("Không xác minh được ảnh/audio sau khi lưu: "+location.id+" ("+field+").");
    }
  }
  managerStorageError=null;managerMediaCache.clear();return true;
}
/*
 * Serialize every media write. Several UI paths can request a save almost
 * simultaneously (for example card edits, rarity normalization and imports).
 * Without a queue, an older save can finish cleanup after a newer save has
 * committed and delete media records that the latest manifest still points to.
 * Snapshot the payload at call time so later mutations cannot alter a queued save.
 */
let managerPersistQueue=Promise.resolve();
function persistManagerDataValue(value){
  let snapshot;
  try{
    snapshot=typeof structuredClone==="function"
      ?structuredClone(value)
      :JSON.parse(JSON.stringify(value));
  }catch(error){
    return Promise.reject(error);
  }
  const operation=managerPersistQueue.then(()=>persistManagerDataValueNow(snapshot));
  managerPersistQueue=operation.catch(()=>{});
  return operation;
}

function normalizeManagerData(saved){
  const raw=saved&&typeof saved==="object"?saved:{};
  const needsRarityMigration=Number(raw.raritySchemaVersion||0)<RARITY_SCHEMA_VERSION;
  const normalizeManagedCard=card=>{
    const clean=normalizeSavedNameFields({...card});
    if(needsRarityMigration)migrateLegacyRarity(clean);
    else normalizeStoredRarity(clean);
    delete clean.costume;delete clean.quote;
    return clean;
  };
  const overrides=raw.overrides&&typeof raw.overrides==="object"
    ?Object.fromEntries(Object.entries(raw.overrides).map(([id,card])=>[id,normalizeManagedCard(card)])):{};
  const movieMetadata=raw.movieMetadata&&typeof raw.movieMetadata==="object"&&!Array.isArray(raw.movieMetadata)?raw.movieMetadata:{};
  const rawPreferences=raw.moviePreferences&&typeof raw.moviePreferences==="object"&&!Array.isArray(raw.moviePreferences)?raw.moviePreferences:{};
  const moviePreferences=Object.fromEntries(Object.entries(rawPreferences).map(([key,value])=>[String(key),{
    favorite:Boolean(value&&value.favorite),pinned:Boolean(value&&value.pinned),wantToCollect:Boolean(value&&value.wantToCollect)
  }]));
  const collectionPresets=Array.isArray(raw.collectionPresets)?raw.collectionPresets.filter(item=>item&&typeof item==="object"&&String(item.name||"").trim()&&item.settings&&typeof item.settings==="object").slice(0,50).map(item=>({
    id:String(item.id||""),name:String(item.name).trim().slice(0,60),settings:item.settings
  })):[];
  return {
    raritySchemaVersion:RARITY_SCHEMA_VERSION,
    custom:Array.isArray(raw.custom)?raw.custom.map(normalizeManagedCard):[],
    overrides,hidden:Array.isArray(raw.hidden)?raw.hidden:[],deleted:Array.isArray(raw.deleted)?raw.deleted:[],
    movieMetadata,moviePreferences,collectionPresets
  };
}
async function readManagerData(){
  try{
    const saved=await dbGet("managerData");
    if(!saved||typeof saved!=="object")return normalizeManagerData(saved);
    const raw={...saved};
    const manifest=Array.isArray(raw.__mediaManifest)?raw.__mediaManifest:null;
    delete raw.__mediaManifest;
    let missingMedia=0;
    if(manifest){
      for(const item of manifest){
        if(!item||!["custom","overrides"].includes(item.bucket)||!item.id||!item.field||!item.key)continue;
        let media;try{media=await dbMediaGet(item.key);}catch(readError){console.error("Không đọc được media",item,readError);missingMedia++;continue;}
        if(typeof media!=="string"||!media){missingMedia++;continue;}
        const card=item.bucket==="custom"?(Array.isArray(raw.custom)?raw.custom.find(entry=>String(entry?.id||"")===String(item.id)):null):(raw.overrides&&typeof raw.overrides==="object"?raw.overrides[item.id]:null);
        if(card&&typeof card==="object")card[item.field]=media;
      }
    }
    const migrated=normalizeManagerData(raw);
    if(manifest&&!missingMedia){try{await persistManagerDataValue(migrated);}catch(migrationError){console.warn("Không thể chuyển media về bản ghi dữ liệu chính:",migrationError);}}
    if(missingMedia)showToast("CẢNH BÁO: "+missingMedia+" ảnh/audio không đọc được từ kho cũ. Hãy giữ file sao lưu gốc.");
    try{
      const markerRaw=localStorage.getItem("starry-hollywood-restore-check");
      if(markerRaw){
        const marker=JSON.parse(markerRaw),expected=Math.max(0,Number(marker.mediaCount)||0);
        const actual=getManagerMediaLocations(migrated).reduce((sum,location)=>sum+["photo","photoFallback","audioData"].filter(field=>typeof location.card[field]==="string"&&location.card[field]).length,0);
        if(missingMedia||actual!==expected)showToast("KIỂM TRA SAU KHỞI ĐỘNG: thiếu "+Math.max(missingMedia,expected-actual,0)+" ảnh/audio. Hãy giữ bản sao lưu gốc và khôi phục lại.");
        else showToast("Đã kiểm tra sau khi mở lại: "+actual+" ảnh/audio vẫn đọc được.");
        localStorage.removeItem("starry-hollywood-restore-check");
      }
    }catch(checkError){console.warn("Không hoàn tất được kiểm tra khôi phục sau khởi động:",checkError);}
    return migrated;
  }catch(error){
    console.warn("Không đọc được IndexedDB:",error);
    showToast("Không đọc được dữ liệu đã lưu: "+(error?.name||"Lỗi")+(error?.message?" – "+error.message:""));
    return normalizeManagerData(null);
  }
}
async function persistManagerData(){
  try{await persistManagerDataValue(managerData);return true;}
  catch(error){
    managerStorageError=error;
    console.error("Không thể lưu kho thẻ:",error);
    const detail=[error?.name,error?.message].filter(Boolean).join(": ");
    showToast("Không lưu được kho thẻ"+(detail?" ("+detail+")":".")+" Hãy kiểm tra dung lượng Safari.");
    return false;
  }
}
function enforceUniqueSingerSpecialRarity(){
  const cards=baseCharacters
    .filter(card=>!managerData.hidden.includes(card.id)&&!managerData.deleted.includes(card.id))
    .map(base=>({...normalizeCard({...base,...(managerData.overrides[base.id]||{})},base),_base:true}))
    .concat(managerData.custom.map(card=>({...normalizeCard(card),_base:false})));
  const groups=new Map();
  for(const card of cards){
    if(!normalizedSearchKey(card.style).includes("ca si"))continue;
    const key=normalizedSearchKey(card.name);if(!key)continue;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(card);
  }
  let changed=false;
  for(const group of groups.values()){
    const maxYear=Math.max(0,...group.map(card=>/^\d{4}$/.test(String(card.photoYear||""))?Number(card.photoYear):0));
    const candidates=group.filter(card=>maxYear>0&&Number(card.photoYear)===maxYear);
    const winner=candidates.find(card=>card.rarity==="SSR")||candidates[0]||null;
    for(const card of group){
      const nextRarity=card===winner?"SSR":(card.rarity==="SSR"?"R":card.rarity);
      if(card.rarity===nextRarity)continue;
      if(card._base)managerData.overrides[card.id]={...(managerData.overrides[card.id]||{}),rarity:nextRarity};
      else{
        const index=managerData.custom.findIndex(item=>item.id===card.id);
        if(index>=0)managerData.custom[index]={...managerData.custom[index],rarity:nextRarity};
      }
      changed=true;
    }
  }
  return changed;
}
function rebuildCharacters(){
  const rarityChanged=enforceUniqueSingerSpecialRarity();
  characters=baseCharacters.filter(card=>!managerData.hidden.includes(card.id)&&!managerData.deleted.includes(card.id)).map(base=>normalizeCard({...base,...(managerData.overrides[base.id]||{})},base)).concat(managerData.custom.map(card=>normalizeCard(card)));
  if(rarityChanged)persistManagerData();
  const activeIds=new Set(characters.map(card=>card.id));let changed=false;
  for(const id of Object.keys(state.owned)){if(!activeIds.has(id)){delete state.owned[id];changed=true;}}
  const favoriteCount=state.favorites.length;state.favorites=state.favorites.filter(id=>activeIds.has(id));if(state.favorites.length!==favoriteCount)changed=true;
  if(changed)saveState();
  renderCollection();updateStats();renderManagerList();renderRarityOdds();
  for(const fieldId of Object.keys(AUTOCOMPLETE_CONFIG||{})){if($(fieldId)&&$(fieldId).value.trim())renderAutocomplete(fieldId);}
}
function getAnyCharacter(id){
  const custom=managerData.custom.find(card=>card.id===id);if(custom)return normalizeCard(custom);
  const base=baseCharacters.find(card=>card.id===id);return base?normalizeCard({...base,...(managerData.overrides[id]||{})},base):null;
}
