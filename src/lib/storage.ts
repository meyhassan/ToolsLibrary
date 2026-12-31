export interface StoredHistoryItem {
  toolId: string;
  usedAt: number;
}

export interface WorkspaceNote {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
}

const KEYS = {
  favorites: 'toolslibrary_favorites_v1',
  recent: 'toolslibrary_recent_v1',
  theme: 'toolslibrary_theme_v1',
  cookieNotice: 'toolslibrary_notice_dismissed_v1',
  workspaceNotes: 'toolslibrary_workspace_notes_v1',
};

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private browsing errors gracefully
  }
}

export function getFavorites(): string[] {
  const data = safeRead<string[]>(KEYS.favorites, []);
  return Array.isArray(data) ? data : [];
}

export function toggleFavorite(toolId: string): string[] {
  const current = getFavorites();
  const next = current.includes(toolId)
    ? current.filter((id) => id !== toolId)
    : [toolId, ...current];
  safeWrite(KEYS.favorites, next);
  return next;
}

export function getRecentTools(): StoredHistoryItem[] {
  const data = safeRead<StoredHistoryItem[]>(KEYS.recent, []);
  return Array.isArray(data) ? data : [];
}

export function recordRecentTool(toolId: string): StoredHistoryItem[] {
  const current = getRecentTools().filter((item) => item.toolId !== toolId);
  const next = [{ toolId, usedAt: Date.now() }, ...current].slice(0, 16);
  safeWrite(KEYS.recent, next);
  return next;
}

export function clearRecentTools(): void {
  safeWrite(KEYS.recent, []);
}

export function getSavedTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  const stored = safeRead<'light' | 'dark' | null>(KEYS.theme, null);
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  safeWrite(KEYS.theme, theme);
}

export function isNoticeDismissed(): boolean {
  return safeRead<boolean>(KEYS.cookieNotice, false);
}

export function dismissNotice(): void {
  safeWrite(KEYS.cookieNotice, true);
}

export function getWorkspaceNotes(): WorkspaceNote[] {
  const data = safeRead<WorkspaceNote[]>(KEYS.workspaceNotes, []);
  return Array.isArray(data) ? data : [];
}

export function saveWorkspaceNotes(notes: WorkspaceNote[]): void {
  safeWrite(KEYS.workspaceNotes, notes);
}

// Optional IndexedDB storage for larger local scratchpads / saved files
const IDB_NAME = 'toolslibrary_local_db';
const IDB_STORE = 'scratchpad';

function openDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbSaveEntry(id: string, value: string): Promise<boolean> {
  const db = await openDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put({ id, value, updatedAt: Date.now() });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function idbClearAll(): Promise<boolean> {
  const db = await openDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}
