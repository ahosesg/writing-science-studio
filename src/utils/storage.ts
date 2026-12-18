import type { AppSettings, SessionRecord } from '../types/schimel';

const SETTINGS_KEY = 'wss_settings_v1';
const SESSIONS_KEY = 'wss_sessions_v1';

const DEPRECATED_MODELS = new Set(['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash']);

export const DEFAULT_SETTINGS: AppSettings = {
  apiKey: '',
  model: 'gemini-3.5-flash-lite',
  domain: 'Sustentabilidade (Ambiental, Social e Econômica)',
  language: 'pt-BR',
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const merged = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    if (DEPRECATED_MODELS.has(merged.model)) {
      merged.model = DEFAULT_SETTINGS.model;
    }
    merged.domain = DEFAULT_SETTINGS.domain;
    return merged;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadSessions(): SessionRecord[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSession(record: SessionRecord): SessionRecord[] {
  const existing = loadSessions();
  const next = [record, ...existing].slice(0, 60);
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(next));
  return next;
}

export function deleteSession(id: string): SessionRecord[] {
  const next = loadSessions().filter((s) => s.id !== id);
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(next));
  return next;
}
