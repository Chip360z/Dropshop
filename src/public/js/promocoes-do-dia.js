/**
 * =========================================================================
 * MIX PROMOÇÃO - Gerenciador Dinâmico de Promoções Diárias (7 Dias da Semana)
 * Arquivo: js/promocoes-do-dia.js
 * =========================================================================
 * Identifica o dia da semana no computador/celular do visitante (0 a 6)
 * e injeta automaticamente a promoção do dia no HTML da loja virtual.
 */

// 1. Lista Completa de Promoções (Domingo a Sábado)
const promocoesDoDia = [
  {
    dia: 0,
    diaNome: "Domingo",
    titulo: "Domingo Relax: Smart TV 4K Ultra HD 50\" Dolby Vision",
    descricao: "Controle por comando de voz, tela sem bordas, cores vibrantes com tecnologia HDR10+ e taxa de 120Hz para seus filmes e jogos.",
    desconto: "25% OFF",
    de: "R$ 2.999,00",
    por: "R$ 2.249,00",
    parcelas: "ou 12x de R$ 187,41 sem juros",
    img: "https://images.unsplash.com/photo-1593784991095-a205069470b6?auto=format&fit=crop&w=900&q=80",
    link: "./produto.html?id=promo-domingo",
    tag: "OFERTA DE DOMINGO",
    estrelas: "4.9"
  },
  {
    dia: 1,
    diaNome: "Segunda-feira",
    diaAbrev: "Seg",
    titulo: "Segunda da Produtividade: Notebook Ultra Slim i7 16GB SSD",
    descricao: "Corpo metálico ultrafino, inicialização em 5 segundos, tela antirreflexo Full HD e bateria de alta performance para o dia todo.",
    desconto: "20% OFF",
    de: "R$ 4.200,00",
    por: "R$ 3.360,00",
    parcelas: "ou 12x de R$ 280,00 sem juros",
    img: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=80",
    link: "./produto.html?id=promo-segunda",
    tag: "PRODUTIVIDADE TOTAL",
    estrelas: "4.8"
  },
  {
    dia: 2,
    diaNome: "Terça-feira",
    diaAbrev: "Ter",
    titulo: "Terça Gamer: Teclado Mecânico RGB & Mouse Pro 16000 DPI",
    descricao: "Switches mecânicos táteis ultrarrápidos, iluminação customizável por software e cabo paracord que não enrosca na sua gameplay.",
    desconto: "35% OFF",
    de: "R$ 450,00",
    por: "R$ 292,50",
    parcelas: "ou 6x de R$ 48,75 sem juros",
    img: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80",
    link: "./produto.html?id=promo-terca",
    tag: "SETUP GAMER",
    estrelas: "4.9"
  },
  {
    dia: 3,
    diaNome: "Quarta-feira",
    diaAbrev: "Qua",
    titulo: "Quarta Conectada: Smartphone 5G 256GB Câmera Tripla 108MP",
    descricao: "Fotos nítidas até à noite com inteligência artificial, carregador ultra-rápido de 67W que carrega 100% em 35 minutos e conectividade 5G.",
    desconto: "30% OFF",
    de: "R$ 2.599,00",
    por: "R$ 1.819,30",
    parcelas: "ou 12x de R$ 151,60 sem juros",
    img: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=80",
    link: "./produto.html?id=promo-quarta",
    tag: "OFERTA RELÂMPAGO",
    estrelas: "4.9"
  },
  {
    dia: 4,
    diaNome: "Quinta-feira",
    diaAbrev: "Qui",
    titulo: "Quinta Imersiva: Fone Sem Fio Bluetooth ANC Cancelamento de Ruído",
    descricao: "Isole os ruídos externos com um toque, microfones com redução de vento para chamadas cristalinas e estojo portátil com autonomia de 48h.",
    desconto: "40% OFF",
    de: "R$ 399,00",
    por: "R$ 239,40",
    parcelas: "ou 6x de R$ 39,90 sem juros",
    img: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
    link: "./produto.html?id=promo-quinta",
    tag: "ÁUDIO DE ALTA FIDELIDADE",
    estrelas: "4.8"
  },
  {
    dia: 5,
    diaNome: "Sexta-feira",
    diaAbrev: "Sex",
    titulo: "Sexta Black: Smartwatch Ultra Titanium GPS & Batimentos",
    descricao: "Caixa reforçada em titânio de grau aeroespacial, mais de 100 modos de treino esportivo, tela safira anti-risco e oxímetro integrado.",
    desconto: "50% OFF",
    de: "R$ 499,90",
    por: "R$ 249,95",
    parcelas: "ou 10x de R$ 24,99 sem juros",
    img: "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=900&q=80",
    link: "./produto.html?id=promo-sexta",
    tag: "MAIOR DESCONTO DA SEMANA",
    estrelas: "5.0"
  },
  {
    dia: 6,
    diaNome: "Sábado",
    diaAbrev: "Sáb",
    titulo: "Sábado Festa: Caixa de Som Bluetooth Pro 60W À Prova D'água",
    descricao: "Graves potentes com tecnologia Bass Boost, luzes LED sincronizadas no ritmo da música e resistência à água IPX7 para piscina ou praia.",
    desconto: "45% OFF",
    de: "R$ 540,00",
    por: "R$ 297,00",
    parcelas: "ou 8x de R$ 37,12 sem juros",
    img: "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=900&q=80",
    link: "./produto.html?id=promo-sabado",
    tag: "FINAL DE SEMANA VIP",
    estrelas: "4.9"
  }
];

/**
 * 2. Identifica o Dia Atual do Sistema (0 = Domingo ... 6 = Sábado)
 */
function obterPromocaoDoDia(diaForcado = null) {
  const hoje = (diaForcado !== null && diaForcado !== undefined) 
    ? Number(diaForcado) 
    : new Date().getDay();
  
  return promocoesDoDia.find(p => p.dia === hoje) || promocoesDoDia[0];
}

/**
 * 3. Injeta os dados da promoção ativa nos elementos HTML
 */
function aplicarPromocaoNoHTML(diaDesejado = null) {
  const promo = obterPromocaoDoDia(diaDesejado);

  // Mapeamento de seletores inteligentes (aceita IDs comuns ou classes)
  const elementos = {
    titulo: document.getElementById('promoTitulo') || document.querySelector('.promo-titulo'),
    descricao: document.getElementById('promoDescricao') || document.querySelector('.promo-descricao'),
    desconto: document.getElementById('promoDesconto') || document.querySelector('.promo-desconto'),
    de: document.getElementById('promoDe') || document.querySelector('.promo-de'),
    por: document.getElementById('promoPor') || document.querySelector('.promo-por'),
    parcelas: document.getElementById('promoParcelas') || document.querySelector('.promo-parcelas'),
    img: document.getElementById('promoImg') || document.querySelector('.promo-img'),
    link: document.getElementById('promoLink') || document.querySelector('.promo-link, .promo-btn-comprar'),
    tag: document.getElementById('promoTag') || document.querySelector('.promo-tag'),
    diaNome: document.getElementById('promoDiaNome') || document.querySelector('.promo-dia-nome'),
    estrelas: document.getElementById('promoEstrelas') || document.querySelector('.promo-estrelas')
  };

  if (elementos.titulo) elementos.titulo.textContent = promo.titulo;
  if (elementos.descricao) elementos.descricao.textContent = promo.descricao;
  if (elementos.desconto) elementos.desconto.textContent = promo.desconto;
  if (elementos.de) elementos.de.textContent = promo.de;
  if (elementos.por) elementos.por.textContent = promo.por;
  if (elementos.parcelas) elementos.parcelas.textContent = promo.parcelas;
  if (elementos.tag) elementos.tag.textContent = promo.tag;
  if (elementos.diaNome) elementos.diaNome.textContent = promo.diaNome;
  if (elementos.estrelas) elementos.estrelas.textContent = promo.estrelas;

  if (elementos.img) {
    elementos.img.src = promo.img;
    elementos.img.alt = promo.titulo;
  }

  if (elementos.link) {
    if (elementos.link.tagName === 'A') {
      elementos.link.href = promo.link;
    }
    // Adiciona listener amigável ao botão de comprar
    elementos.link.onclick = (e) => {
      console.log(`[MixPromoção] Cliente clicou para comprar a oferta de ${promo.diaNome}: ${promo.titulo}`);
    };
  }

  // Se existir um container automático, renderiza o card completo
  const containerAuto = document.getElementById('promocaoDoDiaContainer');
  if (containerAuto && !elementos.titulo) {
    renderizarCardAuto(containerAuto, promo);
  }

  // Dispara evento customizado para integrações externas
  window.dispatchEvent(new CustomEvent('mixPromocaoCarregada', { detail: promo }));
}

/**
 * 4. Renderizador automático caso você use uma única <div id="promocaoDoDiaContainer"></div>
 */
function renderizarCardAuto(container, promo) {
  container.innerHTML = `
    <div style="background:#fff; border-radius:20px; box-shadow:0 15px 35px rgba(0,0,0,0.08); overflow:hidden; max-width:900px; margin:20px auto; display:flex; flex-wrap:wrap; border:1px solid #e2e8f0; font-family:'Segoe UI',sans-serif;">
      <div style="flex:1; min-width:300px; position:relative; background:#0f172a;">
        <span style="position:absolute; top:15px; left:15px; background:#ff0055; color:#fff; padding:5px 12px; border-radius:30px; font-weight:bold; font-size:12px; z-index:2;">
          ${promo.tag}
        </span>
        <img src="${promo.img}" alt="${promo.titulo}" style="width:100%; height:100%; min-height:280px; object-fit:cover; display:block;" />
      </div>
      <div style="flex:1.2; min-width:300px; padding:28px; display:flex; flex-direction:column; justify-content:space-between;">
        <div>
          <span style="color:#0072ff; font-weight:bold; font-size:13px; text-transform:uppercase;">
            ⚡ Oferta Exclusiva de ${promo.diaNome}
          </span>
          <h2 style="font-size:22px; color:#0f172a; margin:8px 0 10px; line-height:1.3;">${promo.titulo}</h2>
          <p style="color:#64748b; font-size:14px; line-height:1.5; margin-bottom:15px;">${promo.descricao}</p>
        </div>
        <div>
          <div style="margin-bottom:16px;">
            <span style="color:#94a3b8; text-decoration:line-through; font-size:14px;">${promo.de}</span>
            <span style="background:#fee2e2; color:#ef4444; font-weight:bold; font-size:12px; padding:2px 8px; border-radius:6px; margin-left:8px;">${promo.desconto}</span>
            <div style="font-size:28px; font-weight:900; color:#0f172a;">${promo.por}</div>
            <div style="color:#10b981; font-weight:bold; font-size:12px;">${promo.parcelas}</div>
          </div>
          <a href="${promo.link}" style="background:linear-gradient(135deg, #0072ff, #00d0ff); color:#fff; text-decoration:none; padding:14px 24px; border-radius:10px; font-weight:bold; display:inline-block; text-align:center; box-shadow:0 6px 18px rgba(0,114,255,0.3); transition:0.2s;">
            Comprar Agora com Frete Grátis ➔
          </a>
        </div>
      </div>
    </div>
  `;
}

// 5. Executa automaticamente quando o DOM estiver pronto
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => aplicarPromocaoNoHTML());
} else {
  aplicarPromocaoNoHTML();
}

// 6. Expõe globalmente para você poder chamar via console ou scripts adicionais
window.MixPromocao = {
  lista: promocoesDoDia,
  obterHoje: obterPromocaoDoDia,
  aplicar: aplicarPromocaoNoHTML
};

