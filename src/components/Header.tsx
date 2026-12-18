import { BookOpen, Compass, KeyRound, PenTool, TrendingUp } from 'lucide-react';
import type { AppSettings, AppTab } from '../types/schimel';

interface HeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  settings: AppSettings;
  onOpenSettings: () => void;
}

export function Header({
  activeTab,
  onSelectTab,
  settings,
  onOpenSettings,
}: HeaderProps) {
  const hasKey = Boolean(settings.apiKey.trim());

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            W
          </div>
          <div>
            <div className="brand-title">Writing Science Studio</div>
            <div className="brand-sub">Schimel (2012) · Macro · Meso · Micro</div>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Navegação principal">
          <button
            type="button"
            className={`nav-tab ${activeTab === 'reading' ? 'active' : ''}`}
            onClick={() => onSelectTab('reading')}
          >
            <BookOpen size={15} />
            Leitura &amp; Classificação
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'writing' ? 'active' : ''}`}
            onClick={() => onSelectTab('writing')}
          >
            <PenTool size={15} />
            Estúdio de Escrita
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'guide' ? 'active' : ''}`}
            onClick={() => onSelectTab('guide')}
          >
            <Compass size={15} />
            Guia Schimel
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'progress' ? 'active' : ''}`}
            onClick={() => onSelectTab('progress')}
          >
            <TrendingUp size={15} />
            Evolução
          </button>
        </nav>

        <div className="topbar-actions">
          <button
            type="button"
            className="api-pill"
            onClick={onOpenSettings}
            title="Configurar chave da Gemini API e área de pesquisa"
          >
            <span className={`status-dot ${hasKey ? 'connected' : ''}`} />
            <KeyRound size={13} />
            {hasKey ? `Gemini (${settings.model.replace('gemini-', '')})` : 'Conectar API Gemini'}
          </button>
        </div>
      </div>
    </header>
  );
}
