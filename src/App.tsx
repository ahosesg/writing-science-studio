import { useState } from 'react';
import { Header } from './components/Header';
import { ProgressDashboard } from './components/ProgressDashboard';
import { ReadingLab } from './components/ReadingLab';
import { SchimelGuide } from './components/SchimelGuide';
import { SettingsModal } from './components/SettingsModal';
import { WritingStudio } from './components/WritingStudio';
import type { AppSettings, AppTab, SessionRecord } from './types/schimel';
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

  return (
    <div className="app-shell">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        settings={settings}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="main-container">
        {activeTab === 'reading' && (
          <ReadingLab
            settings={settings}
            onSaveSession={handleSaveSession}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {activeTab === 'writing' && (
          <WritingStudio
            settings={settings}
            onSaveSession={handleSaveSession}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {activeTab === 'guide' && <SchimelGuide />}

        {activeTab === 'progress' && (
          <ProgressDashboard sessions={sessions} onDeleteSession={handleDeleteSession} />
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
