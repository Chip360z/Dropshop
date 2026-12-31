/**
 * MIX-PROMOÇÃO - Registro do Service Worker e Botão de Instalação do App (PWA)
 */
(function () {
  "use strict";

  const APP_VERSION = "V1.0.20";
  if (typeof window !== "undefined") window.APP_VERSION = APP_VERSION;

  if (typeof window === "undefined") return;

  function showUpdateToast(versionText) {
    if (document.getElementById("pwaUpdateToast")) return;
    const toast = document.createElement("div");
    toast.id = "pwaUpdateToast";
    toast.style.cssText = [
      "position:fixed",
      "top:16px",
      "left:50%",
      "transform:translateX(-50%)",
      "z-index:10000",
      "display:flex",
      "align-items:center",
      "gap:10px",
      "padding:10px 16px",
      "border-radius:14px",
      "background:linear-gradient(135deg,#0f172a,#1e293b)",
      "color:#ffffff",
      "border:1px solid rgba(245,158,11,0.55)",
      "box-shadow:0 12px 30px rgba(0,0,0,0.4)",
      "font-family:'Segoe UI',sans-serif",
      "font-size:0.88rem",
      "font-weight:600",
      "max-width:92vw"
    ].join(";");

    toast.innerHTML = `
      <span>🚀 Nova atualização disponível (${versionText})!</span>
      <button id="btnPwaReload" type="button" style="background:#f59e0b;color:#050a14;border:none;border-radius:8px;padding:6px 12px;font-weight:800;cursor:pointer;">Atualizar</button>
      <button id="btnPwaCloseToast" type="button" style="background:transparent;color:#94a3b8;border:none;font-size:1.1rem;cursor:pointer;">&times;</button>
    `;

    document.body.appendChild(toast);
    toast.querySelector("#btnPwaReload").addEventListener("click", () => window.location.reload());
    toast.querySelector("#btnPwaCloseToast").addEventListener("click", () => toast.remove());
  }

  // Registra Service Worker em ambientes http/https e detecta atualizações
  if ("serviceWorker" in navigator && /^https?:$/.test(window.location.protocol)) {
    window.addEventListener("load", () => {
      const lastSeen = localStorage.getItem("mix_site_version");
      if (lastSeen && lastSeen !== APP_VERSION) {
        showUpdateToast(APP_VERSION);
      }
      localStorage.setItem("mix_site_version", APP_VERSION);

      navigator.serviceWorker.register("./sw.js").then((reg) => {
        reg.addEventListener("updatefound", () => {
          const newWorker = reg.installing;
          if (!newWorker) return;
          newWorker.addEventListener("statechange", () => {
            if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
              showUpdateToast(APP_VERSION);
            }
          });
        });
      }).catch(() => {});
    });
  }

  let deferredPrompt = null;
  let bannerEl = null;

  function isStandalone() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true
    );
  }

  function removeBanner() {
    if (bannerEl && bannerEl.parentNode) {
      bannerEl.parentNode.removeChild(bannerEl);
    }
    bannerEl = null;
  }

  function showInstallBanner() {
    if (isStandalone() || bannerEl || sessionStorage.getItem("pwa_dismissed") === "1") return;

    bannerEl = document.createElement("div");
    bannerEl.id = "pwaInstallBanner";
    bannerEl.style.cssText = [
      "position:fixed",
      "left:18px",
      "bottom:18px",
      "z-index:9998",
      "display:flex",
      "align-items:center",
      "gap:10px",
      "padding:10px 14px",
      "border-radius:999px",
      "background:linear-gradient(135deg,#0f172a,#312e81)",
      "color:#ffffff",
      "border:1px solid rgba(139,92,246,0.45)",
      "box-shadow:0 10px 28px rgba(15,23,42,0.45)",
      "font-family:'Segoe UI',sans-serif",
      "font-size:0.88rem",
      "font-weight:600"
    ].join(";");

    const btnInstall = document.createElement("button");
    btnInstall.type = "button";
    btnInstall.innerHTML = `<i class="fa-solid fa-mobile-screen-button"></i> Instalar App <small style="opacity:0.8;font-weight:600;margin-left:4px;">${APP_VERSION}</small>`;
    btnInstall.style.cssText = [
      "background:linear-gradient(135deg,#8b5cf6,#6366f1)",
      "color:#ffffff",
      "border:none",
      "border-radius:999px",
      "padding:7px 14px",
      "font-size:0.84rem",
      "font-weight:700",
      "cursor:pointer",
      "display:inline-flex",
      "align-items:center",
      "gap:6px"
    ].join(";");

    btnInstall.addEventListener("click", async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      try {
        await deferredPrompt.userChoice;
      } catch (_) {}
      deferredPrompt = null;
      removeBanner();
    });

    const btnClose = document.createElement("button");
    btnClose.type = "button";
    btnClose.setAttribute("aria-label", "Fechar aviso de instalação");
    btnClose.textContent = "×";
    btnClose.style.cssText = [
      "background:transparent",
      "color:rgba(255,255,255,0.75)",
      "border:none",
      "font-size:1.2rem",
      "line-height:1",
      "cursor:pointer",
      "padding:0 4px"
    ].join(";");

    btnClose.addEventListener("click", () => {
      sessionStorage.setItem("pwa_dismissed", "1");
      removeBanner();
    });

    bannerEl.appendChild(btnInstall);
    bannerEl.appendChild(btnClose);
    document.body.appendChild(bannerEl);
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", showInstallBanner, { once: true });
    } else {
      showInstallBanner();
    }
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    removeBanner();
  });
})();
