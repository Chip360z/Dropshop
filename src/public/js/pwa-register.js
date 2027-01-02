/**
 * MIX-PROMOÇÃO - Registro do Service Worker e Instalação Direta (PWA sem Play Store / sem APK)
 */
(function () {
  "use strict";

  const APP_VERSION = "V1.0.100";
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

  // ===== Popup Estilizado de Marketing para Download & Instalação do APK =====
  function showApkMarketingPopup(forceOpen) {
    if (isStandalone()) return;
    if (!forceOpen && sessionStorage.getItem("mix_apk_popup_seen") === "1") return;
    if (document.getElementById("apkMarketingOverlay")) return;

    sessionStorage.setItem("mix_apk_popup_seen", "1");

    const overlay = document.createElement("div");
    overlay.id = "apkMarketingOverlay";
    overlay.style.cssText = [
      "position:fixed",
      "inset:0",
      "z-index:10050",
      "background:rgba(5,10,20,0.72)",
      "backdrop-filter:blur(6px)",
      "display:flex",
      "align-items:center",
      "justify-content:center",
      "padding:16px",
      "font-family:'Segoe UI',system-ui,sans-serif"
    ].join(";");

    const card = document.createElement("div");
    card.style.cssText = [
      "width:100%",
      "max-width:420px",
      "background:linear-gradient(145deg,#0f172a 0%,#1e1b4b 60%,#050a14 100%)",
      "color:#ffffff",
      "border-radius:24px",
      "padding:24px 22px",
      "border:1px solid rgba(245,158,11,0.45)",
      "box-shadow:0 24px 60px rgba(0,0,0,0.55)",
      "position:relative",
      "text-align:center"
    ].join(";");

    card.innerHTML = `
      <button id="apkPopupClose" type="button" aria-label="Fechar" style="position:absolute;top:14px;right:14px;width:32px;height:32px;border-radius:50%;border:none;background:rgba(255,255,255,0.1);color:#cbd5e1;font-size:1.25rem;cursor:pointer;">&times;</button>
      <div style="display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;background:rgba(245,158,11,0.16);border:1px solid rgba(245,158,11,0.45);color:#fbbf24;font-size:0.75rem;font-weight:800;letter-spacing:0.05em;margin-bottom:12px;">
        <i class="fa-solid fa-bolt"></i> APP OFICIAL • ${APP_VERSION}
      </div>
      <div style="font-size:clamp(1rem, 3.6vw, 1.22rem);font-weight:900;line-height:1.25;margin-bottom:8px;white-space:nowrap;">
        🛒 <span style="color:#fff;">MIX</span><span style="color:#f59e0b;">PROMOÇÃO</span> <span style="color:#f8fafc;">no seu Celular!</span>
      </div>
      <p style="font-size:0.9rem;color:#cbd5e1;line-height:1.5;margin-bottom:14px;">
        Instale o aplicativo oficial direto no seu celular com 1 toque — sem Play Store e sem baixar arquivo!
      </p>
      <div style="text-align:left;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:12px 14px;font-size:0.83rem;color:#e2e8f0;display:flex;flex-direction:column;gap:7px;margin-bottom:16px;">
        <div>✅ <strong>Instalação Instantânea</strong> direto pelo navegador</div>
        <div>✅ <strong>Ofertas Relâmpago</strong> e produtos atualizados ao vivo</div>
        <div>✅ <strong>10% OFF no PIX</strong> e até <strong>12x sem juros</strong></div>
        <div>🔒 <strong>App Oficial Seguro</strong> na tela inicial do seu celular</div>
      </div>
      <button id="apkPopupDownloadBtn" type="button" style="width:100%;padding:13px 18px;border:none;border-radius:14px;background:linear-gradient(135deg,#f59e0b,#d97706);color:#050a14;font-size:0.98rem;font-weight:900;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 8px 24px rgba(245,158,11,0.4);">
        <i class="fa-solid fa-mobile-screen-button" style="font-size:1.15rem;"></i> Instalar App Agora
      </button>
      <button id="apkPopupLaterBtn" type="button" style="margin-top:10px;background:transparent;border:none;color:#94a3b8;font-size:0.82rem;cursor:pointer;">
        Continuar no site por enquanto
      </button>
    `;

    overlay.appendChild(card);
    document.body.appendChild(overlay);

    const closePopup = () => {
      overlay.remove();
      setTimeout(() => showWelcomeCouponPopup(), 600);
    };
    card.querySelector("#apkPopupClose").addEventListener("click", closePopup);
    card.querySelector("#apkPopupLaterBtn").addEventListener("click", closePopup);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closePopup();
    });

    const btnDown = card.querySelector("#apkPopupDownloadBtn");
    btnDown.addEventListener("click", async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        try {
          const choice = await deferredPrompt.userChoice;
          if (choice && choice.outcome === "accepted") {
            deferredPrompt = null;
            overlay.remove();
            showInstallSuccessPopup();
            return;
          }
        } catch (_) {}
        deferredPrompt = null;
      }
      overlay.remove();
      showInstallTutorialPopup();
    });
  }

  function showInstallSuccessPopup() {
    if (document.getElementById("pwaTutorialOverlay")) return;
    const overlay = document.createElement("div");
    overlay.id = "pwaTutorialOverlay";
    overlay.style.cssText = "position:fixed;inset:0;z-index:10060;background:rgba(5,10,20,0.78);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:16px;font-family:'Segoe UI',system-ui,sans-serif;";
    overlay.innerHTML = `
      <div style="width:100%;max-width:400px;background:linear-gradient(145deg,#0f172a,#064e3b);color:#fff;border-radius:24px;padding:26px 22px;border:1px solid rgba(16,185,129,0.55);box-shadow:0 24px 60px rgba(0,0,0,0.6);text-align:center;">
        <div style="width:58px;height:58px;margin:0 auto 14px;border-radius:50%;background:rgba(16,185,129,0.2);border:2px solid #10b981;display:flex;align-items:center;justify-content:center;font-size:1.6rem;color:#34d399;">
          <i class="fa-solid fa-check"></i>
        </div>
        <h3 style="margin:0 0 8px;font-size:1.25rem;font-weight:900;">App Instalado com Sucesso!</h3>
        <p style="margin:0 0 18px;font-size:0.88rem;color:#d1fae5;line-height:1.5;">
          O ícone da <strong>MIX-PROMOÇÃO</strong> já está sendo adicionado à tela inicial do seu celular. Você já pode abrir direto por lá!
        </p>
        <button id="btnCloseInstallSuccess" type="button" style="width:100%;padding:12px;border:none;border-radius:12px;background:#10b981;color:#052e16;font-weight:900;font-size:0.95rem;cursor:pointer;">
          Perfeito!
        </button>
      </div>
    `;
    document.body.appendChild(overlay);
    const fechar = () => overlay.remove();
    overlay.querySelector("#btnCloseInstallSuccess").addEventListener("click", fechar);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) fechar(); });
  }

  function showInstallTutorialPopup() {
    if (document.getElementById("pwaTutorialOverlay")) return;
    const ua = navigator.userAgent || "";
    const isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const isAndroid = /Android/i.test(ua);
    const tabInicial = isIOS ? "ios" : (isAndroid ? "android" : "android");

    const overlay = document.createElement("div");
    overlay.id = "pwaTutorialOverlay";
    overlay.style.cssText = "position:fixed;inset:0;z-index:10060;background:rgba(5,10,20,0.8);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:16px;font-family:'Segoe UI',system-ui,sans-serif;";

    const card = document.createElement("div");
    card.style.cssText = "width:100%;max-width:440px;background:linear-gradient(145deg,#0f172a 0%,#1e1b4b 60%,#050a14 100%);color:#ffffff;border-radius:24px;padding:24px 20px;border:1px solid rgba(56,189,248,0.45);box-shadow:0 24px 60px rgba(0,0,0,0.65);position:relative;max-height:90vh;overflow-y:auto;";

    card.innerHTML = `
      <button id="tutCloseBtn" type="button" aria-label="Fechar" style="position:absolute;top:14px;right:14px;width:32px;height:32px;border-radius:50%;border:none;background:rgba(255,255,255,0.1);color:#cbd5e1;font-size:1.25rem;cursor:pointer;">&times;</button>
      <div style="text-align:center;margin-bottom:14px;">
        <div style="display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;background:rgba(56,189,248,0.15);border:1px solid rgba(56,189,248,0.45);color:#38bdf8;font-size:0.74rem;font-weight:800;letter-spacing:0.04em;margin-bottom:10px;">
          <i class="fa-solid fa-graduation-cap"></i> TUTORIAL RÁPIDO DE INSTALAÇÃO
        </div>
        <h3 style="margin:0 0 6px;font-size:1.2rem;font-weight:900;">Como Instalar o App no Celular</h3>
        <p style="margin:0;font-size:0.84rem;color:#cbd5e1;">Sem Play Store e sem baixar nenhum arquivo. Leva apenas 5 segundos:</p>
      </div>

      <div style="display:flex;gap:8px;margin-bottom:14px;">
        <button type="button" class="tut-tab-btn" data-tab="android" style="flex:1;padding:9px 10px;border-radius:12px;border:1px solid rgba(255,255,255,0.15);background:${tabInicial === "android" ? "linear-gradient(135deg,#10b981,#059669)" : "rgba(255,255,255,0.06)"};color:#fff;font-weight:800;font-size:0.82rem;cursor:pointer;">
          <i class="fa-brands fa-android"></i> Android (Chrome)
        </button>
        <button type="button" class="tut-tab-btn" data-tab="ios" style="flex:1;padding:9px 10px;border-radius:12px;border:1px solid rgba(255,255,255,0.15);background:${tabInicial === "ios" ? "linear-gradient(135deg,#38bdf8,#6366f1)" : "rgba(255,255,255,0.06)"};color:#fff;font-weight:800;font-size:0.82rem;cursor:pointer;">
          <i class="fa-brands fa-apple"></i> iPhone (Safari)
        </button>
      </div>

      <div id="tutBodyAndroid" style="display:${tabInicial === "android" ? "flex" : "none"};flex-direction:column;gap:10px;margin-bottom:16px;">
        <div style="display:flex;gap:12px;align-items:flex-start;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:11px 13px;">
          <span style="min-width:26px;height:26px;border-radius:50%;background:#10b981;color:#052e16;font-weight:900;font-size:0.85rem;display:flex;align-items:center;justify-content:center;">1</span>
          <div style="font-size:0.84rem;line-height:1.45;">
            Toque nos <strong>3 pontinhos (⋮)</strong> no canto superior direito do navegador <strong>Chrome</strong>.
          </div>
        </div>
        <div style="display:flex;gap:12px;align-items:flex-start;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:11px 13px;">
          <span style="min-width:26px;height:26px;border-radius:50%;background:#10b981;color:#052e16;font-weight:900;font-size:0.85rem;display:flex;align-items:center;justify-content:center;">2</span>
          <div style="font-size:0.84rem;line-height:1.45;">
            Escolha a opção <strong>"Instalar aplicativo"</strong> ou <strong>"Adicionar à tela inicial"</strong>.
          </div>
        </div>
        <div style="display:flex;gap:12px;align-items:flex-start;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:11px 13px;">
          <span style="min-width:26px;height:26px;border-radius:50%;background:#10b981;color:#052e16;font-weight:900;font-size:0.85rem;display:flex;align-items:center;justify-content:center;">3</span>
          <div style="font-size:0.84rem;line-height:1.45;">
            Toque em <strong>"Instalar"</strong>. Pronto! O ícone da <strong>MIX-PROMOÇÃO</strong> vai aparecer junto dos seus apps.
          </div>
        </div>
      </div>

      <div id="tutBodyIos" style="display:${tabInicial === "ios" ? "flex" : "none"};flex-direction:column;gap:10px;margin-bottom:16px;">
        <div style="display:flex;gap:12px;align-items:flex-start;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:11px 13px;">
          <span style="min-width:26px;height:26px;border-radius:50%;background:#38bdf8;color:#082f49;font-weight:900;font-size:0.85rem;display:flex;align-items:center;justify-content:center;">1</span>
          <div style="font-size:0.84rem;line-height:1.45;">
            No navegador <strong>Safari</strong>, toque no ícone de <strong>Compartilhar (↑)</strong> na barra inferior.
          </div>
        </div>
        <div style="display:flex;gap:12px;align-items:flex-start;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:11px 13px;">
          <span style="min-width:26px;height:26px;border-radius:50%;background:#38bdf8;color:#082f49;font-weight:900;font-size:0.85rem;display:flex;align-items:center;justify-content:center;">2</span>
          <div style="font-size:0.84rem;line-height:1.45;">
            Role para baixo e toque em <strong>"Adicionar à Tela de Início" (+)</strong>.
          </div>
        </div>
        <div style="display:flex;gap:12px;align-items:flex-start;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:11px 13px;">
          <span style="min-width:26px;height:26px;border-radius:50%;background:#38bdf8;color:#082f49;font-weight:900;font-size:0.85rem;display:flex;align-items:center;justify-content:center;">3</span>
          <div style="font-size:0.84rem;line-height:1.45;">
            Toque em <strong>"Adicionar"</strong> no canto superior direito. O app ficará salvo na tela do seu iPhone!
          </div>
        </div>
      </div>

      <button id="tutDoneBtn" type="button" style="width:100%;padding:13px 18px;border:none;border-radius:14px;background:linear-gradient(135deg,#f59e0b,#d97706);color:#050a14;font-size:0.95rem;font-weight:900;cursor:pointer;box-shadow:0 8px 24px rgba(245,158,11,0.35);">
        ✅ Entendi, vou instalar agora!
      </button>
    `;

    overlay.appendChild(card);
    document.body.appendChild(overlay);

    const fecharTutorial = () => {
      overlay.remove();
      setTimeout(() => showWelcomeCouponPopup(), 500);
    };
    card.querySelector("#tutCloseBtn").addEventListener("click", fecharTutorial);
    card.querySelector("#tutDoneBtn").addEventListener("click", fecharTutorial);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) fecharTutorial(); });

    const btnAndroid = card.querySelector('[data-tab="android"]');
    const btnIos = card.querySelector('[data-tab="ios"]');
    const bodyAndroid = card.querySelector("#tutBodyAndroid");
    const bodyIos = card.querySelector("#tutBodyIos");

    btnAndroid.addEventListener("click", () => {
      bodyAndroid.style.display = "flex";
      bodyIos.style.display = "none";
      btnAndroid.style.background = "linear-gradient(135deg,#10b981,#059669)";
      btnIos.style.background = "rgba(255,255,255,0.06)";
    });
    btnIos.addEventListener("click", () => {
      bodyAndroid.style.display = "none";
      bodyIos.style.display = "flex";
      btnIos.style.background = "linear-gradient(135deg,#38bdf8,#6366f1)";
      btnAndroid.style.background = "rgba(255,255,255,0.06)";
    });
  }

  function removeBanner() {
    if (bannerEl && bannerEl.parentNode) {
      bannerEl.parentNode.removeChild(bannerEl);
    }
    bannerEl = null;
  }

  function showFloatingAppButton() {
    if (isStandalone() || bannerEl) return;

    bannerEl = document.createElement("div");
    bannerEl.id = "pwaInstallBanner";
    bannerEl.style.cssText = [
      "position:fixed",
      "left:18px",
      "bottom:18px",
      "z-index:9998",
      "display:flex",
      "align-items:center",
      "gap:8px",
      "padding:8px 12px",
      "border-radius:999px",
      "background:linear-gradient(135deg,#0f172a,#1e1b4b)",
      "color:#ffffff",
      "border:1px solid rgba(245,158,11,0.45)",
      "box-shadow:0 10px 28px rgba(15,23,42,0.45)",
      "font-family:'Segoe UI',sans-serif"
    ].join(";");

    const btnInstall = document.createElement("button");
    btnInstall.type = "button";
    btnInstall.innerHTML = `<i class="fa-solid fa-mobile-screen-button"></i> Instalar App <small style="opacity:0.85;font-weight:700;margin-left:4px;">${APP_VERSION}</small>`;
    btnInstall.style.cssText = [
      "background:linear-gradient(135deg,#f59e0b,#d97706)",
      "color:#050a14",
      "border:none",
      "border-radius:999px",
      "padding:7px 14px",
      "font-size:0.84rem",
      "font-weight:800",
      "cursor:pointer",
      "display:inline-flex",
      "align-items:center",
      "gap:6px"
    ].join(";");

    btnInstall.addEventListener("click", async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        try {
          const choice = await deferredPrompt.userChoice;
          if (choice && choice.outcome === "accepted") {
            deferredPrompt = null;
            removeBanner();
            return;
          }
        } catch (_) {}
        deferredPrompt = null;
      }
      showApkMarketingPopup(true);
    });

    const btnClose = document.createElement("button");
    btnClose.type = "button";
    btnClose.setAttribute("aria-label", "Fechar");
    btnClose.textContent = "×";
    btnClose.style.cssText = "background:transparent;color:rgba(255,255,255,0.75);border:none;font-size:1.2rem;line-height:1;cursor:pointer;padding:0 4px;";
    btnClose.addEventListener("click", removeBanner);

    bannerEl.appendChild(btnInstall);
    bannerEl.appendChild(btnClose);
    document.body.appendChild(bannerEl);
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    showFloatingAppButton();
    const btnPopup = document.getElementById("apkPopupDownloadBtn");
    if (btnPopup) {
      btnPopup.innerHTML = `<i class="fa-solid fa-mobile-screen-button" style="font-size:1.15rem;"></i> Instalar App Agora (1 Toque)`;
    }
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    removeBanner();
  });

  // ===== Notificações Periódicas de Cupons (até 10% OFF) no Site =====
  const SITE_COUPONS = [
    { code: "PROMO10", pct: 10, text: "Ganhe 10% OFF na sua compra!" },
    { code: "BEMVINDO", pct: 10, text: "10% OFF especial de boas-vindas!" },
    { code: "DROPSHOP10", pct: 10, text: "Cupom ativo: 10% de desconto!" },
    { code: "DESCONTO5", pct: 5, text: "Use agora e ganhe 5% OFF!" }
  ];
  let couponIndex = 0;

  function showSiteCouponToast() {
    if (document.getElementById("siteCouponToast")) return;
    const item = SITE_COUPONS[couponIndex % SITE_COUPONS.length];
    couponIndex += 1;

    const toast = document.createElement("div");
    toast.id = "siteCouponToast";
    toast.style.cssText = [
      "position:fixed",
      "left:18px",
      "bottom:18px",
      "z-index:9997",
      "display:flex",
      "align-items:center",
      "gap:10px",
      "padding:10px 14px",
      "border-radius:14px",
      "background:linear-gradient(135deg,#0f172a,#1e1b4b)",
      "color:#ffffff",
      "border:1px solid rgba(245,158,11,0.55)",
      "box-shadow:0 12px 28px rgba(0,0,0,0.4)",
      "font-family:'Segoe UI',sans-serif",
      "font-size:0.84rem",
      "max-width:92vw"
    ].join(";");

    toast.innerHTML = `
      <span>🎟️ <strong>${item.code}</strong> • ${item.text}</span>
      <button id="btnCopySiteCoupon" type="button" style="background:#f59e0b;color:#050a14;border:none;border-radius:8px;padding:6px 10px;font-weight:800;font-size:0.78rem;cursor:pointer;white-space:nowrap;">Usar Cupom</button>
      <button id="btnCloseSiteCoupon" type="button" style="background:transparent;color:#94a3b8;border:none;font-size:1.1rem;cursor:pointer;">&times;</button>
    `;

    document.body.appendChild(toast);

    toast.querySelector("#btnCopySiteCoupon").addEventListener("click", () => {
      try {
        localStorage.setItem("cupomAplicado", item.code);
        if (navigator.clipboard) navigator.clipboard.writeText(item.code).catch(() => {});
      } catch (_) {}
      toast.querySelector("#btnCopySiteCoupon").textContent = "Aplicado!";
      setTimeout(() => toast.remove(), 1400);
    });
    toast.querySelector("#btnCloseSiteCoupon").addEventListener("click", () => toast.remove());
    setTimeout(() => { if (toast.parentNode) toast.remove(); }, 12000);
  }

  // ===== Popup Estilizado de Boas-Vindas (Cupom BEMVINDO - 10% OFF) =====
  function showWelcomeCouponPopup() {
    if (sessionStorage.getItem("mix_welcome_popup_seen") === "1") return;
    if (document.getElementById("apkMarketingOverlay") || document.getElementById("welcomeCouponOverlay")) return;
    sessionStorage.setItem("mix_welcome_popup_seen", "1");

    const overlay = document.createElement("div");
    overlay.id = "welcomeCouponOverlay";
    overlay.style.cssText = [
      "position:fixed",
      "inset:0",
      "z-index:10045",
      "background:rgba(5,10,20,0.72)",
      "backdrop-filter:blur(6px)",
      "display:flex",
      "align-items:center",
      "justify-content:center",
      "padding:16px",
      "font-family:'Segoe UI',system-ui,sans-serif"
    ].join(";");

    const card = document.createElement("div");
    card.style.cssText = [
      "width:100%",
      "max-width:400px",
      "background:linear-gradient(145deg,#0f172a 0%,#1e1b4b 55%,#050a14 100%)",
      "color:#ffffff",
      "border-radius:24px",
      "padding:26px 22px",
      "border:1px solid rgba(16,185,129,0.5)",
      "box-shadow:0 24px 60px rgba(0,0,0,0.55)",
      "position:relative",
      "text-align:center"
    ].join(";");

    card.innerHTML = `
      <button id="welcomeCloseBtn" type="button" aria-label="Fechar" style="position:absolute;top:14px;right:14px;width:32px;height:32px;border-radius:50%;border:none;background:rgba(255,255,255,0.1);color:#cbd5e1;font-size:1.25rem;cursor:pointer;">&times;</button>
      <div style="display:inline-flex;align-items:center;gap:6px;padding:5px 14px;border-radius:999px;background:rgba(16,185,129,0.16);border:1px solid rgba(16,185,129,0.45);color:#34d399;font-size:0.76rem;font-weight:800;letter-spacing:0.06em;margin-bottom:12px;">
        🎁 PRESENTE DE BOAS-VINDAS
      </div>
      <h2 style="font-size:clamp(1.1rem, 3.8vw, 1.32rem);font-weight:900;margin:0 0 8px;line-height:1.25;white-space:nowrap;">
        Ganhe <span style="color:#fbbf24;">10% OFF</span> na sua compra!
      </h2>
      <p style="font-size:0.88rem;color:#cbd5e1;margin:0 0 16px;line-height:1.5;">
        Use o código exclusivo abaixo no seu carrinho e aproveite o desconto imediato em qualquer produto da loja:
      </p>
      <div style="background:rgba(245,158,11,0.12);border:2px dashed #f59e0b;border-radius:16px;padding:14px;margin-bottom:16px;">
        <div style="font-size:0.72rem;color:#fbbf24;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;margin-bottom:4px;">Código do Cupom</div>
        <div style="font-size:1.65rem;font-weight:900;letter-spacing:0.12em;color:#ffffff;">BEMVINDO</div>
      </div>
      <button id="welcomeApplyBtn" type="button" style="width:100%;padding:13px 18px;border:none;border-radius:14px;background:linear-gradient(135deg,#10b981,#059669);color:#ffffff;font-size:0.96rem;font-weight:800;cursor:pointer;box-shadow:0 8px 22px rgba(16,185,129,0.38);">
        ✨ Copiar e Ativar 10% OFF
      </button>
      <div id="welcomeSuccessMsg" style="display:none;margin-top:10px;font-size:0.84rem;font-weight:700;color:#34d399;">
        ✅ Cupom BEMVINDO ativado! Ele já será aplicado no seu carrinho.
      </div>
    `;

    overlay.appendChild(card);
    document.body.appendChild(overlay);

    const close = () => overlay.remove();
    card.querySelector("#welcomeCloseBtn").addEventListener("click", close);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });

    card.querySelector("#welcomeApplyBtn").addEventListener("click", () => {
      try {
        localStorage.setItem("cupomAplicado", "BEMVINDO");
        if (navigator.clipboard) navigator.clipboard.writeText("BEMVINDO").catch(() => {});
      } catch (_) {}
      const msg = card.querySelector("#welcomeSuccessMsg");
      if (msg) msg.style.display = "block";
      setTimeout(close, 1500);
    });
  }

  function startSiteCouponNotifications() {
    setTimeout(showWelcomeCouponPopup, 3000);
    setTimeout(showSiteCouponToast, 15000);
    setInterval(showSiteCouponToast, 45000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      setTimeout(() => showApkMarketingPopup(false), 1200);
      startSiteCouponNotifications();
    });
  } else {
    setTimeout(() => showApkMarketingPopup(false), 1200);
    startSiteCouponNotifications();
  }
})();
