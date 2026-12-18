import { useState } from 'react';
import { CheckCircle2, ExternalLink, Loader2, Trash2, X } from 'lucide-react';
import { RESEARCH_DOMAINS } from '../data/curatedPassages';
import { testGeminiConnection } from '../services/gemini';
import type { AppSettings, GeminiModel, ResearchDomain, StudyLanguage } from '../types/schimel';

interface SettingsModalProps {
  settings: AppSettings;
  onSave: (next: AppSettings) => void;
  onClose: () => void;
}

export function SettingsModal({ settings, onSave, onClose }: SettingsModalProps) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  async function handleTest() {
    setTesting(true);
    setTestResult(null);
    try {
      const msg = await testGeminiConnection(draft);
      setTestResult({ ok: true, msg });
    } catch (err) {
      setTestResult({
        ok: false,
        msg: err instanceof Error ? err.message : 'Erro desconhecido ao testar conexão.',
      });
    } finally {
      setTesting(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSave(draft);
    onClose();
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Configurações">
      <div className="modal-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: '1rem',
          }}
        >
          <div>
            <div className="eyebrow">GOOGLE AI STUDIO &amp; PERFIL</div>
            <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Configurações do Estúdio</h2>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label className="field-label" htmlFor="gemini-key">
              Chave API do Google AI Studio (Gemini)
            </label>
            <input
              id="gemini-key"
              type="password"
              className="input"
              placeholder="AIza..."
              value={draft.apiKey}
              onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
            />
            <p className="field-hint">
              Salva apenas no seu navegador (<code>localStorage</code>). Crie grátis em{' '}
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                style={{ color: 'var(--accent-primary)', fontWeight: 600 }}
              >
                aistudio.google.com/apikey <ExternalLink size={11} style={{ display: 'inline' }} />
              </a>
            </p>
          </div>

          <div className="grid-2">
            <div>
              <label className="field-label" htmlFor="gemini-model">
                Modelo Gemini
              </label>
              <select
                id="gemini-model"
                className="select"
                value={draft.model}
                onChange={(e) => setDraft({ ...draft, model: e.target.value as GeminiModel })}
              >
                <option value="gemini-2.5-flash">gemini-2.5-flash (rápido)</option>
                <option value="gemini-2.5-pro">gemini-2.5-pro (profundo)</option>
                <option value="gemini-2.0-flash">gemini-2.0-flash</option>
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="study-lang">
                Idioma de Prática
              </label>
              <select
                id="study-lang"
                className="select"
                value={draft.language}
                onChange={(e) => setDraft({ ...draft, language: e.target.value as StudyLanguage })}
              >
                <option value="pt-BR">Português (Brasil)</option>
                <option value="en">English (Academic)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="research-domain">
              Área de Pesquisa Padrão
            </label>
            <select
              id="research-domain"
              className="select"
              value={draft.domain}
              onChange={(e) => setDraft({ ...draft, domain: e.target.value as ResearchDomain })}
            >
              {RESEARCH_DOMAINS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {testResult && (
            <div className={`notice-banner ${testResult.ok ? 'success' : 'error'}`}>
              <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{testResult.msg}</span>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.6rem',
              marginTop: '0.5rem',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={handleTest}
                disabled={testing || !draft.apiKey.trim()}
              >
                {testing && <Loader2 size={14} className="spin" />}
                Testar Conexão
              </button>
              {draft.apiKey && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setDraft({ ...draft, apiKey: '' })}
                  title="Remover chave salva"
                >
                  <Trash2 size={14} />
                  Limpar
                </button>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary">
                Salvar
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
