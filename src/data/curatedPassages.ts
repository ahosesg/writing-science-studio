import type {
  AudienceType,
  MacroTag,
  MesoTag,
  PracticePassage,
  ResearchDomain,
  WritingMode,
} from '../types/schimel';

export const RESEARCH_DOMAINS: ResearchDomain[] = [
  'Ciências Ambientais & ESG',
  'Avaliação do Ciclo de Vida (ACV) & Pegada de Carbono',
  'Geoprocessamento & Sensoriamento Remoto',
  'Qualidade do Ar & Mudanças Climáticas',
  'Tema Livre / Interdisciplinar',
];

export const AUDIENCE_OPTIONS: Array<{
  value: AudienceType;
  recommendedArc: string;
  guidance: string;
}> = [
  {
    value: 'Pareceristas de Periódico Q1',
    recommendedArc: 'OCAR (Opening → Challenge → Action → Resolution)',
    guidance:
      'Exigem rigor metodológico, lacuna científica explícita (Challenge) e limites honestos antes da conclusão.',
  },
  {
    value: 'Banca Acadêmica / Dissertação',
    recommendedArc: 'Funil + OCAR',
    guidance:
      'Esperam encadeamento conceitual claro, justificativa sólida do recorte e coerência entre objetivo, método e achado.',
  },
  {
    value: 'Gestores & Clientes ESG',
    recommendedArc: 'LD / LDR (Lead → Development → Resolution)',
    guidance:
      'Comece pela decisão ou impacto principal (Lead) antes de detalhar a metodologia; reduza jargão sem perder precisão.',
  },
  {
    value: 'Público Geral / Divulgação Científica',
    recommendedArc: 'LD (Pirâmide Invertida) + SUCCES',
    guidance:
      'Abra com história concreta ou surpresa, use analogias tangíveis e concentre-se em uma única mensagem memorável.',
  },
];

export const WRITING_MODES: Array<{
  id: WritingMode;
  label: string;
  shortDesc: string;
  targetWords: string;
  defaultPrompt: string;
  schimelRef: string;
}> = [
  {
    id: 'paragrafo_cirurgico',
    label: 'Parágrafo Cirúrgico',
    shortDesc: '1 parágrafo forte (Point-First ou Indutivo) com Topic/Stress e verbos ativos.',
    targetWords: '60–110 palavras',
    defaultPrompt:
      'Escreva um único parágrafo explicando por que a transferência de impactos (burden shifting) torna a Avaliação do Ciclo de Vida indispensável em decisões industriais.',
    schimelRef: 'Schimel, Caps. 11, 12 e 14',
  },
  {
    id: 'resumo_ocar',
    label: 'Resumo / Abstract (OCAR)',
    shortDesc: 'História científica completa em 150–250 palavras com Opening, Challenge, Action e Resolution.',
    targetWords: '150–250 palavras',
    defaultPrompt:
      'Redija um resumo científico sobre o uso de imagens de satélite e Random Forest para estimar material particulado (MP2,5) em regiões costeiras tropicais com poucas estações em solo.',
    schimelRef: 'Schimel, Caps. 4–9',
  },
  {
    id: 'introducao_funil',
    label: 'Introdução em Funil',
    shortDesc: '3 a 4 parágrafos conduzindo do território amplo (Opening) até a lacuna (Challenge).',
    targetWords: '220–350 palavras',
    defaultPrompt:
      'Escreva a introdução em funil de um estudo avaliando a pegada de carbono de produto (PCF) de bioespumas vegetais em comparação ao EPS convencional.',
    schimelRef: 'Schimel, Caps. 5, 6 e 7',
  },
  {
    id: 'discussao_limitacoes',
    label: 'Discussão & Limitações',
    shortDesc: 'Apresente limitações metodológicas com rigor e credibilidade, sem minar a contribuição.',
    targetWords: '140–220 palavras',
    defaultPrompt:
      'Discuta as limitações de um inventário de GEE que combinou dados primários de energia com fatores secundários do ecoinvent para insumos químicos.',
    schimelRef: 'Schimel, Cap. 18 (Dealing with Limitations)',
  },
  {
    id: 'sintese_executiva',
    label: 'Síntese Executiva / Divulgação (LD)',
    shortDesc: 'Inverta o arco OCAR para LD/LDR: conclusão primeiro, contexto e evidência depois.',
    targetWords: '120–200 palavras',
    defaultPrompt:
      'Traduza para gestores industriais por que mais de 70% da pegada de carbono corporativa costuma estar no Escopo 3 e qual a implicação imediata para compras.',
    schimelRef: 'Schimel, Cap. 20 (Writing for the Public)',
  },
  {
    id: 'condensing',
    label: 'Desafio de Condensing (−30%)',
    shortDesc: 'Corte gordura textual, voz passiva e nominalizações sem perder rigor técnico.',
    targetWords: 'Reduzir ~30%',
    defaultPrompt:
      'Reescreva o texto prolixo abaixo reduzindo pelo menos 30% das palavras, substituindo nominalizações por verbos de ação e preservando 100% da informação técnica:\n\n"A realização da quantificação das emissões de gases de efeito estufa associadas ao ciclo de vida de produtos industriais tem sido objeto de crescente atenção por parte das organizações devido à existência de pressões regulatórias e de mercado. A condução de uma avaliação rigorosa permite a identificação dos processos que são responsáveis pela maior contribuição para o aquecimento global, possibilitando dessa maneira que sejam tomadas decisões fundamentadas para a efetivação de estratégias de mitigação."',
    schimelRef: 'Schimel, Caps. 14 e 16',
  },
];

export const MACRO_TAGS: MacroTag[] = [
  '',
  'Opening (Abertura)',
  'Funnel (Funil)',
  'Challenge (Desafio/Lacuna)',
  'Action (Ação/Método)',
  'Resolution (Resolução)',
  'Lead (Pirâmide Invertida)',
];

export const MESO_TAGS: MesoTag[] = [
  '',
  'Contexto',
  'Definição',
  'Conflito/Lacuna',
  'Tese',
  'Evidência',
  'Contra-argumento',
  'Virada',
  'Implicação',
];

export const CURATED_PASSAGES: PracticePassage[] = [
  {
    id: 'pcf-ciclo-vida',
    title: 'Perspectiva de Ciclo de Vida e Transferência de Impactos (PCF)',
    sourceLabel: 'Inspirado em Apostila PCF (SENAI) · Padrão OCAR / Funil',
    domain: 'Avaliação do Ciclo de Vida (ACV) & Pegada de Carbono',
    arcType: 'Funil',
    paragraphs: [
      {
        id: 'p1',
        expectedMacro: 'Opening (Abertura)',
        expectedMeso: 'Definição',
        flowNote:
          'Abre situando o conceito central (tópico frasal) e fecha com a ideia de "sistema produtivo integrado", preparando o terreno para o §2.',
        sentences: [
          {
            id: 'p1-s1',
            text: 'A perspectiva de ciclo de vida constitui uma das bases conceituais mais relevantes para avaliar o desempenho ambiental de produtos.',
            expectedMicro: 'topico_frasal',
            note: 'Tópico frasal claro na posição de abertura.',
          },
          {
            id: 'p1-s2',
            text: 'Ela examina fluxos de matéria, energia, emissões e recursos desde a extração das matérias-primas até o descarte final.',
            expectedMicro: 'desenvolvimento',
            note: 'Desenvolvimento explicativo concreto.',
          },
          {
            id: 'p1-s3',
            text: 'Essa visão evita recortes restritos ao portão da fábrica e trata o sistema produtivo de forma integrada.',
            expectedMicro: 'fechamento',
            note: 'Fechamento que lança o gancho "sistema produtivo de forma integrada" para o próximo parágrafo.',
          },
        ],
      },
      {
        id: 'p2',
        expectedMacro: 'Challenge (Desafio/Lacuna)',
        expectedMeso: 'Conflito/Lacuna',
        flowNote:
          'Progressão Old-to-New: "Essa integração" retoma o fechamento do §1 e introduz o conflito central (burden shifting).',
        sentences: [
          {
            id: 'p2-s1',
            text: 'Essa integração importa porque decisões aparentemente sustentáveis dentro da fábrica frequentemente apenas transferem emissões para outros elos da cadeia.',
            expectedMicro: 'topico_frasal',
            note: 'Tópico frasal + costura Old-to-New com o §1.',
          },
          {
            id: 'p2-s2',
            text: 'Substituir um polímero convencional por um material mais leve pode reduzir o combustível no transporte, mas elevar o consumo energético na síntese do insumo.',
            expectedMicro: 'desenvolvimento',
            note: 'Evidência/exemplo concreto que torna a ideia "Sticky" (Schimel, Cap. 3).',
          },
          {
            id: 'p2-s3',
            text: 'Sem quantificar o ciclo completo, organizações correm o risco de investir em reduções locais que ampliam a pegada climática global.',
            expectedMicro: 'fechamento',
            note: 'Fechamento com tensão/implicação forte na Stress position.',
          },
        ],
      },
      {
        id: 'p3',
        expectedMacro: 'Resolution (Resolução)',
        expectedMeso: 'Implicação',
        flowNote:
          'Conecta o conflito do §2 à ferramenta prática (PCF / ISO 14067), fechando o mini-arco.',
        sentences: [
          {
            id: 'p3-s1',
            text: 'A Pegada de Carbono de Produto (PCF) responde a esse dilema ao contabilizar emissões em tCO₂e ao longo de toda a fronteira do produto.',
            expectedMicro: 'topico_frasal',
            note: 'Tópico frasal retomando "esse dilema" do §2.',
          },
          {
            id: 'p3-s2',
            text: 'Ao identificar em quais etapas se concentram os principais hotspots de emissão, equipes técnicas priorizam intervenções de maior retorno climático.',
            expectedMicro: 'desenvolvimento',
            note: 'Desenvolvimento com verbos de ação ("identificar", "priorizam").',
          },
        ],
      },
    ],
  },
  {
    id: 'qualidade-ar-rf',
    title: 'Estimativa Orbital de MP2,5 em Regiões Costeiras Tropicais',
    sourceLabel: 'Modelo de Abstract Científico Q1 · Arco OCAR',
    domain: 'Qualidade do Ar & Mudanças Climáticas',
    arcType: 'OCAR',
    paragraphs: [
      {
        id: 'q1',
        expectedMacro: 'Opening (Abertura)',
        expectedMeso: 'Contexto',
        flowNote: 'Opening direto: define problema de saúde pública e ferramenta estabelecida.',
        sentences: [
          {
            id: 'q1-s1',
            text: 'A exposição crônica ao material particulado fino (MP2,5) figura entre os principais fatores ambientais de morbidade cardiovascular no mundo.',
            expectedMicro: 'topico_frasal',
          },
          {
            id: 'q1-s2',
            text: 'Modelos baseados em sensoriamento remoto orbital e aprendizado de máquina têm ampliado o monitoramento em áreas sem estações de referência.',
            expectedMicro: 'desenvolvimento',
          },
        ],
      },
      {
        id: 'q2',
        expectedMacro: 'Challenge (Desafio/Lacuna)',
        expectedMeso: 'Conflito/Lacuna',
        flowNote: 'Challenge explícito: expõe por que modelos internacionais falham no contexto tropical costeiro.',
        sentences: [
          {
            id: 'q2-s1',
            text: 'Entretanto, a alta cobertura de nuvens em zonas costeiras tropicais gera lacunas severas nos dados ópticos de satélite e introduz viés de céu claro.',
            expectedMicro: 'topico_frasal',
          },
          {
            id: 'q2-s2',
            text: 'Além disso, validações cruzadas aleatórias tendem a superestimar a acurácia preditiva quando existe forte autocorrelação espaço-temporal.',
            expectedMicro: 'desenvolvimento',
          },
          {
            id: 'q2-s3',
            text: 'Permanece incerto se modelos Random Forest mantêm desempenho confiável sob validação espacial rigorosa em ambientes portuários tropicais.',
            expectedMicro: 'fechamento',
          },
        ],
      },
      {
        id: 'q3',
        expectedMacro: 'Action (Ação/Método)',
        expectedMeso: 'Evidência',
        flowNote: 'Action: descreve o que foi feito com verbos ativos e números objetivos.',
        sentences: [
          {
            id: 'q3-s1',
            text: 'Calibramos modelos Random Forest integrando profundidade óptica de aerossóis (MAIAC), variáveis meteorológicas de reanálise e covariáveis de uso do solo em quatro estações de Pernambuco.',
            expectedMicro: 'topico_frasal',
          },
          {
            id: 'q3-s2',
            text: 'Comparamos a validação cruzada aleatória com a validação espacial por estação (GroupKFold) e a validação temporal prospectiva.',
            expectedMicro: 'desenvolvimento',
          },
        ],
      },
      {
        id: 'q4',
        expectedMacro: 'Resolution (Resolução)',
        expectedMeso: 'Implicação',
        flowNote: 'Resolution: entrega o achado principal e sua implicação prática para o licenciamento ambiental.',
        sentences: [
          {
            id: 'q4-s1',
            text: 'O desempenho caiu de R² = 0,72 na validação aleatória para R² = 0,41 na validação espacial, revelando otimismo artificial em métricas convencionais.',
            expectedMicro: 'topico_frasal',
          },
          {
            id: 'q4-s2',
            text: 'Esses resultados demonstram que protocolos de licenciamento ambiental devem exigir validação orientada ao alvo antes de adotar estimativas orbitais em decisões regulatórias.',
            expectedMicro: 'fechamento',
          },
        ],
      },
    ],
  },
  {
    id: 'escopo3-executivo',
    title: 'Por que o Escopo 3 Define o Risco Climático Industrial',
    sourceLabel: 'Síntese Executiva ESG · Pirâmide Invertida (LD/LDR)',
    domain: 'Ciências Ambientais & ESG',
    arcType: 'LD/LDR',
    paragraphs: [
      {
        id: 'e1',
        expectedMacro: 'Lead (Pirâmide Invertida)',
        expectedMeso: 'Tese',
        flowNote: 'Modelo LD (Cap. 20): começa direto pela conclusão de maior impacto para gestores.',
        sentences: [
          {
            id: 'e1-s1',
            text: 'Mais de 70% das emissões de gases de efeito estufa de uma indústria típica ocorrem fora dos muros da própria fábrica, na cadeia de fornecedores e logística.',
            expectedMicro: 'topico_frasal',
          },
          {
            id: 'e1-s2',
            text: 'Ignorar o Escopo 3 deixa a diretoria cega justamente onde se concentram os maiores riscos regulatórios e de perda de contratos internacionais.',
            expectedMicro: 'fechamento',
          },
        ],
      },
      {
        id: 'e2',
        expectedMacro: 'Action (Ação/Método)',
        expectedMeso: 'Evidência',
        flowNote: 'Development: aprofunda com exemplo tangível e ação imediata.',
        sentences: [
          {
            id: 'e2-s1',
            text: 'Empresas exportadoras já enfrentam auditorias de clientes europeus que exigem dados primários de emissões por produto, e não apenas médias genéricas.',
            expectedMicro: 'topico_frasal',
          },
          {
            id: 'e2-s2',
            text: 'Mapear os cinco insumos de maior peso carbônico permite renegociar especificações técnicas e substituir fornecedores críticos em menos de um ciclo anual.',
            expectedMicro: 'desenvolvimento',
          },
          {
            id: 'e2-s3',
            text: 'Medir o Escopo 3 deixa de ser um exercício de relatório e passa a operar como inteligência competitiva de compras.',
            expectedMicro: 'fechamento',
          },
        ],
      },
    ],
  },
];

export const SCHIMEL_CHEATSHEET = [
  {
    layer: 'Storytelling & Mensagem',
    chapter: 'Caps. 2–3',
    title: 'SUCCES — O que torna uma ciência memorável',
    summary:
      'Um artigo não é um depósito de dados, mas uma história sobre o que os dados significam. Histórias "sticky" são: Simples (1 ideia central), Inesperadas (lacuna/tensão), Concretas (dados/exemplos), Críveis (método), Emocionais (por que importa) e Narrativas (arco claro).',
  },
  {
    layer: 'Macroestrutura',
    chapter: 'Caps. 4–9',
    title: 'OCAR vs. LD/LDR (calibrado pelo público)',
    summary:
      'Para artigos Q1 e teses, use OCAR: Opening (território e personagens) → Funnel → Challenge (pergunta/lacuna) → Action (métodos e resultados) → Resolution (conclusão). Para executivos e público geral (Cap. 20), inverta para LD/LDR: comece pelo Lead (conclusão) e depois desenvolva.',
  },
  {
    layer: 'Mesoestrutura',
    chapter: 'Caps. 10, 11 e 13',
    title: 'Fluxo Old-to-New e Função do Parágrafo',
    summary:
      'Cada parágrafo cumpre uma única função (Contexto, Lacuna, Evidência, Contra-argumento, Implicação). A costura entre parágrafos segue Old → New: o início do parágrafo B retoma algo já familiar do fim do parágrafo A antes de introduzir informação nova.',
  },
  {
    layer: 'Microestrutura',
    chapter: 'Caps. 12, 14 e 16',
    title: 'Topic/Stress, Verbos de Ação e Condensing',
    summary:
      'Na frase, coloque o tema conhecido no início (Topic position) e a novidade de maior peso no final (Stress position). Prefira voz ativa e verbos de ação ("calibramos", "revelou") em vez de nominalizações ("a realização da calibração foi efetuada"). Corte 20–30% de gordura na revisão.',
  },
  {
    layer: 'Limitações',
    chapter: 'Cap. 18',
    title: 'Lidando com Limitações sem Enfraquecer a Tese',
    summary:
      'Não esconda limitações nem termine o texto pedindo desculpas. Posicione-as no meio da Discussão, delimite exatamente o que afetam (e o que NÃO invalidam) e transforme a lacuna em agenda clara de pesquisa.',
  },
];
