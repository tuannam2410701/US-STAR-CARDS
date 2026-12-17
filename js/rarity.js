/* rarity.js — Rarity weights and high-tier pity protection. */
const PITY_RARITIES=new Set(["SSR"]);
function isPityRarity(rarity){return PITY_RARITIES.has(String(rarity||"").toUpperCase());}
function renderRarityControls(){
 const select=$("fieldRarity"),legend=$("rarityLegend");
 if(select){select.replaceChildren();for(const [rarity,info] of Object.entries(rarityInfo)){const option=document.createElement("option");option.value=rarity;option.textContent=info.shortLabel;select.appendChild(option);}select.value="SSR";}
 if(legend){legend.replaceChildren();for(const [rarity,info] of Object.entries(rarityInfo)){const row=document.createElement("span"),dot=document.createElement("i"),name=document.createTextNode(" "+info.shortLabel);dot.className="dot "+info.effect;dot.setAttribute("aria-hidden","true");row.append(dot,name);legend.appendChild(row);}}
}
renderRarityControls();
function getAvailableRarityWeights(source=getGenderFilteredCharacters()){
 const available=Object.entries(rarityInfo).filter(([rarity,info])=>info.weight>0&&source.some(card=>card.rarity===rarity));if(!available.length)return [];
 const spAvailable=available.some(([rarity])=>rarity==="SP"),nonSp=available.filter(([rarity])=>rarity!=="SP"),nonSpTotal=nonSp.reduce((sum,[,info])=>sum+info.weight,0);
 if(spAvailable&&nonSpTotal===0)return available.map(([rarity,info])=>({rarity,info,weight:rarity==="SP"?TOTAL_RARITY_WEIGHT:0}));
 if(spAvailable&&nonSpTotal>0)return available.map(([rarity,info])=>({rarity,info,weight:rarity==="SP"?rarityInfo.SP.weight:info.weight*(TOTAL_RARITY_WEIGHT-rarityInfo.SP.weight)/nonSpTotal}));
 const total=available.reduce((sum,[,info])=>sum+info.weight,0);return available.map(([rarity,info])=>({rarity,info,weight:total?info.weight*TOTAL_RARITY_WEIGHT/total:0}));
}
function getPityAdjustedRarityWeights(source=getGenderFilteredCharacters()){
 const available=getAvailableRarityWeights(source),total=available.reduce((sum,item)=>sum+item.weight,0);if(!total)return [];
 const rare=available.filter(item=>isPityRarity(item.rarity)),common=available.filter(item=>!isPityRarity(item.rarity));
 const rareBase=rare.reduce((sum,item)=>sum+item.weight,0),commonBase=common.reduce((sum,item)=>sum+item.weight,0);
 if(!rareBase||!commonBase)return available;
 const misses=typeof getConsecutiveRareMisses==="function"?getConsecutiveRareMisses():0,baseProbability=rareBase/total;
 let rareProbability=baseProbability;
 if(misses>=PITY_START_AFTER_MISSES){
  const steps=Math.min(PITY_GUARANTEE_AFTER_MISSES-PITY_START_AFTER_MISSES,misses-PITY_START_AFTER_MISSES+1);
  rareProbability=baseProbability+(1-baseProbability)*steps/(PITY_GUARANTEE_AFTER_MISSES-PITY_START_AFTER_MISSES);
 }
 return available.map(item=>({...item,weight:isPityRarity(item.rarity)?item.weight*(rareProbability*total/rareBase):item.weight*((1-rareProbability)*total/commonBase)}));
}
function renderRarityOdds(){
 const target=$("rarityOdds");if(!target)return;
 const basePool=getGenderFilteredCharacters(),pool=uiPreferences?.avoidDuplicates&&typeof getDrawCyclePool==="function"?(()=>{const {pool,cycle}=getDrawCyclePool(),remaining=pool.filter(card=>cycle.remainingIds.includes(card.id));return remaining.length?remaining:pool;})():basePool;
 const available=getPityAdjustedRarityWeights(pool),total=available.reduce((sum,item)=>sum+item.weight,0);
 if(!total){target.textContent=uiPreferences?.avoidDuplicates?"Bạn đã sở hữu toàn bộ thẻ trong bộ lọc hiện tại.":"Kho thẻ đang trống.";return;}
 const odds=available.map(({rarity,weight})=>(rarity==="SSR"?"Đặc biệt":"Bình thường")+" "+(weight/total*100).toLocaleString("vi-VN",{maximumFractionDigits:2})+"%");
 let hint="";
 if(!pool.some(card=>isPityRarity(card.rarity)))hint="Không còn thẻ Đặc biệt trong nhóm thẻ có thể lật.";
 else{const misses=typeof getConsecutiveRareMisses==="function"?getConsecutiveRareMisses():0,rarePct=available.filter(item=>isPityRarity(item.rarity)).reduce((sum,item)=>sum+item.weight,0)/total*100;
  hint=misses>=PITY_GUARANTEE_AFTER_MISSES-1?"Thẻ Đặc biệt: 100% lượt kế tiếp.":misses>=PITY_START_AFTER_MISSES?"Thẻ Đặc biệt: "+rarePct.toLocaleString("vi-VN",{maximumFractionDigits:2})+"% · hụt "+misses+".":"Bảo hiểm: "+misses+"/"+PITY_START_AFTER_MISSES+" lượt hụt.";
 }
 target.textContent="Tỉ lệ: "+odds.join(" · ")+" · "+hint;
}
function weightedRandom(excludedIds=new Set(),sourceOverride=null){
 if(!characters.length)return null;
 const basePool=sourceOverride||getGenderFilteredCharacters();
 const pool=basePool.filter(card=>!excludedIds.has(card.id));
 if(!pool.length)return null;
 const available=getPityAdjustedRarityWeights(pool),total=available.reduce((sum,item)=>sum+item.weight,0);if(!total)return null;
 let roll=Math.random()*total,chosen=available[0].rarity;for(const item of available){roll-=item.weight;if(roll<0){chosen=item.rarity;break;}}
 const rarityPool=pool.filter(card=>card.rarity===chosen);return rarityPool[Math.floor(Math.random()*rarityPool.length)]||null;
}
