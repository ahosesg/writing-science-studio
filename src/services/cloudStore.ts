import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type { GeminiModel, SessionRecord, StudyLanguage } from '../types/schimel';
import { db, handleFirestoreError, OperationType } from './firebase';

export interface CloudUserState {
  uid: string;
  completedPassageIds: string[];
  model: GeminiModel;
  language: StudyLanguage;
  updatedAt: string;
}

const VALID_MODELS = new Set<GeminiModel>([
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-3.5-pro',
]);

export function subscribeUserSessions(
  uid: string,
  onData: (sessions: SessionRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'study_sessions'), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items: SessionRecord[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          createdAt: String(data.createdAt || ''),
          kind: data.kind === 'writing' ? 'writing' : 'reading',
          title: String(data.title || ''),
          domain: 'Sustentabilidade (Ambiental, Social e Econômica)',
          modeOrLayer: String(data.modeOrLayer || ''),
          overallScore: Number(data.overallScore || 0),
          macroScore: typeof data.macroScore === 'number' ? data.macroScore : undefined,
          mesoScore: typeof data.mesoScore === 'number' ? data.mesoScore : undefined,
          microScore: typeof data.microScore === 'number' ? data.microScore : undefined,
          deliberateTarget: String(data.deliberateTarget || ''),
          markdownExport: String(data.markdownExport || ''),
        };
      });
      items.sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
      onData(items);
    },
    (err) => {
      onError?.(err);
      handleFirestoreError(err, OperationType.LIST, 'study_sessions');
    }
  );
}

export async function saveCloudSession(uid: string, record: SessionRecord): Promise<void> {
  const path = `study_sessions/${record.id}`;
  const payload: Record<string, unknown> = {
    ownerId: uid,
    createdAt: record.createdAt.slice(0, 40),
    kind: record.kind,
    title: record.title.slice(0, 200),
    domain: record.domain.slice(0, 100),
    modeOrLayer: record.modeOrLayer.slice(0, 120),
    overallScore: Math.max(0, Math.min(10, Number(record.overallScore) || 0)),
    deliberateTarget: record.deliberateTarget.slice(0, 600),
    markdownExport: record.markdownExport.slice(0, 12000),
  };
  if (typeof record.macroScore === 'number') {
    payload.macroScore = Math.max(0, Math.min(10, record.macroScore));
  }
  if (typeof record.mesoScore === 'number') {
    payload.mesoScore = Math.max(0, Math.min(10, record.mesoScore));
  }
  if (typeof record.microScore === 'number') {
    payload.microScore = Math.max(0, Math.min(10, record.microScore));
  }
  try {
    await setDoc(doc(db, 'study_sessions', record.id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteCloudSession(sessionId: string): Promise<void> {
  const path = `study_sessions/${sessionId}`;
  try {
    await deleteDoc(doc(db, 'study_sessions', sessionId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeUserState(
  uid: string,
  onData: (state: CloudUserState | null) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const ref = doc(db, 'user_states', uid);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data();
      const rawModel = String(data.model || 'gemini-3.5-flash-lite') as GeminiModel;
      onData({
        uid,
        completedPassageIds: Array.isArray(data.completedPassageIds)
          ? data.completedPassageIds.map(String)
          : [],
        model: VALID_MODELS.has(rawModel) ? rawModel : 'gemini-3.5-flash-lite',
        language: data.language === 'en' ? 'en' : 'pt-BR',
        updatedAt: String(data.updatedAt || ''),
      });
    },
    (err) => {
      onError?.(err);
      handleFirestoreError(err, OperationType.GET, `user_states/${uid}`);
    }
  );
}

export async function saveCloudUserState(
  uid: string,
  completedPassageIds: string[],
  model: GeminiModel,
  language: StudyLanguage
): Promise<void> {
  const path = `user_states/${uid}`;
  const deduped = Array.from(new Set(completedPassageIds)).slice(0, 200);
  const safeModel: GeminiModel = VALID_MODELS.has(model) ? model : 'gemini-3.5-flash-lite';
  const payload: CloudUserState = {
    uid,
    completedPassageIds: deduped,
    model: safeModel,
    language: language === 'en' ? 'en' : 'pt-BR',
    updatedAt: new Date().toISOString().slice(0, 40),
  };
  try {
    await setDoc(doc(db, 'user_states', uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
