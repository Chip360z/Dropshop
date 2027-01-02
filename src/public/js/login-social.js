/* ============================================================
   LOGIN SOCIAL — Google, Facebook e Instagram
   ============================================================ */
document.addEventListener("DOMContentLoaded", () => {
  const msgSocial = document.getElementById("mensagemSocial");
  const btnGoogle = document.getElementById("btnGoogle");
  const btnFacebook = document.getElementById("btnFacebook");
  const btnInstagram = document.getElementById("btnInstagram");

  function getApiBase() {
    if (window.AUTH_SERVER) return window.AUTH_SERVER.replace(/\/$/, "");
    if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
      return `${window.location.protocol}//${window.location.hostname}:3000`;
    }
    return window.location.origin;
  }

  // Trata retorno de OAuth (?social_token=... ou ?social_error=...)
  (function handleOAuthReturn() {
    try {
      const p = new URLSearchParams(window.location.search);
      const err = p.get("social_error");
      if (err) {
        mostrarMsg("⚠️ " + err, "#e67e22");
        return;
      }
      const token = p.get("social_token");
      if (token) {
        localStorage.setItem("token", token);
        localStorage.setItem("clienteId", p.get("clienteId") || "");
        localStorage.setItem("nome", p.get("nome") || "");
        localStorage.setItem("sobrenome", p.get("sobrenome") || "");
        localStorage.setItem("email", p.get("email") || "");
        localStorage.setItem("tipoUsuario", "Cliente");
        mostrarMsg("✅ Login realizado com sucesso!", "green");
        setTimeout(() => {
          window.location.href = localStorage.getItem("checkoutPendente") === "1" ? "checkout.html" : "index.html";
        }, 800);
      }
    } catch (_) {}
  })();

  // ========== UTILIDADES ==========
  function mostrarMsg(texto, cor) {
    if (!msgSocial) return;
    msgSocial.textContent = texto;
    msgSocial.style.color = cor;
  }

  function setLoading(btn, loading) {
    if (!btn) return;
    if (loading) {
      btn.classList.add("loading");
      btn.querySelector("i").className = "fa-solid fa-spinner";
    } else {
      btn.classList.remove("loading");
      // restaurar ícone original
      if (btn.classList.contains("google")) btn.querySelector("i").className = "fa-brands fa-google";
      if (btn.classList.contains("facebook")) btn.querySelector("i").className = "fa-brands fa-facebook-f";
      if (btn.classList.contains("instagram")) btn.querySelector("i").className = "fa-brands fa-instagram";
    }
  }

  // Envia dados sociais ao servidor
  async function loginSocial(provider, perfil, btn) {
    setLoading(btn, true);
    mostrarMsg("Conectando...", "#555");

    try {
      const response = await fetch(`${getApiBase()}/login/social`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          nome: perfil.nome || "",
          sobrenome: perfil.sobrenome || "",
          email: perfil.email || "",
          foto: perfil.foto || null
        })
      });

      const data = await response.json();

      if (data.sucesso) {
        const emoji = data.novaConta ? "🎉" : "✅";
        const txt = data.novaConta
          ? "Conta criada e login feito com sucesso!"
          : "Login realizado com sucesso!";
        mostrarMsg(`${emoji} ${txt}`, "green");

        // Salvar dados no localStorage
        localStorage.setItem("token", data.token);
        localStorage.setItem("clienteId", data.id);
        localStorage.setItem("nome", data.nome);
        localStorage.setItem("sobrenome", data.sobrenome);
        localStorage.setItem("email", data.email);
        localStorage.setItem("dataNascimento", data.dataNascimento || "");
        localStorage.setItem("foto", data.foto || "");
        localStorage.setItem("tipoUsuario", "Cliente");

        setTimeout(() => {
          if (localStorage.getItem("checkoutPendente") === "1") {
            localStorage.removeItem("checkoutPendente");
            window.location.href = "checkout.html";
          } else {
            window.location.href = "index.html";
          }
        }, 2000);
      } else {
        mostrarMsg(data.mensagem || "Erro ao conectar!", "red");
      }
    } catch (err) {
      console.error("Erro login social:", err);
      mostrarMsg("❌ Erro no servidor!", "red");
    } finally {
      setLoading(btn, false);
    }
  }

  // ========== GOOGLE ==========
  // Decodificar JWT do Google (payload base64)
  function decodeJwtPayload(token) {
    try {
      const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      return JSON.parse(atob(base64));
    } catch { return null; }
  }

  // Callback do Google Identity Services
  window.handleGoogleLogin = function(response) {
    const payload = decodeJwtPayload(response.credential);
    if (!payload || !payload.email) {
      mostrarMsg("❌ Não foi possível obter dados do Google.", "red");
      return;
    }
    loginSocial("google", {
      nome: payload.given_name || payload.name || "",
      sobrenome: payload.family_name || "",
      email: payload.email,
      foto: payload.picture || null
    }, btnGoogle);
  };

  function openSocialPopup(provider) {
    mostrarMsg(`Abrindo janela de login do ${provider.toUpperCase()}...`, "#555");
    const url = `${getApiBase()}/auth/${provider}?popup=1&returnTo=${encodeURIComponent(window.location.href)}`;
    const w = 520;
    const h = 640;
    const left = Math.max(0, Math.round((window.screen.width - w) / 2));
    const top = Math.max(0, Math.round((window.screen.height - h) / 2));
    const popup = window.open(url, "mixSocialLogin", `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`);
    if (!popup) {
      window.location.href = url;
    }
  }

  window.addEventListener("message", (event) => {
    const msg = event && event.data;
    if (!msg || msg.type !== "MIX_SOCIAL_LOGIN" || !msg.payload) return;
    const data = msg.payload;
    if (data.social_error) {
      mostrarMsg("⚠️ " + data.social_error, "#e67e22");
      return;
    }
    if (data.social_token) {
      localStorage.setItem("token", data.social_token);
      localStorage.setItem("clienteId", data.clienteId || "");
      localStorage.setItem("nome", data.nome || "");
      localStorage.setItem("sobrenome", data.sobrenome || "");
      localStorage.setItem("email", data.email || "");
      localStorage.setItem("tipoUsuario", "Cliente");
      mostrarMsg("✅ Login realizado com sucesso!", "green");
      setTimeout(() => {
        window.location.href = localStorage.getItem("checkoutPendente") === "1" ? "checkout.html" : "index.html";
      }, 600);
    }
  });

  if (btnGoogle) btnGoogle.addEventListener("click", () => openSocialPopup("google"));
  if (btnFacebook) btnFacebook.addEventListener("click", () => openSocialPopup("facebook"));
  if (btnInstagram) btnInstagram.addEventListener("click", () => openSocialPopup("instagram"));
});
