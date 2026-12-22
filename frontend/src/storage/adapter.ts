import { DEFAULT_DOCUMENTS, DEFAULT_SPACES, DEFAULT_VIEWS } from '../presets';
import type { DocumentItem, SavedView, Space } from '../types';

export interface StorageAdapter {
  readonly mode: 'server' | 'browser';
  listSpaces(): Promise<Space[]>;
  saveSpace(sp: Space): Promise<Space>;
  deleteSpace(id: string): Promise<void>;
  listDocuments(spaceId?: string): Promise<DocumentItem[]>;
  saveDocument(doc: DocumentItem, isNew: boolean): Promise<DocumentItem>;
  deleteDocument(id: string): Promise<void>;
  listViews(spaceId?: string): Promise<SavedView[]>;
  saveView(view: SavedView): Promise<SavedView>;
  deleteView(id: string): Promise<void>;
  exportDocx?(text: string, filename: string): Promise<{ name: string; path: string }>;
}

async function reqJson<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  if (r.status === 204) return undefined as T;
  return r.json() as Promise<T>;
}

class ApiAdapter implements StorageAdapter {
  readonly mode = 'server' as const;

  listSpaces() {
    return reqJson<Space[]>('/api/spaces');
  }
  saveSpace(sp: Space) {
    return reqJson<Space>('/api/spaces', { method: 'POST', body: JSON.stringify(sp) });
  }
  deleteSpace(id: string) {
    return reqJson<void>(`/api/spaces/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }
  listDocuments(spaceId?: string) {
    const q = spaceId ? `?space_id=${encodeURIComponent(spaceId)}` : '';
    return reqJson<DocumentItem[]>(`/api/documents${q}`);
  }
  saveDocument(doc: DocumentItem, isNew: boolean) {
    return isNew
      ? reqJson<DocumentItem>('/api/documents', { method: 'POST', body: JSON.stringify(doc) })
      : reqJson<DocumentItem>(`/api/documents/${encodeURIComponent(doc.id)}`, {
          method: 'PUT',
          body: JSON.stringify(doc),
        });
  }
  deleteDocument(id: string) {
    return reqJson<void>(`/api/documents/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }
  listViews(spaceId?: string) {
    const q = spaceId ? `?space_id=${encodeURIComponent(spaceId)}` : '';
    return reqJson<SavedView[]>(`/api/views${q}`);
  }
  saveView(view: SavedView) {
    return reqJson<SavedView>('/api/views', { method: 'POST', body: JSON.stringify(view) });
  }
  deleteView(id: string) {
    return reqJson<void>(`/api/views/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }
  exportDocx(text: string, filename: string) {
    return reqJson<{ name: string; path: string }>('/api/export/docx', {
      method: 'POST',
      body: JSON.stringify({ text, filename, open_after: true }),
    });
  }
}

const DB_NAME = 'docvault-idb';
const DB_VERSION = 1;

function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('spaces')) db.createObjectStore('spaces', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('documents')) db.createObjectStore('documents', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('views')) db.createObjectStore('views', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function idbAll<T>(db: IDBDatabase, store: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).getAll();
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}

function idbPut<T>(db: IDBDatabase, store: string, val: T): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(val);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function idbDel(db: IDBDatabase, store: string, key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

class IndexedDbAdapter implements StorageAdapter {
  readonly mode = 'browser' as const;
  private dbPromise: Promise<IDBDatabase>;

  constructor() {
    this.dbPromise = this.init();
  }

  private async init(): Promise<IDBDatabase> {
    const db = await openIdb();
    const existing = await idbAll<Space>(db, 'spaces');
    if (existing.length === 0) {
      for (const sp of DEFAULT_SPACES) await idbPut(db, 'spaces', sp);
      for (const doc of DEFAULT_DOCUMENTS) await idbPut(db, 'documents', doc);
      for (const v of DEFAULT_VIEWS) await idbPut(db, 'views', v);
    }
    return db;
  }

  async listSpaces() {
    const db = await this.dbPromise;
    return idbAll<Space>(db, 'spaces');
  }
  async saveSpace(sp: Space) {
    const db = await this.dbPromise;
    await idbPut(db, 'spaces', sp);
    return sp;
  }
  async deleteSpace(id: string) {
    const db = await this.dbPromise;
    await idbDel(db, 'spaces', id);
    const docs = await idbAll<DocumentItem>(db, 'documents');
    for (const d of docs) {
      if (d.space_id === id) await idbDel(db, 'documents', d.id);
    }
  }
  async listDocuments(spaceId?: string) {
    const db = await this.dbPromise;
    const all = await idbAll<DocumentItem>(db, 'documents');
    const filtered = spaceId ? all.filter((d) => d.space_id === spaceId) : all;
    return filtered.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }
  async saveDocument(doc: DocumentItem) {
    const db = await this.dbPromise;
    await idbPut(db, 'documents', { ...doc, updated_at: new Date().toISOString() });
    return doc;
  }
  async deleteDocument(id: string) {
    const db = await this.dbPromise;
    await idbDel(db, 'documents', id);
  }
  async listViews(spaceId?: string) {
    const db = await this.dbPromise;
    const all = await idbAll<SavedView>(db, 'views');
    return spaceId ? all.filter((v) => v.space_id === spaceId) : all;
  }
  async saveView(view: SavedView) {
    const db = await this.dbPromise;
    await idbPut(db, 'views', view);
    return view;
  }
  async deleteView(id: string) {
    const db = await this.dbPromise;
    await idbDel(db, 'views', id);
  }
}

export async function createStorage(): Promise<StorageAdapter> {
  try {
    const r = await fetch('/api/health');
    if (r.ok) {
      const data = await r.json();
      if (data && data.mode === 'server') return new ApiAdapter();
    }
  } catch {
    // fallback to browser IndexedDB
  }
  return new IndexedDbAdapter();
}
