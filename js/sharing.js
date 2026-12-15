/* sharing.js — chia sẻ bản sao bộ sưu tập qua Supabase. */
(function(){
  const $id = id => document.getElementById(id);
  const config = () => window.USSC_SUPABASE || {};
  const configured = () => /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(config().url || "") &&
    typeof config().anonKey === "string" && config().anonKey.length > 20 &&
    !config().anonKey.includes("YOUR_SUPABASE");

  function setStatus(message, error=false){
    const node=$id("shareStatus");
    if(node){node.textContent=message;node.dataset.state=error?"error":"ok";}
  }
  async function createShareLink(){
    if(!configured()){
      setStatus("Chưa cấu hình Supabase. Hãy điền Project URL và Publishable key trong js/supabase-config.js.",true);
      return;
    }
    const button=$id("createShareBtn");
    button.disabled=true;button.textContent="Đang tạo link…";
    try{
      if(window.appReady) await window.appReady;
      const payload={
        app:"Starry Hollywood Cards",version:5,createdAt:new Date().toISOString(),
        managerData:JSON.parse(JSON.stringify(managerData)),
        state:JSON.parse(JSON.stringify(state)),
        uiPreferences:JSON.parse(JSON.stringify(uiPreferences))
      };
      const response=await fetch(config().url+"/functions/v1/create-share",{
        method:"POST",
        headers:{apikey:config().anonKey,"Content-Type":"application/json"},
        body:JSON.stringify({payload})
      });
      const result=await response.json().catch(()=>({}));
      if(!response.ok) throw new Error(result.error||"Máy chủ không thể tạo link chia sẻ.");
      const link=new URL(window.location.href);
      link.search="";link.hash="";link.searchParams.set("share",result.id);
      $id("shareLink").value=link.toString();
      $id("shareLinkWrap").hidden=false;
      setStatus("Đã tạo link. Người nhận có thể xem và sao chép bộ sưu tập này.");
    }catch(error){
      console.error(error);setStatus(error.message||"Không thể tạo link chia sẻ.",true);
    }finally{
      button.disabled=false;button.textContent="Tạo link chia sẻ";
    }
  }

  async function loadSharedCollection(id){
    const section=$id("sharedCollectionContent");
    section.innerHTML='<p class="share-status">Đang tải bộ sưu tập…</p>';
    showAppPage("shared");
    if(!configured()){
      section.textContent="Website chưa được cấu hình kết nối Supabase.";
      return;
    }
    try{
      const endpoint=config().url+"/rest/v1/shared_collections?id=eq."+encodeURIComponent(id)+"&select=payload,created_at,revoked_at";
      const response=await fetch(endpoint,{headers:{apikey:config().anonKey}});
      if(!response.ok) throw new Error("Không thể tải dữ liệu chia sẻ.");
      const rows=await response.json();
      if(!rows.length||rows[0].revoked_at) throw new Error("Link chia sẻ không tồn tại hoặc đã bị thu hồi.");
      const payload=rows[0].payload;
      if(payload?.app!=="Starry Hollywood Cards"||!payload.managerData||!payload.state) throw new Error("Dữ liệu bộ sưu tập không hợp lệ.");
      window.sharedImportPayload=payload;
      const managed=payload.managerData;
      const cards=(window.baseCharacters||[]).filter(card=>!(managed.hidden||[]).includes(card.id)&&!(managed.deleted||[]).includes(card.id)).map(base=>({...base,...((managed.overrides||{})[base.id]||{})})).concat(managed.custom||[]);
      const total=Object.values(payload.state.owned||{}).reduce((sum,n)=>sum+(Number(n)||0),0);
      const unique=Object.values(payload.state.owned||{}).filter(n=>(Number(n)||0)>0).length;
      const safe=document.createElement("div");
      safe.className="shared-preview";
      const heading=document.createElement("h2");heading.textContent="Bộ sưu tập US STAR CARDS";
      const stats=document.createElement("p");stats.textContent=unique+" thẻ đã sở hữu · "+total+" bản sao · "+cards.length+" thẻ tùy chỉnh/chỉnh sửa";
      const note=document.createElement("p");note.textContent="Đây là bản xem chỉ đọc. Sao chép sẽ tạo một bản độc lập trên thiết bị của bạn.";
      safe.append(heading,stats,note);
      const list=document.createElement("div");list.className="shared-card-list";
      cards.forEach(card=>{
        const item=document.createElement("article");item.className="shared-card-item";
        if(card.photo&&/^https:\/\//i.test(card.photo)){const img=document.createElement("img");img.src=card.photo;img.alt="";img.loading="lazy";item.append(img);}
        const title=document.createElement("strong");title.textContent=card.name||"Thẻ không tên";
        const meta=document.createElement("span");meta.textContent=[card.style,card.photoYear,(Number(payload.state.owned?.[card.id])||0)>0?"Sở hữu ×"+(Number(payload.state.owned[card.id])||0):"Chưa sở hữu"].filter(Boolean).join(" · ");
        item.append(title,meta);list.append(item);
      });
      safe.append(list);section.replaceChildren(safe);
      $id("copySharedCollectionBtn").hidden=false;
      $id("sharedCollectionError").hidden=true;
    }catch(error){
      $id("copySharedCollectionBtn").hidden=true;
      $id("sharedCollectionError").hidden=false;
      $id("sharedCollectionError").textContent=error.message||"Không thể mở bộ sưu tập.";
      section.replaceChildren();
    }
  }

  async function copySharedCollection(){
    const payload=window.sharedImportPayload;
    if(!payload) return;
    if(!confirm("Sao chép bộ sưu tập này vào thư viện trên thiết bị của bạn? Dữ liệu hiện có của bạn sẽ được thay thế.")) return;
    const button=$id("copySharedCollectionBtn");
    button.disabled=true;button.textContent="Đang sao chép…";
    try{
      if(window.appReady) await window.appReady;
      managerData=normalizeManagerData(payload.managerData);
      await dbPut("managerData",managerData);
      state={
        owned:payload.state.owned&&typeof payload.state.owned==="object"?payload.state.owned:{},
        favorites:Array.isArray(payload.state.favorites)?payload.state.favorites:[],
        cardProgress:payload.state.cardProgress&&typeof payload.state.cardProgress==="object"?payload.state.cardProgress:{}
      };
      saveState();
      if(payload.uiPreferences){uiPreferences=normalizeUiPreferences(payload.uiPreferences);persistUiPreferences();applyUiPreferencesToPage();}
      rebuildCharacters();
      const cleanUrl=new URL(window.location.href);cleanUrl.searchParams.delete("share");
      window.history.replaceState({}, "", cleanUrl.toString());
      showAppPage("collection");
      if(typeof showToast==="function")showToast("Đã sao chép bộ sưu tập vào thiết bị này.");
    }catch(error){
      console.error(error);alert("Không thể sao chép bộ sưu tập: "+error.message);
    }finally{
      button.disabled=false;button.textContent="Sao chép vào thư viện của tôi";
    }
  }

  document.addEventListener("DOMContentLoaded",()=>{
    $id("createShareBtn")?.addEventListener("click",createShareLink);
    $id("copyShareLinkBtn")?.addEventListener("click",async()=>{
      const input=$id("shareLink");
      try{await navigator.clipboard.writeText(input.value);setStatus("Đã sao chép đường link.");}
      catch(error){input.focus();input.select();setStatus("Hãy nhấn Ctrl+C để sao chép đường link.");}
    });
    $id("copySharedCollectionBtn")?.addEventListener("click",copySharedCollection);
    const shareId=new URLSearchParams(window.location.search).get("share");
    if(shareId) loadSharedCollection(shareId);
  });
})();
