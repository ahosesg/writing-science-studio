export type AppTab = 'reading' | 'writing' | 'guide' | 'progress';

export type ResearchDomain = 'Sustentabilidade (Ambiental, Social e Econômica)';

export type StudyLanguage = 'pt-BR' | 'en';

export type GeminiModel =
  | 'gemini-3.5-flash-lite'
  | 'gemini-3.5-flash'
  | 'gemini-3.5-pro';

export interface AppSettings {
  apiKey: string;
  model: GeminiModel;
  domain: ResearchDomain;
  language: StudyLanguage;
}

export type MacroTag =
  | ''
  | 'Opening (Abertura)'
  | 'Funnel (Funil)'
  | 'Challenge (Desafio/Lacuna)'
  | 'Action (Ação/Método)'
  | 'Resolution (Resolução)'
  | 'Lead (Pirâmide Invertida)';

export type MesoTag =
  | ''
  | 'Contexto'
  | 'Conflito/Lacuna'
  | 'Tese'
  | 'Definição'
  | 'Evidência'
  | 'Contra-argumento'
  | 'Virada'
  | 'Implicação';

export type MicroTag = 'topico_frasal' | 'desenvolvimento' | 'fechamento' | 'alerta';

export interface AnnotatedSentence {
  id: string;
  text: string;
  expectedMicro?: MicroTag;
  note?: string;
}

export interface PracticeParagraph {
  id: string;
  sentences: AnnotatedSentence[];
  expectedMacro?: MacroTag;
  expectedMeso?: MesoTag;
  flowNote?: string;
}

export interface PracticePassage {
  id: string;
  title: string;
  sourceLabel: string;
  domain: ResearchDomain;
  arcType: 'OCAR' | 'LD/LDR' | 'Funil';
  paragraphs: PracticeParagraph[];
}

export interface ReadingEvaluation {
  overallScore: number;
  macroScore: number;
  mesoScore: number;
  microScore: number;
  summary: string;
  paragraphFeedback: Array<{
    paragraphIndex: number;
    expectedMacro: string;
    expectedMeso: string;
    comment: string;
  }>;
  microHighlights: string[];
  deliberatePracticeTip: string;
}

export type AudienceType =
  | 'Pareceristas de Periódico Q1'
  | 'Banca Acadêmica / Dissertação'
  | 'Gestores & Clientes ESG'
  | 'Público Geral / Divulgação Científica';

export type WritingMode =
  | 'paragrafo_cirurgico'
  | 'resumo_ocar'
  | 'introducao_funil'
  | 'analise_resultados'
  | 'discussao_completa'
  | 'discussao_limitacoes'
  | 'conclusao_resolution'
  | 'sintese_executiva'
  | 'condensing';

export interface WritingPlan {
  whatToPresent: string;
  audience: AudienceType;
  macroPlan: string;
  mesoPlan: string;
  draft: string;
}

export interface WritingAnnotation {
  excerpt: string;
  layer: 'Macro' | 'Meso' | 'Micro' | 'Storytelling';
  kind: 'strength' | 'improve';
  comment: string;
}

export interface WritingEvaluation {
  overallScore: number;
  scores: {
    takeHomeClarity: number;
    audienceFit: number;
    macroStructure: number;
    mesoFlow: number;
    microCraft: number;
  };
  summary: string;
  strengths: string[];
  priorityFixes: string[];
  annotations: WritingAnnotation[];
  referenceRewrite: string;
  deliberatePracticeTarget: string;
}

export interface SessionRecord {
  id: string;
  createdAt: string;
  kind: 'reading' | 'writing';
  title: string;
  domain: ResearchDomain;
  modeOrLayer: string;
  overallScore: number;
  macroScore?: number;
  mesoScore?: number;
  microScore?: number;
  deliberateTarget: string;
  markdownExport: string;
}
