/* pwa.js — Đăng ký Service Worker và hiển thị yêu cầu cập nhật rõ ràng.
   Không đọc, sửa hoặc xóa localStorage / IndexedDB của trò chơi. */
(function setupAppUpdates(){
  if(!("serviceWorker" in navigator))return;
  if(location.protocol!=="https:"&&location.hostname!=="localhost"&&location.hostname!=="127.0.0.1")return;

  let registrationRef=null,acceptedUpdate=false,reloading=false,updateResultSuccess=false,banner=null,updateButton=null,updateTitle=null,updateMessage=null,updateActions=null,skipButton=null,activationTimer=null;
  const settingsUpdateButton=document.getElementById("settingsUpdateBtn");
  const settingsUpdateStatus=document.getElementById("gameVersionStatus");
  async function updateFromSettings(){
    if(!settingsUpdateButton)return;
    if(!registrationRef){
      if(settingsUpdateStatus)settingsUpdateStatus.textContent="Trình duyệt chưa sẵn sàng kiểm tra cập nhật. Vui lòng thử lại.";
      return;
    }
    settingsUpdateButton.disabled=true;
    settingsUpdateButton.textContent="Đang kiểm tra…";
    if(settingsUpdateStatus)settingsUpdateStatus.textContent="Đang kiểm tra phiên bản mới trên máy chủ…";
    try{
      await registrationRef.update();
      let waiting=registrationRef.waiting;
      if(!waiting&&registrationRef.installing){
        const installing=registrationRef.installing;
        await new Promise(resolve=>{
          if(installing.state==="installed"||installing.state==="redundant"){resolve();return;}
          const timer=window.setTimeout(resolve,20000);
          installing.addEventListener("statechange",()=>{
            if(installing.state==="installed"||installing.state==="redundant"){
              window.clearTimeout(timer);resolve();
            }
          });
        });
        waiting=registrationRef.waiting;
      }
      if(!waiting){
        if(settingsUpdateStatus)settingsUpdateStatus.textContent="Bạn đang sử dụng phiên bản mới nhất.";
        settingsUpdateButton.textContent="Đã cập nhật";
        settingsUpdateButton.disabled=false;
        window.setTimeout(()=>{
          if(settingsUpdateButton){settingsUpdateButton.textContent="↻ Kiểm tra cập nhật";settingsUpdateButton.disabled=false;}
        },3500);
        return;
      }
      acceptedUpdate=true;
      settingsUpdateButton.textContent="Đang cập nhật…";
      if(settingsUpdateStatus)settingsUpdateStatus.textContent="Đã tìm thấy phiên bản mới. Đang cài đặt và tải lại trò chơi…";
      waiting.postMessage({type:"SKIP_WAITING"});
    }catch(error){
      console.warn("Không thể cập nhật từ Cài đặt:",error);
      if(settingsUpdateStatus)settingsUpdateStatus.textContent="Không thể cập nhật lúc này. Hãy kiểm tra kết nối rồi thử lại.";
      settingsUpdateButton.textContent="↻ Thử cập nhật lại";
      settingsUpdateButton.disabled=false;
    }
  }
  settingsUpdateButton?.addEventListener("click",updateFromSettings);
  function hideBanner(){if(banner)banner.hidden=true;}
  function showUpdateResult(success,detail){
    if(activationTimer){window.clearTimeout(activationTimer);activationTimer=null;}
    acceptedUpdate=false;
    updateResultSuccess=success;
    if(updateTitle)updateTitle.textContent=success?"Cập nhật thành công ✓":"Cập nhật không thành công";
    if(updateMessage)updateMessage.textContent=success?"Phiên bản mới đã được kích hoạt. Nhấn “Bỏ qua” để tải lại trang và sử dụng phiên bản mới.":(detail||"Vui lòng thử lại sau.");
    if(updateButton)updateButton.hidden=true;
    if(skipButton){skipButton.hidden=false;skipButton.textContent="Bỏ qua";}
    if(banner)banner.hidden=false;
  }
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
      const title=document.createElement("p");title.className="app-update-title";title.id="appUpdateTitle";title.textContent="Có bản cập nhật mới! ✨";updateTitle=title;
      const message=document.createElement("p");message.className="app-update-message";message.id="appUpdateMessage";updateMessage=message;
      message.textContent="US STAR CARDS cần tải phiên bản mới để đọc đúng ảnh và audio đã khôi phục. Dữ liệu bộ sưu tập hiện tại sẽ không bị xóa.";
      copy.append(title,message);
      const actions=document.createElement("div");actions.className="app-update-actions";updateActions=actions;
      updateButton=document.createElement("button");updateButton.type="button";updateButton.className="app-update-button app-update-button-primary";updateButton.textContent="Cập nhật ngay";
      updateButton.addEventListener("click",async()=>{
        if(!registrationRef||acceptedUpdate)return;
        acceptedUpdate=true;updateButton.disabled=true;updateButton.textContent="Đang cập nhật…";
        updateTitle.textContent="Đang cập nhật…";
        updateMessage.textContent="Đang cài đặt phiên bản mới. Vui lòng đợi trong giây lát.";
        try{
          await registrationRef.update();
          const waiting=registrationRef.waiting;
          if(!waiting)throw new Error("Không tìm thấy phiên bản mới đang chờ kích hoạt.");
          activationTimer=window.setTimeout(()=>{if(!reloading)showUpdateResult(false,"Không nhận được xác nhận kích hoạt từ trình duyệt.");},15000);
          waiting.postMessage({type:"SKIP_WAITING"});
        }catch(error){
          console.warn("Không thể cài bản cập nhật:",error);
          showUpdateResult(false,error&&error.message?error.message:"Không thể cài đặt phiên bản mới.");
        }
      });
      const later=document.createElement("button");later.type="button";later.className="app-update-button app-update-button-secondary";later.textContent="Bỏ qua";skipButton=later;later.addEventListener("click",()=>{hideBanner();if(updateResultSuccess&&!reloading){reloading=true;location.reload();}});
      actions.append(updateButton,later);banner.append(copy,actions);document.body.appendChild(banner);
    }
    banner.hidden=false;if(updateActions)updateActions.hidden=false;
    if(updateTitle)updateTitle.textContent="Có bản cập nhật mới! ✨";
    if(updateMessage)updateMessage.textContent="US STAR CARDS cần tải phiên bản mới để đọc đúng ảnh và audio đã khôi phục. Dữ liệu bộ sưu tập hiện tại sẽ không bị xóa.";
    updateButton.disabled=false;updateButton.textContent="Cập nhật ngay";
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
      if(activationTimer)window.clearTimeout(activationTimer);
      reloading=true;location.reload();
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