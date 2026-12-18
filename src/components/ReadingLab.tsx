import { useState } from 'react';
import {
  Check,
  ClipboardCopy,
  Eraser,
  FilePlus2,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  CURATED_PASSAGES,
  MACRO_TAGS,
  MESO_TAGS,
} from '../data/curatedPassages';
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
  settings: AppSettings;
  onSaveSession: (record: SessionRecord) => void;
  onOpenSettings: () => void;
}

type BrushType = MicroTag | 'eraser';

const BRUSHES: Array<{ id: BrushType; label: string; dot: string }> = [
  { id: 'topico_frasal', label: 'Tópico Frasal', dot: '#d97706' },
  { id: 'desenvolvimento', label: 'Desenvolvimento', dot: '#2563eb' },
  { id: 'fechamento', label: 'Fechamento', dot: '#059669' },
  { id: 'alerta', label: 'Alerta / Gordura', dot: '#ea580c' },
  { id: 'eraser', label: 'Limpar', dot: '#4a5550' },
];

function parseCustomTextToPassage(rawText: string, title: string, settings: AppSettings): PracticePassage {
  const blocks = rawText
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  return {
    id: `custom-${Date.now()}`,
    title: title.trim() || 'Trecho Próprio (Artigo / PDF)',
    sourceLabel: 'Texto colado pelo pesquisador',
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

export function ReadingLab({ settings, onSaveSession, onOpenSettings }: ReadingLabProps) {
  const [passage, setPassage] = useState<PracticePassage>(CURATED_PASSAGES[0]);
  const [brush, setBrush] = useState<BrushType>('topico_frasal');
  const [userMacro, setUserMacro] = useState<Record<string, MacroTag>>({});
  const [userMeso, setUserMeso] = useState<Record<string, MesoTag>>({});
  const [userMicro, setUserMicro] = useState<Record<string, MicroTag>>({});

  const [showPasteBox, setShowPasteBox] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customText, setCustomText] = useState('');
  const [arcChoice, setArcChoice] = useState<'OCAR' | 'LD/LDR' | 'Funil'>('OCAR');

  const [loadingGen, setLoadingGen] = useState(false);
  const [loadingEval, setLoadingEval] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<ReadingEvaluation | null>(null);
  const [copied, setCopied] = useState(false);

  function resetAnnotations(nextPassage?: PracticePassage) {
    if (nextPassage) setPassage(nextPassage);
    setUserMacro({});
    setUserMeso({});
    setUserMicro({});
    setEvaluation(null);
    setError(null);
  }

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

  async function handleGeneratePassage() {
    if (!settings.apiKey.trim()) {
      onOpenSettings();
      return;
    }
    setLoadingGen(true);
    setError(null);
    try {
      const next = await generateReadingPassage(settings, settings.domain, arcChoice);
      resetAnnotations(next);
      setShowPasteBox(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar texto de exercício.');
    } finally {
      setLoadingGen(false);
    }
  }

  function handleLoadCustom() {
    if (!customText.trim()) return;
    const parsed = parseCustomTextToPassage(customText, customTitle, settings);
    resetAnnotations(parsed);
    setShowPasteBox(false);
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
          'Para avaliar textos próprios colados por você, conecte sua chave da Gemini API no botão do topo.'
        );
      }

      setEvaluation(result);
      const md = buildReadingNotionMarkdown(passage, result);
      onSaveSession({
        id: `read-${Date.now()}`,
        createdAt: new Date().toISOString(),
        kind: 'reading',
        title: passage.title,
        domain: passage.domain,
        modeOrLayer: `Engenharia Reversa (${passage.arcType})`,
        overallScore: result.overallScore,
        macroScore: result.macroScore,
        mesoScore: result.mesoScore,
        microScore: result.microScore,
        deliberateTarget: result.deliberatePracticeTip,
        markdownExport: md,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao avaliar classificações.');
    } finally {
      setLoadingEval(false);
    }
  }

  async function handleCopyNotion() {
    if (!evaluation) return;
    await navigator.clipboard.writeText(buildReadingNotionMarkdown(passage, evaluation));
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="eyebrow">MÓDULO A · ENGENHARIA REVERSA TEXTUAL</div>
          <h1 className="page-title">Laboratório de Leitura &amp; Classificação</h1>
          <p className="page-desc">
            Classifique <strong>Macro</strong> (OCAR / LD), <strong>Meso</strong> (função de cada
            parágrafo) e clique nas frases para marcar a <strong>Microestrutura</strong> com as
            mesmas cores do seu fluxo em PDFs.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            className="select"
            style={{ width: 'auto' }}
            value={arcChoice}
            onChange={(e) => setArcChoice(e.target.value as 'OCAR' | 'LD/LDR' | 'Funil')}
            aria-label="Tipo de arco para geração"
          >
            <option value="OCAR">Arco OCAR</option>
            <option value="Funil">Introdução em Funil</option>
            <option value="LD/LDR">Pirâmide Invertida (LD)</option>
          </select>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleGeneratePassage}
            disabled={loadingGen}
          >
            {loadingGen ? <Loader2 size={15} /> : <Sparkles size={15} />}
            Gerar Texto na Minha Área
          </button>

          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setShowPasteBox((v) => !v)}
          >
            <FilePlus2 size={15} />
            Colar Meu Texto / PDF
          </button>
        </div>
      </div>

      {/* Curated Passages Switcher */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        {CURATED_PASSAGES.map((cp) => (
          <button
            key={cp.id}
            type="button"
            className={`btn ${passage.id === cp.id ? 'btn-primary' : 'btn-outline'}`}
            style={{ fontSize: '0.78rem', padding: '0.4rem 0.75rem' }}
            onClick={() => resetAnnotations(cp)}
          >
            {cp.arcType} · {cp.title.slice(0, 38)}
            {cp.title.length > 38 ? '…' : ''}
          </button>
        ))}
      </div>

      {showPasteBox && (
        <div className="surface" style={{ marginBottom: '1.25rem' }}>
          <div className="eyebrow warm">TEXTO PRÓPRIO (ARTIGO, APOSTILA OU RASCUNHO)</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.5rem' }}>
            <input
              type="text"
              className="input"
              placeholder="Título ou fonte (ex.: Apostila PCF p. 15 — Seção 1.2)"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
            />
            <textarea
              className="textarea"
              placeholder="Cole aqui 2 a 5 parágrafos separados por uma linha em branco..."
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
            />
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setShowPasteBox(false)}
              >
                Cancelar
              </button>
              <button type="button" className="btn btn-primary" onClick={handleLoadCustom}>
                Carregar no Laboratório
              </button>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="notice-banner error" style={{ marginBottom: '1rem' }}>
          <span>{error}</span>
        </div>
      )}

      <div className="split-workspace">
        {/* Left: Interactive Reading Sheet */}
        <div>
          <div className="brush-bar" role="toolbar" aria-label="Pincel de microestrutura">
            <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--ink-muted)' }}>
              MICROESTRUTURA (clique na frase):
            </span>
            {BRUSHES.map((b) => (
              <button
                key={b.id}
                type="button"
                className={`brush-btn ${brush === b.id ? `active-${b.id}` : ''}`}
                onClick={() => setBrush(b.id)}
              >
                {b.id === 'eraser' ? (
                  <Eraser size={12} />
                ) : (
                  <span
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: '50%',
                      background: b.dot,
                    }}
                  />
                )}
                {b.label}
              </button>
            ))}
          </div>

          <div style={{ marginBottom: '0.9rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
              <span className="tag tag-green">{passage.arcType}</span>
              <span className="tag">{passage.domain}</span>
              <span className="tag">{passage.sourceLabel}</span>
            </div>
            <h2 style={{ margin: '0.2rem 0 0', fontSize: '1.25rem' }}>{passage.title}</h2>
          </div>

          {passage.paragraphs.map((para, idx) => (
            <article key={para.id} className="para-card">
              <div className="para-meta-bar">
                <span className="para-index">PARÁGRAFO §{idx + 1}</span>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <select
                    className="select"
                    style={{ width: 'auto', padding: '0.3rem 0.55rem', fontSize: '0.78rem' }}
                    value={userMacro[para.id] || ''}
                    onChange={(e) =>
                      setUserMacro((prev) => ({
                        ...prev,
                        [para.id]: e.target.value as MacroTag,
                      }))
                    }
                    aria-label={`Macroestrutura parágrafo ${idx + 1}`}
                  >
                    <option value="">Macro (OCAR / LD)…</option>
                    {MACRO_TAGS.filter(Boolean).map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>

                  <select
                    className="select"
                    style={{ width: 'auto', padding: '0.3rem 0.55rem', fontSize: '0.78rem' }}
                    value={userMeso[para.id] || ''}
                    onChange={(e) =>
                      setUserMeso((prev) => ({
                        ...prev,
                        [para.id]: e.target.value as MesoTag,
                      }))
                    }
                    aria-label={`Mesoestrutura parágrafo ${idx + 1}`}
                  >
                    <option value="">Meso (Função do §)…</option>
                    {MESO_TAGS.filter(Boolean).map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="reading-sheet">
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
            </article>
          ))}

          <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-ghost" onClick={() => resetAnnotations()}>
              <RotateCcw size={15} />
              Limpar Marcações
            </button>

            <button
              type="button"
              className="btn btn-primary"
              onClick={handleEvaluate}
              disabled={loadingEval}
            >
              {loadingEval ? <Loader2 size={15} /> : <Sparkles size={15} />}
              {settings.apiKey.trim()
                ? 'Avaliar com Gemini (Schimel)'
                : 'Corrigir pelo Gabarito Offline'}
            </button>
          </div>
        </div>

        {/* Right: Evaluation & Coaching Panel */}
        <aside className="surface" style={{ position: 'sticky', top: '4.75rem' }}>
          {!evaluation ? (
            <div>
              <div className="eyebrow">COMO PRATICAR</div>
              <h3 style={{ margin: '0.2rem 0 0.75rem', fontSize: '1.05rem' }}>
                Protocolo de 3 Camadas
              </h3>
              <ol
                style={{
                  margin: 0,
                  paddingLeft: '1.2rem',
                  color: 'var(--ink-secondary)',
                  fontSize: '0.88rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.6rem',
                }}
              >
                <li>
                  <strong>Macro (Arco):</strong> identifique onde está Opening, Funil, Challenge,
                  Action e Resolution (ou Lead no modelo LD).
                </li>
                <li>
                  <strong>Meso (Função do §):</strong> rotule o que cada parágrafo <em>faz</em> e
                  observe se o início retoma algo do parágrafo anterior (<em>Old-to-New</em>).
                </li>
                <li>
                  <strong>Micro (Frases):</strong> selecione o pincel acima e clique nas frases. Nem
                  todo parágrafo tem fechamento explícito — observe quando o autor omite ou inverte!
                </li>
              </ol>

              {!settings.apiKey.trim() && (
                <div className="notice-banner" style={{ marginTop: '1.1rem' }}>
                  <span>
                    Modo offline ativo para textos curados. Conecte sua chave do{' '}
                    <strong>Google AI Studio</strong> para gerar textos inéditos e receber tutoria
                    personalizada em qualquer PDF colado.
                  </span>
                </div>
              )}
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
                  <div className="eyebrow">DIAGNÓSTICO SCHIMEL</div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem' }}>
                    Nota {evaluation.overallScore.toFixed(1)} / 10
                  </h3>
                </div>
                <button type="button" className="btn btn-outline" onClick={handleCopyNotion}>
                  {copied ? <Check size={14} /> : <ClipboardCopy size={14} />}
                  {copied ? 'Copiado!' : 'Notion MD'}
                </button>
              </div>

              <div className="score-row">
                <div className="score-header">
                  <span>Macroestrutura (OCAR / LD)</span>
                  <strong>{evaluation.macroScore}/10</strong>
                </div>
                <div className="score-track">
                  <div className="score-fill" style={{ width: `${evaluation.macroScore * 10}%` }} />
                </div>
              </div>
              <div className="score-row">
                <div className="score-header">
                  <span>Mesoestrutura (Fluxo)</span>
                  <strong>{evaluation.mesoScore}/10</strong>
                </div>
                <div className="score-track">
                  <div className="score-fill" style={{ width: `${evaluation.mesoScore * 10}%` }} />
                </div>
              </div>
              <div className="score-row">
                <div className="score-header">
                  <span>Microestrutura (Frases)</span>
                  <strong>{evaluation.microScore}/10</strong>
                </div>
                <div className="score-track">
                  <div
                    className="score-fill warm"
                    style={{ width: `${evaluation.microScore * 10}%` }}
                  />
                </div>
              </div>

              <p style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)', margin: '0.9rem 0' }}>
                {evaluation.summary}
              </p>

              <div style={{ borderTop: '1px solid var(--border-hairline)', paddingTop: '0.85rem' }}>
                <div className="eyebrow">PARÁGRAFO POR PARÁGRAFO</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '0.5rem' }}>
                  {evaluation.paragraphFeedback.map((pf) => (
                    <div key={pf.paragraphIndex} className="surface-subtle" style={{ padding: '0.7rem 0.85rem' }}>
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
                        <strong style={{ fontSize: '0.8rem' }}>§{pf.paragraphIndex + 1}</strong>
                        <span className="tag tag-green">{pf.expectedMacro}</span>
                        <span className="tag tag-warm">{pf.expectedMeso}</span>
                      </div>
                      <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                        {pf.comment}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {evaluation.microHighlights.length > 0 && (
                <div style={{ marginTop: '0.95rem' }}>
                  <div className="eyebrow warm">PONTOS DE MICROESTRUTURA</div>
                  <ul
                    style={{
                      margin: '0.4rem 0 0',
                      paddingLeft: '1.1rem',
                      fontSize: '0.82rem',
                      color: 'var(--ink-secondary)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.35rem',
                    }}
                  >
                    {evaluation.microHighlights.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div
                className="notice-banner success"
                style={{ marginTop: '1rem', flexDirection: 'column', gap: '0.25rem' }}
              >
                <strong style={{ fontSize: '0.78rem', textTransform: 'uppercase' }}>
                  Micro-alvo da Próxima Sessão
                </strong>
                <span>{evaluation.deliberatePracticeTip}</span>
              </div>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
