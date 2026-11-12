/* device-mode.js
   Detecta o tipo de aparelho e marca <html> com:
     data-device="mobile" | "tablet" | "desktop"
     data-os="ios" | "android" | "other"
     data-touch="true" | "false"
     data-orientation="portrait" | "landscape"
   Atualiza sozinho ao girar o aparelho ou redimensionar a janela.
   Carregar no <head>, antes dos CSS, para evitar "piscada" de layout. */
(function () {
  var root = document.documentElement;

  function detectarOS() {
    var ua = navigator.userAgent || "";
    // iPadOS 13+ se identifica como Mac, mas tem tela touch
    var ipadOS = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
    if (/iPhone|iPad|iPod/i.test(ua) || ipadOS) return "ios";
    if (/Android/i.test(ua)) return "android";
    return "other";
  }

  function detectarTipo() {
    var ua = navigator.userAgent || "";
    var largura = Math.min(window.innerWidth || 0, screen.width || 9999) || window.innerWidth;
    var larguraJanela = window.innerWidth || document.documentElement.clientWidth;
    var touch = (navigator.maxTouchPoints || 0) > 0 || "ontouchstart" in window;

    // Tablets: iPad, Android sem "Mobile", ou touch com tela média
    var ehTabletUA = /iPad|Tablet|PlayBook|Silk/i.test(ua) ||
      (/Android/i.test(ua) && !/Mobile/i.test(ua)) ||
      (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    var ehCelularUA = /iPhone|iPod|Android.*Mobile|Windows Phone|Mobile/i.test(ua);

    // Pela largura da janela (vale para computador com janela estreita também)
    if (larguraJanela <= 767) return "mobile";
    if (larguraJanela <= 1024) return "tablet";

    // Janela larga: se o aparelho é tablet/celular de verdade, respeita o aparelho
    if (touch && ehTabletUA && larguraJanela <= 1366) return "tablet";
    if (touch && ehCelularUA && larguraJanela <= 1024) return "mobile";
    return "desktop";
  }

  /* ---------- Barra de navegação inferior (tema mobile) ---------- */
  function ehPaginaAdmin() {
    var p = (location.pathname || "").toLowerCase();
    return /admin|funcionario|login|cadastro/.test(p);
  }

  function atualizarBarraInferior(tipo) {
    var existente = document.getElementById("mobileBottomNav");
    var deve = tipo === "mobile" && !ehPaginaAdmin() && document.body;
    if (!deve) {
      if (existente) existente.remove();
      if (document.body) document.body.classList.remove("has-mobile-nav");
      return;
    }
    if (existente) { atualizarBadge(); return; }

    var arq = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    var itens = [
      { href: "./index.html", icone: "fa-house", texto: "Início", ids: ["index.html", ""] },
      { href: "./loja.html", icone: "fa-store", texto: "Loja", ids: ["loja.html"] },
      { href: "./carrinho.html", icone: "fa-cart-shopping", texto: "Carrinho", ids: ["carrinho.html"], badge: true },
      { href: "./meu-perfil.html", icone: "fa-user", texto: "Conta", ids: ["meu-perfil.html"] }
    ];
    var nav = document.createElement("nav");
    nav.id = "mobileBottomNav";
    nav.className = "mobile-bottom-nav";
    nav.setAttribute("aria-label", "Navegação rápida");
    nav.innerHTML = itens.map(function (i) {
      var ativo = i.ids.indexOf(arq) !== -1 ? " active" : "";
      return '<a href="' + i.href + '" class="' + ativo.trim() + '">' +
        '<i class="fa-solid ' + i.icone + '" aria-hidden="true"></i><span>' + i.texto + '</span>' +
        (i.badge ? '<span class="mbn-badge" id="mbnCartBadge" style="display:none">0</span>' : "") + '</a>';
    }).join("");
    document.body.appendChild(nav);
    document.body.classList.add("has-mobile-nav");
    atualizarBadge();
  }

  function atualizarBadge() {
    var b = document.getElementById("mbnCartBadge");
    var c = document.getElementById("cart-count");
    if (!b) return;
    var n = c ? parseInt(c.textContent, 10) || 0 : 0;
    b.textContent = n;
    b.style.display = n > 0 ? "inline-flex" : "none";
  }

  function iniciarBarra() {
    atualizarBarraInferior(root.getAttribute("data-device"));
    // o contador do carrinho é preenchido depois pelo carrinho.js
    setInterval(atualizarBadge, 1500);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciarBarra);
  else iniciarBarra();

  function aplicar() {
    var tipo = detectarTipo();
    var touch = (navigator.maxTouchPoints || 0) > 0 || "ontouchstart" in window;
    var orient = (window.innerHeight >= window.innerWidth) ? "portrait" : "landscape";

    root.setAttribute("data-device", tipo);
    root.setAttribute("data-os", detectarOS());
    root.setAttribute("data-touch", touch ? "true" : "false");
    root.setAttribute("data-orientation", orient);

    // Classes de apoio (compatíveis com CSS/JS antigos)
    root.classList.remove("is-mobile", "is-tablet", "is-desktop");
    root.classList.add("is-" + tipo);

    // Altura real da tela em celulares (corrige barra do navegador no iOS/Android)
    root.style.setProperty("--vh", (window.innerHeight * 0.01) + "px");

    atualizarBarraInferior(tipo);
  }

  aplicar();

  var t;
  function agendar() { clearTimeout(t); t = setTimeout(aplicar, 120); }
  window.addEventListener("resize", agendar);
  window.addEventListener("orientationchange", agendar);

  // Permite o JS do site reagir: window.addEventListener("devicechange", ...)
  var ultimo = root.getAttribute("data-device");
  window.addEventListener("resize", function () {
    clearTimeout(t);
    t = setTimeout(function () {
      aplicar();
      var atual = root.getAttribute("data-device");
      if (atual !== ultimo) {
        ultimo = atual;
        window.dispatchEvent(new CustomEvent("devicechange", { detail: { device: atual } }));
      }
    }, 120);
  });
})();
