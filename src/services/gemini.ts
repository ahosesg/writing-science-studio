import type {
  AppSettings,
  AudienceType,
  MacroTag,
  MesoTag,
  MicroTag,
  PracticePassage,
  ReadingEvaluation,
  ResearchDomain,
  WritingEvaluation,
  WritingMode,
  WritingPlan,
} from '../types/schimel';

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

async function callGeminiJson<T>(
  settings: AppSettings,
  systemInstruction: string,
  userPrompt: string
): Promise<T> {
  if (!settings.apiKey.trim()) {
    throw new Error(
      'Chave da Gemini API não configurada. Clique em "API Gemini" na barra lateral para colar sua chave do Google AI Studio.'
    );
  }

  const url = `${GEMINI_BASE}/${settings.model}:generateContent?key=${encodeURIComponent(
    settings.apiKey.trim()
  )}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: systemInstruction }],
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: userPrompt }],
        },
      ],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    let errMsg = `Erro HTTP ${response.status}`;
    try {
      const errJson = await response.json();
      if (errJson?.error?.message) errMsg = errJson.error.message;
    } catch {
      // ignore parse failure
    }
    throw new Error(`Falha na Gemini API: ${errMsg}`);
  }

  const data = await response.json();
  const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('A Gemini API retornou uma resposta vazia.');
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    return JSON.parse(cleaned) as T;
  }
}

export async function testGeminiConnection(settings: AppSettings): Promise<string> {
  const res = await callGeminiJson<{ ok: boolean; message: string }>(
    settings,
    'Retorne apenas JSON válido.',
    'Responda com {"ok": true, "message": "Conexão ativa com Gemini API!"}'
  );
  return res.message || 'Conexão ativa!';
}

export async function generateReadingPassage(
  settings: AppSettings,
  domain: ResearchDomain,
  arcType: 'OCAR' | 'LD/LDR' | 'Funil'
): Promise<PracticePassage> {
  const langLabel = settings.language === 'en' ? 'English (academic)' : 'Português do Brasil';
  const system = `Você é um editor científico especialista no método de Joshua Schimel (2012, "Writing Science").
Gere um texto científico realista e bem escrito para treinamento de análise Macro, Meso e Microestrutural.
Responda APENAS com JSON válido seguindo exatamente esta estrutura:
{
  "title": "Título conciso do trecho",
  "sourceLabel": "Exercício gerado (Arco ${arcType})",
  "arcType": "${arcType}",
  "paragraphs": [
    {
      "expectedMacro": "Opening (Abertura)" | "Funnel (Funil)" | "Challenge (Desafio/Lacuna)" | "Action (Ação/Método)" | "Resolution (Resolução)" | "Lead (Pirâmide Invertida)",
      "expectedMeso": "Contexto" | "Definição" | "Conflito/Lacuna" | "Tese" | "Evidência" | "Contra-argumento" | "Virada" | "Implicação",
      "flowNote": "1 frase explicando a costura Old-to-New ou escolha estrutural deste parágrafo",
      "sentences": [
        {
          "text": "Frase exata do parágrafo.",
          "expectedMicro": "topico_frasal" | "desenvolvimento" | "fechamento" | "alerta",
          "note": "Breve justificativa baseada em Schimel (2012)"
        }
      ]
    }
  ]
}`;

  const prompt = `Crie um texto de treino no idioma ${langLabel} na área de "${domain}", estruturado no arco ${arcType}, com 3 ou 4 parágrafos (2 a 3 frases cada). Inclua pelo menos 1 variação realista (ex.: um parágrafo sem fechamento explícito ou uma inversão indutiva) para estimular análise crítica real, não mecânica.`;

  const raw = await callGeminiJson<{
    title: string;
    sourceLabel: string;
    arcType: 'OCAR' | 'LD/LDR' | 'Funil';
    paragraphs: Array<{
      expectedMacro: MacroTag;
      expectedMeso: MesoTag;
      flowNote: string;
      sentences: Array<{
        text: string;
        expectedMicro: MicroTag;
        note?: string;
      }>;
    }>;
  }>(settings, system, prompt);

  return {
    id: `gen-${Date.now()}`,
    title: raw.title,
    sourceLabel: raw.sourceLabel || `Exercício Gemini · ${arcType}`,
    domain,
    arcType: raw.arcType || arcType,
    paragraphs: raw.paragraphs.map((p, pi) => ({
      id: `gp-${pi + 1}`,
      expectedMacro: p.expectedMacro,
      expectedMeso: p.expectedMeso,
      flowNote: p.flowNote,
      sentences: p.sentences.map((s, si) => ({
        id: `gp-${pi + 1}-s${si + 1}`,
        text: s.text,
        expectedMicro: s.expectedMicro,
        note: s.note,
      })),
    })),
  };
}

export async function evaluateReadingWithGemini(
  settings: AppSettings,
  passage: PracticePassage,
  userMacro: Record<string, MacroTag>,
  userMeso: Record<string, MesoTag>,
  userMicro: Record<string, MicroTag>
): Promise<ReadingEvaluation> {
  const payload = passage.paragraphs.map((p, idx) => ({
    paragraphIndex: idx,
    userMacro: userMacro[p.id] || 'Não marcado',
    userMeso: userMeso[p.id] || 'Não marcado',
    sentences: p.sentences.map((s) => ({
      text: s.text,
      userMicro: userMicro[s.id] || 'Não marcado',
    })),
  }));

  const system = `Você é um tutor rigoroso e construtivo de escrita científica baseado em Joshua Schimel (2012, "Writing Science": OCAR, Funil, LD/LDR, Fluxo Old-to-New, Topic/Stress position, Point-First vs. Point-Last).
Avalie as classificações Macro, Meso e Micro feitas pelo pesquisador no texto fornecido.
Se o texto tiver parágrafos sem fechamento ou com tópico frasal invertido, reconheça isso com nuance (não aplique regras mecânicas).
Responda APENAS em JSON válido (em Português do Brasil) com este formato exato:
{
  "overallScore": 0-10,
  "macroScore": 0-10,
  "mesoScore": 0-10,
  "microScore": 0-10,
  "summary": "Síntese diagnóstica direta em 2-3 frases.",
  "paragraphFeedback": [
    {
      "paragraphIndex": 0,
      "expectedMacro": "Tag Macro recomendada",
      "expectedMeso": "Tag Meso recomendada",
      "comment": "Comparação entre a marcação do usuário e a função real do parágrafo + avaliação da costura Old-to-New."
    }
  ],
  "microHighlights": [
    "Observação específica sobre tópico frasal, desenvolvimento, fechamento ou verbos/stress position."
  ],
  "deliberatePracticeTip": "1 micro-alvo concreto de prática deliberada para a próxima leitura."
}`;

  const userPrompt = `Texto analisado: "${passage.title}" (Área: ${passage.domain}, Arco: ${passage.arcType}).\n\nMarcações do usuário:\n${JSON.stringify(
    payload,
    null,
    2
  )}`;

  return callGeminiJson<ReadingEvaluation>(settings, system, userPrompt);
}

export async function generateWritingChallenge(
  settings: AppSettings,
  domain: ResearchDomain,
  mode: WritingMode,
  audience: AudienceType
): Promise<{ topic: string; contextBrief: string; starterText?: string }> {
  const langLabel = settings.language === 'en' ? 'English (academic)' : 'Português do Brasil';

  const modeExtra: Partial<Record<WritingMode, string>> = {
    analise_resultados:
      'Inclua no contextBrief um mini-conjunto de 3 a 4 linhas com dados numéricos comparativos (ambiental, social e econômico) + 1 observação de hotspot para o pesquisador transformar em narrativa orientada pelo achado (sem abrir com "A Tabela 1 mostra...").',
    discussao_completa:
      'Inclua no contextBrief: (1) Achado principal numérico, (2) 1 referência convergente, (3) 1 referência divergente com possível causa, e (4) 1 limitação metodológica para o pesquisador construir uma Discussão completa sem virar "catálogo de autores".',
    conclusao_resolution:
      'Inclua no contextBrief explicitamente 3 bullets: "Opening (Território)", "Challenge (Lacuna)" e "Achado principal", para o pesquisador praticar o fechamento do arco (Resolution) sem copiar o Resumo nem usar "mais estudos são necessários".',
  };

  const system = `Você cria desafios curtos e realistas de escrita científica baseados em Joshua Schimel (2012).
Responda APENAS com JSON válido:
{
  "topic": "Título curto do desafio",
  "contextBrief": "Instrução objetiva com dados fictícios plausíveis ou cenário real em Sustentabilidade (ambiental, social e econômica) para o pesquisador escrever. Pode usar quebras de linha e bullets (•).",
  "starterText": "Apenas se a modalidade for condensing: um parágrafo prolixo de 75-100 palavras com nominalizações e voz passiva para o usuário enxugar em 30%. Caso contrário, string vazia."
}`;

  const prompt = `Gere um desafio na modalidade "${mode}" para o público "${audience}", na área "${domain}", idioma ${langLabel}. ${
    modeExtra[mode] || ''
  }`;
  return callGeminiJson(settings, system, prompt);
}

const MODE_RUBRIC_ADDONS: Partial<Record<WritingMode, string>> = {
  analise_resultados: `
Critérios cirúrgicos adicionais para RESULTADOS (Schimel, Cap. 8):
- Sinalize se o texto abre de forma fraca ("A Tabela 1 mostra...", "Os resultados indicam que...") em vez de liderar com o achado principal.
- Avalie se os números sustentam a narrativa (seletividade e hierarquia) em vez de listar todos os valores mecanicamente sem interpretação de padrão.`,
  discussao_completa: `
Critérios cirúrgicos adicionais para DISCUSSÃO (Schimel, Caps. 8, 9 e 18):
- Verifique os 4 movimentos: (1) resposta direta à lacuna, (2) mecanismo causal ("por quê?"), (3) diálogo sintético com a literatura (penalize "efeito catálogo de citações": "Fulano achou X; Ciclano achou Y" sem explicar convergência/divergência) e (4) limitação calibrada que delimita alcance sem destruir o estudo.
- Sinalize se o autor apenas repetiu os números dos Resultados sem elevá-los a significado científico.`,
  discussao_limitacoes: `
Critérios cirúrgicos adicionais para LIMITAÇÕES (Schimel, Cap. 18):
- Verifique se o autor delimita com precisão o que a limitação afeta e o que NÃO invalida, sem tom defensivo nem derrotista no encerramento.`,
  conclusao_resolution: `
Critérios cirúrgicos adicionais para CONCLUSÃO / RESOLUTION (Schimel, Cap. 9):
- Verifique se o texto fecha o arco voltando explicitamente ao Opening e respondendo à Challenge.
- Penalize: (a) cópia/repetição do Abstract, (b) overclaiming (extrapolar além do que os dados sustentam) e (c) fechamento genérico/clichê do tipo "mais estudos são necessários" sem agenda concreta.`,
};

export async function evaluateWritingWithGemini(
  settings: AppSettings,
  mode: WritingMode,
  modeLabel: string,
  topic: string,
  plan: WritingPlan
): Promise<WritingEvaluation> {
  const modeAddon = MODE_RUBRIC_ADDONS[mode] || '';
  const system = `Você é um parecerista e mentor de escrita científica especialista em Joshua Schimel (2012, "Writing Science").
Avalie o texto do pesquisador confrontando-o com o planejamento em 5 passos:
1) O que queria apresentar (Take-home / Sticky Story - SUCCES)
2) O que o público quer ouvir (calibração OCAR vs. LD/LDR e jargão)
3) Macroestrutura (abertura, funil, desafio/lacuna, ação, resolução)
4) Mesoestrutura (unidade de parágrafo, progressão Old-to-New, transições)
5) Microestrutura (Topic/Stress position, verbos de ação, eliminação de nominalizações, concisão)
${modeAddon}

Regra pedagógica: seja cirúrgico, honesto e prático. Não elogie genericamente. Aponte trechos literais do texto do usuário nas anotações.
Responda APENAS em JSON válido (em Português do Brasil):
{
  "overallScore": 0-10,
  "scores": {
    "takeHomeClarity": 0-10,
    "audienceFit": 0-10,
    "macroStructure": 0-10,
    "mesoFlow": 0-10,
    "microCraft": 0-10
  },
  "summary": "Diagnóstico executivo em 2-3 frases.",
  "strengths": ["Ponto forte concreto 1", "Ponto forte concreto 2"],
  "priorityFixes": ["Ajuste prioritário 1", "Ajuste prioritário 2", "Ajuste prioritário 3"],
  "annotations": [
    {
      "excerpt": "Trecho exato do texto do usuário",
      "layer": "Macro" | "Meso" | "Micro" | "Storytelling",
      "kind": "strength" | "improve",
      "comment": "Explicação curta baseada em Schimel (2012) e como melhorar."
    }
  ],
  "referenceRewrite": "Uma versão revisada de referência aplicando os princípios de Schimel (mantendo a voz e os dados do autor).",
  "deliberatePracticeTarget": "1 único micro-alvo específico de Prática Deliberada para a próxima sessão."
}`;

  const userPrompt = `Modalidade: ${modeLabel}
Tema/Desafio: ${topic}
1. O que quer apresentar (Take-home): ${plan.whatToPresent || 'Não informado'}
2. Público-alvo: ${plan.audience}
3. Macroestrutura planejada: ${plan.macroPlan || 'Não informada'}
4. Mesoestrutura planejada: ${plan.mesoPlan || 'Não informada'}

Texto produzido pelo pesquisador:
"""
${plan.draft}
"""`;

  return callGeminiJson<WritingEvaluation>(settings, system, userPrompt);
}

/** Local deterministic evaluator for curated passages when user hasn't added an API key yet */
export function evaluateCuratedLocally(
  passage: PracticePassage,
  userMacro: Record<string, MacroTag>,
  userMeso: Record<string, MesoTag>,
  userMicro: Record<string, MicroTag>
): ReadingEvaluation {
  let macroTotal = 0;
  let macroHits = 0;
  let mesoTotal = 0;
  let mesoHits = 0;
  let microTotal = 0;
  let microHits = 0;

  const paragraphFeedback = passage.paragraphs.map((p, idx) => {
    if (p.expectedMacro) {
      macroTotal++;
      if (userMacro[p.id] === p.expectedMacro) macroHits++;
    }
    if (p.expectedMeso) {
      mesoTotal++;
      if (userMeso[p.id] === p.expectedMeso) mesoHits++;
    }
    p.sentences.forEach((s) => {
      if (s.expectedMicro) {
        microTotal++;
        if (userMicro[s.id] === s.expectedMicro) microHits++;
      }
    });

    const macroOk = !p.expectedMacro || userMacro[p.id] === p.expectedMacro;
    const mesoOk = !p.expectedMeso || userMeso[p.id] === p.expectedMeso;

    return {
      paragraphIndex: idx,
      expectedMacro: p.expectedMacro || '—',
      expectedMeso: p.expectedMeso || '—',
      comment: `${
        macroOk && mesoOk
          ? 'Classificação alinhada ao gabarito.'
          : `Você marcou Macro="${userMacro[p.id] || '—'}" e Meso="${userMeso[p.id] || '—'}".`
      } ${p.flowNote || ''}`,
    };
  });

  const macroScore = macroTotal ? Math.round((macroHits / macroTotal) * 10) : 10;
  const mesoScore = mesoTotal ? Math.round((mesoHits / mesoTotal) * 10) : 10;
  const microScore = microTotal ? Math.round((microHits / microTotal) * 10) : 10;
  const overallScore = Number(((macroScore + mesoScore + microScore) / 3).toFixed(1));

  const microHighlights = passage.paragraphs.flatMap((p, pi) =>
    p.sentences
      .filter((s) => s.expectedMicro && userMicro[s.id] !== s.expectedMicro)
      .slice(0, 2)
      .map(
        (s) =>
          `§${pi + 1}: "${s.text.slice(0, 68)}..." → esperado: ${s.expectedMicro?.replace('_', ' ')}${
            s.note ? ` (${s.note})` : ''
          }`
      )
  );

  return {
    overallScore,
    macroScore,
    mesoScore,
    microScore,
    summary:
      'Avaliação offline comparada ao gabarito comentado de Schimel (2012). Conecte sua chave da Gemini API para feedback socrático personalizado e análise de textos colados por você.',
    paragraphFeedback,
    microHighlights:
      microHighlights.length > 0
        ? microHighlights.slice(0, 5)
        : ['Excelente precisão na marcação microestrutural das frases!'],
    deliberatePracticeTip:
      microScore <= mesoScore
        ? 'Na próxima leitura, teste ler apenas a 1ª frase de cada parágrafo antes de marcar o tópico frasal.'
        : 'Na próxima leitura, observe como a última frase de cada parágrafo prepara a primeira do seguinte (fluxo Old-to-New).',
  };
}
