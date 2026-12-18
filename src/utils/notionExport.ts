import type {
  PracticePassage,
  ReadingEvaluation,
  WritingEvaluation,
  WritingPlan,
} from '../types/schimel';

export function buildReadingNotionMarkdown(
  passage: PracticePassage,
  evaluation: ReadingEvaluation
): string {
  const feedbackLines = evaluation.paragraphFeedback
    .map(
      (f) =>
        `- **§${f.paragraphIndex + 1}** [${f.expectedMacro} · ${f.expectedMeso}]: ${f.comment}`
    )
    .join('\n');

  return `## Micro-alvo da Sessão (Prática Deliberada)
- Engenharia reversa estrutural (Macro, Meso e Micro — Schimel, 2012) em **${passage.title}**

## Insumo / Estímulo
- ${passage.sourceLabel} (${passage.domain} · Arco ${passage.arcType})

## Execução (Análise Estrutural)
- **Nota geral:** ${evaluation.overallScore.toFixed(1)}/10 (Macro ${evaluation.macroScore} · Meso ${evaluation.mesoScore} · Micro ${evaluation.microScore})
${feedbackLines}

## Diagnóstico & Próximo Ajuste (Metacognição)
- **Síntese:** ${evaluation.summary}
- **Micro-alvo da próxima sessão:** ${evaluation.deliberatePracticeTip}`;
}

export function buildWritingNotionMarkdown(
  modeLabel: string,
  topicTitle: string,
  plan: WritingPlan,
  evaluation: WritingEvaluation
): string {
  const fixes = evaluation.priorityFixes.map((item) => `- ${item}`).join('\n');
  const strengths = evaluation.strengths.map((item) => `- ${item}`).join('\n');

  return `## Micro-alvo da Sessão (Prática Deliberada)
- Escrita científica na modalidade **${modeLabel}** para **${plan.audience}**
- **Mensagem central (Take-home):** ${plan.whatToPresent || topicTitle}

## Insumo / Estímulo
- Tema: ${topicTitle}
- Macroestrutura planejada: ${plan.macroPlan || 'Não especificada'}
- Mesoestrutura planejada: ${plan.mesoPlan || 'Não especificada'}

## Execução (Produção Ativa)
${plan.draft}

## Diagnóstico & Próximo Ajuste (Metacognição)
- **Nota geral:** ${evaluation.overallScore.toFixed(1)}/10 (Mensagem ${evaluation.scores.takeHomeClarity} · Público ${evaluation.scores.audienceFit} · Macro ${evaluation.scores.macroStructure} · Meso ${evaluation.scores.mesoFlow} · Micro ${evaluation.scores.microCraft})
- **Pontos fortes:**
${strengths}
- **Ajustes prioritários:**
${fixes}
- **Micro-alvo da próxima sessão:** ${evaluation.deliberatePracticeTarget}`;
}
