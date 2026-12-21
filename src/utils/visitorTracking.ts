import { AppRoute } from '../types/stand';
import { apiJson } from './apiClient';

const VISIT_SESSION_STORAGE_KEY = 'ui_indomie_visit_session_v1';

interface StoredVisitSession {
  sessionId: string;
  dateKey: string;
  recorded: boolean;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function generateVisitSessionId(dateKey: string): string {
  const compact = dateKey.replace(/-/g, '');
  const rand = Math.random().toString(36).slice(2, 10);
  return `vis_${compact}_${rand}`;
}

function readStoredSession(): StoredVisitSession | null {
  try {
    const raw = window.sessionStorage.getItem(VISIT_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredVisitSession>;
    if (
      parsed &&
      typeof parsed.sessionId === 'string' &&
      /^[a-zA-Z0-9_-]{4,64}$/.test(parsed.sessionId) &&
      typeof parsed.dateKey === 'string' &&
      /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(parsed.dateKey)
    ) {
      return {
        sessionId: parsed.sessionId,
        dateKey: parsed.dateKey,
        recorded: Boolean(parsed.recorded),
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function writeStoredSession(session: StoredVisitSession): void {
  try {
    window.sessionStorage.setItem(
      VISIT_SESSION_STORAGE_KEY,
      JSON.stringify(session)
    );
  } catch {
    // Ignore storage write errors
  }
}

export function getOrCreateVisitSession(): StoredVisitSession {
  const today = getLocalDateKey();
  const existing = readStoredSession();
  if (existing && existing.dateKey === today) {
    return existing;
  }
  const fresh: StoredVisitSession = {
    sessionId: generateVisitSessionId(today),
    dateKey: today,
    recorded: false,
  };
  writeStoredSession(fresh);
  return fresh;
}

let inFlightRecordPromise: Promise<void> | null = null;

export async function recordVisitorSession(
  _standOwnerUid: string,
  entryRoute: AppRoute
): Promise<void> {
  if (entryRoute === 'vendor') return;

  const session = getOrCreateVisitSession();
  if (session.recorded) return;

  if (inFlightRecordPromise) {
    return inFlightRecordPromise;
  }

  inFlightRecordPromise = (async () => {
    try {
      const safeRoute = entryRoute.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'landing';
      const result = await apiJson<{ ok: boolean }>('/api/public/site-visits', {
        method: 'POST',
        body: JSON.stringify({
          sessionId: session.sessionId,
          dateKey: session.dateKey,
          entryRoute: safeRoute,
        }),
      });
      if (result.ok) {
        writeStoredSession({ ...session, recorded: true });
      }
    } catch {
      // Non-blocking analytics call; do not disrupt customer browsing
    } finally {
      inFlightRecordPromise = null;
    }
  })();

  return inFlightRecordPromise;
}
