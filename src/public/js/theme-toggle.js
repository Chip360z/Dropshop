

(function () {
  "use strict";

  const THEME_KEY = "mix_site_theme";

  function applyTheme(theme) {
    const isLight = theme === "light";
    document.documentElement.classList.toggle("theme-light", isLight);
    const btn = document.getElementById("mixThemeToggleBtn");
    if (btn) {
      btn.innerHTML = isLight
        ? '<i class="fa-solid fa-moon"></i> <span>Tema Dark</span>'
        : '<i class="fa-solid fa-sun" style="color:#fbbf24;"></i> <span>Tema Claro</span>';
      btn.setAttribute("aria-label", isLight ? "Ativar Tema Dark" : "Ativar Tema Claro");
    }
  }

  // Aplica imediatamente antes da renderização (padrão: dark)
  const saved = localStorage.getItem(THEME_KEY) || "dark";
  applyTheme(saved);

  function mountThemeButton() {
    if (!document.body) return;
    if (!document.getElementById("mixThemeToggleBtn")) {
      const btn = document.createElement("button");
      btn.id = "mixThemeToggleBtn";
      btn.type = "button";
      btn.className = "mix-theme-toggle-btn";

      const header = document.querySelector(".site-header");
      if (header) {
        btn.classList.add("in-header");
        const cartIcon = header.querySelector(".cart-icon");
        if (cartIcon && cartIcon.parentNode) {
          const wrap = document.createElement("div");
          wrap.className = "mix-header-right-group";
          wrap.style.cssText = "display:inline-flex;align-items:center;gap:10px;flex-shrink:0;";
          cartIcon.parentNode.insertBefore(wrap, cartIcon);
          wrap.appendChild(btn);
          wrap.appendChild(cartIcon);
        } else {
          header.appendChild(btn);
        }
      } else {
        document.body.appendChild(btn);
      }

      btn.addEventListener("click", () => {
        const next = document.documentElement.classList.contains("theme-light") ? "dark" : "light";
        localStorage.setItem(THEME_KEY, next);
        applyTheme(next);
      });
    }
    applyTheme(localStorage.getItem(THEME_KEY) || "dark");
  }

  function atualizarContadorCarrinhoGlobal() {
    try {
      const lista = JSON.parse(localStorage.getItem("carrinho") || "[]");
      const total = Array.isArray(lista)
        ? lista.reduce((acc, item) => acc + (parseInt(item?.qtd, 10) || parseInt(item?.quantidade, 10) || 1), 0)
        : 0;
      document.querySelectorAll("#cart-count, .cart-count").forEach((el) => {
        el.textContent = String(total);
        el.style.display = "inline-flex";
        el.style.alignItems = "center";
        el.style.justifyContent = "center";
      });
    } catch (_) {}
  }

  // Atualiza automaticamente quando localStorage('carrinho') mudar na mesma aba ou em outra
  try {
    const origSetItem = localStorage.setItem.bind(localStorage);
    if (!localStorage.__mixCartPatched) {
      localStorage.setItem = function (k, v) {
        origSetItem(k, v);
        if (k === "carrinho") {
          setTimeout(atualizarContadorCarrinhoGlobal, 0);
        }
      };
      localStorage.__mixCartPatched = true;
    }
  } catch (_) {}

  window.atualizarContadorCarrinhoGlobal = atualizarContadorCarrinhoGlobal;
  window.addEventListener("storage", (e) => {
    if (e.key === "carrinho") atualizarContadorCarrinhoGlobal();
  });
  window.addEventListener("carrinhoAtualizado", atualizarContadorCarrinhoGlobal);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      mountThemeButton();
      atualizarContadorCarrinhoGlobal();
    });
  } else {
    mountThemeButton();
    atualizarContadorCarrinhoGlobal();
  }
})();
