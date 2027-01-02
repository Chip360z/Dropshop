document.addEventListener("DOMContentLoaded", () => {
  const formVerificar = document.getElementById("esqueciSenhaForm");
  const formNovaSenha = document.getElementById("novaSenhaForm");
  const inputIdentificador = document.getElementById("identificador");
  const btnVerificar = document.getElementById("btnVerificarConta");
  const btnAtualizar = document.getElementById("btnAtualizarSenha");
  const contaInfoEl = document.getElementById("contaEncontradaInfo");
  const msgEl = document.getElementById("mensagem");
  const novaSenhaEl = document.getElementById("novaSenha");
  const confirmarSenhaEl = document.getElementById("confirmarNovaSenha");

  let tokenRecuperacao = "";

  function getApiBase() {
    if (window.API_BASE) return String(window.API_BASE).replace(/\/$/, "");
    const isLocal = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    if (isLocal && window.location.port !== "3000") {
      return `${window.location.protocol}//${window.location.hostname}:3000`;
    }
    return "";
  }

  function mostrarMsg(texto, tipo = "info") {
    if (!msgEl) return;
    msgEl.textContent = texto;
    if (tipo === "erro") msgEl.style.color = "#f87171";
    else if (tipo === "sucesso") msgEl.style.color = "#34d399";
    else msgEl.style.color = "#cbd5e1";
  }

  function bindOlho(btnId, inputEl) {
    const btn = document.getElementById(btnId);
    if (!btn || !inputEl) return;
    btn.addEventListener("click", () => {
      const mostrar = inputEl.type === "password";
      inputEl.type = mostrar ? "text" : "password";
      const icon = btn.querySelector("i");
      if (icon) {
        icon.classList.toggle("fa-eye", !mostrar);
        icon.classList.toggle("fa-eye-slash", mostrar);
      }
    });
  }

  bindOlho("toggleNovaSenha", novaSenhaEl);
  bindOlho("toggleConfirmarNovaSenha", confirmarSenhaEl);

  // Formata CPF automaticamente se o usuário digitar apenas números (sem @)
  if (inputIdentificador) {
    inputIdentificador.addEventListener("input", (e) => {
      const val = e.target.value;
      if (!val.includes("@") && /^[0-9.\-\s]+$/.test(val)) {
        const d = val.replace(/\D/g, "").slice(0, 11);
        let fmt = d;
        if (d.length > 9) fmt = `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
        else if (d.length > 6) fmt = `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
        else if (d.length > 3) fmt = `${d.slice(0, 3)}.${d.slice(3)}`;
        e.target.value = fmt;
      }
    });
  }

  if (formVerificar) {
    formVerificar.addEventListener("submit", async (e) => {
      e.preventDefault();
      const identificador = (inputIdentificador?.value || "").trim();
      if (!identificador) {
        mostrarMsg("Digite seu E-mail ou CPF cadastrado.", "erro");
        return;
      }

      btnVerificar.disabled = true;
      btnVerificar.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Verificando...';
      mostrarMsg("");

      try {
        const resp = await fetch(`${getApiBase()}/api/cliente/verificar-recuperacao`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identificador })
        });
        const data = await resp.json().catch(() => ({}));

        if (!resp.ok || !data.sucesso || !data.tokenRecuperacao) {
          throw new Error(data.mensagem || "Não foi possível localizar uma conta com esse E-mail ou CPF.");
        }

        tokenRecuperacao = data.tokenRecuperacao;
        if (contaInfoEl) {
          contaInfoEl.innerHTML = `
            <i class="fa-solid fa-circle-check"></i> Conta localizada: <strong>${data.nome || "Cliente"}</strong>
            ${data.emailMascarado ? `<br><small>E-mail: ${data.emailMascarado}</small>` : ""}
          `;
        }

        formVerificar.style.display = "none";
        formNovaSenha.style.display = "flex";
        mostrarMsg("Agora digite sua nova senha abaixo.", "sucesso");
        novaSenhaEl?.focus();
      } catch (err) {
        mostrarMsg(err.message || "Erro ao verificar conta.", "erro");
      } finally {
        btnVerificar.disabled = false;
        btnVerificar.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i> Verificar Conta';
      }
    });
  }

  if (formNovaSenha) {
    formNovaSenha.addEventListener("submit", async (e) => {
      e.preventDefault();
      const novaSenha = (novaSenhaEl?.value || "").trim();
      const confirmar = (confirmarSenhaEl?.value || "").trim();

      if (novaSenha.length < 6) {
        mostrarMsg("A nova senha deve ter no mínimo 6 caracteres.", "erro");
        return;
      }
      if (novaSenha !== confirmar) {
        mostrarMsg("As senhas não coincidem!", "erro");
        return;
      }

      btnAtualizar.disabled = true;
      btnAtualizar.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Atualizando...';
      mostrarMsg("");

      try {
        const resp = await fetch(`${getApiBase()}/api/cliente/atualizar-senha-recuperacao`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tokenRecuperacao, novaSenha })
        });
        const data = await resp.json().catch(() => ({}));

        if (!resp.ok || !data.sucesso) {
          throw new Error(data.mensagem || "Não foi possível atualizar a senha.");
        }

        mostrarMsg("Senha atualizada com sucesso! Redirecionando para o login...", "sucesso");
        formNovaSenha.reset();
        setTimeout(() => {
          window.location.href = "./login-cliente.html";
        }, 1800);
      } catch (err) {
        mostrarMsg(err.message || "Erro ao atualizar senha.", "erro");
      } finally {
        btnAtualizar.disabled = false;
        btnAtualizar.innerHTML = '<i class="fa-solid fa-check"></i> Atualizar Senha';
      }
    });
  }
});
