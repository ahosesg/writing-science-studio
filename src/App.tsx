import { useState } from 'react';
import {
  BookOpen,
  Compass,
  FilePlus2,
  KeyRound,
  PenTool,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { ProgressDashboard } from './components/ProgressDashboard';
import { ReadingLab } from './components/ReadingLab';
import { SchimelGuide } from './components/SchimelGuide';
import { SettingsModal } from './components/SettingsModal';
import { WritingStudio } from './components/WritingStudio';
import { CURATED_PASSAGES, WRITING_MODES } from './data/curatedPassages';
import type {
  AppSettings,
  AppTab,
  PracticePassage,
  SessionRecord,
  WritingMode,
} from './types/schimel';
import {
  deleteSession,
  loadSessions,
  loadSettings,
  saveSession,
  saveSettings,
} from './utils/storage';

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('reading');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [sessions, setSessions] = useState<SessionRecord[]>(() => loadSessions());
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Reading context controlled cleanly from the left rail
  const [passages, setPassages] = useState<PracticePassage[]>(CURATED_PASSAGES);
  const [activePassageId, setActivePassageId] = useState<string>(CURATED_PASSAGES[0].id);
  const [pasteTrigger, setPasteTrigger] = useState(0);
  const [genTrigger, setGenTrigger] = useState(0);

  // Writing mode controlled cleanly from the left rail
  const [writingMode, setWritingMode] = useState<WritingMode>('resumo_ocar');

  const activePassage =
    passages.find((p) => p.id === activePassageId) || passages[0];

  function handleSaveSettings(next: AppSettings) {
    setSettings(next);
    saveSettings(next);
  }

  function handleSaveSession(record: SessionRecord) {
    setSessions(saveSession(record));
  }

  function handleDeleteSession(id: string) {
    setSessions(deleteSession(id));
  }

  function handleAddPassage(p: PracticePassage) {
    setPassages((prev) => [p, ...prev]);
    setActivePassageId(p.id);
  }

  const hasKey = Boolean(settings.apiKey.trim());

  return (
    <div className="studio-shell">
      {/* Left Navigation & Context Rail */}
      <aside className="studio-rail">
        <div className="rail-brand">
          <div className="rail-logo" aria-hidden="true">
            W
          </div>
          <div>
            <div className="rail-brand-name">Writing Science</div>
            <div className="rail-brand-sub">Schimel (2012) · Studio</div>
          </div>
        </div>

        <nav className="rail-nav" aria-label="Módulos principais">
          <button
            type="button"
            className={`rail-item ${activeTab === 'reading' ? 'active' : ''}`}
            onClick={() => setActiveTab('reading')}
          >
            <BookOpen size={15} />
            Leitura &amp; Análise
          </button>
          <button
            type="button"
            className={`rail-item ${activeTab === 'writing' ? 'active' : ''}`}
            onClick={() => setActiveTab('writing')}
          >
            <PenTool size={15} />
            Estúdio de Escrita
          </button>
          <button
            type="button"
            className={`rail-item ${activeTab === 'guide' ? 'active' : ''}`}
            onClick={() => setActiveTab('guide')}
          >
            <Compass size={15} />
            Guia Schimel
          </button>
          <button
            type="button"
            className={`rail-item ${activeTab === 'progress' ? 'active' : ''}`}
            onClick={() => setActiveTab('progress')}
          >
            <TrendingUp size={15} />
            Evolução ({sessions.length})
          </button>
        </nav>

        {/* Contextual sidebar list */}
        {activeTab === 'reading' && (
          <>
            <div className="rail-section-label">Textos de Prática</div>
            <div className="rail-context-list">
              {passages.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`rail-doc-btn ${p.id === activePassage.id ? 'active' : ''}`}
                  onClick={() => setActivePassageId(p.id)}
                >
                  <span className="rail-doc-title">{p.title}</span>
                  <span className="rail-doc-meta">
                    {p.arcType} · {p.paragraphs.length} parágrafos
                  </span>
                </button>
              ))}

              <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.5rem', padding: '0 0.2rem' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ flex: 1, padding: '0.38rem 0.5rem', fontSize: '0.75rem' }}
                  onClick={() => setPasteTrigger((n) => n + 1)}
                >
                  <FilePlus2 size={13} />
                  Colar PDF
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1, padding: '0.38rem 0.5rem', fontSize: '0.75rem' }}
                  onClick={() => setGenTrigger((n) => n + 1)}
                >
                  <Sparkles size={13} />
                  Gerar IA
                </button>
              </div>
            </div>
          </>
        )}

        {activeTab === 'writing' && (
          <>
            <div className="rail-section-label">Modalidades</div>
            <div className="rail-context-list">
              {WRITING_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`rail-doc-btn ${m.id === writingMode ? 'active' : ''}`}
                  onClick={() => setWritingMode(m.id)}
                >
                  <span className="rail-doc-title">{m.label}</span>
                  <span className="rail-doc-meta">{m.targetWords}</span>
                </button>
              ))}
            </div>
          </>
        )}

        <div className="rail-footer">
          <button
            type="button"
            className="api-status-btn"
            onClick={() => setSettingsOpen(true)}
          >
            <span>
              <span className={`status-dot ${hasKey ? 'connected' : ''}`} />
              {hasKey ? `Gemini ${settings.model.replace('gemini-', '')}` : 'Conectar API Gemini'}
            </span>
            <KeyRound size={13} />
          </button>
        </div>
      </aside>

      {/* Main Focused Stage */}
      <main className="studio-stage">
        {activeTab === 'reading' && (
          <ReadingLab
            passage={activePassage}
            settings={settings}
            pasteTrigger={pasteTrigger}
            genTrigger={genTrigger}
            onAddPassage={handleAddPassage}
            onSaveSession={handleSaveSession}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {activeTab === 'writing' && (
          <WritingStudio
            mode={writingMode}
            settings={settings}
            onSaveSession={handleSaveSession}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {activeTab === 'guide' && (
          <div className="stage-inner">
            <SchimelGuide />
          </div>
        )}

        {activeTab === 'progress' && (
          <div className="stage-inner">
            <ProgressDashboard sessions={sessions} onDeleteSession={handleDeleteSession} />
          </div>
        )}
      </main>

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onSave={handleSaveSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
