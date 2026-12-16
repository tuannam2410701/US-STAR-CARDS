/* pwa.js — Đăng ký Service Worker và hỏi người chơi trước khi cập nhật.
   Không đọc, sửa hoặc xóa localStorage / IndexedDB của trò chơi. */
(function setupAppUpdates(){
  if (!("serviceWorker" in navigator)) return;
  if (location.protocol !== "https:" && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") return;

  let registrationRef = null;
  let acceptedUpdate = false;
  let reloading = false;
  let banner = null;
  let updateButton = null;

  function hideBanner(){
    if (banner) banner.hidden = true;
  }

  function showUpdateBanner(){
    if (!document.body) return;
    if (!banner){
      banner = document.createElement("aside");
      banner.className = "app-update-banner";
      banner.setAttribute("role", "dialog");
      banner.setAttribute("aria-modal", "false");
      banner.setAttribute("aria-labelledby", "appUpdateTitle");
      banner.setAttribute("aria-describedby", "appUpdateMessage");

      const copy = document.createElement("div");
      copy.className = "app-update-copy";
      const title = document.createElement("p");
      title.className = "app-update-title";
      title.id = "appUpdateTitle";
      title.textContent = "Có bản cập nhật mới! ✨";
      const message = document.createElement("p");
      message.className = "app-update-message";
      message.id = "appUpdateMessage";
      message.textContent = "US STAR CARDS đã có phiên bản mới. Bạn có muốn cập nhật ngay không? Dữ liệu bộ sưu tập của bạn vẫn được giữ nguyên.";
      copy.append(title, message);

      const actions = document.createElement("div");
      actions.className = "app-update-actions";
      updateButton = document.createElement("button");
      updateButton.type = "button";
      updateButton.className = "app-update-button app-update-button-primary";
      updateButton.textContent = "Cập nhật ngay";
      updateButton.addEventListener("click", async () => {
        if (!registrationRef) return;
        acceptedUpdate = true;
        updateButton.disabled = true;
        updateButton.textContent = "Đang cập nhật…";
        let waitingWorker = registrationRef.waiting;
        if (!waitingWorker){
          try { await registrationRef.update(); } catch (error) {
            console.warn("Không kiểm tra lại được bản cập nhật:", error);
          }
          waitingWorker = registrationRef.waiting;
        }
        if (waitingWorker){
          waitingWorker.postMessage({type: "SKIP_WAITING"});
        } else {
          acceptedUpdate = false;
          updateButton.disabled = false;
          updateButton.textContent = "Thử lại";
        }
      });

      const laterButton = document.createElement("button");
      laterButton.type = "button";
      laterButton.className = "app-update-button app-update-button-secondary";
      laterButton.textContent = "Để sau";
      laterButton.addEventListener("click", hideBanner);
      actions.append(updateButton, laterButton);
      banner.append(copy, actions);
      document.body.appendChild(banner);
    }
    banner.hidden = false;
    updateButton.disabled = false;
    updateButton.textContent = "Cập nhật ngay";
  }

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (acceptedUpdate && !reloading){
      reloading = true;
      location.reload();
    }
  });

  navigator.serviceWorker.register("./service-worker.js", {updateViaCache: "none"})
    .then((registration) => {
      registrationRef = registration;

      function checkForWaitingUpdate(){
        if (registration.waiting && navigator.serviceWorker.controller){
          showUpdateBanner();
        }
      }

      function watchInstallingWorker(){
        const installing = registration.installing;
        if (!installing) return;
        installing.addEventListener("statechange", () => {
          if (installing.state === "installed" && navigator.serviceWorker.controller){
            showUpdateBanner();
          }
        });
      }

      registration.addEventListener("updatefound", watchInstallingWorker);
      checkForWaitingUpdate();
      watchInstallingWorker();

      // Kiểm tra ngay khi mở trang; không tự cài đặt khi người chơi chưa đồng ý.
      async function checkForUpdates(){
        try {
          await registration.update();
          checkForWaitingUpdate();
          watchInstallingWorker();
        } catch (error) {
          console.info("Chưa thể kiểm tra bản cập nhật:", error);
        }
      }

      checkForUpdates();

      // Nếu trang vẫn mở khi có bản phát hành mới, kiểm tra lại định kỳ.
      // Đồng thời kiểm tra ngay khi người chơi quay lại tab hoặc cửa sổ.
      window.setInterval(() => {
        if (document.visibilityState === "visible") checkForUpdates();
      }, 60 * 1000);

      window.addEventListener("focus", checkForUpdates);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") checkForUpdates();
      });
    })
    .catch((error) => console.warn("Không thể bật tính năng cập nhật của app:", error));
})();
