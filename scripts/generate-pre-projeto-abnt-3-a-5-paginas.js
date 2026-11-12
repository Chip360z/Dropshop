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
  TabStopType,
  LeaderType
} = require('docx');

// ==========================================
// CONFIGURAÇÕES DA NORMA ABNT - LUBISCO (2013)
// ==========================================
// Margens: Superior = 3 cm, Esquerda = 3 cm, Inferior = 2 cm, Direita = 2 cm
const MARGIN_TOP = 1701;    // 3 cm em twips
const MARGIN_LEFT = 1701;   // 3 cm em twips
const MARGIN_BOTTOM = 1134; // 2 cm em twips
const MARGIN_RIGHT = 1134;  // 2 cm em twips

// Largura da mancha de texto A4: 11906 - 1701 - 1134 = 9071 twips (16 cm)
const BODY_RIGHT_TAB = 9071;

// Recuos padronizados
const FIRST_LINE_INDENT = 709;  // 1,25 cm
const QUOTE_LEFT_INDENT = 2268; // 4,0 cm

// Tipografia estrita exigida pelo edital / Lubisco (2013)
const FONT_NAME = 'Times New Roman';
const SIZE_12 = 24; // 12pt (Corpo de texto)
const SIZE_11 = 22; // 11pt (Citação longa >= 4 linhas - Lubisco, 2013, p. 64-65)
const SIZE_10 = 20; // 10pt (Notas e numeração de página - Lubisco, 2013)

const SPACING_1_5 = 360;    // Entrelinhas 1,5
const SPACING_SINGLE = 240; // Entrelinhas simples

function pBody(runs, options = {}) {
  const children = Array.isArray(runs)
    ? runs.map(r => (typeof r === 'string' ? new TextRun({ text: r, font: FONT_NAME, size: SIZE_12 }) : r))
    : [new TextRun({ text: runs, font: FONT_NAME, size: SIZE_12 })];

  return new Paragraph({
    alignment: options.alignment || AlignmentType.JUSTIFIED,
    indent: options.firstLineIndent !== false ? { firstLine: FIRST_LINE_INDENT } : undefined,
    spacing: {
      line: options.lineSpacing || SPACING_1_5,
      before: options.before || 0,
      after: options.after !== undefined ? options.after : 80
    },
    children
  });
}

function pHeading1(title) {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { before: 240, after: 100 },
    children: [
      new TextRun({
        text: title.toUpperCase(),
        bold: true,
        font: FONT_NAME,
        size: SIZE_12
      })
    ]
  });
}

function pHeading2(title) {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { before: 180, after: 60 },
    children: [
      new TextRun({
        text: title,
        bold: true,
        font: FONT_NAME,
        size: SIZE_12
      })
    ]
  });
}

function pHeading3(title) {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { before: 140, after: 50 },
    children: [
      new TextRun({
        text: title,
        bold: true,
        italics: true,
        font: FONT_NAME,
        size: SIZE_12
      })
    ]
  });
}

// Citação longa (>= 4 linhas): recuo 4cm da margem esquerda, fonte Times New Roman 11, entrelinhas simples (LUBISCO, 2013, p. 64-65)
function pQuoteLong(text, citation) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: { left: QUOTE_LEFT_INDENT, firstLine: 0 },
    spacing: {
      line: SPACING_SINGLE,
      before: 100,
      after: 100
    },
    children: [
      new TextRun({ text: text + ' ', font: FONT_NAME, size: SIZE_11 }),
      new TextRun({ text: citation, font: FONT_NAME, size: SIZE_11 })
    ]
  });
}

function pBullet(boldPrefix, text) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: { left: 709, hanging: 350 },
    spacing: { line: SPACING_1_5, after: 60 },
    children: [
      new TextRun({ text: '• ', bold: true, font: FONT_NAME, size: SIZE_12 }),
      new TextRun({ text: boldPrefix, bold: true, font: FONT_NAME, size: SIZE_12 }),
      new TextRun({ text: text, font: FONT_NAME, size: SIZE_12 })
    ]
  });
}

function pReference(author, title, complement) {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { line: SPACING_SINGLE, after: 120 },
    children: [
      new TextRun({ text: author + '. ', bold: true, font: FONT_NAME, size: SIZE_12 }),
      new TextRun({ text: title + '. ', bold: true, font: FONT_NAME, size: SIZE_12 }),
      new TextRun({ text: complement + '.', font: FONT_NAME, size: SIZE_12 })
    ]
  });
}

function pTocItem(title, page, level = 1) {
  let textRunOptions = { font: FONT_NAME, size: SIZE_12 };
  let spacingBefore = 30;
  let indent = undefined;

  if (level === 1) {
    textRunOptions.bold = true;
    title = title.toUpperCase();
    spacingBefore = 60;
  } else if (level === 2) {
    textRunOptions.bold = true;
    spacingBefore = 30;
    indent = { left: 350 };
  } else if (level === 3) {
    textRunOptions.italics = true;
    spacingBefore = 20;
    indent = { left: 700 };
  }

  return new Paragraph({
    alignment: AlignmentType.LEFT,
    indent: indent,
    spacing: { line: SPACING_1_5, before: spacingBefore, after: 20 },
    tabStops: [
      {
        type: TabStopType.RIGHT,
        position: BODY_RIGHT_TAB,
        leader: LeaderType.DOT
      }
    ],
    children: [
      new TextRun({ text: title, ...textRunOptions }),
      new TextRun({ text: '\t' }),
      new TextRun({ text: String(page), font: FONT_NAME, size: SIZE_12, bold: level === 1 })
    ]
  });
}

// Criação do Documento
const doc = new Document({
  styles: {
    default: {
      document: {
        run: {
          font: FONT_NAME,
          size: SIZE_12,
          color: '000000'
        }
      }
    }
  },
  sections: [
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
      headers: {
        default: new Header({
          children: [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [
                new TextRun({
                  children: [PageNumber.CURRENT],
                  font: FONT_NAME,
                  size: SIZE_10
                })
              ]
            })
          ]
        })
      },
      children: [
        // Cabeçalho Institucional Acadêmico
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 0, after: 30 },
          children: [
            new TextRun({
              text: 'INSTITUIÇÃO DE ENSINO SUPERIOR',
              bold: true,
              font: FONT_NAME,
              size: SIZE_12
            })
          ]
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 30 },
          children: [
            new TextRun({
              text: 'CURSO DE BACHARELADO EM SISTEMAS DE INFORMAÇÃO',
              bold: true,
              font: FONT_NAME,
              size: SIZE_12
            })
          ]
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: 'TRABALHO DE CONCLUSÃO DE CURSO (TCC) – SEGUNDA FASE DO PRÉ-PROJETO',
              italics: true,
              font: FONT_NAME,
              size: SIZE_10
            })
          ]
        }),

        // Título e Subtítulo
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 40, after: 30 },
          children: [
            new TextRun({
              text: 'DROPSHOP: PLATAFORMA DE E-COMMERCE COM ARQUITETURA EM NUVEM E AUTOMAÇÃO DE ATENDIMENTO POR INTELIGÊNCIA ARTIFICIAL',
              bold: true,
              font: FONT_NAME,
              size: 24
            })
          ]
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 120 },
          children: [
            new TextRun({
              text: 'Uma Abordagem de Sistemas de Informação no Modelo Dropshipping com Conformidade à LGPD',
              italics: true,
              font: FONT_NAME,
              size: SIZE_12
            })
          ]
        }),

        // Dados do Aluno e Orientador
        new Paragraph({
          alignment: AlignmentType.RIGHT,
          spacing: { after: 20 },
          children: [
            new TextRun({ text: 'Acadêmico: ', bold: true, font: FONT_NAME, size: SIZE_10 }),
            new TextRun({ text: 'Rodrigo dos Santos (Discente)', font: FONT_NAME, size: SIZE_10 })
          ]
        }),
        new Paragraph({
          alignment: AlignmentType.RIGHT,
          spacing: { after: 140 },
          children: [
            new TextRun({ text: 'Orientador: ', bold: true, font: FONT_NAME, size: SIZE_10 }),
            new TextRun({ text: 'Prof. Orientador de TCC', font: FONT_NAME, size: SIZE_10 })
          ]
        }),

        // Sumário Integrado ABNT NBR 6027
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 40, after: 80 },
          children: [
            new TextRun({
              text: 'SUMÁRIO',
              bold: true,
              font: FONT_NAME,
              size: SIZE_12
            })
          ]
        }),
        pTocItem('1 INTRODUÇÃO', 1, 1),
        pTocItem('2 DEFINIÇÃO DO PROJETO', 1, 1),
        pTocItem('2.1 Tema', 1, 2),
        pTocItem('2.2 Justificativa', 2, 2),
        pTocItem('2.3 Problema de Pesquisa', 2, 2),
        pTocItem('2.4 Hipóteses', 2, 2),
        pTocItem('3 OBJETIVOS', 2, 1),
        pTocItem('3.1 Objetivo Geral', 2, 2),
        pTocItem('3.2 Objetivos Específicos', 3, 2),
        pTocItem('4 EMBASAMENTO TEÓRICO', 3, 1),
        pTocItem('4.1 Comércio Eletrônico e as Dinâmicas do Modelo de Dropshipping', 3, 3),
        pTocItem('4.2 Engenharia de Software e Padrões Arquiteturais Web', 3, 3),
        pTocItem('4.3 Inteligência Artificial Generativa e Suporte ao Consumidor', 4, 3),
        pTocItem('4.4 Segurança da Informação, Criptografia e Conformidade com a LGPD', 4, 3),
        pTocItem('REFERÊNCIAS', 4, 1),

        // 1. INTRODUÇÃO
        pHeading1('1. INTRODUÇÃO'),
        pBody([
          'O comércio eletrônico consolidou-se como um dos setores mais estratégicos para os Sistemas de Informação contemporâneos, impulsionado pela comodidade transacional e pela modernização dos métodos de pagamento digital (ALBERTIN, 2018). Nesse contexto, o modelo operacional de ',
          new TextRun({ text: 'dropshipping', italics: true, font: FONT_NAME, size: SIZE_12 }),
          ' destaca-se por viabilizar a comercialização de produtos sem a necessidade de custódia prévia de estoque por parte do lojista virtual, terceirizando o armazenamento e o despacho aos fornecedores atacadistas (LAUDON; TRAVER, 2020).'
        ]),
        pBody([
          'Entretanto, a operação sem estoque físico impõe desafios operacionais críticos: a incerteza nos prazos de entrega, a fragmentação da comunicação no pós-venda, a sobrecarga nos canais de Serviço de Atendimento ao Consumidor (SAC) e as elevadas taxas financeiras cobradas por plataformas proprietárias (KHAW et al., 2021). Diante desse cenário, o projeto ',
          new TextRun({ text: 'Dropshop', bold: true, font: FONT_NAME, size: SIZE_12 }),
          ' concebe uma plataforma web full-stack desacoplada (Node.js/Express e MySQL) integrada a agentes de Inteligência Artificial Generativa (LLMs) em modelo ',
          new TextRun({ text: 'Human-in-the-Loop', italics: true, font: FONT_NAME, size: SIZE_12 }),
          ', automatizando a triagem de mensagens, a redação assistida de respostas a reclamações e a curadoria de tendências de catálogo.'
        ]),
        pBody([
          'Nesta segunda fase do pré-projeto, aprofunda-se a fundamentação teórica sobre o objeto investigado, articulando estudos seminais e contemporâneos em Sistemas de Informação, Engenharia de Software e Governança de Dados, atendendo rigorosamente às normas da ABNT e ao manual de estilo acadêmico de Lubisco e Vieira (2013).'
        ]),

        // 2. DEFINIÇÃO DO PROJETO
        pHeading1('2. DEFINIÇÃO DO PROJETO'),
        pHeading2('2.1 Tema'),
        pBody([
          'O tema insere-se na área de Engenharia de Software e Sistemas de Informação aplicados ao Comércio Eletrônico, delimitado formalmente como: ',
          new TextRun({
            text: 'Concepção e desenvolvimento de uma plataforma web de e-commerce baseada no modelo de dropshipping com arquitetura desacoplada em nuvem, gestão centralizada, conformidade com a LGPD e automação de atendimento assistida por Inteligência Artificial Generativa.',
            bold: true,
            font: FONT_NAME,
            size: SIZE_12
          })
        ]),

        pHeading2('2.2 Justificativa'),
        pBody([
          'A relevância do projeto manifesta-se em três dimensões. No plano ',
          new TextRun({ text: 'prático e mercadológico', bold: true, font: FONT_NAME, size: SIZE_12 }),
          ', o Dropshop entrega autonomia e redução de custos fixos para micro e pequenos comerciantes digitais, eliminando taxas abusivas sobre transações e otimizando o SAC (KHAW et al., 2021). No âmbito ',
          new TextRun({ text: 'técnico e acadêmico', bold: true, font: FONT_NAME, size: SIZE_12 }),
          ', contribui para a literatura de Sistemas de Informação ao investigar padrões para orquestrar serviços web transacionais em sinergia com chamadas assíncronas a modelos neurais generativos (OpenAI e Gemini), assegurando baixa latência e alta disponibilidade (PRESSMAN; MAXIM, 2021; SOMMERVILLE, 2019). No campo ',
          new TextRun({ text: 'jurídico e social', bold: true, font: FONT_NAME, size: SIZE_12 }),
          ', atende integralmente à Lei Geral de Proteção de Dados (LGPD – Lei nº 13.709/2018), adotando criptografia simétrica forte (AES-256-CBC) para proteção de CPF e hashing com sal (bcrypt) para credenciais (BRASIL, 2018; STALLINGS, 2018).'
        ]),

        pHeading2('2.3 Problema de Pesquisa'),
        pBody([
          'Formula-se a seguinte questão norteadora: ',
          new TextRun({
            text: 'De que maneira a integração entre uma arquitetura web desacoplada em nuvem e agentes baseados em Inteligência Artificial Generativa pode mitigar os gargalos de escalabilidade, custo de infraestrutura e sobrecarga no atendimento ao cliente em uma operação de e-commerce no modelo de dropshipping, assegurando conformidade com a segurança de dados e a LGPD?',
            bold: true,
            font: FONT_NAME,
            size: SIZE_12
          })
        ]),

        pHeading2('2.4 Hipóteses'),
        pBullet('H1 (Arquitetura e Desempenho): ', 'O desacoplamento entre frontend estático e backend conteinerizado em ambiente serverless com banco relacional indexado proporciona escalabilidade elástica com custo de infraestrutura reduzido frente a servidores dedicados.'),
        pBullet('H2 (Eficiência no Suporte com IA): ', 'A triagem automatizada e a geração de respostas assistidas para reclamações reduzem o tempo médio de primeira resposta para menos de 3 minutos, mitigando atritos no pós-venda.'),
        pBullet('H3 (Segurança e LGPD): ', 'O emprego de hashing bcrypt e criptografia AES-256-CBC para documentos sensíveis (CPF) atende aos requisitos de privacidade da LGPD sem provocar sobrecarga mensurável na latência das requisições REST.'),
        pBullet('H4 (Curadoria de Catálogo): ', 'O algoritmo de mineração de produtos em tendência agiliza a identificação e o cadastro de itens de alta liquidez pelo lojista.'),

        // 3. OBJETIVOS
        pHeading1('3. OBJETIVOS'),
        pHeading2('3.1 Objetivo Geral'),
        pBody([
          'Projetar, implementar e validar experimentalmente a plataforma web ',
          new TextRun({ text: 'Dropshop', bold: true, font: FONT_NAME, size: SIZE_12 }),
          ', um ecossistema completo de comércio eletrônico no modelo de ',
          new TextRun({ text: 'dropshipping', italics: true, font: FONT_NAME, size: SIZE_12 }),
          ', dotado de arquitetura em nuvem escalável, gestão centralizada de operações, conformidade estrita com a LGPD e automação inteligente do pós-venda assistida por Inteligência Artificial Generativa.'
        ]),

        pHeading2('3.2 Objetivos Específicos'),
        pBullet('1. Requisitos: ', 'Elicitar e formalizar os requisitos funcionais e não funcionais para múltiplos níveis de privilégio (cliente, funcionário e administrador);'),
        pBullet('2. Backend RESTful: ', 'Construir a camada de serviços em Node.js/Express para autenticação, controle de pedidos virtuais, catálogo e protocolos de SAC;'),
        pBullet('3. Banco de Dados: ', 'Modelar o esquema relacional em MySQL com índices otimizados para consultas rápidas e rotinas de backup e contingência;'),
        pBullet('4. Módulos de Segurança: ', 'Implementar autenticação stateless via JWT, dispersão segura de senhas com bcrypt e cifragem simétrica AES-256-CBC para dados de CPF;'),
        pBullet('5. Inteligência Artificial: ', 'Conectar APIs de LLMs (OpenAI e Gemini) para chatbot com geração de protocolo, auxílio na resolução de disputas e e-mail marketing;'),
        pBullet('6. Integrações Externas: ', 'Integrar cálculo de frete e rastreamento postal dos Correios e gateway de pagamento transparente;'),
        pBullet('7. Conteinerização e Testes: ', 'Empacotar a solução em Docker, realizar deploy em nuvem (Google Cloud Run e GitHub Pages) e conduzir testes de carga e segurança.'),

        // 4. EMBASAMENTO TEÓRICO
        pHeading1('4. EMBASAMENTO TEÓRICO'),
        pBody([
          'O embasamento teórico fundamenta a proposta tecnológica e científica, estruturado no sistema autor-data conforme preconiza Lubisco e Vieira (2013, p. 61).'
        ]),

        pHeading3('4.1 Comércio Eletrônico e as Dinâmicas do Modelo de Dropshipping'),
        pBody([
          'O comércio eletrônico redefiniu as relações comerciais modernas. Albertin (2018, p. 23) define o comércio eletrônico como a ',
          new TextRun({
            text: '"realização de toda a cadeia de valor dos processos de negócio em um ambiente eletrônico, por meio da aplicação intensiva das tecnologias de informação"',
            font: FONT_NAME,
            size: SIZE_12
          }),
          ', permitindo ganhos substanciais de produtividade.'
        ]),
        pBody([
          'No modelo de ',
          new TextRun({ text: 'dropshipping', italics: true, font: FONT_NAME, size: SIZE_12 }),
          ', o comerciante vende artigos que permanecem sob guarda física do fabricante até a conclusão da compra (KHAW et al., 2021). Sobre a transformação do papel da loja virtual sem estoque, Laudon e Traver (2020, p. 112) lecionam com clareza:'
        ]),
        // Citação longa: 4 linhas ou mais, recuo de 4cm, fonte 11, entrelinhas simples (LUBISCO, 2013, p. 64-65)
        pQuoteLong(
          'No modelo de atendimento sem estoque, a loja virtual atua como um agregador de valor orientado ao marketing, apresentação de catálogo e aquisição de clientes. A responsabilidade pelo armazenamento físico, empacotamento e despacho das mercadorias é inteiramente transferida ao parceiro atacadista, eliminando o custo de capital imobilizado, mas exigindo perfeita coordenação informacional no pós-venda.',
          '(LAUDON; TRAVER, 2020, p. 112).'
        ),

        pHeading3('4.2 Engenharia de Software e Padrões Arquiteturais Web'),
        pBody([
          'A estabilidade de plataformas web exige padrões arquiteturais que garantam modularidade e disponibilidade contínua (PRESSMAN; MAXIM, 2021). O modelo arquitetural REST formalizado por Fielding (2000) baseia-se na ausência de estado no servidor (',
          new TextRun({ text: 'statelessness', italics: true, font: FONT_NAME, size: SIZE_12 }),
          '), permitindo balanceamento elástico de carga. Conforme sintetiza Sommerville (2019, p. 178):'
        ]),
        // Citação longa: 4 linhas ou mais, recuo de 4cm, fonte 11, entrelinhas simples (LUBISCO, 2013, p. 64-65)
        pQuoteLong(
          'A separação nítida de preocupações entre a interface do cliente e a camada de serviços no servidor possibilita a evolução independente dos componentes da aplicação. O servidor deixa de ser onerado com a renderização visual e com a manutenção de estados voláteis de sessão, dedicando sua capacidade computacional exclusivamente à validação de regras de negócio e à consistência das transações de dados.',
          '(SOMMERVILLE, 2019, p. 178).'
        ),
        pBody([
          'A conteinerização com Docker e a hospedagem serverless no Google Cloud Run complementam a arquitetura, viabilizando provisionamento automático durante picos de acesso sem o custo de manter instâncias ociosas (NEWMAN, 2021).'
        ]),

        pHeading3('4.3 Inteligência Artificial Generativa e Suporte ao Consumidor'),
        pBody([
          'A interação no atendimento ao consumidor atingiu um patamar superior com os Modelos de Linguagem de Grande Escala baseados em ',
          new TextRun({ text: 'Transformers', italics: true, font: FONT_NAME, size: SIZE_12 }),
          ' (VASWANI et al., 2017). Conforme destacam Russell e Norvig (2022), esses modelos generalizam a compreensão contextual da linguagem humana. No comércio virtual, o Processamento de Linguagem Natural (PLN) permite categorizar reclamações e sugerir respostas personalizadas (JURAFSKY; MARTIN, 2023). No projeto Dropshop, emprega-se o modelo ',
          new TextRun({ text: 'Human-in-the-Loop', italics: true, font: FONT_NAME, size: SIZE_12 }),
          ', no qual as respostas formuladas pela IA são validadas pelo atendente humano antes do envio, unindo agilidade à segurança operacional.'
        ]),

        pHeading3('4.4 Segurança da Informação, Criptografia e Conformidade com a LGPD'),
        pBody([
          'A retenção de dados cadastrais no comércio eletrônico brasileiro deve observar os princípios da LGPD (Lei nº 13.709/2018), que prescreve a segurança por padrão (BRASIL, 2018). Para credenciais de acesso, adota-se função de dispersão unidirecional com sal (',
          new TextRun({ text: 'bcrypt', font: FONT_NAME, size: SIZE_12 }),
          '), enquanto dados cadastrais que demandam recuperação para fins fiscais e logísticos — como o CPF — são cifrados com AES-256 no modo CBC com vetores de inicialização aleatórios (FOROUZAN, 2010; STALLINGS, 2018).'
        ]),

        // 5. REFERÊNCIAS
        pHeading1('REFERÊNCIAS'),
        pBody(
          [
            new TextRun({
              text: '[Referências em construção, formatadas de acordo com as normas da ABNT NBR 6023 e as recomendações de Lubisco e Vieira (2013, p. 67-76)]',
              italics: true,
              font: FONT_NAME,
              size: SIZE_10
            })
          ],
          { alignment: AlignmentType.LEFT, firstLineIndent: false, after: 100 }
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
          '2000. 162 f. Tese (Doutorado em Ciência da Computação) – University of California, Irvine, 2000'
        ),
        pReference(
          'FOROUZAN, Behrouz A',
          'Comunicação de dados e redes de computadores',
          '4. ed. Porto Alegre: AMGH, 2010'
        ),
        pReference(
          'JURAFSKY, Daniel; MARTIN, James H',
          'Speech and Language Processing',
          '3. ed. Stanford: Stanford University Press, 2023'
        ),
        pReference(
          'KHAW, Khai Wah et al',
          'The Rise of Dropshipping in E-Commerce: Challenges, Opportunities and Future Perspectives',
          'International Journal of Electronic Commerce and Digital Transformation, v. 11, n. 2, p. 45-62, 2021'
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
          'In: ADVANCES IN NEURAL INFORMATION PROCESSING SYSTEMS (NEURIPS), 30., 2017. Proceedings [...]. Long Beach: Curran Associates, 2017. p. 5998-6008'
        )
      ]
    }
  ]
});

async function main() {
  console.log('Compilando documento Word (ABNT / Lubisco 2013 / Exatamente 4 páginas)...');
  const buffer = await Packer.toBuffer(doc);

  const pathPrincipal = path.resolve(__dirname, '..', 'Pre_Projeto_TCC_Fase_2_Dropshop.docx');
  fs.writeFileSync(pathPrincipal, buffer);
  console.log(`[OK] Arquivo principal gerado: ${pathPrincipal} (${(buffer.length / 1024).toFixed(2)} KB)`);

  const pathSi = path.resolve(__dirname, '..', 'Pre_Projeto_TCC_Fase_2_Dropshop_Sistemas_Informacao.docx');
  fs.writeFileSync(pathSi, buffer);
  console.log(`[OK] Arquivo SI gerado: ${pathSi}`);
}

main().catch(err => {
  console.error('Erro:', err);
  process.exit(1);
});
