import { useEffect, useState } from 'react';
import {
  Check,
  ClipboardCopy,
  Eraser,
  Loader2,
  RotateCcw,
  Sparkles,
  X,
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
  settings: AppSettings;
  pasteTrigger: number;
  genTrigger: number;
  onAddPassage: (p: PracticePassage) => void;
  onSaveSession: (record: SessionRecord) => void;
  onOpenSettings: () => void;
}

type BrushType = MicroTag | 'eraser';

const BRUSHES: Array<{ id: BrushType; label: string; dot: string }> = [
  { id: 'topico_frasal', label: 'Tópico Frasal', dot: '#d97706' },
  { id: 'desenvolvimento', label: 'Desenvolvimento', dot: '#2563eb' },
  { id: 'fechamento', label: 'Fechamento', dot: '#059669' },
  { id: 'alerta', label: 'Alerta', dot: '#ea580c' },
  { id: 'eraser', label: 'Limpar', dot: '#4e5954' },
];

function parseCustomText(raw: string, title: string, settings: AppSettings): PracticePassage {
  const blocks = raw
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  return {
    id: `custom-${Date.now()}`,
    title: title.trim() || 'Trecho Próprio (Artigo / PDF)',
    sourceLabel: 'Texto colado',
    domain: settings.domain,
    arcType: 'OCAR',
    paragraphs: blocks.map((block, pi) => {
      const sentenceMatches = block.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) || [block];
      return {
        id: `cp-${pi + 1}`,
        sentences: sentenceMatches.map((s, si) => ({
          id: `cp-${pi + 1}-s${si + 1}`,
          text: s.trim(),
        })),
      };
    }),
  };
}

export function ReadingLab({
  passage,
  settings,
  pasteTrigger,
  genTrigger,
  onAddPassage,
  onSaveSession,
  onOpenSettings,
}: ReadingLabProps) {
  const [brush, setBrush] = useState<BrushType>('topico_frasal');
  const [userMacro, setUserMacro] = useState<Record<string, MacroTag>>({});
  const [userMeso, setUserMeso] = useState<Record<string, MesoTag>>({});
  const [userMicro, setUserMicro] = useState<Record<string, MicroTag>>({});

  const [showPasteModal, setShowPasteModal] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customText, setCustomText] = useState('');

  const [loadingGen, setLoadingGen] = useState(false);
  const [loadingEval, setLoadingEval] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<ReadingEvaluation | null>(null);
  const [copied, setCopied] = useState(false);

  // Reset annotations when passage changes
  useEffect(() => {
    setUserMacro({});
    setUserMeso({});
    setUserMicro({});
    setEvaluation(null);
    setError(null);
  }, [passage.id]);

  // Open paste modal from left rail
  useEffect(() => {
    if (pasteTrigger > 0) setShowPasteModal(true);
  }, [pasteTrigger]);

  // Trigger AI generation from left rail
  useEffect(() => {
    if (genTrigger > 0) {
      void handleGenerate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [genTrigger]);

  function handleSentenceClick(sentenceId: string) {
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

  async function handleGenerate() {
    if (!settings.apiKey.trim()) {
      onOpenSettings();
      return;
    }
    setLoadingGen(true);
    setError(null);
    try {
      const next = await generateReadingPassage(settings, settings.domain, 'OCAR');
      onAddPassage(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar texto.');
    } finally {
      setLoadingGen(false);
    }
  }

  function handleLoadCustom(e: React.FormEvent) {
    e.preventDefault();
    if (!customText.trim()) return;
    onAddPassage(parseCustomText(customText, customTitle, settings));
    setCustomTitle('');
    setCustomText('');
    setShowPasteModal(false);
  }

  async function handleEvaluate() {
    setLoadingEval(true);
    setError(null);
    try {
      let result: ReadingEvaluation;
      if (settings.apiKey.trim()) {
        result = await evaluateReadingWithGemini(
          settings,
          passage,
          userMacro,
          userMeso,
          userMicro
        );
      } else if (passage.paragraphs.some((p) => p.expectedMacro || p.expectedMeso)) {
        result = evaluateCuratedLocally(passage, userMacro, userMeso, userMicro);
      } else {
        throw new Error(
          'Conecte sua chave da Gemini API no rodapé esquerdo para avaliar textos colados por você.'
        );
      }

      setEvaluation(result);
      onSaveSession({
        id: `read-${Date.now()}`,
        createdAt: new Date().toISOString(),
        kind: 'reading',
        title: passage.title,
        domain: passage.domain,
        modeOrLayer: `Leitura (${passage.arcType})`,
        overallScore: result.overallScore,
        macroScore: result.macroScore,
        mesoScore: result.mesoScore,
        microScore: result.microScore,
        deliberateTarget: result.deliberatePracticeTip,
        markdownExport: buildReadingNotionMarkdown(passage, result),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao avaliar.');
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

          <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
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
          </div>
        </div>

        {error && (
          <div className="notice-banner error" style={{ marginBottom: '1rem' }}>
            <span>{error}</span>
          </div>
        )}

        {/* Focused Reading Paper */}
        <div className="paper-sheet">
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
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: b.dot,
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

          {passage.paragraphs.map((para, idx) => (
            <div key={para.id} className="paper-paragraph">
              <div className="para-controls">
                <span className="para-num">§{idx + 1}</span>
                <select
                  className={`pill-select ${userMacro[para.id] ? 'filled-macro' : ''}`}
                  value={userMacro[para.id] || ''}
                  onChange={(e) =>
                    setUserMacro((prev) => ({
                      ...prev,
                      [para.id]: e.target.value as MacroTag,
                    }))
                  }
                  aria-label={`Macro parágrafo ${idx + 1}`}
                >
                  <option value="">+ Macro (Arco)</option>
                  {MACRO_TAGS.filter(Boolean).map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>

                <select
                  className={`pill-select ${userMeso[para.id] ? 'filled-meso' : ''}`}
                  value={userMeso[para.id] || ''}
                  onChange={(e) =>
                    setUserMeso((prev) => ({
                      ...prev,
                      [para.id]: e.target.value as MesoTag,
                    }))
                  }
                  aria-label={`Meso parágrafo ${idx + 1}`}
                >
                  <option value="">+ Meso (Função)</option>
                  {MESO_TAGS.filter(Boolean).map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="reading-prose">
                {para.sentences.map((s) => {
                  const tag = userMicro[s.id];
                  return (
                    <span
                      key={s.id}
                      className={`sentence-span ${tag ? `hl-${tag}` : ''}`}
                      onClick={() => handleSentenceClick(s.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSentenceClick(s.id);
                        }
                      }}
                    >
                      {s.text}
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Slide-in Evaluation Drawer (only visible after evaluating) */}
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
              <div className="eyebrow">DIAGNÓSTICO SCHIMEL</div>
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
                aria-label="Fechar diagnóstico"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {[
            ['Macro (OCAR / LD)', evaluation.macroScore, false],
            ['Meso (Fluxo)', evaluation.mesoScore, false],
            ['Micro (Frases)', evaluation.microScore, true],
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

          <p style={{ fontSize: '0.83rem', color: 'var(--ink-secondary)', margin: '0.85rem 0' }}>
            {evaluation.summary}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            {evaluation.paragraphFeedback.map((pf) => (
              <div key={pf.paragraphIndex} className="surface-subtle" style={{ padding: '0.65rem 0.8rem' }}>
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
                  <strong style={{ fontSize: '0.76rem' }}>§{pf.paragraphIndex + 1}</strong>
                  <span className="tag tag-green">{pf.expectedMacro}</span>
                  <span className="tag tag-warm">{pf.expectedMeso}</span>
                </div>
                <p style={{ margin: 0, fontSize: '0.79rem', color: 'var(--ink-secondary)' }}>
                  {pf.comment}
                </p>
              </div>
            ))}
          </div>

          <div
            className="notice-banner success"
            style={{ marginTop: '0.9rem', flexDirection: 'column', gap: '0.2rem' }}
          >
            <strong style={{ fontSize: '0.72rem', textTransform: 'uppercase' }}>
              Próximo Micro-alvo
            </strong>
            <span>{evaluation.deliberatePracticeTip}</span>
          </div>
        </aside>
      )}

      {/* Modal for Pasting Own Text / PDF */}
      {showPasteModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
              <div>
                <div className="eyebrow warm">TEXTO PRÓPRIO</div>
                <h2 style={{ margin: '0.15rem 0 0', fontSize: '1.15rem' }}>
                  Colar Trecho de Artigo ou PDF
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setShowPasteModal(false)}
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleLoadCustom} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <input
                type="text"
                className="input"
                placeholder="Título ou fonte (ex.: Apostila PCF p. 15)"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
              />
              <textarea
                className="textarea"
                style={{ minHeight: 180 }}
                placeholder="Cole 2 a 5 parágrafos separados por linha em branco..."
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowPasteModal(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Carregar Texto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
