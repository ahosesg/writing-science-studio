import { useState } from 'react';
import { Check, ClipboardCopy, Cloud, Trash2 } from 'lucide-react';
import type { SessionRecord } from '../types/schimel';

interface ProgressDashboardProps {
  sessions: SessionRecord[];
  isSynced: boolean;
  onSignIn: () => void;
  onDeleteSession: (id: string) => void;
}

export function ProgressDashboard({
  sessions,
  isSynced,
  onSignIn,
  onDeleteSession,
}: ProgressDashboardProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const avg = (values: Array<number | undefined>) => {
    const valid = values.filter((v): v is number => typeof v === 'number');
    if (valid.length === 0) return '—';
    return (valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(1);
  };

  async function handleCopy(record: SessionRecord) {
    await navigator.clipboard.writeText(record.markdownExport);
    setCopiedId(record.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <section>
      <div className="doc-top-bar">
        <div>
          <div className="eyebrow">MÓDULO C · PRÁTICA DELIBERADA</div>
          <h1 className="doc-title">Painel de Evolução &amp; Exportação Notion</h1>
          <p className="doc-subtitle">
            Acompanhe sua evolução em Macro, Meso e Microestrutura e exporte qualquer sessão no
            formato exato do modelo <strong>🧭 Prática de Competência</strong> do seu Segundo Cérebro.
          </p>
        </div>
      </div>

      <div className="grid-3" style={{ marginBottom: '1.5rem' }}>
        <div className="surface">
          <div className="eyebrow">SESSÕES CONCLUÍDAS</div>
          <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--ink-primary)' }}>
            {sessions.length}
          </div>
          <p className="field-hint">
            {sessions.filter((s) => s.kind === 'reading').length} leituras ·{' '}
            {sessions.filter((s) => s.kind === 'writing').length} escritas
          </p>
        </div>

        <div className="surface">
          <div className="eyebrow">MÉDIA GERAL</div>
          <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--accent)' }}>
            {avg(sessions.map((s) => s.overallScore))}
            <span style={{ fontSize: '0.95rem', color: 'var(--ink-muted)' }}> / 10</span>
          </div>
          <p className="field-hint">Baseada nas avaliações Schimel (2012)</p>
        </div>

        <div className="surface">
          <div className="eyebrow warm">MÉDIA POR CAMADA</div>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '0.35rem', fontSize: '0.95rem' }}>
            <div>
              <span style={{ color: 'var(--ink-muted)', fontSize: '0.74rem', display: 'block' }}>
                Macro
              </span>
              <strong>{avg(sessions.map((s) => s.macroScore))}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--ink-muted)', fontSize: '0.74rem', display: 'block' }}>
                Meso
              </span>
              <strong>{avg(sessions.map((s) => s.mesoScore))}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--ink-muted)', fontSize: '0.74rem', display: 'block' }}>
                Micro
              </span>
              <strong>{avg(sessions.map((s) => s.microScore))}</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="surface">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            flexWrap: 'wrap',
            marginBottom: '0.5rem',
          }}
        >
          <div className="eyebrow" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <Cloud size={13} />
            {isSynced
              ? 'HISTÓRICO SINCRONIZADO NA NUVEM (CELULAR & COMPUTADOR)'
              : 'HISTÓRICO LOCAL · ENTRE COM GOOGLE PARA SINCRONIZAR'}
          </div>
          {!isSynced && (
            <button
              type="button"
              className="btn btn-outline"
              style={{ padding: '0.32rem 0.65rem', fontSize: '0.76rem' }}
              onClick={onSignIn}
            >
              Sincronizar com Google
            </button>
          )}
        </div>
        {sessions.length === 0 ? (
          <p style={{ color: 'var(--ink-secondary)', marginTop: '0.6rem' }}>
            Nenhuma sessão avaliada ainda. Complete uma atividade no{' '}
            <strong>Laboratório de Leitura</strong> ou no <strong>Estúdio de Escrita</strong> para
            registrar sua evolução aqui.
          </p>
        ) : (
          <table className="editorial-table" style={{ marginTop: '0.5rem' }}>
            <thead>
              <tr>
                <th>Data</th>
                <th>Atividade</th>
                <th>Nota</th>
                <th>Micro-alvo Recomendado</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => (
                <tr key={s.id}>
                  <td style={{ whiteSpace: 'nowrap', color: 'var(--ink-muted)', fontSize: '0.8rem' }}>
                    {new Date(s.createdAt).toLocaleDateString('pt-BR')}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', marginBottom: '0.2rem' }}>
                      <span className={`tag ${s.kind === 'writing' ? 'tag-warm' : 'tag-green'}`}>
                        {s.kind === 'writing' ? 'Escrita' : 'Leitura'}
                      </span>
                      <strong style={{ fontSize: '0.88rem' }}>{s.title}</strong>
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                      {s.modeOrLayer} · {s.domain}
                    </div>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <strong>{s.overallScore.toFixed(1)}</strong>/10
                  </td>
                  <td style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', maxWidth: 320 }}>
                    {s.deliberateTarget}
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '0.35rem 0.6rem', fontSize: '0.76rem' }}
                        onClick={() => handleCopy(s)}
                      >
                        {copiedId === s.id ? <Check size={13} /> : <ClipboardCopy size={13} />}
                        {copiedId === s.id ? 'Copiado' : 'Notion'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: '0.35rem 0.5rem' }}
                        onClick={() => onDeleteSession(s.id)}
                        title="Remover registro"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
