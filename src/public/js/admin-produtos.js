 document.addEventListener("DOMContentLoaded", () => {
  const isLocal = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  const apiBase = isLocal ? "http://localhost:3000" : window.location.origin;
  const DEFAULT_IMG = "https://placehold.co/400x400?text=Produto";

  let produtos = [];

  function mostrarPopupSucesso(titulo, msg, erro = false) {
    const old = document.getElementById("apToastPopup");
    if (old) old.remove();
    const box = document.createElement("div");
    box.id = "apToastPopup";
    box.style.cssText = `position:fixed;top:22px;right:22px;z-index:10100;background:${erro ? "#7f1d1d" : "#064e3b"};color:#fff;border:1px solid ${erro ? "#ef4444" : "#10b981"};border-radius:14px;padding:14px 18px;box-shadow:0 18px 40px rgba(0,0,0,0.5);max-width:360px;font-family:'Segoe UI',sans-serif;`;
    box.innerHTML = `<strong style="display:block;margin-bottom:4px;">${titulo}</strong><span style="font-size:0.86rem;opacity:0.95;">${msg}</span>`;
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 4000);
  }

  function parsePreco(v) {
    if (typeof v === "number") return isNaN(v) ? 0 : v;
    const s = String(v || "").replace(/R\$/gi, "").trim();
    if (s.includes(",")) return parseFloat(s.replace(/\./g, "").replace(",", ".")) || 0;
    return parseFloat(s) || 0;
  }

  function formatarMoeda(v) {
    return parsePreco(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  document.getElementById("btnExitHeader")?.addEventListener("click", () => {
    const isDesktopExe = (navigator.userAgent && navigator.userAgent.indexOf("MixPromocaoAdminDesktop") !== -1) || window.mixDesktopApp === true;
    window.location.href = isDesktopExe ? "./admin-login.html?deslogar=1" : "./index.html?deslogar=1";
  });

  // Abas do Modal
  document.querySelectorAll(".ap-modal-tab").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".ap-modal-tab").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".ap-mtab-pane").forEach(p => { p.style.display = "none"; });
      btn.classList.add("active");
      const alvo = document.getElementById(btn.getAttribute("data-mtab"));
      if (alvo) alvo.style.display = "block";
    });
  });

  // Toggle Super Oferta Tempo
  const chkSuper = document.getElementById("editSuperOferta");
  const boxTempo = document.getElementById("boxSuperOfertaTempo");
  chkSuper?.addEventListener("change", () => {
    if (boxTempo) boxTempo.style.display = chkSuper.checked ? "block" : "none";
  });

  // Subcategorias dinâmicas por categoria
  const SUBCATEGORIAS_MAP = {
    "eletronicos": ["Smartphones", "Fones & Áudio", "Smartwatches", "TVs & Monitores", "Câmeras", "Controles & Games"],
    "informatica": ["Notebooks", "Placas-Mãe & Hardware", "Teclados & Mouses", "SSDs & Memórias", "Roteadores", "Periféricos"],
    "eletrica": ["Iluminação LED", "Tomadas & Interruptores", "Ferramentas Elétricas", "Nobreaks & Fontes", "Cabos & Fios"],
    "moda": ["Camisetas", "Calças", "Jaquetas & Moletons", "Calçados", "Moda Íntima"],
    "moda-feminina": ["Vestidos", "Blusas & Croppeds", "Calças Femininas", "Saias & Shorts", "Calçados Femininos", "Bolsas Femininas", "Moda Praia & Lingerie"],
    "moda-masculina": ["Camisetas Masculinas", "Camisas Sociais & Polo", "Calças & Jeans", "Bermudas & Shorts", "Tênis & Sapatos", "Jaquetas & Moletons", "Cuecas & Meias"],
    "moda-infantil": ["Roupas Menina", "Roupas Menino", "Bebês & Enxoval", "Calçados Infantis", "Conjuntos Infantis"],
    "acessorios": ["Relógios", "Óculos", "Carteiras & Cintos", "Mochilas & Bolsas", "Semijoias & Bijuterias", "Capinhas & Películas"],
    "casa": ["Painéis & Móveis", "Decoração", "Cozinha & Utensílios", "Cama, Mesa & Banho", "Organização"],
    "esportes": ["Academia & Fitness", "Ciclismo", "Futebol", "Corrida", "Suplementos & Garrafas"],
    "beleza": ["Perfumes", "Maquiagem", "Cuidados com a Pele", "Cabelos & Barba", "Secadores & Chapinhas"],
    "brinquedos": ["Bonecos & Bonecas", "Jogos de Tabuleiro", "Carrinhos & Controle Remoto", "Educativos", "Pelúcias"],
    "outros": ["Automotivo", "Pet Shop", "Papelaria", "Utilidades Gerais"]
  };

  function atualizarSubcategoriasDatalist() {
    const cat = document.getElementById("editCategoria")?.value || "outros";
    const dl = document.getElementById("listaSubcategorias");
    if (!dl) return;
    const itens = SUBCATEGORIAS_MAP[cat] || SUBCATEGORIAS_MAP.outros;
    dl.innerHTML = itens.map(s => `<option value="${s}"></option>`).join("");
  }
  document.getElementById("editCategoria")?.addEventListener("change", atualizarSubcategoriasDatalist);
  atualizarSubcategoriasDatalist();

  // Calculadora de Lucro & Simulador PagBank (Vendas pela Internet - Tempo Real)
  let TAXAS_PAGBANK_14D = {
    "pix": 1.89,
    "debito": 1.99,
    "1x": 4.99,
    "2x": 7.90,
    "3x": 9.40,
    "4x": 10.90,
    "5x": 12.40,
    "6x": 13.85,
    "10x": 19.35,
    "12x": 22.13
  };
  let TAXAS_PAGBANK_30D = {
    "pix": 1.89,
    "debito": 1.99,
    "1x": 3.99,
    "2x": 6.90,
    "3x": 8.40,
    "4x": 9.90,
    "5x": 11.40,
    "6x": 12.85,
    "10x": 18.35,
    "12x": 21.13
  };
  let ultimoPrecoSugerido = 0;

  async function sincronizarTaxasPagBankAoVivo() {
    const statusEl = document.getElementById("statusTaxasPagBankAoVivo");
    try {
      const r = await fetch(`${apiBase}/api/pagbank/taxas-ao-vivo`);
      if (!r.ok) return;
      const d = await r.json();
      if (d && d.taxas14d) TAXAS_PAGBANK_14D = { ...TAXAS_PAGBANK_14D, ...d.taxas14d };
      if (d && d.taxas30d) TAXAS_PAGBANK_30D = { ...TAXAS_PAGBANK_30D, ...d.taxas30d };
      if (statusEl) {
        statusEl.textContent = d.aoVivo
          ? "🟢 Taxas sincronizadas em tempo real com PagBank"
          : "🟡 Tabela oficial PagBank (Vendas pela Internet)";
      }
      recalcularLucro();
    } catch (_) {
      if (statusEl) statusEl.textContent = "🟡 Tabela oficial PagBank (Vendas pela Internet)";
    }
  }
  sincronizarTaxasPagBankAoVivo();

  function obterTaxaPagBankAtual() {
    const forma = document.getElementById("editPagBankForma")?.value || "12x";
    const prazo = document.getElementById("editPagBankPrazo")?.value || "14";
    if (forma === "pix") return TAXAS_PAGBANK_14D.pix || 1.89;
    if (forma === "debito") return TAXAS_PAGBANK_14D.debito || 1.99;
    const tabela = prazo === "30" ? TAXAS_PAGBANK_30D : TAXAS_PAGBANK_14D;
    return tabela[forma] ?? 22.13;
  }

  function recalcularLucro() {
    const venda = parsePreco(document.getElementById("editPrecoAtual")?.value);
    const custo = parsePreco(document.getElementById("editCustoBase")?.value);
    const extra = parsePreco(document.getElementById("editCustosExtra")?.value);
    const incluirFrete = Boolean(document.getElementById("editIncluirFreteNoPreco")?.checked);
    const freteEmbutido = incluirFrete ? parsePreco(document.getElementById("editFreteEmbutido")?.value) : 0;
    const taxaPct = obterTaxaPagBankAtual();
    const elTaxaHidden = document.getElementById("editTaxaGateway");
    if (elTaxaHidden) elTaxaHidden.value = String(taxaPct);

    const margemAlvo = parseFloat(document.getElementById("editMargemLucro")?.value || "15") || 0;

    const custoTotal = custo + extra + freteEmbutido;
    const taxaValorVenda = venda * (taxaPct / 100);
    const recebePagBank = Math.max(0, venda - taxaValorVenda);
    const lucro = recebePagBank - custoTotal;
    const margem = venda > 0 ? Math.round((lucro / venda) * 100) : 0;

    const divisorGateway = Math.max(0.1, 1 - (taxaPct / 100));
    const precoSugerido = custoTotal > 0 ? ((custoTotal * (1 + (margemAlvo / 100))) / divisorGateway) : 0;
    ultimoPrecoSugerido = precoSugerido;

    const elCT = document.getElementById("calcCustoTotalTexto");
    const elPct = document.getElementById("calcPagBankPctTexto");
    const elTG = document.getElementById("calcTaxaGatewayTexto");
    const elRec = document.getElementById("calcPagBankRecebeTexto");
    const elL = document.getElementById("calcLucroTexto");
    const elM = document.getElementById("calcMargemTexto");
    const elPS = document.getElementById("calcPrecoSugeridoTexto");

    if (elCT) elCT.textContent = formatarMoeda(custoTotal);
    if (elPct) elPct.textContent = `${taxaPct.toFixed(2).replace(".", ",")}%`;
    if (elTG) elTG.textContent = formatarMoeda(taxaValorVenda);
    if (elRec) elRec.textContent = formatarMoeda(recebePagBank);
    if (elL) {
      elL.textContent = formatarMoeda(lucro);
      elL.style.color = lucro >= 0 ? "#34d399" : "#f87171";
    }
    if (elM) elM.textContent = `${margem}%`;
    if (elPS) elPS.textContent = formatarMoeda(precoSugerido);
  }
  ["editPrecoAtual"].forEach(id => {
    document.getElementById(id)?.addEventListener("input", recalcularLucro);
  });
  ["editCustoBase", "editCustosExtra", "editMargemLucro", "editFreteEmbutido"].forEach(id => {
    document.getElementById(id)?.addEventListener("input", () => {
      recalcularLucro();
      if (ultimoPrecoSugerido > 0) {
        const elVenda = document.getElementById("editPrecoAtual");
        if (elVenda) elVenda.value = ultimoPrecoSugerido.toFixed(2).replace(".", ",");
        recalcularLucro();
        atualizarPreviewCardAoVivo();
      }
    });
  });

  const chkIncluirFrete = document.getElementById("editIncluirFreteNoPreco");
  const boxFreteOpcoes = document.getElementById("boxFreteEmbutidoOpcoes");
  const inpFreteEmbutido = document.getElementById("editFreteEmbutido");
  const selTipoFreteGratis = document.getElementById("editTipoFreteGratis");
  const chkFreteGratisVitrine = document.getElementById("editFreteGratis");
  const chkInterVitrine = document.getElementById("editInternacional");

  chkIncluirFrete?.addEventListener("change", () => {
    if (boxFreteOpcoes) boxFreteOpcoes.style.display = chkIncluirFrete.checked ? "flex" : "none";
    if (chkFreteGratisVitrine && chkIncluirFrete.checked) {
      chkFreteGratisVitrine.checked = true;
    }
    recalcularLucro();
    if (ultimoPrecoSugerido > 0) {
      const elVenda = document.getElementById("editPrecoAtual");
      if (elVenda) elVenda.value = ultimoPrecoSugerido.toFixed(2).replace(".", ",");
      recalcularLucro();
      atualizarPreviewCardAoVivo();
    }
  });

  selTipoFreteGratis?.addEventListener("change", () => {
    if (chkInterVitrine) {
      chkInterVitrine.checked = selTipoFreteGratis.value === "internacional";
      atualizarPreviewCardAoVivo();
    }
  });

  chkInterVitrine?.addEventListener("change", () => {
    if (selTipoFreteGratis) {
      selTipoFreteGratis.value = chkInterVitrine.checked ? "internacional" : "nacional";
    }
  });

  chkFreteGratisVitrine?.addEventListener("change", () => {
    if (chkIncluirFrete && chkFreteGratisVitrine.checked && !chkIncluirFrete.checked) {
      chkIncluirFrete.checked = true;
      if (boxFreteOpcoes) boxFreteOpcoes.style.display = "flex";
    }
    recalcularLucro();
  });

  ["editPagBankForma", "editPagBankPrazo"].forEach(id => {
    document.getElementById(id)?.addEventListener("change", () => {
      recalcularLucro();
      if (ultimoPrecoSugerido > 0) {
        const elVenda = document.getElementById("editPrecoAtual");
        if (elVenda) elVenda.value = ultimoPrecoSugerido.toFixed(2).replace(".", ",");
        recalcularLucro();
        atualizarPreviewCardAoVivo();
      }
    });
  });

  document.querySelectorAll(".ap-margem-preset").forEach(btn => {
    btn.addEventListener("click", () => {
      const m = btn.getAttribute("data-m");
      const el = document.getElementById("editMargemLucro");
      if (el && m) {
        el.value = m;
        recalcularLucro();
      }
    });
  });

  document.getElementById("btnAplicarPrecoSugerido")?.addEventListener("click", () => {
    if (ultimoPrecoSugerido <= 0) {
      mostrarPopupSucesso("Aviso", "Informe o Custo Base do produto para calcular o preço sugerido.", true);
      return;
    }
    const elVenda = document.getElementById("editPrecoAtual");
    const elAntigo = document.getElementById("editPrecoAntigo");
    if (elVenda) {
      elVenda.value = ultimoPrecoSugerido.toFixed(2).replace(".", ",");
    }
    if (elAntigo) {
      const antigoAtual = parsePreco(elAntigo.value);
      if (antigoAtual <= ultimoPrecoSugerido) {
        const precoAncora = ultimoPrecoSugerido * 1.25;
        elAntigo.value = precoAncora.toFixed(2).replace(".", ",");
      }
    }
    recalcularLucro();
    atualizarPreviewCardAoVivo();
    mostrarPopupSucesso("✅ Preços Atualizados!", `Preço de venda atualizado para ${formatarMoeda(ultimoPrecoSugerido)} (você pode ajustar ou baixar na Aba 1 quando quiser).`);
  });

  // Pré-visualização ao vivo do card da loja + miniaturas das fotos
  function atualizarPreviewCardAoVivo() {
    const nome = document.getElementById("editNome")?.value.trim() || "Nome do Produto";
    const sku = document.getElementById("editSku")?.value.trim() || "SKU-0001";
    const pAnt = parsePreco(document.getElementById("editPrecoAntigo")?.value);
    const pAtu = parsePreco(document.getElementById("editPrecoAtual")?.value);
    const descTxt = document.getElementById("editDesconto")?.value.trim();
    const isInter = Boolean(document.getElementById("editInternacional")?.checked);
    const isFrete = Boolean(document.getElementById("editFreteGratis")?.checked);
    const isFlash = Boolean(document.getElementById("editOfertaRelampago")?.checked);

    const imgMain = document.getElementById("editImagem")?.value.trim() || DEFAULT_IMG;
    const elImg = document.getElementById("prevCardImg");
    if (elImg) elImg.src = imgMain;

    const elNome = document.getElementById("prevCardNome");
    const elSku = document.getElementById("prevCardSku");
    const elOrig = document.getElementById("prevCardOrigem");
    if (elNome) elNome.textContent = nome;
    if (elSku) elSku.textContent = `SKU: ${sku}`;
    if (elOrig) {
      elOrig.textContent = isInter ? "✈️ INTERNACIONAL" : "🇧🇷 NACIONAL";
      elOrig.className = `ap-badge ${isInter ? "ap-badge-inter" : ""}`;
    }

    const elAnt = document.getElementById("prevCardPrecoAntigo");
    const elAtu = document.getElementById("prevCardPrecoAtual");
    const elDescPill = document.getElementById("prevCardDescPill");
    if (elAtu) elAtu.textContent = formatarMoeda(pAtu);
    if (elAnt) {
      elAnt.textContent = formatarMoeda(pAnt);
      elAnt.style.display = pAnt > pAtu && pAtu > 0 ? "inline" : "none";
    }

    let badgeDesc = descTxt;
    if (!badgeDesc && pAnt > pAtu && pAtu > 0) {
      badgeDesc = `-${Math.round((1 - pAtu / pAnt) * 100)}%`;
    }
    if (elDescPill) {
      elDescPill.textContent = badgeDesc || "";
      elDescPill.style.display = badgeDesc ? "inline-block" : "none";
    }

    const elParc = document.getElementById("prevCardParcela");
    const elPix = document.getElementById("prevCardPix");
    if (elParc) elParc.textContent = formatarMoeda(pAtu / 12);
    if (elPix) elPix.textContent = formatarMoeda(pAtu * 0.9);

    const badgesEl = document.getElementById("prevCardBadges");
    if (badgesEl) {
      badgesEl.innerHTML = [
        isFrete ? `<span class="ap-badge ap-badge-frete">🚚 FRETE GRÁTIS</span>` : "",
        isFlash ? `<span class="ap-badge ap-badge-flash">⚡ RELÂMPAGO</span>` : "",
        badgeDesc ? `<span class="ap-badge ap-badge-flash">⚡ ${badgeDesc}</span>` : ""
      ].filter(Boolean).join("");
    }

    const thumbsEl = document.getElementById("prevCardThumbs");
    if (thumbsEl) {
      const urls = [document.getElementById("editImagem")?.value.trim()];
      for (let i = 1; i <= 5; i++) {
        urls.push(document.getElementById(`editImagemExtra${i}`)?.value.trim());
      }
      const validas = urls.filter(Boolean);
      thumbsEl.innerHTML = validas.length
        ? validas.map((u, idx) => `<img src="${u}" class="ap-preview-thumb ${idx === 0 ? "active" : ""}" onerror="this.style.opacity='0.3';" />`).join("")
        : `<span style="font-size:0.75rem;color:#64748b;">Cole as URLs das fotos para visualizar aqui.</span>`;
      thumbsEl.querySelectorAll(".ap-preview-thumb").forEach(img => {
        img.addEventListener("click", () => {
          if (elImg) elImg.src = img.src;
          thumbsEl.querySelectorAll(".ap-preview-thumb").forEach(t => t.classList.remove("active"));
          img.classList.add("active");
        });
      });
    }
  }

  [
    "editNome", "editSku", "editPrecoAntigo", "editPrecoAtual", "editDesconto",
    "editInternacional", "editFreteGratis", "editOfertaRelampago", "editImagem",
    "editImagemExtra1", "editImagemExtra2", "editImagemExtra3", "editImagemExtra4", "editImagemExtra5"
  ].forEach(id => {
    const el = document.getElementById(id);
    el?.addEventListener("input", atualizarPreviewCardAoVivo);
    el?.addEventListener("change", atualizarPreviewCardAoVivo);
  });

  // Gerar SKU
  document.getElementById("btnGerarSku")?.addEventListener("click", () => {
    const num = Math.floor(1000 + Math.random() * 9000);
    const sub = Math.floor(100 + Math.random() * 900);
    const el = document.getElementById("editSku");
    if (el) el.value = `SKU-${num}-${sub}`;
  });

  // Testar Link Fornecedor
  document.getElementById("btnTestarLinkFornecedor")?.addEventListener("click", () => {
    const link = document.getElementById("editLinkFornecedor")?.value.trim();
    if (link) window.open(link, "_blank");
    else mostrarPopupSucesso("Aviso", "Cole um link de fornecedor primeiro.", true);
  });

  // Auto-detecta a loja fornecedora pelo link colado
  function detectarLojaPorUrl(url) {
    const u = String(url || "").toLowerCase();
    if (u.includes("shopee")) return "Shopee";
    if (u.includes("mercadolivre") || u.includes("mercadolibre")) return "Mercado Livre";
    if (u.includes("aliexpress")) return "AliExpress";
    if (u.includes("amazon")) return "Amazon";
    if (u.includes("shein")) return "Shein";
    if (u.includes("temu")) return "Temu";
    if (u.includes("magazineluiza") || u.includes("magalu")) return "Magalu";
    return "";
  }
  document.getElementById("editLinkFornecedor")?.addEventListener("input", (e) => {
    const loja = detectarLojaPorUrl(e.target.value);
    const sel = document.getElementById("editLojaFornecedora");
    if (loja && sel) sel.value = loja;
  });

  // Converte automaticamente URLs de miniatura (Shopee, Mercado Livre, AliExpress, Amazon, Shein, Magalu) para Alta Definição (HD)
  function melhorarUrlImagemHD(urlRaw) {
    let url = String(urlRaw || "").trim();
    if (!url || !/^https?:\/\//i.test(url)) return url;

    const original = url;
    try {
      // 1. Shopee (remove _tn e @resize_w...)
      if (/susercontent\.com|shopeemobile\.com/i.test(url)) {
        url = url.replace(/_tn(\.[a-z0-9]+)?(\?.*)?$/i, "$1$2");
        url = url.replace(/@resize_w\d+[^/?#]*/gi, "");
      }
      // 2. Mercado Livre (troca -I/-T/-S/-M/-N/-P/-V por -O original HD)
      if (/mlstatic\.com/i.test(url)) {
        url = url.replace(/-[ITSMNPV]\.(jpg|jpeg|png|webp)/gi, "-O.$1");
      }
      // 3. AliExpress (remove sufixo _50x50.jpg / _220x220.jpg_.webp)
      if (/alicdn\.com/i.test(url)) {
        url = url.replace(/\.(jpg|jpeg|png|webp)_\d+x\d+[^?#]*/gi, ".$1");
        url = url.replace(/_\d+x\d+\.(jpg|jpeg|png|webp)[^?#]*/gi, ".$1");
      }
      // 4. Amazon (remove ._AC_US40_ / ._SX100_ / ._SL150_)
      if (/media-amazon\.com|ssl-images-amazon\.com/i.test(url)) {
        url = url.replace(/\._[A-Z0-9_,]+_\.(jpg|jpeg|png|webp)/gi, ".$1");
      }
      // 5. Shein & Magalu
      if (/ltwebstatic\.com/i.test(url)) {
        url = url.replace(/_thumbnail_\d+x\d+/gi, "");
      }
      if (/mlcdn\.com\.br/i.test(url)) {
        url = url.replace(/\/\d{2,3}x\d{2,3}\//g, "/1200x1200/");
      }
      // 6. Parâmetros genéricos pequenos (?w=120, &width=150) -> 1000
      url = url.replace(/([?&](?:w|width|h|height|size)=)(\d{1,3})(?=&|$)/gi, (m, p1, num) => {
        return Number(num) > 0 && Number(num) < 600 ? `${p1}1000` : m;
      });
    } catch (_) {
      return original;
    }
    return url;
  }

  ["editImagem", "editImagemExtra1", "editImagemExtra2", "editImagemExtra3", "editImagemExtra4", "editImagemExtra5"].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    const aplicarHD = () => {
      const atual = el.value.trim();
      const melhorada = melhorarUrlImagemHD(atual);
      if (melhorada && melhorada !== atual) {
        el.value = melhorada;
        atualizarPreviewCardAoVivo();
        mostrarPopupSucesso("✨ Imagem Melhorada (HD)", "Miniatura convertida automaticamente para alta resolução!");
      }
    };
    el.addEventListener("change", aplicarHD);
    el.addEventListener("blur", aplicarHD);
    el.addEventListener("paste", () => setTimeout(aplicarHD, 60));
  });

  // Gerar Descrição com IA
  document.getElementById("btnGerarDescricaoIA")?.addEventListener("click", async () => {
    const nome = document.getElementById("editNome")?.value.trim();
    if (!nome) {
      mostrarPopupSucesso("Atenção", "Preencha o Nome do Produto na Aba 1 antes de gerar a descrição.", true);
      return;
    }
    const btn = document.getElementById("btnGerarDescricaoIA");
    if (btn) btn.disabled = true;
    try {
      const r = await fetch(`${apiBase}/api/ia/gerar-descricao`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome,
          categoriaValor: document.getElementById("editCategoria")?.value || "outros",
          precoAtual: document.getElementById("editPrecoAtual")?.value || "",
          precoAntigo: document.getElementById("editPrecoAntigo")?.value || ""
        })
      });
      const d = await r.json();
      if (r.ok && d.descricao) {
        document.getElementById("editDescricao").value = d.descricao;
        mostrarPopupSucesso("✨ Descrição Gerada", "Descrição vendedora com emojis preenchida!");
      } else {
        mostrarPopupSucesso("Erro", d.mensagem || "Não foi possível gerar a descrição.", true);
      }
    } catch (_) {
      mostrarPopupSucesso("Erro", "Servidor offline.", true);
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  function atualizarKpis() {
    const k1 = document.getElementById("kpiTotalProd");
    const k2 = document.getElementById("kpiFlashProd");
    const k3 = document.getElementById("kpiFreteProd");
    const k4 = document.getElementById("kpiInterProd");
    if (k1) k1.textContent = String(produtos.length);
    if (k2) k2.textContent = String(produtos.filter(p => p.ofertaRelampago || p.oferta_relampago).length);
    if (k3) k3.textContent = String(produtos.filter(p => p.freteGratis || p.frete_gratis).length);
    if (k4) k4.textContent = String(produtos.filter(p => p.internacional || p.origem === "internacional").length);
  }

  function renderizarGrid() {
    const grid = document.getElementById("gridProdutosAdmin");
    if (!grid) return;
    const busca = (document.getElementById("buscaProdutoAdmin")?.value || "").trim().toLowerCase();
    const cat = document.getElementById("filtroCategoriaAdmin")?.value || "";

    const filtrados = produtos.filter(p => {
      const matchTexto = !busca || (p.nome || "").toLowerCase().includes(busca) || (p.sku || "").toLowerCase().includes(busca);
      const matchCat = !cat || (p.categoria || "outros") === cat;
      return matchTexto && matchCat;
    });

    if (filtrados.length === 0) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px;color:#94a3b8;">Nenhum produto encontrado. Clique em <strong>+ Novo Produto</strong> para cadastrar!</div>`;
      return;
    }

    grid.innerHTML = filtrados.map(p => {
      const isInter = Boolean(p.internacional || p.origem === "internacional");
      const isFrete = Boolean(p.freteGratis || p.frete_gratis);
      const isFlash = Boolean(p.ofertaRelampago || p.oferta_relampago);
      const pAnt = parsePreco(p.precoAntigo || p.preco_antigo);
      const pAtu = parsePreco(p.precoAtual || p.preco_atual);

      return `
        <div class="ap-card">
          <div class="ap-card-img-wrap">
            <img src="${p.imagem || DEFAULT_IMG}" alt="${p.nome}" onerror="this.src='${DEFAULT_IMG}';" />
            <div class="ap-card-badges">
              <span class="ap-badge ${isInter ? "ap-badge-inter" : ""}">${isInter ? "✈️ Internacional" : "🇧🇷 Nacional"}</span>
              ${isFrete ? `<span class="ap-badge ap-badge-frete">🚚 Frete Grátis</span>` : ""}
              ${isFlash ? `<span class="ap-badge ap-badge-flash">⚡ Relâmpago</span>` : ""}
            </div>
          </div>
          <div class="ap-card-body">
            <span class="ap-card-sku">${p.sku || `SKU-${p.id}`} • Estoque: ${p.quantidade || 1}</span>
            <h4 class="ap-card-title">${p.nome}</h4>
            <div class="ap-card-prices">
              ${pAnt > pAtu ? `<span class="ap-price-old">${formatarMoeda(pAnt)}</span>` : ""}
              <span class="ap-price-new">${formatarMoeda(pAtu)}</span>
            </div>
            <div class="ap-card-actions">
              <button type="button" class="ap-btn ap-btn-edit" data-id="${p.id}"><i class="fa-solid fa-pen-to-square"></i> Editar</button>
              <button type="button" class="ap-btn ap-btn-del" data-id="${p.id}" title="Excluir Produto"><i class="fa-solid fa-trash-can"></i></button>
            </div>
          </div>
        </div>
      `;
    }).join("");

    grid.querySelectorAll(".ap-btn-edit").forEach(btn => {
      btn.addEventListener("click", () => {
        const prod = produtos.find(x => String(x.id) === String(btn.getAttribute("data-id")));
        if (prod) abrirModalProduto(prod);
      });
    });

    grid.querySelectorAll(".ap-btn-del").forEach(btn => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-id");
        if (!confirm("Deseja realmente excluir este produto do site e do app?")) return;
        try {
          const token = localStorage.getItem("token") || "";
          const r = await fetch(`${apiBase}/api/produtos/${id}`, {
            method: "DELETE",
            headers: token ? { Authorization: `Bearer ${token}` } : {}
          });
          if (r.ok) {
            mostrarPopupSucesso("🗑️ Excluído", "Produto removido do site e do aplicativo!");
            await carregarProdutos();
          } else {
            mostrarPopupSucesso("Erro", "Não foi possível excluir o produto.", true);
          }
        } catch (_) {
          mostrarPopupSucesso("Erro", "Falha de conexão com o servidor.", true);
        }
      });
    });
  }

  async function carregarProdutos() {
    try {
      const r = await fetch(`${apiBase}/api/produtos`);
      const d = await r.json();
      produtos = Array.isArray(d) ? d : (d.produtos || []);
      try { localStorage.setItem("loja", JSON.stringify(produtos)); } catch (_) {}
      atualizarKpis();
      renderizarGrid();
    } catch (_) {
      mostrarPopupSucesso("Erro", "Não foi possível carregar os produtos.", true);
    }
  }

  const overlay = document.getElementById("modalProdutoOverlay");
  function fecharModal() {
    if (overlay) overlay.style.display = "none";
  }

  function abrirModalProduto(p = null) {
    document.getElementById("formProdutoAdmin")?.reset();
    document.querySelector('.ap-modal-tab[data-mtab="tab-vitrine"]')?.click();
    document.getElementById("modalProdutoTitulo").innerHTML = p
      ? `<i class="fa-solid fa-pen-to-square"></i> Editar Produto`
      : `<i class="fa-solid fa-plus-circle"></i> Novo Produto (Site & App)`;

    document.getElementById("editProdutoId").value = p ? p.id : "";
    if (p) {
      document.getElementById("editNome").value = p.nome || "";
      document.getElementById("editSku").value = p.sku || "";
      document.getElementById("editQuantidade").value = p.quantidade || 1;
      document.getElementById("editCategoria").value = p.categoria || "outros";
      document.getElementById("editSubcategoria").value = p.subcategoria || "";
      document.getElementById("editPrecoAntigo").value = p.precoAntigo || p.preco_antigo || "";
      document.getElementById("editPrecoAtual").value = p.precoAtual || p.preco_atual || "";
      document.getElementById("editDesconto").value = p.desconto || "";
      document.getElementById("editLinkFornecedor").value = p.linkFornecedor || p.link_fornecedor || "";
      const lojaDetectada = p.lojaFornecedora || detectarLojaPorUrl(p.linkFornecedor || p.link_fornecedor) || "Shopee";
      const selLoja = document.getElementById("editLojaFornecedora");
      if (selLoja) selLoja.value = lojaDetectada;
      document.getElementById("editInternacional").checked = Boolean(p.internacional || p.origem === "internacional");
      document.getElementById("editFreteGratis").checked = Boolean(p.freteGratis || p.frete_gratis);
      document.getElementById("editOfertaRelampago").checked = Boolean(p.ofertaRelampago || p.oferta_relampago);
      const isSuper = Boolean(p.superOferta || p.super_oferta);
      document.getElementById("editSuperOferta").checked = isSuper;
      if (boxTempo) boxTempo.style.display = isSuper ? "block" : "none";
      document.getElementById("editSuperOfertaTempo").value = p.superOfertaTempo || p.super_oferta_tempo || 6;
      const elCusto = document.getElementById("editCustoBase");
      const elExtra = document.getElementById("editCustosExtra");
      const elFreteEmb = document.getElementById("editFreteEmbutido");
      const elChkFreteEmb = document.getElementById("editIncluirFreteNoPreco");
      if (elCusto) elCusto.value = p.custoBase || p.custo_base || "";
      if (elExtra) elExtra.value = p.custosExtra || p.custos_extra || "";
      const freteVal = p.freteMedio || p.frete_medio || "";
      if (elChkFreteEmb && elFreteEmb) {
        const temFreteEmb = Boolean(freteVal && parsePreco(freteVal) > 0);
        elChkFreteEmb.checked = temFreteEmb;
        if (boxFreteOpcoes) boxFreteOpcoes.style.display = temFreteEmb ? "flex" : "none";
        elFreteEmb.value = freteVal;
      }
      if (selTipoFreteGratis) {
        selTipoFreteGratis.value = (p.internacional || p.origem === "internacional") ? "internacional" : "nacional";
      }
      document.getElementById("editImagem").value = p.imagem || "";
      document.getElementById("editNomeDetalhes").value = p.nomeDetalhes || p.nome_detalhes || "";
      document.getElementById("editVideo").value = p.video || "";
      document.getElementById("editDescricao").value = p.descricao || "";

      const pag = Array.isArray(p.pagamento) ? p.pagamento : [];
      document.getElementById("editPagamento").value = pag.join("\n");

      const extras = Array.isArray(p.imagensExtras) ? p.imagensExtras : [];
      for (let i = 1; i <= 5; i++) {
        const el = document.getElementById(`editImagemExtra${i}`);
        if (el) el.value = extras[i - 1] || "";
      }
      document.getElementById("editCores").value = Array.isArray(p.cores) ? p.cores.join(", ") : (p.cores || "");
      document.getElementById("editTamanhos").value = Array.isArray(p.tamanhos) ? p.tamanhos.join(", ") : (p.tamanhos || "");
    } else {
      if (boxTempo) boxTempo.style.display = "none";
      document.getElementById("btnGerarSku")?.click();
    }
    recalcularLucro();
    atualizarSubcategoriasDatalist();
    atualizarPreviewCardAoVivo();
    if (overlay) overlay.style.display = "flex";
  }

  document.getElementById("btnNovoProduto")?.addEventListener("click", () => abrirModalProduto(null));
  document.getElementById("btnFecharModalProduto")?.addEventListener("click", fecharModal);
  document.getElementById("btnCancelarModalProduto")?.addEventListener("click", fecharModal);
  // Bloqueia o fechamento acidental ao clicar fora da janela do produto (fecha apenas no X ou Cancelar)

  document.getElementById("formProdutoAdmin")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("editProdutoId").value.trim();
    const isInter = document.getElementById("editInternacional").checked;
    const extras = [];
    for (let i = 1; i <= 5; i++) {
      const v = melhorarUrlImagemHD(document.getElementById(`editImagemExtra${i}`)?.value.trim());
      if (v) extras.push(v);
    }

    const payload = {
      nome: document.getElementById("editNome").value.trim(),
      sku: document.getElementById("editSku").value.trim(),
      quantidade: Number(document.getElementById("editQuantidade").value) || 1,
      categoria: document.getElementById("editCategoria").value || "outros",
      subcategoria: document.getElementById("editSubcategoria").value.trim(),
      precoAntigo: document.getElementById("editPrecoAntigo").value.trim(),
      precoAtual: document.getElementById("editPrecoAtual").value.trim(),
      desconto: document.getElementById("editDesconto").value.trim(),
      linkFornecedor: document.getElementById("editLinkFornecedor").value.trim(),
      lojaFornecedora: document.getElementById("editLojaFornecedora")?.value || "Shopee",
      origem: isInter ? "internacional" : "nacional",
      internacional: isInter,
      freteGratis: document.getElementById("editFreteGratis").checked,
      ofertaRelampago: document.getElementById("editOfertaRelampago").checked,
      superOferta: document.getElementById("editSuperOferta").checked,
      superOfertaTempo: Number(document.getElementById("editSuperOfertaTempo").value) || 6,
      custoBase: document.getElementById("editCustoBase")?.value.trim() || "",
      freteMedio: document.getElementById("editIncluirFreteNoPreco")?.checked ? (document.getElementById("editFreteEmbutido")?.value.trim() || "") : "",
      custosExtra: document.getElementById("editCustosExtra")?.value.trim() || "",
      imagem: melhorarUrlImagemHD(document.getElementById("editImagem").value.trim()),
      nomeDetalhes: document.getElementById("editNomeDetalhes").value.trim(),
      video: document.getElementById("editVideo").value.trim(),
      descricao: document.getElementById("editDescricao").value.trim(),
      pagamento: document.getElementById("editPagamento").value.split("\n").map(s => s.trim()).filter(Boolean),
      imagensExtras: extras,
      cores: document.getElementById("editCores").value.split(",").map(s => s.trim()).filter(Boolean),
      tamanhos: document.getElementById("editTamanhos").value.split(",").map(s => s.trim()).filter(Boolean)
    };

    try {
      const token = localStorage.getItem("token") || "";
      const url = id ? `${apiBase}/api/produtos/${id}` : `${apiBase}/api/produtos`;
      const method = id ? "PUT" : "POST";
      const r = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload)
      });
      const d = await r.json();
      if (r.ok && (d.sucesso || d.produto || d.id)) {
        fecharModal();
        mostrarPopupSucesso("✅ Salvo com Sucesso!", "Produto atualizado no banco de dados (Site e App)!");
        await carregarProdutos();
      } else {
        mostrarPopupSucesso("Erro ao Salvar", d.mensagem || "Verifique os campos obrigatórios.", true);
      }
    } catch (_) {
      mostrarPopupSucesso("Erro", "Servidor offline.", true);
    }
  });

  document.getElementById("buscaProdutoAdmin")?.addEventListener("input", renderizarGrid);
  document.getElementById("filtroCategoriaAdmin")?.addEventListener("change", renderizarGrid);
  document.getElementById("btnRecarregarProdutos")?.addEventListener("click", carregarProdutos);

  carregarProdutos();
});
