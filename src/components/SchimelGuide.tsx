import { SCHIMEL_CHEATSHEET } from '../data/curatedPassages';

export function SchimelGuide() {
  return (
    <section>
      <div className="doc-top-bar">
        <div>
          <div className="eyebrow">REFERÊNCIA METODOLÓGICA · SCHIMEL (2012)</div>
          <h1 className="doc-title">Guia Rápido: Writing Science &amp; Storytelling</h1>
          <p className="doc-subtitle">
            Síntese operacional dos princípios de Joshua Schimel (2012) e do seu protocolo de
            marcação em PDFs para consulta durante a leitura e a redação.
          </p>
        </div>
      </div>

      <div className="surface-dark" style={{ marginBottom: '1.5rem' }}>
        <div className="eyebrow warm">PROCESSO CRIATIVO EM 5 ETAPAS</div>
        <h2 style={{ margin: '0.2rem 0 0.8rem', fontSize: '1.35rem', color: '#ffffff' }}>
          Da Intenção à Frase Final
        </h2>
        <div className="grid-3" style={{ gap: '0.85rem' }}>
          {[
            ['01 · O que apresentar?', 'Defina 1 única mensagem central (Take-home / Sticky).'],
            ['02 · O que querem ouvir?', 'Calibre o arco ao público: Q1 (OCAR) vs. Gestores (LD).'],
            ['03 · Macroestrutura', 'Desenhe o arco: Opening → Funil → Challenge → Action → Resolution.'],
            ['04 · Mesoestrutura', 'Dê 1 função clara por § e costure o fim de A no início de B (Old→New).'],
            ['05 · Microestrutura', 'Topic no início, Stress no fim, verbos ativos e corte de gordura.'],
          ].map(([title, desc]) => (
            <div
              key={title}
              style={{
                padding: '0.85rem 1rem',
                borderRadius: '10px',
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              <strong style={{ fontSize: '0.86rem', color: '#fceddf' }}>{title}</strong>
              <p style={{ margin: '0.3rem 0 0', fontSize: '0.8rem', color: '#d2ddd7' }}>{desc}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="surface" style={{ marginBottom: '1.5rem' }}>
        <div className="eyebrow">PROTOCOLO DE MARCAÇÃO EM PDFs (ZOTERO / DRIVE)</div>
        <h2 style={{ margin: '0.2rem 0 0.9rem', fontSize: '1.15rem' }}>
          Cores para Microestrutura · Comentários para Mesoestrutura
        </h2>
        <table className="editorial-table">
          <thead>
            <tr>
              <th>Camada</th>
              <th>Marcação / Tag</th>
              <th>O que identificar durante a leitura</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Micro · Frase</strong></td>
              <td><span className="sentence-span hl-topico_frasal">Amarelo · Tópico frasal</span></td>
              <td>Ideia nuclear que abre (ou fecha, em parágrafos indutivos) o parágrafo.</td>
            </tr>
            <tr>
              <td><strong>Micro · Frase</strong></td>
              <td><span className="sentence-span hl-desenvolvimento">Azul · Desenvolvimento</span></td>
              <td>Explicação causal, dado numérico, exemplo concreto ou citação que sustenta a ideia.</td>
            </tr>
            <tr>
              <td><strong>Micro · Frase</strong></td>
              <td><span className="sentence-span hl-fechamento">Verde · Fechamento</span></td>
              <td>Amarração da ideia ou gancho que prepara o próximo parágrafo (nem todo § possui).</td>
            </tr>
            <tr>
              <td><strong>Micro · Alerta</strong></td>
              <td><span className="sentence-span hl-alerta">Laranja · Gordura / Passiva</span></td>
              <td>Nominalizações (“realização da análise”), voz passiva vazia ou palavras cortáveis.</td>
            </tr>
            <tr>
              <td><strong>Meso · Parágrafo</strong></td>
              <td><code>[MESO: Contexto | Lacuna | Tese | Evidência | Virada | Implicação]</code></td>
              <td>Comentário na margem com a <strong>função</strong> do parágrafo + avaliação da costura <em>Old-to-New</em>.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="grid-2">
        {SCHIMEL_CHEATSHEET.map((item) => (
          <article key={item.title} className="surface">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
              <span className="tag tag-green">{item.layer}</span>
              <span className="tag">{item.chapter}</span>
            </div>
            <h3 style={{ margin: '0.25rem 0 0.45rem', fontSize: '1.05rem' }}>{item.title}</h3>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
              {item.summary}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
