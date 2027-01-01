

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

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountThemeButton);
  } else {
    mountThemeButton();
  }
})();
