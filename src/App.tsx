import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  BarChart3,
  BookOpen,
  Cloud,
  CloudOff,
  Compass,
  FilePlus2,
  KeyRound,
  LogOut,
  PenTool,
  SkipForward,
  Sparkles,
} from 'lucide-react';
import { ProgressDashboard } from './components/ProgressDashboard';
import { ReadingLab } from './components/ReadingLab';
import { SchimelGuide } from './components/SchimelGuide';
import { SettingsModal } from './components/SettingsModal';
import { WritingStudio } from './components/WritingStudio';
import { CURATED_PASSAGES, WRITING_MODES } from './data/curatedPassages';
import {
  deleteCloudSession,
  saveCloudSession,
  saveCloudUserState,
  subscribeUserSessions,
  subscribeUserState,
} from './services/cloudStore';
import { auth, signInWithGoogle, signOutGoogle } from './services/firebase';
import { generateReadingPassage } from './services/gemini';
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

const COMPLETED_LOCAL_KEY = 'wss_completed_passages_v1';

function loadLocalCompleted(): string[] {
  try {
    const raw = localStorage.getItem(COMPLETED_LOCAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function saveLocalCompleted(ids: string[]): void {
  localStorage.setItem(COMPLETED_LOCAL_KEY, JSON.stringify(Array.from(new Set(ids))));
}

function pickNextCuratedPassage(completedIds: string[], excludeId?: string): PracticePassage | null {
  const done = new Set(completedIds);
  const next = CURATED_PASSAGES.find((p) => !done.has(p.id) && p.id !== excludeId);
  return next || null;
}

export default function App() {
  const [tab, setTab] = useState<AppTab>('reading');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [sessions, setSessions] = useState<SessionRecord[]>(() => loadSessions());
  const [completedIds, setCompletedIds] = useState<string[]>(() => loadLocalCompleted());
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Firebase Auth state
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authNotice, setAuthNotice] = useState<{ msg: string; showExternalLink?: boolean } | null>(
    null
  );

  // One active passage at a time
  const [activePassage, setActivePassage] = useState<PracticePassage>(
    () => pickNextCuratedPassage(loadLocalCompleted()) || CURATED_PASSAGES[0]
  );
  const [loadingNextPassage, setLoadingNextPassage] = useState(false);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [genSignal, setGenSignal] = useState(0);

  // Writing state controlled from rail
  const [writingMode, setWritingMode] = useState<WritingMode>('paragrafo_cirurgico');

  // Subscribe to Firebase Auth + Firestore realtime sync
  useEffect(() => {
    let unsubSessions: (() => void) | null = null;
    let unsubState: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, (u) => {
      unsubSessions?.();
      unsubState?.();
      unsubSessions = null;
      unsubState = null;
      setUser(u);

      if (!u) {
        setSessions(loadSessions());
        setCompletedIds(loadLocalCompleted());
        return;
      }

      unsubSessions = subscribeUserSessions(
        u.uid,
        (cloudSessions) => {
          setSessions(cloudSessions);
        },
        () => {
          setAuthNotice({ msg: 'Erro ao sincronizar histórico com o Firestore.' });
        }
      );

      unsubState = subscribeUserState(
        u.uid,
        (cloudState) => {
          if (!cloudState) {
            // Seed initial cloud state from current local progress
            const localDone = loadLocalCompleted();
            const currentSettings = loadSettings();
            void saveCloudUserState(
              u.uid,
              localDone,
              currentSettings.model,
              currentSettings.language
            );
            return;
          }
          setCompletedIds(cloudState.completedPassageIds);
          saveLocalCompleted(cloudState.completedPassageIds);
          setSettings((prev) => {
            const next: AppSettings = {
              ...prev,
              model: cloudState.model,
              language: cloudState.language,
            };
            saveSettings(next);
            return next;
          });
          setActivePassage((prev) => {
            if (cloudState.completedPassageIds.includes(prev.id)) {
              return (
                pickNextCuratedPassage(cloudState.completedPassageIds, prev.id) || prev
              );
            }
            return prev;
          });
        },
        () => {
          setAuthNotice({ msg: 'Erro ao sincronizar preferências com o Firestore.' });
        }
      );
    });

    return () => {
      unsubSessions?.();
      unsubState?.();
      unsubAuth();
    };
  }, []);

  async function handleSignIn() {
    setAuthLoading(true);
    setAuthNotice(null);
    const res = await signInWithGoogle();
    setAuthLoading(false);
    if (res.errorMessage) {
      setAuthNotice({
        msg: res.errorMessage,
        showExternalLink: res.needsExternalBrowser,
      });
      return;
    }
    if (res.user) {
      // Upload any local sessions created before sign-in so nothing is lost
      const localSessions = loadSessions();
      for (const s of localSessions) {
        try {
          await saveCloudSession(res.user.uid, s);
        } catch {
          // ignore duplicate or transient error
        }
      }
      const localDone = loadLocalCompleted();
      if (localDone.length > 0) {
        try {
          await saveCloudUserState(res.user.uid, localDone, settings.model, settings.language);
        } catch {
          // ignore
        }
      }
    }
  }

  async function handleSignOut() {
    await signOutGoogle();
  }

  function handleSaveSettings(next: AppSettings) {
    setSettings(next);
    saveSettings(next);
    if (user) {
      void saveCloudUserState(user.uid, completedIds, next.model, next.language);
    }
  }

  async function handleSaveSession(record: SessionRecord) {
    if (user) {
      await saveCloudSession(user.uid, record);
    } else {
      setSessions(saveSession(record));
    }
  }

  async function handleDeleteSession(id: string) {
    if (user) {
      await deleteCloudSession(id);
    } else {
      setSessions(deleteSession(id));
    }
  }

  async function handleAdvanceToNextPassage(completedPassageId?: string, forceAi = false) {
    let nextCompleted = completedIds;
    if (completedPassageId && !completedIds.includes(completedPassageId)) {
      nextCompleted = [...completedIds, completedPassageId];
      setCompletedIds(nextCompleted);
      saveLocalCompleted(nextCompleted);
      if (user) {
        void saveCloudUserState(user.uid, nextCompleted, settings.model, settings.language);
      }
    }

    const nextCurated = forceAi
      ? null
      : pickNextCuratedPassage(nextCompleted, activePassage.id);

    if (nextCurated) {
      setActivePassage(nextCurated);
      return;
    }

    // All curated passages completed (or user requested AI text): generate a fresh one if API key exists
    if (settings.apiKey.trim()) {
      setLoadingNextPassage(true);
      try {
        const arcs: Array<'OCAR' | 'LD/LDR' | 'Funil'> = ['OCAR', 'Funil', 'LD/LDR'];
        const chosenArc = arcs[nextCompleted.length % arcs.length];
        const generated = await generateReadingPassage(settings, settings.domain, chosenArc);
        setActivePassage(generated);
      } catch {
        // Fallback: cycle back through curated passages
        const idx = CURATED_PASSAGES.findIndex((p) => p.id === activePassage.id);
        setActivePassage(CURATED_PASSAGES[(idx + 1) % CURATED_PASSAGES.length]);
      } finally {
        setLoadingNextPassage(false);
      }
    } else {
      // Offline fallback without API key: cycle to the next curated passage
      const idx = CURATED_PASSAGES.findIndex((p) => p.id === activePassage.id);
      setActivePassage(CURATED_PASSAGES[(idx + 1) % CURATED_PASSAGES.length]);
    }
  }

  const hasKey = settings.apiKey.trim().length > 0;
  const curatedDoneCount = CURATED_PASSAGES.filter((p) => completedIds.includes(p.id)).length;

  return (
    <div className="studio-shell">
      {/* Left Navigation Rail */}
      <aside className="studio-rail">
        <div className="rail-brand">
          <div className="rail-logo">W</div>
          <div>
            <div className="rail-brand-name">Writing Science</div>
            <div className="rail-brand-sub">Schimel (2012) · Studio</div>
          </div>
        </div>

        <nav className="rail-nav" aria-label="Navegação principal">
          <button
            type="button"
            className={`rail-item ${tab === 'reading' ? 'active' : ''}`}
            onClick={() => setTab('reading')}
          >
            <BookOpen size={16} />
            Leitura &amp; Análise
          </button>
          <button
            type="button"
            className={`rail-item ${tab === 'writing' ? 'active' : ''}`}
            onClick={() => setTab('writing')}
          >
            <PenTool size={16} />
            Estúdio de Escrita
          </button>
          <button
            type="button"
            className={`rail-item ${tab === 'guide' ? 'active' : ''}`}
            onClick={() => setTab('guide')}
          >
            <Compass size={16} />
            Guia Schimel
          </button>
          <button
            type="button"
            className={`rail-item ${tab === 'progress' ? 'active' : ''}`}
            onClick={() => setTab('progress')}
          >
            <BarChart3 size={16} />
            Evolução ({sessions.length})
          </button>
        </nav>

        {/* Contextual Panel: Reading (1 text at a time!) */}
        {tab === 'reading' && (
          <>
            <div className="rail-section-label">Prática Ativa (1 por vez)</div>
            <div className="rail-progress-card">
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--ink-primary)' }}>
                Textos concluídos: {completedIds.length}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', marginTop: '0.2rem' }}>
                Base curada: {curatedDoneCount}/{CURATED_PASSAGES.length} · depois gera textos
                inéditos com IA
              </div>
              <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.7rem' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ flex: 1, padding: '0.36rem 0.5rem', fontSize: '0.74rem' }}
                  onClick={() => setPasteModalOpen(true)}
                >
                  <FilePlus2 size={13} />
                  Colar PDF
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1, padding: '0.36rem 0.5rem', fontSize: '0.74rem' }}
                  disabled={loadingNextPassage}
                  onClick={() => {
                    if (hasKey) {
                      setGenSignal((n) => n + 1);
                    } else {
                      void handleAdvanceToNextPassage(undefined, false);
                    }
                  }}
                >
                  {hasKey ? <Sparkles size={13} /> : <SkipForward size={13} />}
                  {hasKey ? 'Novo IA' : 'Trocar'}
                </button>
              </div>
            </div>
          </>
        )}

        {/* Contextual List: Writing Modes */}
        {tab === 'writing' && (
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
          {authNotice && (
            <div className="notice-banner error" style={{ fontSize: '0.73rem', padding: '0.5rem 0.65rem' }}>
              <div>
                <div>{authNotice.msg}</div>
                {authNotice.showExternalLink && (
                  <a
                    href={window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ fontWeight: 700, color: 'inherit', display: 'inline-block', marginTop: '0.25rem' }}
                  >
                    Abrir no navegador para entrar →
                  </a>
                )}
              </div>
            </div>
          )}

          {user ? (
            <div className="api-status-btn" style={{ cursor: 'default' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', minWidth: 0 }}>
                <Cloud size={13} style={{ color: '#16a34a', flexShrink: 0 }} />
                <span
                  style={{
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    fontSize: '0.75rem',
                  }}
                  title={user.email || 'Sincronizado'}
                >
                  {user.displayName?.split(' ')[0] || 'Sincronizado'}
                </span>
              </span>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ padding: '0.15rem 0.3rem' }}
                onClick={handleSignOut}
                title="Sair da conta Google"
              >
                <LogOut size={13} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="api-status-btn"
              onClick={handleSignIn}
              disabled={authLoading}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <CloudOff size={13} style={{ color: 'var(--warm)' }} />
                {authLoading ? 'Entrando…' : 'Sincronizar (Google)'}
              </span>
            </button>
          )}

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
        {tab === 'reading' && (
          <ReadingLab
            passage={activePassage}
            onReplacePassage={(next) => setActivePassage(next)}
            onAdvanceNext={(completedId, forceAi) =>
              void handleAdvanceToNextPassage(completedId, forceAi)
            }
            loadingNext={loadingNextPassage}
            pasteModalOpen={pasteModalOpen}
            onClosePasteModal={() => setPasteModalOpen(false)}
            generateSignal={genSignal}
            settings={settings}
            onSaveSession={handleSaveSession}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {tab === 'writing' && (
          <WritingStudio
            mode={writingMode}
            settings={settings}
            onSaveSession={handleSaveSession}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {tab === 'guide' && (
          <div className="stage-inner">
            <SchimelGuide />
          </div>
        )}

        {tab === 'progress' && (
          <div className="stage-inner wide">
            <ProgressDashboard
              sessions={sessions}
              isSynced={Boolean(user)}
              onSignIn={handleSignIn}
              onDeleteSession={handleDeleteSession}
            />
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
