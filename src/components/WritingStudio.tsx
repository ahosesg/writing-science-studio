import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ClipboardCopy,
  Eye,
  EyeOff,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { AUDIENCE_OPTIONS, WRITING_MODES } from '../data/curatedPassages';
import { evaluateWritingWithGemini, generateWritingChallenge } from '../services/gemini';
import type {
  AppSettings,
  AudienceType,
  SessionRecord,
  WritingEvaluation,
  WritingMode,
  WritingPlan,
} from '../types/schimel';
import { buildWritingNotionMarkdown } from '../utils/notionExport';

interface WritingStudioProps {
  settings: AppSettings;
  onSaveSession: (record: SessionRecord) => void;
  onOpenSettings: () => void;
}

const STEPS = [
  { num: '01', label: 'O que apresentar?' },
  { num: '02', label: 'O que querem ouvir?' },
  { num: '03', label: 'Macroestrutura' },
  { num: '04', label: 'Mesoestrutura' },
  { num: '05', label: 'Microestrutura & Texto' },
];

export function WritingStudio({
  settings,
  onSaveSession,
  onOpenSettings,
}: WritingStudioProps) {
  const [mode, setMode] = useState<WritingMode>('resumo_ocar');
  const [step, setStep] = useState<number>(0);
  const [topic, setTopic] = useState<string>(WRITING_MODES[1].label);
  const [brief, setBrief] = useState<string>(WRITING_MODES[1].defaultPrompt);
  const [plan, setPlan] = useState<WritingPlan>({
    whatToPresent: '',
    audience: 'Pareceristas de Periódico Q1',
    macroPlan: '',
    mesoPlan: '',
    draft: '',
  });

  const [loadingPrompt, setLoadingPrompt] = useState(false);
  const [loadingEval, setLoadingEval] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<WritingEvaluation | null>(null);
  const [showReference, setShowReference] = useState(false);
  const [copied, setCopied] = useState(false);

  const currentMode = WRITING_MODES.find((m) => m.id === mode) || WRITING_MODES[0];
  const currentAudience =
    AUDIENCE_OPTIONS.find((a) => a.value === plan.audience) || AUDIENCE_OPTIONS[0];
  const wordCount = plan.draft.trim() ? plan.draft.trim().split(/\s+/).length : 0;

  function handleChangeMode(nextMode: WritingMode) {
    const found = WRITING_MODES.find((m) => m.id === nextMode);
    setMode(nextMode);
    if (found) {
      setTopic(found.label);
      setBrief(found.defaultPrompt);
    }
    setEvaluation(null);
    setShowReference(false);
    setError(null);
  }

  async function handleGenerateChallenge() {
    if (!settings.apiKey.trim()) {
      onOpenSettings();
      return;
    }
    setLoadingPrompt(true);
    setError(null);
    try {
      const challenge = await generateWritingChallenge(
        settings,
        settings.domain,
        mode,
        plan.audience
      );
      setTopic(challenge.topic);
      setBrief(
        challenge.starterText
          ? `${challenge.contextBrief}\n\nTexto-base para condensar:\n"${challenge.starterText}"`
          : challenge.contextBrief
      );
      setEvaluation(null);
      setShowReference(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar desafio.');
    } finally {
      setLoadingPrompt(false);
    }
  }

  async function handleEvaluate() {
    if (!plan.draft.trim()) {
      setError('Escreva seu texto no Passo 05 antes de solicitar a avaliação.');
      return;
    }
    if (!settings.apiKey.trim()) {
      onOpenSettings();
      return;
    }
    setLoadingEval(true);
    setError(null);
    setShowReference(false);
    try {
      const result = await evaluateWritingWithGemini(settings, currentMode.label, topic, plan);
      setEvaluation(result);
      const md = buildWritingNotionMarkdown(currentMode.label, topic, plan, result);
      onSaveSession({
        id: `write-${Date.now()}`,
        createdAt: new Date().toISOString(),
        kind: 'writing',
        title: `${currentMode.label}: ${plan.whatToPresent.slice(0, 48) || topic}`,
        domain: settings.domain,
        modeOrLayer: `${currentMode.label} · ${plan.audience}`,
        overallScore: result.overallScore,
        macroScore: result.scores.macroStructure,
        mesoScore: result.scores.mesoFlow,
        microScore: result.scores.microCraft,
        deliberateTarget: result.deliberatePracticeTarget,
        markdownExport: md,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao avaliar escrita.');
    } finally {
      setLoadingEval(false);
    }
  }

  async function handleCopyNotion() {
    if (!evaluation) return;
    await navigator.clipboard.writeText(
      buildWritingNotionMarkdown(currentMode.label, topic, plan, evaluation)
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="eyebrow">MÓDULO B · PROCESSO CRIATIVO EM 5 PASSOS</div>
          <h1 className="page-title">Estúdio de Escrita Científica &amp; Storytelling</h1>
          <p className="page-desc">
            Planeje antes de redigir: defina o que quer que saiam sabendo, calibre ao público e
            construa da <strong>Macro → Meso → Microestrutura</strong> com avaliação pela rubrica de
            Schimel (2012).
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={handleGenerateChallenge}
          disabled={loadingPrompt}
        >
          {loadingPrompt ? <Loader2 size={15} /> : <Sparkles size={15} />}
          Gerar Novo Desafio ({settings.domain.split(' ')[0]})
        </button>
      </div>

      {/* Mode Selector */}
      <div className="grid-3" style={{ marginBottom: '1.25rem' }}>
        {WRITING_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            className="surface"
            onClick={() => handleChangeMode(m.id)}
            style={{
              textAlign: 'left',
              padding: '0.9rem 1rem',
              borderColor: mode === m.id ? 'var(--accent-primary)' : undefined,
              background: mode === m.id ? 'var(--accent-primary-soft)' : undefined,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
              <strong style={{ fontSize: '0.88rem', color: 'var(--ink-primary)' }}>{m.label}</strong>
              <span className="tag" style={{ fontSize: '0.68rem' }}>
                {m.targetWords}
              </span>
            </div>
            <p style={{ margin: '0.35rem 0 0', fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
              {m.shortDesc}
            </p>
          </button>
        ))}
      </div>

      {/* Brief Card */}
      <div className="surface-subtle" style={{ marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span className="eyebrow warm" style={{ margin: 0 }}>
            DESAFIO ATUAL · {currentMode.schimelRef}
          </span>
          <span className="tag">{settings.domain}</span>
        </div>
        <p style={{ margin: '0.45rem 0 0', whiteSpace: 'pre-line', fontSize: '0.9rem', color: 'var(--ink-primary)' }}>
          {brief}
        </p>
      </div>

      {/* 5-Step Creative Flow Stepper */}
      <div className="stepper" role="tablist" aria-label="Etapas do processo criativo">
        {STEPS.map((s, idx) => (
          <button
            key={s.num}
            type="button"
            role="tab"
            aria-selected={step === idx}
            className={`step-item ${step === idx ? 'active' : ''}`}
            onClick={() => setStep(idx)}
          >
            <span className="step-num">{s.num}</span>
            <span className="step-label">{s.label}</span>
          </button>
        ))}
      </div>

      {error && (
        <div className="notice-banner error" style={{ marginBottom: '1rem' }}>
          <span>{error}</span>
        </div>
      )}

      <div className="split-workspace">
        {/* Left: Active Step Editor */}
        <div className="surface">
          {step === 0 && (
            <div>
              <div className="eyebrow">PASSO 01 · TAKE-HOME MESSAGE (SUCCES)</div>
              <h2 style={{ margin: '0.2rem 0 0.5rem', fontSize: '1.2rem' }}>
                O que eu quero apresentar?
              </h2>
              <p className="field-hint" style={{ marginBottom: '0.85rem' }}>
                Se o leitor esquecer tudo amanhã e lembrar apenas <strong>uma única frase</strong>,
                qual deve ser ela? (Schimel, Cap. 3 — Simple &amp; Sticky).
              </p>
              <textarea
                className="textarea"
                placeholder="Ex.: A validação cruzada aleatória superestima drasticamente a precisão de modelos orbitais de MP2,5 em costas tropicais, exigindo validação espacial antes do uso regulatório."
                value={plan.whatToPresent}
                onChange={(e) => setPlan({ ...plan, whatToPresent: e.target.value })}
              />
            </div>
          )}

          {step === 1 && (
            <div>
              <div className="eyebrow">PASSO 02 · CALIBRAÇÃO DE AUDIÊNCIA</div>
              <h2 style={{ margin: '0.2rem 0 0.5rem', fontSize: '1.2rem' }}>
                O que eles querem ouvir?
              </h2>
              <p className="field-hint" style={{ marginBottom: '0.85rem' }}>
                O público determina o arco narrativo (OCAR vs. Pirâmide Invertida LD) e o nível de
                jargão aceitável (Schimel, Caps. 5 e 20).
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {AUDIENCE_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className="surface-subtle"
                    style={{
                      display: 'flex',
                      gap: '0.75rem',
                      alignItems: 'flex-start',
                      cursor: 'pointer',
                      borderColor:
                        plan.audience === opt.value ? 'var(--accent-primary)' : undefined,
                      background:
                        plan.audience === opt.value ? 'var(--accent-primary-soft)' : undefined,
                    }}
                  >
                    <input
                      type="radio"
                      name="audience"
                      checked={plan.audience === opt.value}
                      onChange={() => setPlan({ ...plan, audience: opt.value as AudienceType })}
                      style={{ marginTop: 4 }}
                    />
                    <div>
                      <strong style={{ fontSize: '0.9rem' }}>{opt.value}</strong>
                      <div style={{ fontSize: '0.76rem', color: 'var(--accent-primary)', fontWeight: 600 }}>
                        Arco recomendado: {opt.recommendedArc}
                      </div>
                      <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                        {opt.guidance}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <div className="eyebrow">PASSO 03 · ARCO NARRATIVO GLOBAL</div>
              <h2 style={{ margin: '0.2rem 0 0.5rem', fontSize: '1.2rem' }}>Macroestrutura</h2>
              <p className="field-hint" style={{ marginBottom: '0.85rem' }}>
                Esboce em tópicos curtos o arco recomendado para{' '}
                <strong>{currentAudience.value}</strong> ({currentAudience.recommendedArc}).
              </p>
              <textarea
                className="textarea"
                placeholder={
                  'Opening: ...\nChallenge (Lacuna/Pergunta): ...\nAction (O que fizemos / Evidência): ...\nResolution (O que muda na prática): ...'
                }
                value={plan.macroPlan}
                onChange={(e) => setPlan({ ...plan, macroPlan: e.target.value })}
              />
            </div>
          )}

          {step === 3 && (
            <div>
              <div className="eyebrow">PASSO 04 · SEQUÊNCIA DE PARÁGRAFOS &amp; FLUXO</div>
              <h2 style={{ margin: '0.2rem 0 0.5rem', fontSize: '1.2rem' }}>Mesoestrutura</h2>
              <p className="field-hint" style={{ marginBottom: '0.85rem' }}>
                Planeje o papel de cada parágrafo (<em>Reverse Outlining</em> antecipado) e como o
                final de um prepara o início do próximo (<em>Old-to-New</em>).
              </p>
              <textarea
                className="textarea"
                placeholder={
                  '§1 [Contexto/Definição]: ...\n§2 [Conflito/Lacuna]: retoma X do §1 e expõe o limite...\n§3 [Evidência/Implicação]: entrega o achado e conecta à decisão...'
                }
                value={plan.mesoPlan}
                onChange={(e) => setPlan({ ...plan, mesoPlan: e.target.value })}
              />
            </div>
          )}

          {step === 4 && (
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  marginBottom: '0.4rem',
                }}
              >
                <div>
                  <div className="eyebrow">PASSO 05 · REDAÇÃO &amp; MICROESTRUTURA</div>
                  <h2 style={{ margin: '0.15rem 0 0', fontSize: '1.2rem' }}>Escreva seu texto</h2>
                </div>
                <span className="tag">{wordCount} palavras</span>
              </div>
              <p className="field-hint" style={{ marginBottom: '0.75rem' }}>
                Checklist Schimel: coloque o conhecido na <em>Topic position</em>, o peso principal
                na <em>Stress position</em>, use verbos de ação e corte nominalizações.
              </p>
              <textarea
                className="textarea textarea-editorial"
                placeholder="Redija aqui seu parágrafo, resumo ou texto completo..."
                value={plan.draft}
                onChange={(e) => setPlan({ ...plan, draft: e.target.value })}
              />
            </div>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: '1.1rem',
              paddingTop: '0.9rem',
              borderTop: '1px solid var(--border-hairline)',
            }}
          >
            <button
              type="button"
              className="btn btn-outline"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              <ArrowLeft size={14} />
              Anterior
            </button>

            {step < 4 ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setStep((s) => Math.min(4, s + 1))}
              >
                Próximo Passo
                <ArrowRight size={14} />
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-warm"
                onClick={handleEvaluate}
                disabled={loadingEval}
              >
                {loadingEval ? <Loader2 size={15} /> : <Sparkles size={15} />}
                Avaliar Minha Escrita (Schimel)
              </button>
            )}
          </div>
        </div>

        {/* Right: Live Plan Summary or Evaluation Report */}
        <aside className="surface" style={{ position: 'sticky', top: '4.75rem' }}>
          {!evaluation ? (
            <div>
              <div className="eyebrow">ESPELHO DO SEU PLANO</div>
              <h3 style={{ margin: '0.2rem 0 0.85rem', fontSize: '1.05rem' }}>
                Alinhamento Criativo
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.84rem' }}>
                <div>
                  <span style={{ color: 'var(--ink-muted)', fontWeight: 600 }}>1. Mensagem:</span>
                  <p style={{ margin: '0.2rem 0 0', color: 'var(--ink-primary)' }}>
                    {plan.whatToPresent || 'Ainda não definida.'}
                  </p>
                </div>
                <div>
                  <span style={{ color: 'var(--ink-muted)', fontWeight: 600 }}>2. Público:</span>
                  <p style={{ margin: '0.2rem 0 0', color: 'var(--accent-primary)', fontWeight: 600 }}>
                    {plan.audience} ({currentAudience.recommendedArc.split(' ')[0]})
                  </p>
                </div>
                <div>
                  <span style={{ color: 'var(--ink-muted)', fontWeight: 600 }}>3. Macro:</span>
                  <p style={{ margin: '0.2rem 0 0', whiteSpace: 'pre-line', color: 'var(--ink-secondary)' }}>
                    {plan.macroPlan || 'Esboce o arco no passo 03.'}
                  </p>
                </div>
                <div>
                  <span style={{ color: 'var(--ink-muted)', fontWeight: 600 }}>4. Meso:</span>
                  <p style={{ margin: '0.2rem 0 0', whiteSpace: 'pre-line', color: 'var(--ink-secondary)' }}>
                    {plan.mesoPlan || 'Planeje os parágrafos no passo 04.'}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '0.8rem',
                }}
              >
                <div>
                  <div className="eyebrow">RUBRICA SCHIMEL (2012)</div>
                  <h3 style={{ margin: 0, fontSize: '1.25rem' }}>
                    Nota {evaluation.overallScore.toFixed(1)} / 10
                  </h3>
                </div>
                <button type="button" className="btn btn-outline" onClick={handleCopyNotion}>
                  {copied ? <Check size={14} /> : <ClipboardCopy size={14} />}
                  {copied ? 'Copiado!' : 'Notion MD'}
                </button>
              </div>

              {[
                ['Clareza da Mensagem (Sticky)', evaluation.scores.takeHomeClarity, false],
                ['Adequação ao Público', evaluation.scores.audienceFit, false],
                ['Macroestrutura (OCAR / LD)', evaluation.scores.macroStructure, false],
                ['Mesoestrutura (Fluxo Old→New)', evaluation.scores.mesoFlow, false],
                ['Microestrutura (Verbos & Concisão)', evaluation.scores.microCraft, true],
              ].map(([label, score, warm]) => (
                <div key={String(label)} className="score-row">
                  <div className="score-header">
                    <span>{label}</span>
                    <strong>{score}/10</strong>
                  </div>
                  <div className="score-track">
                    <div
                      className={`score-fill ${warm ? 'warm' : ''}`}
                      style={{ width: `${Number(score) * 10}%` }}
                    />
                  </div>
                </div>
              ))}

              <p style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)', margin: '0.85rem 0' }}>
                {evaluation.summary}
              </p>

              <div style={{ marginTop: '0.8rem' }}>
                <div className="eyebrow warm">AJUSTES PRIORITÁRIOS</div>
                <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.1rem', fontSize: '0.82rem', color: 'var(--ink-primary)' }}>
                  {evaluation.priorityFixes.map((fix, i) => (
                    <li key={i} style={{ marginBottom: '0.3rem' }}>
                      {fix}
                    </li>
                  ))}
                </ul>
              </div>

              {evaluation.annotations.length > 0 && (
                <div style={{ marginTop: '0.9rem' }}>
                  <div className="eyebrow">ANOTAÇÕES CIRÚRGICAS NO SEU TEXTO</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.4rem' }}>
                    {evaluation.annotations.slice(0, 4).map((ann, i) => (
                      <div key={i} className="surface-subtle" style={{ padding: '0.6rem 0.75rem', fontSize: '0.8rem' }}>
                        <div style={{ display: 'flex', gap: '0.35rem', marginBottom: '0.2rem' }}>
                          <span className={`tag ${ann.kind === 'strength' ? 'tag-green' : 'tag-warm'}`}>
                            {ann.layer}
                          </span>
                        </div>
                        <div style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic', color: 'var(--ink-primary)' }}>
                          “{ann.excerpt}”
                        </div>
                        <div style={{ color: 'var(--ink-secondary)', marginTop: '0.2rem' }}>{ann.comment}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ marginTop: '0.95rem' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ width: '100%' }}
                  onClick={() => setShowReference((v) => !v)}
                >
                  {showReference ? <EyeOff size={14} /> : <Eye size={14} />}
                  {showReference ? 'Ocultar Versão de Referência' : 'Comparar com Versão de Referência'}
                </button>
                {showReference && (
                  <div
                    className="surface-subtle"
                    style={{
                      marginTop: '0.6rem',
                      fontFamily: 'var(--font-serif)',
                      fontSize: '0.95rem',
                      lineHeight: 1.7,
                      whiteSpace: 'pre-line',
                    }}
                  >
                    {evaluation.referenceRewrite}
                  </div>
                )}
              </div>

              <div
                className="notice-banner success"
                style={{ marginTop: '0.95rem', flexDirection: 'column', gap: '0.2rem' }}
              >
                <strong style={{ fontSize: '0.76rem', textTransform: 'uppercase' }}>
                  Micro-alvo da Próxima Sessão
                </strong>
                <span>{evaluation.deliberatePracticeTarget}</span>
              </div>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
