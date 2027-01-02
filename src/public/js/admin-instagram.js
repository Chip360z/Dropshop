document.addEventListener("DOMContentLoaded", () => {
  const isLocal = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  const apiBase = isLocal ? "http://localhost:3000" : window.location.origin;

  const DEFAULT_URL_LOJA = "https://rodrigocezar-silva.github.io/Dropshop/loja.html";
  const DEFAULT_IMG = "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=800&h=800&fit=crop";

  let todosProdutos = [];
  let produtosSelecionados = [];
  let produtoFocoIndex = 0;
  let tomAtual = localStorage.getItem("mixIgTom") || "urgente";
  let historicoIg = JSON.parse(localStorage.getItem("mixIgHistorico") || "[]");
  let cacheImgId = null;
  let cacheImgDataUrl = null;

  // Relógio ao vivo
  function atualizarRelogio() {
    const agora = new Date();
    const el = document.getElementById("igLiveClock");
    const elPhone = document.getElementById("phoneStatusTimeIg");
    if (el) {
      el.textContent = agora.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" }) +
        " • " + agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    }
    if (elPhone) {
      elPhone.textContent = agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    }
  }
  atualizarRelogio();
  setInterval(atualizarRelogio, 15000);

  // Toast simples
  function mostrarToast(tipo, msg) {
    let container = document.getElementById("igToastBox");
    if (!container) {
      container = document.createElement("div");
      container.id = "igToastBox";
      container.style.cssText = "position:fixed;top:18px;right:18px;z-index:10100;display:flex;flex-direction:column;gap:8px;";
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    const cor = tipo === "error" ? "#ef4444" : (tipo === "info" ? "#38bdf8" : "#10b981");
    toast.style.cssText = `background:#0f172a;color:#fff;border:1px solid ${cor};padding:11px 16px;border-radius:12px;font-size:0.86rem;font-weight:700;box-shadow:0 10px 25px rgba(0,0,0,0.45);max-width:340px;`;
    toast.textContent = msg;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
  }

  // Navegação de abas
  document.querySelectorAll(".wpp-tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".wpp-tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".wpp-tab-content").forEach(c => c.classList.remove("active"));
      btn.classList.add("active");
      const alvo = document.getElementById(btn.getAttribute("data-tab"));
      if (alvo) alvo.classList.add("active");
    });
  });

  const btnIrMockup = document.getElementById("btnIrMockupIg");
  if (btnIrMockup) {
    btnIrMockup.addEventListener("click", () => {
      const tab2 = document.querySelector('.wpp-tab-btn[data-tab="tab-mockup"]');
      if (tab2) tab2.click();
    });
  }

  const btnExit = document.getElementById("btnExitHeader");
  if (btnExit) {
    btnExit.addEventListener("click", () => {
      const isDesktopExe = (navigator.userAgent && navigator.userAgent.indexOf("MixPromocaoAdminDesktop") !== -1) || window.mixDesktopApp === true;
      window.location.href = isDesktopExe ? "./admin-login.html?deslogar=1" : "./index.html?deslogar=1";
    });
  }

  // Utilitários de preço
  function parsePreco(val) {
    if (typeof val === "number") return val;
    const limpo = String(val || "").replace(/R\$/gi, "").replace(/\./g, "").replace(",", ".").trim();
    return parseFloat(limpo) || 0;
  }

  function formatarMoeda(v) {
    return parsePreco(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function obterUrlLoja() {
    const inp = document.getElementById("inputIgUrlLoja");
    const v = (inp && inp.value.trim()) || localStorage.getItem("mixIgUrlLoja") || DEFAULT_URL_LOJA;
    return v.startsWith("http") ? v : DEFAULT_URL_LOJA;
  }

  // Gerar imagem quadrada 1080x1080 com selo de desconto para Instagram
  function gerarArteInstagram(p) {
    return new Promise((resolve) => {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1080;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, 1080, 1080);

      const src = p.imagem || DEFAULT_IMG;
      const proxied = /^https?:\/\//i.test(src) ? `${apiBase}/api/proxy-imagem?url=${encodeURIComponent(src)}` : src;
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const scale = Math.max(1080 / img.width, 1080 / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (1080 - w) / 2, (1080 - h) / 2, w, h);

        // Selo de desconto no canto superior direito
        const pAnt = parsePreco(p.precoAntigo || p.preco_antigo);
        const pAtu = parsePreco(p.precoAtual || p.preco_atual);
        const desc = p.desconto || (pAnt > pAtu && pAtu > 0 ? `-${Math.round((1 - pAtu / pAnt) * 100)}% OFF` : "OFERTA");
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.roundRect(760, 40, 280, 74, 37);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 34px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(desc, 900, 78);

        // Faixa inferior da loja
        ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
        ctx.fillRect(0, 950, 1080, 130);
        ctx.fillStyle = "#fbbf24";
        ctx.font = "900 40px 'Segoe UI', sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(`POR APENAS ${formatarMoeda(pAtu)}`, 44, 1004);
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "700 26px 'Segoe UI', sans-serif";
        ctx.fillText("MIX-PROMOÇÃO • Link na Bio / Loja Oficial", 44, 1048);

        const dataUrl = canvas.toDataURL("image/png");
        cacheImgId = p.id;
        cacheImgDataUrl = dataUrl;
        resolve(dataUrl);
      };
      img.onerror = () => resolve(null);
      img.src = proxied;
    });
  }

  function formatarLegendaHtml(texto) {
    const safe = String(texto || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    return safe
      .replace(/(#[a-zA-Z0-9_À-ÿ]+)/g, '<span class="ig-hashtag">$1</span>')
      .replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank">$1</a>')
      .replace(/\n/g, "<br>");
  }

  function sincronizarMockup() {
    const editor = document.getElementById("editorTextoMockupIg");
    const captionHtml = document.getElementById("igMockupCaptionHtml");
    const username = (document.getElementById("inputIgUsername")?.value || localStorage.getItem("mixIgUsername") || "mixpromocao").replace(/^@/, "");
    const elUser = document.getElementById("igMockupUsername");
    const elKpiUser = document.getElementById("kpiIgUsername");
    if (elUser) elUser.textContent = username;
    if (elKpiUser) elKpiUser.textContent = "@" + username;
    if (captionHtml && editor) {
      captionHtml.innerHTML = `<strong>${username}</strong> ` + formatarLegendaHtml(editor.value);
    }
  }

  function gerarCopyInstagram(p) {
    if (!p) return "";
    const pAnt = parsePreco(p.precoAntigo || p.preco_antigo);
    const pAtu = parsePreco(p.precoAtual || p.preco_atual);
    const desc = p.desconto || (pAnt > pAtu && pAtu > 0 ? `${Math.round((1 - pAtu / pAnt) * 100)}% OFF` : "OFERTA");
    const urlLoja = `${obterUrlLoja()}?busca=${encodeURIComponent(p.nome)}`;

    let abertura = "🔥 ACHADINHO OFICIAL NA MIX-PROMOÇÃO!";
    if (tomAtual === "elegante") abertura = "✨ SELEÇÃO VIP MIX-PROMOÇÃO!";
    if (tomAtual === "divertido") abertura = "🚀 OLHA ESSA NOVIDADE QUE ACABOU DE CHEGAR!";
    if (tomAtual === "flash") abertura = "⚡ QUEIMA RELÂMPAGO POR TEMPO LIMITADO!";

    const precoLinha = pAnt > pAtu && pAtu > 0
      ? `💥 De ${formatarMoeda(pAnt)} por apenas ${formatarMoeda(pAtu)} (${desc})`
      : `💥 Por apenas ${formatarMoeda(pAtu)}!`;

    const texto = `${abertura}

📦 ${p.nome}
${precoLinha}

✅ Envio rápido para todo o Brasil
✅ 10% OFF no PIX ou até 12x no cartão
✅ Compra 100% segura com garantia

🛒 Garanta o seu agora na loja oficial:
${urlLoja}

#mixpromocao #promocao #ofertas #achadinhos #desconto #compras #lojaonline`;

    const textarea = document.getElementById("textoOfertaIaIg");
    const editor = document.getElementById("editorTextoMockupIg");
    const count = document.getElementById("charCountIg");
    if (textarea) textarea.value = texto;
    if (editor) editor.value = texto;
    if (count) count.textContent = `${texto.length} caracteres`;
    sincronizarMockup();
    return texto;
  }

  function focarProduto(idx) {
    if (!produtosSelecionados[idx]) return;
    produtoFocoIndex = idx;
    const p = produtosSelecionados[idx];
    const imgEl = document.getElementById("igMockupImgProduto");
    const badgeEl = document.getElementById("igMockupBadgeDesconto");
    if (imgEl) imgEl.src = p.imagem || DEFAULT_IMG;
    const pAnt = parsePreco(p.precoAntigo || p.preco_antigo);
    const pAtu = parsePreco(p.precoAtual || p.preco_atual);
    const desc = p.desconto || (pAnt > pAtu && pAtu > 0 ? `-${Math.round((1 - pAtu / pAnt) * 100)}% OFF` : "OFERTA");
    if (badgeEl) badgeEl.textContent = desc;
    gerarCopyInstagram(p);
    gerarArteInstagram(p);
    renderizarCardsSelecionados();
  }

  function renderizarCardsSelecionados() {
    const kpiSel = document.getElementById("kpiProdutosSelecionados");
    if (kpiSel) kpiSel.textContent = String(produtosSelecionados.length);

    const cont = document.getElementById("containerProdutosIg");
    if (cont) {
      cont.innerHTML = produtosSelecionados.map((p, i) => `
        <div class="ig-prod-card ${i === produtoFocoIndex ? "active-focus" : ""}" data-idx="${i}">
          <img src="${p.imagem || DEFAULT_IMG}" alt="${p.nome}" />
          <span class="ig-prod-badge">Produto ${i + 1}</span>
          <h4>${p.nome}</h4>
          <strong style="color:#fb7185;font-size:0.95rem;">${formatarMoeda(p.precoAtual || p.preco_atual)}</strong>
        </div>
      `).join("");
      cont.querySelectorAll(".ig-prod-card").forEach(el => {
        el.addEventListener("click", () => focarProduto(Number(el.getAttribute("data-idx"))));
      });
    }

    const bar = document.getElementById("mockupProdutoSelectorBar");
    if (bar) {
      bar.innerHTML = produtosSelecionados.map((p, i) => `
        <button type="button" class="btn-chip ${i === produtoFocoIndex ? "active" : ""}" data-idx="${i}">
          ${i + 1}. ${p.nome.substring(0, 18)}${p.nome.length > 18 ? "..." : ""}
        </button>
      `).join("");
      bar.querySelectorAll("button").forEach(b => {
        b.addEventListener("click", () => focarProduto(Number(b.getAttribute("data-idx"))));
      });
    }
  }

  async function carregarProdutos() {
    try {
      const r = await fetch(`${apiBase}/api/produtos`);
      const d = await r.json();
      todosProdutos = Array.isArray(d) ? d : (d.produtos || []);
      const kpiTot = document.getElementById("kpiTotalProdutosLoja");
      if (kpiTot) kpiTot.textContent = String(todosProdutos.length);

      const modo = document.querySelector('input[name="modoEscolhaIg"]:checked')?.value || "ia_auto";
      if (modo === "ia_auto" || produtosSelecionados.length === 0) {
        produtosSelecionados = todosProdutos.slice(0, 5);
      }
      if (produtosSelecionados.length > 0) {
        focarProduto(0);
      }
    } catch (_) {
      mostrarToast("error", "Não foi possível carregar os produtos do servidor.");
    }
  }

  // Modal escolher produtos
  const modal = document.getElementById("modalCatalogoIg");
  const listaModal = document.getElementById("listaModalProdutosIg");
  function renderModal(filtro = "") {
    if (!listaModal) return;
    const f = filtro.trim().toLowerCase();
    const filtrados = todosProdutos.filter(p => (p.nome || "").toLowerCase().includes(f));
    listaModal.innerHTML = filtrados.map(p => {
      const marcado = produtosSelecionados.some(s => String(s.id) === String(p.id));
      return `
        <div style="background:#1e293b;border:2px solid ${marcado ? "#f43f5e" : "rgba(255,255,255,0.08)"};border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:6px;">
          <img src="${p.imagem || DEFAULT_IMG}" style="width:100%;height:105px;object-fit:cover;border-radius:8px;" />
          <strong style="font-size:0.82rem;line-height:1.2;">${p.nome}</strong>
          <span style="font-size:0.8rem;color:#fb7185;font-weight:700;">${formatarMoeda(p.precoAtual || p.preco_atual)}</span>
          <button type="button" class="btn-toggle-modal-ig" data-id="${p.id}" style="padding:7px;border:none;border-radius:8px;font-weight:800;cursor:pointer;background:${marcado ? "#10b981" : "#f43f5e"};color:#fff;">
            ${marcado ? "✓ Selecionado" : "+ Adicionar"}
          </button>
        </div>`;
    }).join("");

    listaModal.querySelectorAll(".btn-toggle-modal-ig").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        const idx = produtosSelecionados.findIndex(s => String(s.id) === String(id));
        if (idx >= 0) {
          produtosSelecionados.splice(idx, 1);
        } else {
          if (produtosSelecionados.length >= 5) {
            mostrarToast("error", "Máximo de 5 produtos por vez!");
            return;
          }
          const prod = todosProdutos.find(p => String(p.id) === String(id));
          if (prod) produtosSelecionados.push(prod);
        }
        renderModal(document.getElementById("inputBuscaModalIg")?.value || "");
        renderizarCardsSelecionados();
      });
    });
  }

  document.getElementById("btnAbrirModalProdutosIg")?.addEventListener("click", () => {
    const radioManual = document.querySelector('input[name="modoEscolhaIg"][value="manual"]');
    if (radioManual) radioManual.checked = true;
    renderModal();
    if (modal) modal.style.display = "flex";
  });
  document.getElementById("btnFecharModalIg")?.addEventListener("click", () => { if (modal) modal.style.display = "none"; });
  document.getElementById("btnConfirmarModalIg")?.addEventListener("click", () => {
    if (modal) modal.style.display = "none";
    if (produtosSelecionados.length > 0) focarProduto(0);
  });
  document.getElementById("inputBuscaModalIg")?.addEventListener("input", (e) => renderModal(e.target.value));

  document.getElementById("btnRecarregarCatalogoIg")?.addEventListener("click", carregarProdutos);

  document.querySelectorAll("#groupTomIaIg .btn-chip").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#groupTomIaIg .btn-chip").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      tomAtual = btn.getAttribute("data-tom") || "urgente";
      localStorage.setItem("mixIgTom", tomAtual);
      if (produtosSelecionados[produtoFocoIndex]) gerarCopyInstagram(produtosSelecionados[produtoFocoIndex]);
    });
  });

  document.getElementById("btnGerarLegendaIaIg")?.addEventListener("click", () => {
    const p = produtosSelecionados[produtoFocoIndex];
    if (p) {
      gerarCopyInstagram(p);
      mostrarToast("success", "Nova legenda + hashtags geradas!");
    }
  });

  document.getElementById("editorTextoMockupIg")?.addEventListener("input", sincronizarMockup);

  function renderHistorico() {
    const el = document.getElementById("igHistoricoLista");
    if (!el) return;
    if (historicoIg.length === 0) {
      el.innerHTML = `<span style="font-size:0.84rem;color:#94a3b8;">Nenhuma publicação registrada ainda.</span>`;
      return;
    }
    el.innerHTML = historicoIg.slice(0, 10).map(h => `
      <div style="background:rgba(255,255,255,0.05);border-radius:10px;padding:9px 12px;font-size:0.82rem;">
        <strong>${h.tipo}</strong> • <span style="color:#94a3b8;">${h.data}</span><br/>
        <span>${h.produto}</span>
      </div>
    `).join("");
  }
  renderHistorico();

  async function publicarProduto(p, tipo = "FEED") {
    const legenda = (document.getElementById("editorTextoMockupIg")?.value || "").trim() || gerarCopyInstagram(p);
    const imgBase64 = (cacheImgId === p.id && cacheImgDataUrl) ? cacheImgDataUrl : await gerarArteInstagram(p);
    const igUserId = document.getElementById("inputIgUserId")?.value.trim() || "";
    const accessToken = document.getElementById("inputIgAccessToken")?.value.trim() || "";

    mostrarToast("info", `⏳ Publicando no Instagram (${tipo})...`);
    try {
      const r = await fetch(`${apiBase}/api/instagram/publicar-oferta`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          igUserId,
          accessToken,
          imagemBase64: imgBase64 || "",
          imagemUrl: p.imagem || "",
          legenda,
          tipo
        })
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.sucesso) {
        mostrarToast("success", `✅ Publicado no Instagram (${tipo}) com sucesso!`);
        historicoIg.unshift({
          tipo,
          produto: p.nome,
          data: new Date().toLocaleString("pt-BR")
        });
        localStorage.setItem("mixIgHistorico", JSON.stringify(historicoIg));
        renderHistorico();
        return true;
      }
      mostrarToast("error", d.mensagem || "Configure sua conta ou use 'Baixar Arte HD + Copiar Legenda'.");
      return false;
    } catch (_) {
      mostrarToast("error", "Erro de conexão com o servidor.");
      return false;
    }
  }

  document.getElementById("btnPublicarFeedIg")?.addEventListener("click", () => {
    const p = produtosSelecionados[produtoFocoIndex];
    if (p) publicarProduto(p, "FEED");
  });
  document.getElementById("btnPublicarStoriesIg")?.addEventListener("click", () => {
    const p = produtosSelecionados[produtoFocoIndex];
    if (p) publicarProduto(p, "STORIES");
  });
  document.getElementById("btnPublicarTodosIg")?.addEventListener("click", async () => {
    for (let i = 0; i < produtosSelecionados.length; i++) {
      focarProduto(i);
      const ok = await publicarProduto(produtosSelecionados[i], "FEED");
      if (!ok) break;
      await new Promise(res => setTimeout(res, 2500));
    }
  });

  document.getElementById("btnBaixarArteIg")?.addEventListener("click", async () => {
    const p = produtosSelecionados[produtoFocoIndex];
    if (!p) return;
    const dataUrl = (cacheImgId === p.id && cacheImgDataUrl) ? cacheImgDataUrl : await gerarArteInstagram(p);
    if (!dataUrl) return;
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `instagram_${(p.nome || "oferta").replace(/[^a-z0-9]/gi, "_")}.png`;
    a.click();
    mostrarToast("success", "Arte HD 1080x1080 baixada!");
  });

  document.getElementById("btnCopiarLegendaIg")?.addEventListener("click", () => {
    const txt = document.getElementById("editorTextoMockupIg")?.value || "";
    if (!txt) return;
    navigator.clipboard.writeText(txt).then(() => {
      mostrarToast("success", "Legenda + Hashtags copiadas!");
    });
  });

  // Config Instagram
  async function carregarConfigIg() {
    const u = document.getElementById("inputIgUsername");
    const id = document.getElementById("inputIgUserId");
    const url = document.getElementById("inputIgUrlLoja");
    const sub = document.getElementById("kpiIgStatusSub");
    if (u) u.value = localStorage.getItem("mixIgUsername") || "mixpromocao";
    if (id) id.value = localStorage.getItem("mixIgUserId") || "";
    if (url) url.value = localStorage.getItem("mixIgUrlLoja") || DEFAULT_URL_LOJA;
    sincronizarMockup();

    try {
      const r = await fetch(`${apiBase}/api/instagram/config`);
      if (!r.ok) return;
      const d = await r.json();
      if (d.sucesso) {
        if (u) u.value = d.username || "mixpromocao";
        if (id) id.value = d.igUserId || "";
        if (url) url.value = d.lojaUrl || DEFAULT_URL_LOJA;
        if (sub) sub.textContent = d.temToken ? "API Conectada (Automático)" : "Modo Manual / Aguardando Token";
        sincronizarMockup();
      }
    } catch (_) {}
  }

  document.getElementById("btnSalvarConfigIg")?.addEventListener("click", async () => {
    const username = document.getElementById("inputIgUsername")?.value.trim() || "mixpromocao";
    const igUserId = document.getElementById("inputIgUserId")?.value.trim() || "";
    const accessToken = document.getElementById("inputIgAccessToken")?.value.trim() || "";
    const lojaUrl = document.getElementById("inputIgUrlLoja")?.value.trim() || DEFAULT_URL_LOJA;

    localStorage.setItem("mixIgUsername", username);
    localStorage.setItem("mixIgUserId", igUserId);
    localStorage.setItem("mixIgUrlLoja", lojaUrl);
    sincronizarMockup();

    try {
      const r = await fetch(`${apiBase}/api/instagram/config`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, igUserId, accessToken, lojaUrl })
      });
      if (r.status === 404) {
        mostrarToast("info", "Salvo localmente! Reinicie o servidor Node.js (npm start) para ativar a rota /api/instagram.");
        return;
      }
      const d = await r.json();
      if (r.ok && d.sucesso) {
        mostrarToast("success", "Configurações do Instagram salvas no servidor!");
        carregarConfigIg();
      } else {
        mostrarToast("error", d.mensagem || "Erro ao salvar.");
      }
    } catch (_) {
      mostrarToast("info", "Salvo localmente (servidor offline).");
    }
  });

  carregarConfigIg();
  carregarProdutos();
});
