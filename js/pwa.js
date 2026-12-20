/* pwa.js — Đăng ký Service Worker và hiển thị yêu cầu cập nhật rõ ràng.
   Không đọc, sửa hoặc xóa localStorage / IndexedDB của trò chơi. */
(function setupAppUpdates(){
  if(!("serviceWorker" in navigator))return;
  if(location.protocol!=="https:"&&location.hostname!=="localhost"&&location.hostname!=="127.0.0.1")return;

  let registrationRef=null,acceptedUpdate=false,reloading=false,banner=null,updateButton=null;
  function hideBanner(){if(banner)banner.hidden=true;}
  function showUpdateBanner(){
    if(!document.body)return;
    if(!banner){
      banner=document.createElement("aside");
      banner.className="app-update-banner";
      banner.setAttribute("role","dialog");
      banner.setAttribute("aria-modal","false");
      banner.setAttribute("aria-labelledby","appUpdateTitle");
      banner.setAttribute("aria-describedby","appUpdateMessage");
      const copy=document.createElement("div");copy.className="app-update-copy";
      const title=document.createElement("p");title.className="app-update-title";title.id="appUpdateTitle";title.textContent="Có bản cập nhật mới! ✨";
      const message=document.createElement("p");message.className="app-update-message";message.id="appUpdateMessage";
      message.textContent="US STAR CARDS cần tải phiên bản mới để đọc đúng ảnh và audio đã khôi phục. Dữ liệu bộ sưu tập hiện tại sẽ không bị xóa.";
      copy.append(title,message);
      const actions=document.createElement("div");actions.className="app-update-actions";
      updateButton=document.createElement("button");updateButton.type="button";updateButton.className="app-update-button app-update-button-primary";updateButton.textContent="Cập nhật ngay";
      updateButton.addEventListener("click",async()=>{
        if(!registrationRef)return;
        acceptedUpdate=true;updateButton.disabled=true;updateButton.textContent="Đang cập nhật…";
        try{
          await registrationRef.update();
          const waiting=registrationRef.waiting;
          if(waiting){waiting.postMessage({type:"SKIP_WAITING"});return;}
          if(registrationRef.active&&registrationRef.active.state==="activated"){
            acceptedUpdate=false;updateButton.disabled=false;updateButton.textContent="Đã là phiên bản mới nhất";return;
          }
        }catch(error){console.warn("Không thể cài bản cập nhật:",error);}
        acceptedUpdate=false;updateButton.disabled=false;updateButton.textContent="Thử kiểm tra lại";
      });
      const later=document.createElement("button");later.type="button";later.className="app-update-button app-update-button-secondary";later.textContent="Để sau";later.addEventListener("click",hideBanner);
      actions.append(updateButton,later);banner.append(copy,actions);document.body.appendChild(banner);
    }
    banner.hidden=false;updateButton.disabled=false;updateButton.textContent="Cập nhật ngay";
  }
  function checkWaiting(registration){
    // Không phụ thuộc navigator.serviceWorker.controller: Safari đôi khi chưa gán
    // controller cho tab hiện tại dù registration đã có worker chờ kích hoạt.
    if(registration.waiting)showUpdateBanner();
  }
  function watchInstallingWorker(registration){
    const installing=registration.installing;if(!installing)return;
    installing.addEventListener("statechange",()=>{
      if(installing.state==="installed")checkWaiting(registration);
    });
  }

  navigator.serviceWorker.addEventListener("controllerchange",()=>{
    if(acceptedUpdate&&!reloading){
      reloading=true;
      hideBanner();
      location.reload();
    }
  });

  navigator.serviceWorker.register("./service-worker.js",{updateViaCache:"none"})
    .then(registration=>{
      registrationRef=registration;
      registration.addEventListener("updatefound",()=>watchInstallingWorker(registration));
      checkWaiting(registration);watchInstallingWorker(registration);
      const checkForUpdates=async()=>{
        try{await registration.update();checkWaiting(registration);watchInstallingWorker(registration);}
        catch(error){console.info("Chưa thể kiểm tra bản cập nhật:",error);}
      };
      checkForUpdates();
      window.setInterval(()=>{if(document.visibilityState==="visible")checkForUpdates();},60*1000);
      window.addEventListener("focus",checkForUpdates);
      document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")checkForUpdates();});
    })
    .catch(error=>console.warn("Không thể bật tính năng cập nhật của app:",error));
})();