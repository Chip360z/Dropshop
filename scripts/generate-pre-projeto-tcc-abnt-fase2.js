const fs = require('fs');
const path = require('path');
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
  Header,
  PageNumber,
  PageBreak,
  TabStopType,
  LeaderType
} = require('docx');

// ==========================================
// CONFIGURAÇÕES E PARÂMETROS DA NORMA ABNT
// CONFORME LUBISCO E VIEIRA (2013)
// ==========================================
// Margens: Superior = 3 cm, Esquerda = 3 cm, Inferior = 2 cm, Direita = 2 cm
// 1 cm = 567 twips -> 3 cm = 1701 twips, 2 cm = 1134 twips
const MARGIN_TOP = 1701;
const MARGIN_LEFT = 1701;
const MARGIN_BOTTOM = 1134;
const MARGIN_RIGHT = 1134;

// Largura da mancha gráfica A4: 11906 - 1701 - 1134 = 9071 twips (16,0 cm)
const BODY_RIGHT_TAB_POSITION = 9071;

// Recuo de primeira linha do parágrafo: 1,25 cm (~709 twips)
const FIRST_LINE_INDENT = 709;
// Recuo para citação direta longa (>= 4 linhas): 4,0 cm (~2268 twips)
const QUOTE_LEFT_INDENT = 2268;
// Recuo para nota explicativa institucional: 8,0 cm (~4536 twips)
const NATUREZA_LEFT_INDENT = 4536;

// Tipografia e Espaçamentos (Times New Roman conforme edital/instrução)
const FONT_NAME = 'Times New Roman';
const SIZE_BODY_12 = 24;      // 12pt = 24 half-points
const SIZE_QUOTE_11 = 22;     // 11pt = 22 half-points (LUBISCO, 2013, p. 64-65)
const SIZE_FOOTNOTE_10 = 20;  // 10pt = 20 half-points (LUBISCO, 2013)

const LINE_SPACING_1_5 = 360;    // 1,5 linha (240 twips = simples)
const LINE_SPACING_SINGLE = 240; // Simples

// ==========================================
// HELPERS DE FORMATAÇÃO DE PARÁGRAFOS
// ==========================================
function pBody(runs, options = {}) {
  const children = Array.isArray(runs)
    ? runs.map(r => (typeof r === 'string' ? new TextRun({ text: r, font: FONT_NAME, size: SIZE_BODY_12 }) : r))
    : [new TextRun({ text: runs, font: FONT_NAME, size: SIZE_BODY_12 })];

  return new Paragraph({
    alignment: options.alignment || AlignmentType.JUSTIFIED,
    indent: options.firstLineIndent !== false ? { firstLine: FIRST_LINE_INDENT } : undefined,
    spacing: {
      line: options.lineSpacing || LINE_SPACING_1_5,
      before: options.before || 0,
      after: options.after !== undefined ? options.after : 120 // ~6pt
    },
    children
  });
}

function pHeading1(title) {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { before: 360, after: 180 },
    children: [
      new TextRun({
        text: title.toUpperCase(),
        bold: true,
        font: FONT_NAME,
        size: SIZE_BODY_12
      })
    ]
  });
}

function pHeading2(title) {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { before: 260, after: 120 },
    children: [
      new TextRun({
        text: title,
        bold: true,
        font: FONT_NAME,
        size: SIZE_BODY_12
      })
    ]
  });
}

function pHeading3(title) {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { before: 200, after: 100 },
    children: [
      new TextRun({
        text: title,
        bold: true,
        italics: true,
        font: FONT_NAME,
        size: SIZE_BODY_12
      })
    ]
  });
}

// Citação longa (>= 4 linhas): recuo de 4cm da margem esquerda, entrelinhas simples, Times New Roman 11 (LUBISCO, 2013, p. 64-65)
function pQuoteLong(text, citation) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: { left: QUOTE_LEFT_INDENT, firstLine: 0 },
    spacing: {
      line: LINE_SPACING_SINGLE,
      before: 140,
      after: 140
    },
    children: [
      new TextRun({
        text: text + ' ',
        font: FONT_NAME,
        size: SIZE_QUOTE_11
      }),
      new TextRun({
        text: citation,
        font: FONT_NAME,
        size: SIZE_QUOTE_11
      })
    ]
  });
}

function pBullet(boldPrefix, text) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: { left: 709, hanging: 350 },
    spacing: { line: LINE_SPACING_1_5, after: 100 },
    children: [
      new TextRun({ text: '• ', bold: true, font: FONT_NAME, size: SIZE_BODY_12 }),
      new TextRun({ text: boldPrefix, bold: true, font: FONT_NAME, size: SIZE_BODY_12 }),
      new TextRun({ text: text, font: FONT_NAME, size: SIZE_BODY_12 })
    ]
  });
}

function pReference(author, title, complement) {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { line: LINE_SPACING_SINGLE, after: 180 },
    children: [
      new TextRun({ text: author + '. ', bold: true, font: FONT_NAME, size: SIZE_BODY_12 }),
      new TextRun({ text: title + '. ', bold: true, font: FONT_NAME, size: SIZE_BODY_12 }),
      new TextRun({ text: complement + '.', font: FONT_NAME, size: SIZE_BODY_12 })
    ]
  });
}

function pTocItem(title, page, level = 1) {
  let textRunOptions = { font: FONT_NAME, size: SIZE_BODY_12 };
  let spacingBefore = 60;
  let indent = undefined;

  if (level === 1) {
    textRunOptions.bold = true;
    title = title.toUpperCase();
    spacingBefore = 120;
  } else if (level === 2) {
    textRunOptions.bold = true;
    spacingBefore = 60;
    indent = { left: 350 };
  } else if (level === 3) {
    textRunOptions.italics = true;
    spacingBefore = 40;
    indent = { left: 700 };
  }

  return new Paragraph({
    alignment: AlignmentType.LEFT,
    indent: indent,
    spacing: { line: LINE_SPACING_1_5, before: spacingBefore, after: 40 },
    tabStops: [
      {
        type: TabStopType.RIGHT,
        position: BODY_RIGHT_TAB_POSITION,
        leader: LeaderType.DOT
      }
    ],
    children: [
      new TextRun({ text: title, ...textRunOptions }),
      new TextRun({ text: '\t' }),
      new TextRun({ text: String(page), font: FONT_NAME, size: SIZE_BODY_12, bold: level === 1 })
    ]
  });
}

// ==========================================
// DOCUMENTO PRINCIPAL
// ==========================================
const doc = new Document({
  styles: {
    default: {
      document: {
        run: {
          font: FONT_NAME,
          size: SIZE_BODY_12,
          color: '000000'
        }
      }
    }
  },
  sections: [
    // -------------------------------------------------------------
    // SEÇÃO 1: ELEMENTOS PRÉ-TEXTUAIS (CAPA E SUMÁRIO) - SEM NÚMERO APARENTE
    // -------------------------------------------------------------
    {
      properties: {
        page: {
          margin: {
            top: MARGIN_TOP,
            left: MARGIN_LEFT,
            bottom: MARGIN_BOTTOM,
            right: MARGIN_RIGHT
          }
        }
      },
      children: [
        // ---- CAPA / FOLHA DE IDENTIFICAÇÃO (PÁGINA 1) ----
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 200, after: 80 },
          children: [
            new TextRun({
              text: 'INSTITUIÇÃO DE ENSINO SUPERIOR',
              bold: true,
              font: FONT_NAME,
              size: SIZE_BODY_12
            })
          ]
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: 'CURSO DE BACHARELADO EM SISTEMAS DE INFORMAÇÃO',
              bold: true,
              font: FONT_NAME,
              size: 22
            })
          ]
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 700 },
          children: [
            new TextRun({
              text: 'DEPARTAMENTO DE COMPUTAÇÃO E SISTEMAS',
              italics: true,
              font: FONT_NAME,
              size: 20
            })
          ]
        }),

        // Autor
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 800 },
          children: [
            new TextRun({
              text: 'RODRIGO DOS SANTOS',
              bold: true,
              font: FONT_NAME,
              size: SIZE_BODY_12
            })
          ]
        }),

        // Título e Subtítulo
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 120 },
          children: [
            new TextRun({
              text: 'DROPSHOP: DESENVOLVIMENTO DE UMA PLATAFORMA DE E-COMMERCE COM ARQUITETURA EM NUVEM E AUTOMAÇÃO INTELIGENTE DE ATENDIMENTO',
              bold: true,
              font: FONT_NAME,
              size: 26
            })
          ]
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 900 },
          children: [
            new TextRun({
              text: 'Uma Abordagem Integrada de Comércio Eletrônico no Modelo Dropshipping com Inteligência Artificial Generativa e Gestão em Tempo Real',
              italics: true,
              font: FONT_NAME,
              size: 22
            })
          ]
        }),

        // Natureza do Trabalho
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          indent: { left: NATUREZA_LEFT_INDENT },
          spacing: { line: LINE_SPACING_SINGLE, after: 200 },
          children: [
            new TextRun({
              text: 'Pré-projeto de Trabalho de Conclusão de Curso (TCC) apresentado ao Colegiado do Curso de Bacharelado em Sistemas de Informação como requisito obrigatório da Fase 2, elaborado de acordo com as normas da ABNT e o manual de estilo de Lubisco e Vieira (2013).',
              font: FONT_NAME,
              size: SIZE_FOOTNOTE_10
            })
          ]
        }),
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          indent: { left: NATUREZA_LEFT_INDENT },
          spacing: { line: LINE_SPACING_SINGLE, after: 1200 },
          children: [
            new TextRun({ text: 'Orientador: ', bold: true, font: FONT_NAME, size: SIZE_FOOTNOTE_10 }),
            new TextRun({ text: 'Prof. Orientador de TCC', font: FONT_NAME, size: SIZE_FOOTNOTE_10 })
          ]
        }),

        // Cidade e Ano
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 60 },
          children: [
            new TextRun({ text: 'BRASIL', bold: true, font: FONT_NAME, size: 22 })
          ]
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 0 },
          children: [
            new TextRun({ text: '2026', bold: true, font: FONT_NAME, size: 22 })
          ]
        }),

        new Paragraph({ children: [new PageBreak()] }),

        // ---- SUMÁRIO ABNT NBR 6027 (PÁGINA 2) ----
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 200, after: 360 },
          children: [
            new TextRun({
              text: 'SUMÁRIO',
              bold: true,
              font: FONT_NAME,
              size: 26
            })
          ]
        }),

        pTocItem('1 INTRODUÇÃO', 3, 1),
        pTocItem('2 DEFINIÇÃO DO PROJETO', 3, 1),
        pTocItem('2.1 Tema', 3, 2),
        pTocItem('2.2 Justificativa', 3, 2),
        pTocItem('2.3 Problema de Pesquisa', 4, 2),
        pTocItem('2.4 Hipóteses', 4, 2),
        pTocItem('3 OBJETIVOS', 4, 1),
        pTocItem('3.1 Objetivo Geral', 4, 2),
        pTocItem('3.2 Objetivos Específicos', 4, 2),
        pTocItem('4 EMBASAMENTO TEÓRICO', 5, 1),
        pTocItem('4.1 Comércio Eletrônico e as Dinâmicas do Modelo de Dropshipping', 5, 3),
        pTocItem('4.2 Engenharia de Software e Padrões Arquiteturais para Aplicações Web Escaláveis', 5, 3),
        pTocItem('4.3 Inteligência Artificial Generativa e Processamento de Linguagem Natural no Atendimento ao Cliente', 6, 3),
        pTocItem('4.4 Segurança da Informação, Criptografia e Conformidade com a Lei Geral de Proteção de Dados (LGPD)', 6, 3),
        pTocItem('REFERÊNCIAS', 7, 1)
      ]
    },

    // -------------------------------------------------------------
    // SEÇÃO 2: ELEMENTOS TEXTUAIS (PÁGINAS NUMERADAS A PARTIR DA PÁGINA 3)
    // -------------------------------------------------------------
    {
      properties: {
        page: {
          margin: {
            top: MARGIN_TOP,
            left: MARGIN_LEFT,
            bottom: MARGIN_BOTTOM,
            right: MARGIN_RIGHT
          },
          pageNumberStart: 3
        }
      },
      headers: {
        default: new Header({
          children: [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [
                new TextRun({
                  children: [PageNumber.CURRENT],
                  font: FONT_NAME,
                  size: SIZE_FOOTNOTE_10
                })
              ]
            })
          ]
        })
      },
      children: [
        // 1. INTRODUÇÃO
        pHeading1('1. INTRODUÇÃO'),
        pBody([
          'O avanço contínuo das tecnologias de informação e comunicação tem reconfigurado profundamente as relações de consumo no comércio varejista global. No Brasil, o comércio eletrônico consolidou-se como um dos setores mais dinâmicos da economia, impulsionado pela comodidade transacional, ampla conectividade móvel e modernização dos métodos de pagamento digital (ALBERTIN, 2018). Nesse contexto, o modelo operacional de ',
          new TextRun({ text: 'dropshipping', italics: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          ' emergiu como uma alternativa viável e atraente para empreendedores digitais, ao viabilizar a comercialização de produtos sem a necessidade de custódia física de estoque por parte do lojista virtual (LAUDON; TRAVER, 2020).'
        ]),
        pBody([
          'No arranjo do ',
          new TextRun({ text: 'dropshipping', italics: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          ', a plataforma de vendas atua primariamente como uma central de intermediação comercial, catálogo, atração de tráfego e atendimento ao consumidor, enquanto a execução física do envio e o armazenamento das mercadorias são integralmente terceirizados para fornecedores parceiros nacionais ou internacionais (KOTLER; KELLER, 2018). Embora tal abordagem reduza substancialmente o investimento inicial em infraestrutura física e capital de giro, ela transfere para a plataforma digital uma série de desafios operacionais críticos: a dispersão e a incerteza nos prazos logísticos de entrega, a fragmentação do pós-venda, a sobrecarga nos canais de Serviço de Atendimento ao Consumidor (SAC) e as elevadas taxas financeiras cobradas por soluções proprietárias de mercado ("all-in-one").'
        ]),
        pBody([
          'Diante desse panorama, o projeto ',
          new TextRun({ text: 'Dropshop', bold: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          ' propõe o desenvolvimento de uma plataforma web completa, escalável e autônoma, fundamentada em uma arquitetura desacoplada com backend em Node.js/Express, persistência relacional otimizada em MySQL e interface responsiva no frontend. O diferencial basilar da proposta consiste na incorporação de agentes baseados em Inteligência Artificial Generativa (LLMs) no núcleo de atendimento e pós-venda, automatizando a triagem de mensagens, a geração assistida de respostas a reclamações com supervisão humana (',
          new TextRun({ text: 'Human-in-the-Loop', italics: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          ') e a mineração de tendências de produtos (',
          new TextRun({ text: 'product hunter', italics: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          ').'
        ]),
        pBody([
          'Na presente segunda fase do pré-projeto, aprofunda-se a investigação teórica sobre o tema e o objeto selecionado, articulando contribuições seminais e contemporâneas em Sistemas de Informação, Engenharia de Software, Comércio Eletrônico, Inteligência Artificial e Governança de Dados Cibernéticos. Estruturam-se, ademais, o problema de pesquisa, as hipóteses operacionais, os objetivos gerais e específicos e as referências normativas em construção, em estrita observância às normas da ABNT e às recomendações metodológicas de Lubisco e Vieira (2013), orientando a continuidade do desenvolvimento e a futura defesa do Trabalho de Conclusão de Curso (TCC).'
        ]),

        // 2. DEFINIÇÃO DO PROJETO
        pHeading1('2. DEFINIÇÃO DO PROJETO'),

        // 2.1 Tema
        pHeading2('2.1 Tema'),
        pBody([
          'O tema central deste projeto de pesquisa e desenvolvimento insere-se na área de Engenharia de Software e Sistemas de Informação aplicados ao Comércio Eletrônico, sendo delimitado formalmente como: ',
          new TextRun({
            text: 'Concepção e desenvolvimento de uma plataforma web de comércio eletrônico baseada no modelo de dropshipping com arquitetura desacoplada em nuvem, gestão operacional centralizada, conformidade com a segurança de dados (LGPD) e automação de atendimento assistida por Inteligência Artificial Generativa.',
            bold: true,
            font: FONT_NAME,
            size: SIZE_BODY_12
          })
        ]),
        pBody([
          'O escopo do trabalho contempla desde a especificação e modelagem dos requisitos e regras de negócio até a implementação de serviços RESTful, integração de serviços neurais de mensageria, criptografia aplicada à custódia de dados sensíveis e disponibilização em ambientes conteinerizados em nuvem.'
        ]),

        // 2.2 Justificativa
        pHeading2('2.2 Justificativa'),
        pBody([
          'A relevância deste estudo e produto tecnológico manifesta-se em três dimensões complementares: prática/mercadológica, técnica/acadêmica e social/jurídica.'
        ]),
        pBody([
          'Sob a ótica ',
          new TextRun({ text: 'prática e mercadológica', bold: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          ', pequenos comerciantes e novos empreendedores digitais enfrentam severas barreiras para viabilizar operações independentes. As plataformas existentes no mercado praticam modelos de precificação onerosos, combinando mensalidades fixas em moeda estrangeira com retenção de porcentagens sobre cada venda efetuada. Além disso, a gestão do pós-venda no ',
          new TextRun({ text: 'dropshipping', italics: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          ' costuma ser o calcanhar de Aquiles do setor: a falta de integração com rastreamento postal e a lentidão na resolução de dúvidas e trocas geram elevados índices de insatisfação e cancelamentos (KHAW et al., 2021). A plataforma Dropshop justifica-se pela entrega de uma solução autônoma, com custo operacional mínimo e automação inteligente que permite a uma equipe reduzida gerenciar altos volumes de atendimentos simultâneos com eficiência.'
        ]),
        pBody([
          'No âmbito ',
          new TextRun({ text: 'técnico e acadêmico', bold: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          ', a pesquisa contribui para a literatura de Sistemas de Informação ao explorar os padrões de projeto adequados para orquestrar serviços web transacionais de alto volume em conjunto com chamadas a APIs de modelos neurais generativos (OpenAI / Gemini). A garantia de baixa latência em requisições assíncronas, o gerenciamento de estados conversacionais de suporte e a persistência eficiente em bancos relacionais representam temas de fronteira no desenvolvimento web moderno (PRESSMAN; MAXIM, 2021; SOMMERVILLE, 2019).'
        ]),
        pBody([
          'Por fim, na dimensão ',
          new TextRun({ text: 'social e jurídica', bold: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          ', a conformidade com a Lei Geral de Proteção de Dados Pessoais (LGPD – Lei nº 13.709/2018) é uma exigência inegociável. Muitas plataformas amadoras armazenam cadastros de consumidores e documentos de identificação sem qualquer proteção criptográfica. O projeto Dropshop prioriza o princípio da segurança por padrão (',
          new TextRun({ text: 'security by default', italics: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          '), adotando algoritmos de dispersão unidirecional (',
          new TextRun({ text: 'bcrypt', font: FONT_NAME, size: SIZE_BODY_12 }),
          ') e criptografia simétrica de padrão militar (AES-256-CBC) para proteção de dados cadastrais como o CPF dos usuários, resguardando a integridade dos titulares de dados (BRASIL, 2018; STALLINGS, 2018).'
        ]),

        // 2.3 Problema de Pesquisa
        pHeading2('2.3 Problema de Pesquisa'),
        pBody([
          'Considerando a necessidade de conciliar viabilidade econômica, robustez arquitetural e excelência na experiência do consumidor em operações de varejo sem estoque próprio, formulou-se a seguinte questão norteadora para esta pesquisa:'
        ]),
        pBody(
          [
            new TextRun({
              text: 'De que maneira a integração entre uma arquitetura web desacoplada em nuvem e agentes baseados em Inteligência Artificial Generativa pode mitigar os gargalos de escalabilidade, custo de infraestrutura e sobrecarga no atendimento ao cliente em uma operação de comércio eletrônico no modelo de dropshipping, assegurando conformidade com a segurança de dados e a LGPD?',
              bold: true,
              font: FONT_NAME,
              size: SIZE_BODY_12
            })
          ],
          { alignment: AlignmentType.JUSTIFIED, firstLineIndent: true }
        ),

        // 2.4 Hipóteses
        pHeading2('2.4 Hipóteses'),
        pBody([
          'Para responder ao problema formulado, estabeleceram-se as seguintes hipóteses de trabalho:'
        ]),
        pBullet(
          'Hipótese 1 (H1 – Arquitetura e Desempenho): ',
          'A estruturação da plataforma em um modelo desacoplado — separando o frontend estático para distribuição em rede de entrega de conteúdo (CDN) e conteinerizando a API backend em ambiente serverless com banco relacional indexado — garante escalabilidade elástica sob picos sazonais de acesso com custo de infraestrutura inferior ao de servidores dedicados tradicionais.'
        ),
        pBullet(
          'Hipótese 2 (H2 – Eficiência do Atendimento com IA): ',
          'A utilização de agentes baseados em Modelos de Linguagem de Grande Escala (LLMs) para triagem automatizada, classificação de dúvidas frequentes e geração de minutas de respostas em painéis de reclamações reduz significativamente o Tempo Médio de Atendimento (TMA) e mitiga a ocorrência de atritos operacionais no pós-venda.'
        ),
        pBullet(
          'Hipótese 3 (H3 – Conformidade e Segurança Criptográfica): ',
          'A aplicação combinada de funções de hashing com sal (bcrypt) para credenciais de acesso e cifragem simétrica AES-256-CBC com vetores de inicialização dinâmicos para dados cadastrais sensíveis (como o CPF) satisfaz as exigências de privacidade da LGPD sem comprometer a latência média das transações no banco de dados.'
        ),
        pBullet(
          'Hipótese 4 (H4 – Curadoria Inteligente de Catálogo): ',
          'A integração de um módulo automatizado de identificação e curadoria de tendências ("caçador de produtos") agiliza a seleção de itens de alta demanda para o comerciante, reduzindo o tempo de prospecção manual de fornecedores.'
        ),

        // 3. OBJETIVOS
        pHeading1('3. OBJETIVOS'),

        // 3.1 Objetivo Geral
        pHeading2('3.1 Objetivo Geral'),
        pBody([
          'Projetar, implementar e validar experimentalmente a plataforma web ',
          new TextRun({ text: 'Dropshop', bold: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          ', um ecossistema completo de comércio eletrônico voltado ao modelo de ',
          new TextRun({ text: 'dropshipping', italics: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          ', provido de arquitetura em nuvem escalável, gestão centralizada de operações, conformidade estrita com a segurança e privacidade de dados e automação do atendimento ao cliente assistida por Inteligência Artificial Generativa.'
        ]),

        // 3.2 Objetivos Específicos
        pHeading2('3.2 Objetivos Específicos'),
        pBody([
          'A fim de concretizar o objetivo geral proposto, delimitam-se as seguintes metas e objetivos específicos:'
        ]),
        pBullet(
          '1. Levantamento e Análise de Requisitos: ',
          'Elicitar e documentar os requisitos funcionais e não funcionais específicos do modelo de dropshipping, contemplando múltiplos níveis de privilégio de acesso (cliente consumidor, operador/atendente e administrador geral).'
        ),
        pBullet(
          '2. Desenvolvimento do Backend RESTful: ',
          'Construir a camada de serviços em Node.js com o framework Express, provendo rotas autenticadas para gerenciamento de catálogo de produtos, controle de pedidos virtuais, cálculo de frete, envio de notificações e gestão de usuários.'
        ),
        pBullet(
          '3. Modelagem e Persistência Relacional: ',
          'Projetar o modelo entidade-relacionamento e implementar o esquema de banco de dados em MySQL, com índices estratégicos para consultas transacionais rápidas e rotinas automatizadas de exportação e contingência de dados.'
        ),
        pBullet(
          '4. Implementação de Módulos de Segurança e LGPD: ',
          'Desenvolver filtros de autenticação stateless baseados em JSON Web Tokens (JWT), implementar hashing seguro de senhas com algoritmo bcrypt e estruturar rotinas de criptografia simétrica AES-256-CBC para anonimização/proteção de identificadores sensíveis (CPF).'
        ),
        pBullet(
          '5. Integração com Inteligência Artificial Generativa: ',
          'Conectar o sistema a APIs de processamento neural (OpenAI e Google Gemini) para implementar chatbot conversacional com geração de protocolos de atendimento, elaboração assistida de respostas para mediação de reclamações e redação automatizada de campanhas de e-mail marketing.'
        ),
        pBullet(
          '6. Integração Logística e Gateways de Pagamento: ',
          'Acoplar rotinas de consulta de código postal (CEP), cálculo de frete em tempo real e rastreamento de encomendas aos serviços dos Correios, integrando ainda interfaces de checkout seguro com processamento via PagBank/PIX.'
        ),
        pBullet(
          '7. Conteinerização, Deploy e Testes de Validação: ',
          'Empacotar o ecossistema em contêineres Docker, estruturar rotinas de publicação automatizada no Google Cloud Run e GitHub Pages, e conduzir testes de desempenho, segurança e usabilidade para aferir o cumprimento das hipóteses formuladas.'
        ),

        // 4. EMBASAMENTO TEÓRICO
        pHeading1('4. EMBASAMENTO TEÓRICO'),
        pBody([
          'O embasamento teórico constitui o alicerce conceitual e científico desta proposta, articulando contribuições seminais e contemporâneas sobre o comércio eletrônico sem estoque, arquitetura de software web, inteligência artificial generativa e governança de dados cibernéticos, estruturado segundo o sistema autor-data prescrito por Lubisco e Vieira (2013, p. 61).'
        ]),

        // 4.1 Comércio Eletrônico e as Dinâmicas do Modelo de Dropshipping
        pHeading3('4.1 Comércio Eletrônico e as Dinâmicas do Modelo de Dropshipping'),
        pBody([
          'O comércio eletrônico transcendeu a condição de mero canal complementar de distribuição para converter-se no epicentro das estratégias de comercialização de bens de consumo em escala global (LAUDON; TRAVER, 2020). Conforme preceitua Albertin (2018, p. 23), o comércio eletrônico fundamenta-se na ',
          new TextRun({
            text: '"realização de toda a cadeia de valor dos processos de negócio em um ambiente eletrônico, por meio da aplicação intensiva das tecnologias de informação"',
            font: FONT_NAME,
            size: SIZE_BODY_12
          }),
          ', otimizando a relação entre fornecedores, intermediários e consumidores finais.'
        ]),
        pBody([
          'Dentro da evolução das modalidades de comércio eletrônico entre empresas e consumidores (B2C – ',
          new TextRun({ text: 'Business-to-Consumer', italics: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          '), o ',
          new TextRun({ text: 'dropshipping', italics: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          ' destaca-se por introduzir uma profunda desintermediação logística na custódia dos estoques. De acordo com Khaw et al. (2021), nesse arranjo o lojista comercializa mercadorias que permanecem sob guarda e responsabilidade física do fabricante ou distribuidor até o exato instante em que o pedido é confirmado e liquidado financeiramente. Sobre as peculiaridades desse arranjo sem estocagem local, Laudon e Traver (2020, p. 112) lecionam com clareza:'
        ]),
        // Citação longa: 4 linhas ou mais, recuo 4cm, Times New Roman 11, entrelinhas simples (LUBISCO, 2013, p. 64-65)
        pQuoteLong(
          'No modelo de atendimento sem estoque, a loja virtual atua como um agregador de valor orientado ao marketing, apresentação de catálogo e aquisição de clientes. A responsabilidade pelo armazenamento físico, empacotamento e despacho das mercadorias é inteiramente transferida ao parceiro atacadista, eliminando o custo de capital imobilizado, mas exigindo perfeita coordenação informacional no pós-venda.',
          '(LAUDON; TRAVER, 2020, p. 112).'
        ),
        pBody([
          'Entretanto, a literatura aponta que a ausência de controle direto sobre o transporte impõe severos desafios de comunicação com o cliente final. A descoordenação nos prazos postais, a falta de visibilidade em tempo real sobre o rastreamento das encomendas e a lentidão no tratamento de trocas ou desacordos comerciais configuram os principais fatores de mortalidade precoce de operações no modelo (KHAW et al., 2021). Disso decorre a necessidade imperiosa de plataformas de software que automatizem a gestão de chamados e proporcionem transparência informativa em todas as etapas da jornada do consumidor.'
        ]),

        // 4.2 Engenharia de Software e Padrões Arquiteturais para Aplicações Web Escaláveis
        pHeading3('4.2 Engenharia de Software e Padrões Arquiteturais para Aplicações Web Escaláveis'),
        pBody([
          'A construção de sistemas de comércio eletrônico modernos demanda a adoção de metodologias e padrões arquiteturais que assegurem atributos fundamentais de qualidade de software, tais como modularidade, desacoplamento, disponibilidade contínua e facilidade de manutenção (PRESSMAN; MAXIM, 2021). Conforme ensina Sommerville (2019, p. 142), as aplicações web contemporâneas devem ser estruturadas de modo que ',
          new TextRun({
            text: '"cada componente de negócio possua responsabilidades bem delimitadas, reduzindo o acoplamento entre as camadas de apresentação visual, regras de negócio e persistência"',
            font: FONT_NAME,
            size: SIZE_BODY_12
          }),
          '.'
        ]),
        pBody([
          'Nesse sentido, a arquitetura orientada a serviços REST (',
          new TextRun({ text: 'Representational State Transfer', italics: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          '), formalizada seminalmente por Fielding (2000), consolidou-se como o padrão de referência para a comunicação em aplicações distribuídas. O modelo REST estabelece a troca de dados em formatos padronizados (como JSON) por meio dos verbos do protocolo HTTP (GET, POST, PUT, DELETE), caracterizando-se pela ausência de estado compartilhado no servidor (',
          new TextRun({ text: 'statelessness', italics: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          '). Tal característica viabiliza que requisições subsequentes possam ser atendidas de maneira independente por instâncias computacionais replicadas, propiciando alta escalabilidade horizontal (NEWMAN, 2021):'
        ]),
        // Citação longa: 4 linhas ou mais, recuo 4cm, Times New Roman 11, entrelinhas simples (LUBISCO, 2013, p. 64-65)
        pQuoteLong(
          'A separação nítida de preocupações entre a interface do cliente e a camada de serviços no servidor possibilita a evolução independente dos componentes da aplicação. O servidor deixa de ser onerado com a renderização visual e com a manutenção de estados voláteis de sessão, dedicando sua capacidade computacional exclusivamente à validação de regras de negócio e à consistência das transações de dados.',
          '(SOMMERVILLE, 2019, p. 178).'
        ),
        pBody([
          'Adicionalmente, a tecnologia de conteinerização introduzida pelo Docker e a computação em nuvem no paradigma ',
          new TextRun({ text: 'serverless', italics: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          ' (como o Google Cloud Run) complementam esse ecossistema. Conforme demonstrado por Newman (2021), empacotar a aplicação e suas dependências de tempo de execução em contêineres imutáveis elimina disparidades entre ambientes locais de desenvolvimento e infraestruturas de produção, viabilizando provisionamento elástico instantâneo e garantindo a continuidade operacional da plataforma durante eventos promocionais de alto fluxo.'
        ]),

        // 4.3 Inteligência Artificial Generativa e Processamento de Linguagem Natural no Atendimento ao Cliente
        pHeading3('4.3 Inteligência Artificial Generativa e Processamento de Linguagem Natural no Atendimento ao Cliente'),
        pBody([
          'A Inteligência Artificial (IA) tem desempenhado um papel transformador na evolução dos sistemas interativos de comércio eletrônico. Historicamente limitada a sistemas especialistas de regras rígidas e árvores de decisão lineares, a interação homem-computador no atendimento ao consumidor atingiu um patamar qualitativo superior com o advento do aprendizado profundo (',
          new TextRun({ text: 'deep learning', italics: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          ') e, notadamente, da arquitetura de redes neurais baseadas em Atenção ou ',
          new TextRun({ text: 'Transformers', italics: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          ' (VASWANI et al., 2017).'
        ]),
        pBody([
          'Russell e Norvig (2022) asseveram que os Modelos de Linguagem de Grande Escala (LLMs) possuem a capacidade de generalizar padrões complexos da linguagem humana, compreendendo nuances contextuais, sentimentos subjacentes e intenções implícitas expressas em linguagem natural. No âmbito do suporte técnico e mediação de conflitos em lojas virtuais, a aplicação de Processamento de Linguagem Natural (PLN) permite não apenas interpretar prontamente dúvidas sobre prazos ou status de pedidos, mas também estruturar respostas personalizadas e empáticas para clientes frustrados (JURAFSKY; MARTIN, 2023).'
        ]),
        pBody([
          'No projeto Dropshop, adota-se a abordagem arquitetural assistida ou ',
          new TextRun({ text: 'Human-in-the-Loop', italics: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          ' (HITL). Nessa sistemática, o agente de IA analisa o teor da reclamação ou do chamado de suporte, processa o histórico transacional do pedido correspondente e formula automaticamente uma minuta de resposta fundamentada e empática. Essa minuta é submetida ao atendente ou administrador no painel de controle, que pode validá-la, ajustá-la ou dispará-la ao consumidor com um único clique. Essa cooperação sinérgica entre cognição de máquina e supervisão humana eleva substancialmente a produtividade operacional da empresa sem comprometer a acurácia jurídica e a sensibilidade do atendimento (RUSSELL; NORVIG, 2022).'
        ]),

        // 4.4 Segurança da Informação, Criptografia e Conformidade com a Lei Geral de Proteção de Dados (LGPD)
        pHeading3('4.4 Segurança da Informação, Criptografia e Conformidade com a Lei Geral de Proteção de Dados (LGPD)'),
        pBody([
          'A custódia de dados cadastrais, financeiros e transacionais no comércio eletrônico impõe severas responsabilidades éticas, técnicas e regulatórias aos desenvolvedores de software. No Brasil, o marco regulatório estabelecido pela Lei Geral de Proteção de Dados Pessoais (LGPD – Lei nº 13.709/2018) estabelece diretrizes cogentes para o tratamento de dados pessoais, instituindo o princípio da segurança e da privacidade por concepção (',
          new TextRun({ text: 'privacy by design', italics: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          '), o qual determina que a proteção das informações dos titulares deve ser incorporada desde a fase embrionária do desenho do sistema (BRASIL, 2018).'
        ]),
        pBody([
          'No âmbito da Ciência da Computação e dos Sistemas de Informação, a segurança de sistemas web apoia-se em dois pilares criptográficos fundamentais: as funções de dispersão criptográfica (',
          new TextRun({ text: 'hash functions', italics: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          ') e os algoritmos de cifragem simétrica e assimétrica (STALLINGS, 2018; FOROUZAN, 2010). Para credenciais de acesso e senhas, é indispensável a utilização de algoritmos de derivação de chave que incorporem salitre (',
          new TextRun({ text: 'salt', italics: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          ') aleatório e custo computacional adaptativo, como o algoritmo ',
          new TextRun({ text: 'bcrypt', font: FONT_NAME, size: SIZE_BODY_12 }),
          ', o qual neutraliza ataques de dicionário e tabelas de consulta reversa (',
          new TextRun({ text: 'rainbow tables', italics: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          ').'
        ]),
        pBody([
          'Por outro lado, quando os dados precisam ser recuperados pela aplicação para emissão de notas fiscais ou validações cadastrais — a exemplo do Cadastro de Pessoas Físicas (CPF) —, funções de dispersão unidirecionais não são aplicáveis, impondo o emprego de criptografia reversível de alta resistência. Conforme ensina Stallings (2018), o padrão AES (',
          new TextRun({ text: 'Advanced Encryption Standard', italics: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          ') operando com chaves de 256 bits no modo CBC (',
          new TextRun({ text: 'Cipher Block Chaining', italics: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          ') e vetores de inicialização (IV) únicos e aleatórios por registro constitui uma defesa intransponível contra técnicas de criptoanálise linear e diferencial, resguardando a integridade da base mesmo em cenários adversos de vazamento de arquivos de dados.'
        ]),
        pBody([
          'Complementando a proteção dos dados em repouso, a autenticação de sessões na plataforma Dropshop é governada pelo padrão de indústria JSON Web Token (JWT, RFC 7519). A emissão de ',
          new TextRun({ text: 'tokens', italics: true, font: FONT_NAME, size: SIZE_BODY_12 }),
          ' criptograficamente assinados com segredo compartilhado (HMAC SHA-256) garante a integridade dos privilégios de acesso declarados nas requisições, eliminando a dependência de sessões centralizadas em memória e coibindo vulnerabilidades clássicas de falsificação de requisições entre sítios (CSRF).'
        ]),

        // 5. REFERÊNCIAS
        pHeading1('REFERÊNCIAS'),
        pBody(
          [
            new TextRun({
              text: '[Referências em construção, formatadas de acordo com as normas da ABNT NBR 6023 e as recomendações de Lubisco e Vieira (2013, p. 67-76)]',
              italics: true,
              font: FONT_NAME,
              size: SIZE_FOOTNOTE_10
            })
          ],
          { alignment: AlignmentType.LEFT, firstLineIndent: false, after: 180 }
        ),

        pReference(
          'ALBERTIN, Alberto Luiz',
          'Comércio eletrônico: modelo, aspectos e contribuições de sua aplicação',
          '6. ed. São Paulo: Atlas, 2018'
        ),
        pReference(
          'BRASIL',
          'Lei nº 13.709, de 14 de agosto de 2018. Lei Geral de Proteção de Dados Pessoais (LGPD)',
          'Brasília, DF: Presidência da República, 2018. Disponível em: https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm. Acesso em: 10 nov. 2026'
        ),
        pReference(
          'FIELDING, Roy Thomas',
          'Architectural Styles and the Design of Network-based Software Architectures',
          '2000. 162 f. Tese (Doutorado em Ciência da Computação) – Department of Information and Computer Science, University of California, Irvine, 2000'
        ),
        pReference(
          'FOROUZAN, Behrouz A',
          'Comunicação de dados e redes de computadores',
          '4. ed. Porto Alegre: AMGH, 2010'
        ),
        pReference(
          'JURAFSKY, Daniel; MARTIN, James H',
          'Speech and Language Processing: an introduction to natural language processing, computational linguistics, and speech recognition',
          '3. ed. Stanford: Stanford University Press, 2023'
        ),
        pReference(
          'KHAW, Khai Wah et al',
          'The Rise of Dropshipping in E-Commerce: Challenges, Opportunities and Future Perspectives',
          'International Journal of Electronic Commerce and Digital Transformation, v. 11, n. 2, p. 45-62, 2021'
        ),
        pReference(
          'KOTLER, Philip; KELLER, Kevin Lane',
          'Administração de Marketing',
          '15. ed. São Paulo: Pearson Education do Brasil, 2018'
        ),
        pReference(
          'LAUDON, Kenneth C.; TRAVER, Carol Guercio',
          'E-commerce: business, technology, society',
          '16. ed. Boston: Pearson, 2020'
        ),
        pReference(
          'LUBISCO, Nídia Maria Lienert; VIEIRA, Sônia Chagas',
          'Manual de estilo acadêmico: trabalhos de conclusão de curso, dissertações e teses',
          '5. ed. Salvador: EDUFBA, 2013. p. 61-76. Disponível em: http://www.ufal.edu.br/unidadeacademica/ichca/graduacao/jornalismo/documentos/lubisco-2013. Acesso em: 2 set. 2019'
        ),
        pReference(
          'NEWMAN, Sam',
          'Building Microservices: designing fine-grained systems',
          '2. ed. Sebastopol: O’Reilly Media, 2021'
        ),
        pReference(
          'PRESSMAN, Roger S.; MAXIM, Bruce R',
          'Engenharia de Software: uma abordagem profissional',
          '9. ed. Porto Alegre: AMGH, 2021'
        ),
        pReference(
          'RUSSELL, Stuart; NORVIG, Peter',
          'Inteligência Artificial: uma abordagem moderna',
          '4. ed. Rio de Janeiro: GEN LTC, 2022'
        ),
        pReference(
          'SOMMERVILLE, Ian',
          'Engenharia de Software',
          '10. ed. São Paulo: Pearson Education do Brasil, 2019'
        ),
        pReference(
          'STALLINGS, William',
          'Criptografia e Segurança de Redes: princípios e práticas',
          '7. ed. São Paulo: Pearson Education do Brasil, 2018'
        ),
        pReference(
          'VASWANI, Ashish et al',
          'Attention is All You Need',
          'In: ADVANCES IN NEURAL INFORMATION PROCESSING SYSTEMS (NEURIPS), 30., 2017, Long Beach. Proceedings [...]. Long Beach: Curran Associates, 2017. p. 5998-6008'
        )
      ]
    }
  ]
});

async function main() {
  console.log('Compilando documento Word (ABNT / Lubisco & Vieira 2013 / Times New Roman)...');
  const buffer = await Packer.toBuffer(doc);

  const pathPrincipal = path.resolve(__dirname, '..', 'Pre_Projeto_TCC_Fase_2_Dropshop.docx');
  fs.writeFileSync(pathPrincipal, buffer);
  console.log(`[OK] Arquivo principal gerado com sucesso: ${pathPrincipal} (${(buffer.length / 1024).toFixed(2)} KB)`);

  const pathSi = path.resolve(__dirname, '..', 'Pre_Projeto_TCC_Fase_2_Dropshop_Sistemas_Informacao.docx');
  fs.writeFileSync(pathSi, buffer);
  console.log(`[OK] Arquivo SI sincronizado: ${pathSi}`);
}

main().catch(err => {
  console.error('Erro:', err);
  process.exit(1);
});
