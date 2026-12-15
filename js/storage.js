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
    if(!( "indexedDB" in window)){reject(new Error("Trình duyệt không hỗ trợ IndexedDB"));return;}
    const request=indexedDB.open(DB_NAME,DB_VERSION);
    request.onupgradeneeded=()=>{const database=request.result;if(!database.objectStoreNames.contains(DB_STORE))database.createObjectStore(DB_STORE);};
    request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error||new Error("Không mở được cơ sở dữ liệu"));
  });return dbPromise;
}
async function dbGet(key){const database=await openDatabase();return new Promise((resolve,reject)=>{const request=database.transaction(DB_STORE,"readonly").objectStore(DB_STORE).get(key);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
async function dbPut(key,value){const database=await openDatabase();return new Promise((resolve,reject)=>{const tx=database.transaction(DB_STORE,"readwrite");tx.objectStore(DB_STORE).put(value,key);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error||new Error("Không thể lưu dữ liệu"));tx.onabort=()=>reject(tx.error||new Error("Đã hủy lưu dữ liệu"));});}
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
    const migrated=normalizeManagerData(saved);
    if(JSON.stringify(migrated)!==JSON.stringify(saved)){
      try{await dbPut("managerData",migrated);}
      catch(migrationError){console.warn("Không thể lưu chuẩn hóa dữ liệu thẻ:",migrationError);}
    }
    return migrated;
  }
  catch(error){console.warn("Không đọc được IndexedDB:",error);showToast("Không đọc được ảnh/hồ sơ đã lưu. Hãy mở bằng Chrome/Edge hoặc localhost.");return normalizeManagerData(null);}
}
async function persistManagerData(){
  try{await dbPut("managerData",managerData);return true;}
  catch(error){console.error(error);showToast("Không lưu được thẻ/ảnh. Hãy kiểm tra dung lượng trình duyệt.");return false;}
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
    const maxYear=Math.max(0,...group.map(card=>/^\\d{4}$/.test(String(card.photoYear||""))?Number(card.photoYear):0));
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
