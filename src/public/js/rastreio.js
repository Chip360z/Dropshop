/**
 * Rastreamento de Encomendas em Tempo Real com Mapa Global (Leaflet.js)
 * Suporta rastreio nacional e internacional com exibição visual de rota e status.
 */
document.addEventListener("DOMContentLoaded", () => {

  const codigoInput = document.getElementById("codigoRastreioInput");
  const btnBuscar = document.getElementById("btnBuscarRastreio");
  const devChipsBox = document.getElementById("devChipsBox");
  const estadoInicialBox = document.getElementById("estadoInicialBox");
  const mapaCard = document.getElementById("mapaCard");
  const cardStatusRastreio = document.getElementById("cardStatusRastreio");
  const mapaBadgeOrigem = document.getElementById("mapaBadgeOrigem");
  const rastreioCodigoTexto = document.getElementById("rastreioCodigoTexto");
  const rastreioPrevisaoTexto = document.getElementById("rastreioPrevisaoTexto");
  const timelineConteudo = document.getElementById("timelineConteudo");

  // Exibir chips de teste apenas neste computador (localhost / 127.0.0.1) e remover quando hospedado
  const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  if (devChipsBox) {
    if (isLocalhost) {
      devChipsBox.style.display = 'block';
    } else {
      devChipsBox.remove();
    }
  }

  // Instância do Mapa Leaflet
  let mapInstance = null;
  let mapMarkers = [];
  let mapPolyline = null;

  // Rotas de rastreamento pré-configuradas para demonstração
  const ROTAS_RASTREIO = {
    INTERNACIONAL: {
      tipo: "Internacional",
      badgeClass: "badge-inter",
      badgeIcon: "fa-plane",
      badgeTexto: "Rota Internacional (China ➡️ Brasil)",
      previsao: "10 a 20 dias úteis",
      pontos: [
        { lat: 22.5431, lng: 114.0579, titulo: "Shenzhen - China 🇨🇳", desc: "Objeto postado no HUB Internacional de Logística", data: "18/09/2026 10:30", concluido: true },
        { lat: 22.3080, lng: 113.9185, titulo: "Aeroporto de Hong Kong", desc: "Embarcado em voo internacional com destino ao Brasil", data: "20/09/2026 14:15", concluido: true },
        { lat: -25.4284, lng: -49.2733, titulo: "Curitiba - PR 🇧🇷", desc: "Recebido no Brasil. Fiscalização aduaneira concluída com 0% imposto (Remessa Conforme)", data: "23/09/2026 09:45", concluido: true, ativo: true },
        { lat: -23.5505, lng: -46.6333, titulo: "São Paulo - SP (Centro de Distribuição)", desc: "Em trânsito para a unidade de distribuição local", data: "Previsão: 25/09/2026", concluido: false }
      ]
    },
    NACIONAL: {
      tipo: "Nacional",
      badgeClass: "badge-nac",
      badgeIcon: "fa-truck-fast",
      badgeTexto: "Rota Nacional (São Paulo ➡️ Destino)",
      previsao: "3 a 7 dias úteis",
      pontos: [
        { lat: -23.5505, lng: -46.6333, titulo: "São Paulo - SP 🇧🇷", desc: "Objeto postado na agência dos Correios em São Paulo", data: "22/09/2026 11:00", concluido: true },
        { lat: -22.9068, lng: -43.1729, titulo: "Rio de Janeiro - RJ (Unidade de Tratamento)", desc: "Objeto encaminhado para o Centro de Distribuição Doméstica", data: "23/09/2026 16:30", concluido: true, ativo: true },
        { lat: -22.9035, lng: -43.2096, titulo: "Destino Final", desc: "Saiu para entrega ao destinatário", data: "Previsão: 24/09/2026", concluido: false }
      ]
    }
  };

  function inicializarMapa() {
    if (!document.getElementById("mapaRastreio") || mapInstance) return;
    mapInstance = L.map("mapaRastreio").setView([20.0, 0.0], 2);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '© OpenStreetMap'
    }).addTo(mapInstance);
  }

  function carregarRota(dadosRota, codigo) {
    if (estadoInicialBox) estadoInicialBox.style.display = 'none';
    if (mapaCard) mapaCard.style.display = 'block';
    if (cardStatusRastreio) cardStatusRastreio.style.display = 'block';

    if (rastreioCodigoTexto) rastreioCodigoTexto.textContent = codigo;
    if (rastreioPrevisaoTexto) rastreioPrevisaoTexto.innerHTML = `<i class="fa-solid fa-calendar-check"></i> ${dadosRota.previsao}`;

    if (mapaBadgeOrigem) {
      mapaBadgeOrigem.className = `badge-tipo-envio ${dadosRota.badgeClass}`;
      mapaBadgeOrigem.innerHTML = `<i class="fa-solid ${dadosRota.badgeIcon}"></i> ${dadosRota.badgeTexto}`;
    }

    // Renderizar Timeline
    if (timelineConteudo) {
      timelineConteudo.innerHTML = dadosRota.pontos.map(ponto => `
        <div class="timeline-step ${ponto.ativo ? 'step-active' : ''}">
          <div class="step-icon">
            <i class="fa-solid ${ponto.concluido ? 'fa-check' : 'fa-clock'}"></i>
          </div>
          <div class="step-content">
            <div class="step-title">${ponto.titulo}</div>
            <div class="step-desc">${ponto.desc}</div>
            <div class="step-date"><i class="fa-solid fa-clock"></i> ${ponto.data}</div>
          </div>
        </div>
      `).join("");
    }

    // Atualizar Mapa Leaflet
    if (!mapInstance) {
      inicializarMapa();
    }

    if (mapInstance) {
      setTimeout(() => {
        mapInstance.invalidateSize();
      }, 200);

      // Limpar marcadores anteriores
      mapMarkers.forEach(m => mapInstance.removeLayer(m));
      mapMarkers = [];
      if (mapPolyline) mapInstance.removeLayer(mapPolyline);

      const coords = dadosRota.pontos.map(p => [p.lat, p.lng]);

      // Adicionar marcadores no mapa
      dadosRota.pontos.forEach((p, idx) => {
        const isUltimo = idx === dadosRota.pontos.length - 1;
        const isAtivo = p.ativo;

        const corPino = isAtivo ? "#0284c7" : (p.concluido ? "#16a34a" : "#94a3b8");
        const iconeHtml = `
          <div style="background:${corPino};color:#fff;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.3);font-size:12px;">
            <i class="fa-solid ${idx === 0 ? 'fa-box' : (isUltimo ? 'fa-house-flag' : 'fa-location-dot')}"></i>
          </div>
        `;

        const customIcon = L.divIcon({
          html: iconeHtml,
          className: 'custom-map-pin',
          iconSize: [28, 28],
          iconAnchor: [14, 14]
        });

        const marker = L.marker([p.lat, p.lng], { icon: customIcon }).addTo(mapInstance);
        marker.bindPopup(`<b>${p.titulo}</b><br>${p.desc}<br><small>${p.data}</small>`);
        mapMarkers.push(marker);

        if (isAtivo) {
          marker.openPopup();
        }
      });

      // Linha de Rota no Mapa
      mapPolyline = L.polyline(coords, {
        color: '#0284c7',
        weight: 4,
        dashArray: '8, 8',
        opacity: 0.85
      }).addTo(mapInstance);

      // Ajustar Zoom para caber todos os pontos
      const bounds = L.latLngBounds(coords);
      mapInstance.fitBounds(bounds, { padding: [50, 50] });
    }
  }

  function buscarEExibirRastreio(codigo) {
    if (!codigo || !codigo.trim()) {
      if (estadoInicialBox) estadoInicialBox.style.display = 'block';
      if (mapaCard) mapaCard.style.display = 'none';
      if (cardStatusRastreio) cardStatusRastreio.style.display = 'none';
      return;
    }

    codigo = codigo.trim().toUpperCase();
    const isInter = codigo.startsWith("NL") || codigo.includes("INTER") || codigo.includes("CHINA") || codigo.includes("100");
    const rota = isInter ? ROTAS_RASTREIO.INTERNACIONAL : ROTAS_RASTREIO.NACIONAL;

    carregarRota(rota, codigo);
  }

  // Verificar parâmetro na URL (ex: ?codigo=NL849302948BR)
  const urlParams = new URLSearchParams(window.location.search);
  const codigoUrl = urlParams.get("codigo") || urlParams.get("id");

  if (codigoInput && codigoUrl) {
    codigoInput.value = codigoUrl;
  }

  if (codigoUrl) {
    buscarEExibirRastreio(codigoUrl);
  } else {
    // Exibe estado inicial aguardando entrada do usuário
    if (estadoInicialBox) estadoInicialBox.style.display = 'block';
    if (mapaCard) mapaCard.style.display = 'none';
    if (cardStatusRastreio) cardStatusRastreio.style.display = 'none';
  }

  if (btnBuscar && codigoInput) {
    btnBuscar.addEventListener("click", () => {
      buscarEExibirRastreio(codigoInput.value);
    });
    codigoInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") buscarEExibirRastreio(codigoInput.value);
    });
  }

  // Chips de exemplo (dev mode)
  document.querySelectorAll(".chip-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const cod = btn.getAttribute("data-codigo");
      if (codigoInput) codigoInput.value = cod;
      buscarEExibirRastreio(cod);
    });
  });
});
