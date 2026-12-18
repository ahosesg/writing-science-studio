import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Eraser,
  Loader2,
  RotateCcw,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { MACRO_TAGS, MESO_TAGS } from '../data/curatedPassages';
import {
  evaluateCuratedLocally,
  evaluateReadingWithGemini,
  generateReadingPassage,
} from '../services/gemini';
import type {
  AppSettings,
  MacroTag,
  MesoTag,
  MicroTag,
  PracticePassage,
  ReadingEvaluation,
  SessionRecord,
} from '../types/schimel';
import { buildReadingNotionMarkdown } from '../utils/notionExport';

interface ReadingLabProps {
  passage: PracticePassage;
  onReplacePassage: (next: PracticePassage) => void;
  onAdvanceNext: (completedPassageId?: string, forceAi?: boolean) => void;
  loadingNext: boolean;
  pasteModalOpen: boolean;
  onClosePasteModal: () => void;
  generateSignal: number;
  settings: AppSettings;
  onSaveSession: (record: SessionRecord) => void;
  onOpenSettings: () => void;
}

const BRUSHES: Array<{ id: MicroTag | 'eraser'; label: string; dot?: string }> = [
  { id: 'topico_frasal', label: 'Tópico Frasal', dot: '#d97706' },
  { id: 'desenvolvimento', label: 'Desenvolvimento', dot: '#2563eb' },
  { id: 'fechamento', label: 'Fechamento', dot: '#059669' },
  { id: 'alerta', label: 'Alerta', dot: '#ea580c' },
  { id: 'eraser', label: 'Limpar' },
];

const MICRO_LABELS: Record<MicroTag, string> = {
  topico_frasal: 'Tópico Frasal',
  desenvolvimento: 'Desenvolvimento',
  fechamento: 'Fechamento',
  alerta: 'Alerta',
};

function parseCustomPassage(raw: string, title: string, settings: AppSettings): PracticePassage {
  const blocks = raw
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  const paragraphs = blocks.map((block, pi) => {
    const rawSentences =
      block
        .replace(/\s+/g, ' ')
        .match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)
        ?.map((s) => s.trim())
        .filter(Boolean) || [block];

    return {
      id: `custom-p-${pi + 1}`,
      sentences: rawSentences.map((text, si) => ({
        id: `custom-p-${pi + 1}-s-${si + 1}`,
        text,
      })),
    };
  });

  return {
    id: `custom-${Date.now()}`,
    title: title.trim() || 'Texto Colado pelo Pesquisador',
    sourceLabel: 'Texto Próprio / PDF',
    domain: settings.domain,
    arcType: 'OCAR',
    paragraphs,
  };
}

export function ReadingLab({
  passage,
  onReplacePassage,
  onAdvanceNext,
  loadingNext,
  pasteModalOpen,
  onClosePasteModal,
  generateSignal,
  settings,
  onSaveSession,
  onOpenSettings,
}: ReadingLabProps) {
  const [brush, setBrush] = useState<MicroTag | 'eraser'>('topico_frasal');
  const [userMacro, setUserMacro] = useState<Record<string, MacroTag>>({});
  const [userMeso, setUserMeso] = useState<Record<string, MesoTag>>({});
  const [userMicro, setUserMicro] = useState<Record<string, MicroTag>>({});

  const [customTitle, setCustomTitle] = useState('');
  const [customText, setCustomText] = useState('');

  const [loadingGen, setLoadingGen] = useState(false);
  const [loadingEval, setLoadingEval] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<ReadingEvaluation | null>(null);
  const [copied, setCopied] = useState(false);

  // Reset annotations whenever active passage changes
  useEffect(() => {
    setUserMacro({});
    setUserMeso({});
    setUserMicro({});
    setEvaluation(null);
    setError(null);
  }, [passage.id]);

  // Trigger AI passage generation when rail button is clicked
  useEffect(() => {
    if (generateSignal > 0) {
      void handleGeneratePassage();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generateSignal]);

  function handleSentenceClick(sentenceId: string) {
    if (evaluation) return;
    setUserMicro((prev) => {
      const next = { ...prev };
      if (brush === 'eraser' || prev[sentenceId] === brush) {
        delete next[sentenceId];
      } else {
        next[sentenceId] = brush;
      }
      return next;
    });
  }

  function handleLoadCustom() {
    if (!customText.trim()) return;
    const parsed = parseCustomPassage(customText, customTitle, settings);
    onReplacePassage(parsed);
    setCustomTitle('');
    setCustomText('');
    onClosePasteModal();
  }

  async function handleGeneratePassage() {
    if (!settings.apiKey.trim()) {
      onOpenSettings();
      return;
    }
    setLoadingGen(true);
    setError(null);
    try {
      const next = await generateReadingPassage(settings, settings.domain, 'OCAR');
      onReplacePassage(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar texto de prática.');
    } finally {
      setLoadingGen(false);
    }
  }

  async function handleEvaluate() {
    setLoadingEval(true);
    setError(null);
    try {
      const hasGroundTruth = passage.paragraphs.some(
        (p) => p.expectedMacro || p.expectedMeso || p.sentences.some((s) => s.expectedMicro)
      );

      let result: ReadingEvaluation;
      if (settings.apiKey.trim()) {
        result = await evaluateReadingWithGemini(settings, passage, userMacro, userMeso, userMicro);
      } else if (hasGroundTruth) {
        result = evaluateCuratedLocally(passage, userMacro, userMeso, userMicro);
      } else {
        onOpenSettings();
        setLoadingEval(false);
        return;
      }

      setEvaluation(result);
      onSaveSession({
        id: `read-${Date.now()}`,
        createdAt: new Date().toISOString(),
        kind: 'reading',
        title: passage.title,
        domain: passage.domain,
        modeOrLayer: `Leitura · Arco ${passage.arcType}`,
        overallScore: result.overallScore,
        macroScore: result.macroScore,
        mesoScore: result.mesoScore,
        microScore: result.microScore,
        deliberateTarget: result.deliberatePracticeTip,
        markdownExport: buildReadingNotionMarkdown(passage, result),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao avaliar leitura.');
    } finally {
      setLoadingEval(false);
    }
  }

  async function handleCopyNotion() {
    if (!evaluation) return;
    await navigator.clipboard.writeText(buildReadingNotionMarkdown(passage, evaluation));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // Compute inline hit/miss counters when ground truth exists
  const hitStats = (() => {
    let macroOk = 0,
      macroTot = 0,
      mesoOk = 0,
      mesoTot = 0,
      microOk = 0,
      microTot = 0;

    passage.paragraphs.forEach((p) => {
      if (p.expectedMacro) {
        macroTot++;
        if (userMacro[p.id] === p.expectedMacro) macroOk++;
      }
      if (p.expectedMeso) {
        mesoTot++;
        if (userMeso[p.id] === p.expectedMeso) mesoOk++;
      }
      p.sentences.forEach((s) => {
        if (s.expectedMicro) {
          microTot++;
          if (userMicro[s.id] === s.expectedMicro) microOk++;
        }
      });
    });

    return { macroOk, macroTot, mesoOk, mesoTot, microOk, microTot };
  })();

  const hasGroundTruth = hitStats.macroTot + hitStats.mesoTot + hitStats.microTot > 0;
  const containerClass = evaluation ? 'stage-inner wide stage-with-drawer' : 'stage-inner';

  return (
    <div className={containerClass}>
      <div>
        <div className="doc-top-bar">
          <div>
            <div className="eyebrow">
              {passage.arcType} · {passage.sourceLabel}
            </div>
            <h1 className="doc-title">{passage.title}</h1>
          </div>

          <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexShrink: 0 }}>
            {evaluation ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onAdvanceNext(passage.id, false)}
                disabled={loadingNext}
              >
                {loadingNext ? <Loader2 size={14} /> : <ArrowRight size={14} />}
                {loadingNext ? 'Gerando próximo…' : 'Próximo Texto'}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setUserMacro({});
                    setUserMeso({});
                    setUserMicro({});
                    setEvaluation(null);
                  }}
                  title="Limpar marcações"
                >
                  <RotateCcw size={14} />
                  Limpar
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleEvaluate}
                  disabled={loadingEval || loadingGen}
                >
                  {loadingEval || loadingGen ? <Loader2 size={14} /> : <Sparkles size={14} />}
                  {loadingGen
                    ? 'Gerando texto…'
                    : settings.apiKey.trim()
                    ? 'Avaliar com Gemini'
                    : 'Corrigir Gabarito'}
                </button>
              </>
            )}
          </div>
        </div>

        {error && (
          <div className="notice-banner error" style={{ marginBottom: '1rem' }}>
            <span>{error}</span>
          </div>
        )}

        {/* Focused Reading Paper */}
        <div className="paper-sheet">
          {evaluation && hasGroundTruth ? (
            <div className="review-summary-bar">
              <div className="review-stats">
                <span className="stat-chip">
                  <CheckCircle2 size={15} style={{ color: '#16a34a' }} />
                  Macro: {hitStats.macroOk}/{hitStats.macroTot}
                </span>
                <span className="stat-chip">
                  <CheckCircle2 size={15} style={{ color: '#16a34a' }} />
                  Meso: {hitStats.mesoOk}/{hitStats.mesoTot}
                </span>
                <span className="stat-chip">
                  <CheckCircle2 size={15} style={{ color: '#16a34a' }} />
                  Micro: {hitStats.microOk}/{hitStats.microTot}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ padding: '0.25rem 0.55rem', fontSize: '0.76rem' }}
                onClick={() => setEvaluation(null)}
              >
                <RotateCcw size={13} />
                Refazer este texto
              </button>
            </div>
          ) : (
            <div className="paper-toolbar">
              <div className="brush-group" role="toolbar" aria-label="Marcador de frases">
                {BRUSHES.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    className={`brush-pill ${brush === b.id ? `active-${b.id}` : ''}`}
                    onClick={() => setBrush(b.id)}
                  >
                    {b.id === 'eraser' ? (
                      <Eraser size={12} />
                    ) : (
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: '50%',
                          background: b.dot,
                          display: 'inline-block',
                        }}
                      />
                    )}
                    {b.label}
                  </button>
                ))}
              </div>
              <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                Clique nas frases para grifar · rotule Macro e Meso em cada §
              </span>
            </div>
          )}

          {passage.paragraphs.map((p, idx) => {
            const macroVal = userMacro[p.id] || '';
            const mesoVal = userMeso[p.id] || '';
            const macroHit = Boolean(p.expectedMacro && macroVal === p.expectedMacro);
            const mesoHit = Boolean(p.expectedMeso && mesoVal === p.expectedMeso);

            return (
              <div key={p.id} className="paper-paragraph">
                <div className="para-controls">
                  <span className="para-num">§{idx + 1}</span>

                  {evaluation && p.expectedMacro ? (
                    <span className={`pill-result ${macroHit ? 'ok' : 'miss'}`}>
                      {macroHit ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                      {macroHit
                        ? `Macro: ${p.expectedMacro}`
                        : `Macro: ${macroVal || 'não marcado'} → ${p.expectedMacro}`}
                    </span>
                  ) : (
                    <select
                      aria-label={`Macroestrutura do parágrafo ${idx + 1}`}
                      className={`pill-select ${macroVal ? 'filled-macro' : ''}`}
                      value={macroVal}
                      onChange={(e) =>
                        setUserMacro((prev) => ({
                          ...prev,
                          [p.id]: e.target.value as MacroTag,
                        }))
                      }
                    >
                      <option value="">+ Macro (Arco)</option>
                      {MACRO_TAGS.filter(Boolean).map((tag) => (
                        <option key={tag} value={tag}>
                          {tag}
                        </option>
                      ))}
                    </select>
                  )}

                  {evaluation && p.expectedMeso ? (
                    <span className={`pill-result ${mesoHit ? 'ok' : 'miss'}`}>
                      {mesoHit ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                      {mesoHit
                        ? `Meso: ${p.expectedMeso}`
                        : `Meso: ${mesoVal || 'não marcado'} → ${p.expectedMeso}`}
                    </span>
                  ) : (
                    <select
                      aria-label={`Mesoestrutura do parágrafo ${idx + 1}`}
                      className={`pill-select ${mesoVal ? 'filled-meso' : ''}`}
                      value={mesoVal}
                      onChange={(e) =>
                        setUserMeso((prev) => ({
                          ...prev,
                          [p.id]: e.target.value as MesoTag,
                        }))
                      }
                    >
                      <option value="">+ Meso (Função)</option>
                      {MESO_TAGS.filter(Boolean).map((tag) => (
                        <option key={tag} value={tag}>
                          {tag}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="reading-prose">
                  {p.sentences.map((s) => {
                    const marked = userMicro[s.id];
                    const showSentenceDiff = Boolean(evaluation && s.expectedMicro);
                    const sentenceOk = showSentenceDiff && marked === s.expectedMicro;

                    return (
                      <span key={s.id} className="sentence-review-item">
                        <span
                          className={`sentence-span ${marked ? `hl-${marked}` : ''}`}
                          onClick={() => handleSentenceClick(s.id)}
                          title={
                            showSentenceDiff && s.expectedMicro
                              ? sentenceOk
                                ? `Acerto: ${MICRO_LABELS[s.expectedMicro]}`
                                : `Esperado: ${MICRO_LABELS[s.expectedMicro]}${
                                    s.note ? ` · ${s.note}` : ''
                                  }`
                              : marked
                              ? `Marcado: ${MICRO_LABELS[marked]}`
                              : 'Clique para marcar'
                          }
                        >
                          {s.text}
                        </span>
                        {showSentenceDiff && s.expectedMicro && (
                          <span className={`sentence-miss-tag ${sentenceOk ? 'ok' : 'miss'}`}>
                            {sentenceOk ? (
                              <>
                                <Check size={10} />
                                {MICRO_LABELS[s.expectedMicro]}
                              </>
                            ) : (
                              <>
                                <X size={10} />
                                {MICRO_LABELS[s.expectedMicro]}
                              </>
                            )}
                          </span>
                        )}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {evaluation && (
            <div className="next-passage-bar">
              <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                Revisou seus acertos e erros? Avance para o próximo texto de prática.
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {settings.apiKey.trim() && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => onAdvanceNext(passage.id, true)}
                    disabled={loadingNext}
                  >
                    <Sparkles size={14} />
                    Gerar Novo com IA
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onAdvanceNext(passage.id, false)}
                  disabled={loadingNext}
                >
                  {loadingNext ? <Loader2 size={14} /> : <ArrowRight size={14} />}
                  {loadingNext ? 'Gerando…' : 'Próximo Texto'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* On-demand Evaluation Drawer (only appears AFTER evaluating) */}
      {evaluation && (
        <aside className="eval-drawer">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.85rem',
            }}
          >
            <div>
              <div className="eyebrow">AVALIAÇÃO SCHIMEL</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 700, lineHeight: 1.15 }}>
                {evaluation.overallScore.toFixed(1)}
                <span style={{ fontSize: '0.85rem', color: 'var(--ink-muted)' }}> / 10</span>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setEvaluation(null)}
              aria-label="Fechar avaliação"
            >
              <X size={16} />
            </button>
          </div>

          <p style={{ margin: '0 0 1rem', fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
            {evaluation.summary}
          </p>

          {[
            ['Macroestrutura', evaluation.macroScore, false],
            ['Mesoestrutura', evaluation.mesoScore, false],
            ['Microestrutura', evaluation.microScore, true],
          ].map(([label, score, warm]) => (
            <div key={String(label)} className="score-row">
              <div className="score-header">
                <span>{label}</span>
                <strong>{Number(score).toFixed(1)}</strong>
              </div>
              <div className="score-track">
                <div
                  className={`score-fill ${warm ? 'warm' : ''}`}
                  style={{ width: `${Math.min(100, Number(score) * 10)}%` }}
                />
              </div>
            </div>
          ))}

          <div className="surface-subtle" style={{ marginTop: '1rem' }}>
            <div className="eyebrow warm">PRÓXIMO MICRO-ALVO</div>
            <p style={{ margin: '0.3rem 0 0', fontSize: '0.82rem', color: 'var(--ink-primary)' }}>
              {evaluation.deliberatePracticeTip}
            </p>
          </div>

          <div style={{ marginTop: '1rem' }}>
            <div className="eyebrow" style={{ marginBottom: '0.45rem' }}>
              COMENTÁRIO POR PARÁGRAFO
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {evaluation.paragraphFeedback.map((fb) => (
                <div
                  key={fb.paragraphIndex}
                  style={{
                    fontSize: '0.78rem',
                    paddingBottom: '0.55rem',
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: '0.15rem' }}>
                    §{fb.paragraphIndex + 1} · {fb.expectedMacro} · {fb.expectedMeso}
                  </div>
                  <div style={{ color: 'var(--ink-secondary)' }}>{fb.comment}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '1rem' }}>
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={() => onAdvanceNext(passage.id, false)}
              disabled={loadingNext}
            >
              <ArrowRight size={14} />
              Próximo Texto
            </button>
            <button
              type="button"
              className="btn btn-outline"
              style={{ width: '100%' }}
              onClick={handleCopyNotion}
            >
              {copied ? <Check size={14} /> : <ClipboardCopy size={14} />}
              {copied ? 'Copiado para o Notion!' : 'Copiar para o Notion'}
            </button>
          </div>
        </aside>
      )}

      {/* Clean Modal for Pasting Own PDF Text */}
      {pasteModalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Colar texto">
          <div className="modal-card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '0.85rem',
              }}
            >
              <div>
                <div className="eyebrow">TEXTO PRÓPRIO OU PDF</div>
                <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Colar Trecho para Análise</h2>
              </div>
              <button type="button" className="btn btn-ghost" onClick={onClosePasteModal}>
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label className="field-label" htmlFor="custom-title">
                  Título / Fonte
                </label>
                <input
                  id="custom-title"
                  className="input"
                  placeholder="Ex.: Apostila PCF — Seção 2.1"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="custom-text">
                  Texto (separe parágrafos com uma linha em branco)
                </label>
                <textarea
                  id="custom-text"
                  className="textarea"
                  style={{ minHeight: 160 }}
                  placeholder="Cole 2 a 4 parágrafos do seu artigo ou apostila..."
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button type="button" className="btn btn-ghost" onClick={onClosePasteModal}>
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleLoadCustom}
                  disabled={!customText.trim()}
                >
                  Carregar Texto
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
