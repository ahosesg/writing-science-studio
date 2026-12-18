import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ClipboardCopy,
  Eye,
  EyeOff,
  Loader2,
  Sparkles,
  X,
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
  mode: WritingMode;
  settings: AppSettings;
  onSaveSession: (record: SessionRecord) => void;
  onOpenSettings: () => void;
}

const STEPS = [
  { num: '01', label: 'O que apresentar' },
  { num: '02', label: 'Público' },
  { num: '03', label: 'Macro' },
  { num: '04', label: 'Meso' },
  { num: '05', label: 'Escrita & Micro' },
];

export function WritingStudio({
  mode,
  settings,
  onSaveSession,
  onOpenSettings,
}: WritingStudioProps) {
  const currentMode = WRITING_MODES.find((m) => m.id === mode) || WRITING_MODES[0];

  const [step, setStep] = useState(0);
  const [topic, setTopic] = useState(currentMode.label);
  const [brief, setBrief] = useState(currentMode.defaultPrompt);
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

  useEffect(() => {
    const found = WRITING_MODES.find((m) => m.id === mode);
    if (found) {
      setTopic(found.label);
      setBrief(found.defaultPrompt);
    }
    setEvaluation(null);
    setShowReference(false);
    setError(null);
  }, [mode]);

  const currentAudience =
    AUDIENCE_OPTIONS.find((a) => a.value === plan.audience) || AUDIENCE_OPTIONS[0];
  const wordCount = plan.draft.trim() ? plan.draft.trim().split(/\s+/).length : 0;

  async function handleGenerateChallenge() {
    if (!settings.apiKey.trim()) {
      onOpenSettings();
      return;
    }
    setLoadingPrompt(true);
    setError(null);
    try {
      const ch = await generateWritingChallenge(settings, settings.domain, mode, plan.audience);
      setTopic(ch.topic);
      setBrief(
        ch.starterText
          ? `${ch.contextBrief}\n\nTexto-base para condensar:\n"${ch.starterText}"`
          : ch.contextBrief
      );
      setEvaluation(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar desafio.');
    } finally {
      setLoadingPrompt(false);
    }
  }

  async function handleEvaluate() {
    if (!plan.draft.trim()) {
      setError('Escreva seu texto no Passo 05 antes de avaliar.');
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
      const result = await evaluateWritingWithGemini(
        settings,
        mode,
        currentMode.label,
        topic,
        plan
      );
      setEvaluation(result);
      onSaveSession({
        id: `write-${Date.now()}`,
        createdAt: new Date().toISOString(),
        kind: 'writing',
        title: `${currentMode.label}: ${plan.whatToPresent.slice(0, 44) || topic}`,
        domain: settings.domain,
        modeOrLayer: `${currentMode.label} · ${plan.audience}`,
        overallScore: result.overallScore,
        macroScore: result.scores.macroStructure,
        mesoScore: result.scores.mesoFlow,
        microScore: result.scores.microCraft,
        deliberateTarget: result.deliberatePracticeTarget,
        markdownExport: buildWritingNotionMarkdown(currentMode.label, topic, plan, result),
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
    setTimeout(() => setCopied(false), 2000);
  }

  const containerClass = evaluation ? 'stage-inner wide stage-with-drawer' : 'stage-inner';

  return (
    <div className={containerClass}>
      <div>
        <div className="doc-top-bar">
          <div>
            <div className="eyebrow">
              {currentMode.schimelRef} · {currentMode.targetWords}
            </div>
            <h1 className="doc-title">{currentMode.label}</h1>
          </div>

          <button
            type="button"
            className="btn btn-outline"
            onClick={handleGenerateChallenge}
            disabled={loadingPrompt}
          >
            {loadingPrompt ? <Loader2 size={14} /> : <Sparkles size={14} />}
            Novo Tema com IA
          </button>
        </div>

        {/* Compact Challenge Strip */}
        <div
          className="surface-subtle"
          style={{
            marginBottom: '1.1rem',
            fontSize: '0.88rem',
            color: 'var(--ink-primary)',
            whiteSpace: 'pre-line',
          }}
        >
          {brief}
        </div>

        {error && (
          <div className="notice-banner error" style={{ marginBottom: '1rem' }}>
            <span>{error}</span>
          </div>
        )}

        {/* Focused Paper Sheet with Clean 5-Step Strip */}
        <div className="paper-sheet">
          <div className="step-strip" role="tablist">
            {STEPS.map((s, idx) => (
              <button
                key={s.num}
                type="button"
                role="tab"
                aria-selected={step === idx}
                className={`step-tab ${step === idx ? 'active' : ''}`}
                onClick={() => setStep(idx)}
              >
                <span className="step-tab-num">{s.num}</span>
                {s.label}
              </button>
            ))}
          </div>

          {step === 0 && (
            <div>
              <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.15rem' }}>
                O que eu quero que saiam sabendo?
              </h2>
              <p className="field-hint" style={{ marginBottom: '0.9rem' }}>
                Defina a mensagem central (<em>Take-home / Sticky</em>) em 1 frase clara.
              </p>
              <textarea
                className="textarea"
                placeholder="Ex.: Sem validação espacial, modelos orbitais de MP2,5 superestimam a acurácia em costas tropicais."
                value={plan.whatToPresent}
                onChange={(e) => setPlan({ ...plan, whatToPresent: e.target.value })}
              />
            </div>
          )}

          {step === 1 && (
            <div>
              <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.15rem' }}>
                O que o público quer ouvir?
              </h2>
              <p className="field-hint" style={{ marginBottom: '0.9rem' }}>
                O público calibra o arco narrativo (OCAR vs. LD/LDR) e o nível de detalhe técnico.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {AUDIENCE_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    style={{
                      display: 'flex',
                      gap: '0.7rem',
                      alignItems: 'flex-start',
                      padding: '0.75rem 0.9rem',
                      borderRadius: 10,
                      border: `1px solid ${
                        plan.audience === opt.value ? 'var(--accent)' : 'var(--border-subtle)'
                      }`,
                      background:
                        plan.audience === opt.value ? 'var(--accent-soft)' : 'var(--bg-stage)',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="radio"
                      name="audience"
                      checked={plan.audience === opt.value}
                      onChange={() => setPlan({ ...plan, audience: opt.value as AudienceType })}
                      style={{ marginTop: 3 }}
                    />
                    <div>
                      <strong style={{ fontSize: '0.88rem' }}>{opt.value}</strong>
                      <div style={{ fontSize: '0.74rem', color: 'var(--accent)', fontWeight: 600 }}>
                        {opt.recommendedArc}
                      </div>
                      <p style={{ margin: '0.15rem 0 0', fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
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
              <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.15rem' }}>Macroestrutura</h2>
              <p className="field-hint" style={{ marginBottom: '0.9rem' }}>
                Arco sugerido para <strong>{currentAudience.value}</strong>:{' '}
                {currentAudience.recommendedArc}.
              </p>
              <textarea
                className="textarea"
                placeholder={
                  'Opening: ...\nChallenge (Lacuna): ...\nAction (Método/Evidência): ...\nResolution (Implicação): ...'
                }
                value={plan.macroPlan}
                onChange={(e) => setPlan({ ...plan, macroPlan: e.target.value })}
              />
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.15rem' }}>Mesoestrutura</h2>
              <p className="field-hint" style={{ marginBottom: '0.9rem' }}>
                Planeje a função de cada parágrafo e a costura <em>Old-to-New</em> entre eles.
              </p>
              <textarea
                className="textarea"
                placeholder={'§1 [Contexto]: ...\n§2 [Conflito/Lacuna]: ...\n§3 [Evidência/Implicação]: ...'}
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
                  alignItems: 'center',
                  marginBottom: '0.6rem',
                }}
              >
                <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                  Público: <strong>{plan.audience}</strong>
                  {plan.whatToPresent ? ` · Meta: "${plan.whatToPresent.slice(0, 48)}…"` : ''}
                </span>
                <span className="tag">{wordCount} palavras</span>
              </div>
              <textarea
                className="textarea textarea-prose"
                placeholder="Redija seu texto aqui aplicando Topic/Stress, verbos de ação e concisão..."
                value={plan.draft}
                onChange={(e) => setPlan({ ...plan, draft: e.target.value })}
              />
            </div>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: '1.25rem',
              paddingTop: '1rem',
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <button
              type="button"
              className="btn btn-ghost"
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
                Próximo
                <ArrowRight size={14} />
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-warm"
                onClick={handleEvaluate}
                disabled={loadingEval}
              >
                {loadingEval ? <Loader2 size={14} /> : <Sparkles size={14} />}
                Avaliar com Rubrica Schimel
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Slide-in Evaluation Drawer */}
      {evaluation && (
        <aside className="eval-drawer">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.9rem',
            }}
          >
            <div>
              <div className="eyebrow">AVALIAÇÃO SCHIMEL</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 700 }}>
                {evaluation.overallScore.toFixed(1)}
                <span style={{ fontSize: '0.85rem', color: 'var(--ink-muted)' }}> / 10</span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.3rem' }}>
              <button
                type="button"
                className="btn btn-outline"
                style={{ padding: '0.35rem 0.6rem', fontSize: '0.75rem' }}
                onClick={handleCopyNotion}
              >
                {copied ? <Check size={13} /> : <ClipboardCopy size={13} />}
                {copied ? 'Copiado' : 'Notion'}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ padding: '0.35rem' }}
                onClick={() => setEvaluation(null)}
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {[
            ['Mensagem (Sticky)', evaluation.scores.takeHomeClarity, false],
            ['Público-alvo', evaluation.scores.audienceFit, false],
            ['Macro (OCAR / LD)', evaluation.scores.macroStructure, false],
            ['Meso (Old→New)', evaluation.scores.mesoFlow, false],
            ['Micro (Verbos/Concisão)', evaluation.scores.microCraft, true],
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

          <p style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', margin: '0.8rem 0' }}>
            {evaluation.summary}
          </p>

          <div className="eyebrow warm">AJUSTES PRIORITÁRIOS</div>
          <ul style={{ margin: '0.35rem 0 0.85rem', paddingLeft: '1.05rem', fontSize: '0.8rem' }}>
            {evaluation.priorityFixes.map((fix, i) => (
              <li key={i} style={{ marginBottom: '0.25rem' }}>
                {fix}
              </li>
            ))}
          </ul>

          <button
            type="button"
            className="btn btn-outline"
            style={{ width: '100%' }}
            onClick={() => setShowReference((v) => !v)}
          >
            {showReference ? <EyeOff size={14} /> : <Eye size={14} />}
            {showReference ? 'Ocultar Referência' : 'Ver Versão de Referência'}
          </button>

          {showReference && (
            <div
              className="surface-subtle"
              style={{
                marginTop: '0.6rem',
                fontFamily: 'var(--font-serif)',
                fontSize: '0.94rem',
                lineHeight: 1.7,
                whiteSpace: 'pre-line',
              }}
            >
              {evaluation.referenceRewrite}
            </div>
          )}

          <div
            className="notice-banner success"
            style={{ marginTop: '0.9rem', flexDirection: 'column', gap: '0.2rem' }}
          >
            <strong style={{ fontSize: '0.72rem', textTransform: 'uppercase' }}>
              Próximo Micro-alvo
            </strong>
            <span>{evaluation.deliberatePracticeTarget}</span>
          </div>
        </aside>
      )}
    </div>
  );
}
