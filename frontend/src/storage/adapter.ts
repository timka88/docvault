import { extractFileInBrowser, fileToBase64, fileToDataUrl } from '../fileio';
import { DEFAULT_DOCUMENTS, DEFAULT_SNIPPETS, DEFAULT_SPACES, DEFAULT_VIEWS } from '../presets';
import type { Attachment, DocumentItem, HistoryEntry, SavedView, Snippet, Space } from '../types';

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
  listSnippets(spaceId?: string): Promise<Snippet[]>;
  saveSnippet(sn: Snippet): Promise<Snippet>;
  deleteSnippet(id: string): Promise<void>;
  getHistory(docId: string): Promise<HistoryEntry[]>;
  getTrash(spaceId?: string): Promise<HistoryEntry[]>;
  restoreHistory(hid: number): Promise<DocumentItem>;
  listAttachments(docId: string): Promise<Attachment[]>;
  addAttachment(docId: string, file: File): Promise<Attachment>;
  downloadAttachment(att: Attachment): Promise<void>;
  deleteAttachment(attId: string): Promise<void>;
  importFile(file: File): Promise<{ title: string; body: string }>;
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
  listSnippets(spaceId?: string) {
    const q = spaceId ? `?space_id=${encodeURIComponent(spaceId)}` : '';
    return reqJson<Snippet[]>(`/api/snippets${q}`);
  }
  saveSnippet(sn: Snippet) {
    return reqJson<Snippet>('/api/snippets', { method: 'POST', body: JSON.stringify(sn) });
  }
  deleteSnippet(id: string) {
    return reqJson<void>(`/api/snippets/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }
  getHistory(docId: string) {
    return reqJson<HistoryEntry[]>(`/api/documents/${encodeURIComponent(docId)}/history`);
  }
  getTrash(spaceId?: string) {
    const q = spaceId ? `?space_id=${encodeURIComponent(spaceId)}` : '';
    return reqJson<HistoryEntry[]>(`/api/trash${q}`);
  }
  restoreHistory(hid: number) {
    return reqJson<DocumentItem>(`/api/history/${hid}/restore`, { method: 'POST' });
  }
  listAttachments(docId: string) {
    return reqJson<Attachment[]>(`/api/documents/${encodeURIComponent(docId)}/attachments`);
  }
  async addAttachment(docId: string, file: File) {
    const data_b64 = await fileToBase64(file);
    return reqJson<Attachment>(`/api/documents/${encodeURIComponent(docId)}/attachments`, {
      method: 'POST',
      body: JSON.stringify({ name: file.name, mime: file.type || 'application/octet-stream', data_b64 }),
    });
  }
  async downloadAttachment(att: Attachment) {
    const a = document.createElement('a');
    a.href = `/api/attachments/${encodeURIComponent(att.id)}/download`;
    a.download = att.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  deleteAttachment(attId: string) {
    return reqJson<void>(`/api/attachments/${encodeURIComponent(attId)}`, { method: 'DELETE' });
  }
  async importFile(file: File) {
    const data_b64 = await fileToBase64(file);
    return reqJson<{ title: string; body: string }>('/api/import', {
      method: 'POST',
      body: JSON.stringify({ filename: file.name, data_b64 }),
    });
  }
  exportDocx(text: string, filename: string) {
    return reqJson<{ name: string; path: string }>('/api/export/docx', {
      method: 'POST',
      body: JSON.stringify({ text, filename, open_after: true }),
    });
  }
}

const DB_NAME = 'docvault-idb';
const DB_VERSION = 3;
const MAX_IDB_ATT_BYTES = 5 * 1024 * 1024; // 5 MB limit in browser IndexedDB

interface IdbHistoryRecord {
  hid?: number;
  doc_id: string;
  space_id: string;
  saved_at: string;
  action: string;
  version: DocumentItem;
}

function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('spaces')) db.createObjectStore('spaces', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('documents')) db.createObjectStore('documents', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('views')) db.createObjectStore('views', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('snippets')) db.createObjectStore('snippets', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('history')) {
        db.createObjectStore('history', { keyPath: 'hid', autoIncrement: true });
      }
      if (!db.objectStoreNames.contains('attachments')) {
        db.createObjectStore('attachments', { keyPath: 'id' });
      }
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

function idbGet<T>(db: IDBDatabase, store: string, key: IDBValidKey): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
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

function idbDel(db: IDBDatabase, store: string, key: IDBValidKey): Promise<void> {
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
    const existingSnips = await idbAll<Snippet>(db, 'snippets');
    if (existingSnips.length === 0) {
      for (const sn of DEFAULT_SNIPPETS) await idbPut(db, 'snippets', sn);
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
  async saveDocument(doc: DocumentItem, isNew: boolean) {
    const db = await this.dbPromise;
    if (!isNew) {
      const prev = await idbGet<DocumentItem>(db, 'documents', doc.id);
      if (prev) {
        const rec: IdbHistoryRecord = {
          doc_id: prev.id,
          space_id: prev.space_id,
          saved_at: new Date().toISOString(),
          action: 'edit',
          version: prev,
        };
        await idbPut(db, 'history', rec);
      }
    }
    await idbPut(db, 'documents', { ...doc, updated_at: new Date().toISOString() });
    return doc;
  }
  async deleteDocument(id: string) {
    const db = await this.dbPromise;
    const prev = await idbGet<DocumentItem>(db, 'documents', id);
    if (prev) {
      const rec: IdbHistoryRecord = {
        doc_id: prev.id,
        space_id: prev.space_id,
        saved_at: new Date().toISOString(),
        action: 'delete',
        version: prev,
      };
      await idbPut(db, 'history', rec);
    }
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
  async listSnippets(spaceId?: string) {
    const db = await this.dbPromise;
    const all = await idbAll<Snippet>(db, 'snippets');
    return spaceId ? all.filter((s) => s.space_id === spaceId) : all;
  }
  async saveSnippet(sn: Snippet) {
    const db = await this.dbPromise;
    await idbPut(db, 'snippets', sn);
    return sn;
  }
  async deleteSnippet(id: string) {
    const db = await this.dbPromise;
    await idbDel(db, 'snippets', id);
  }
  async getHistory(docId: string) {
    const db = await this.dbPromise;
    const all = await idbAll<IdbHistoryRecord>(db, 'history');
    return all
      .filter((h) => h.doc_id === docId)
      .sort((a, b) => (b.hid || 0) - (a.hid || 0))
      .map((h) => ({ hid: h.hid || 0, saved_at: h.saved_at, action: h.action, version: h.version }));
  }
  async getTrash(spaceId?: string) {
    const db = await this.dbPromise;
    const activeIds = new Set((await idbAll<DocumentItem>(db, 'documents')).map((d) => d.id));
    const all = await idbAll<IdbHistoryRecord>(db, 'history');
    const seen = new Set<string>();
    const out: HistoryEntry[] = [];
    for (const h of all.sort((a, b) => (b.hid || 0) - (a.hid || 0))) {
      if (h.action !== 'delete' || activeIds.has(h.doc_id) || seen.has(h.doc_id)) continue;
      if (spaceId && h.space_id !== spaceId) continue;
      seen.add(h.doc_id);
      out.push({ hid: h.hid || 0, saved_at: h.saved_at, action: h.action, version: h.version });
    }
    return out;
  }
  async restoreHistory(hid: number) {
    const db = await this.dbPromise;
    const rec = await idbGet<IdbHistoryRecord>(db, 'history', hid);
    if (!rec) throw new Error('Version not found');
    const restored: DocumentItem = { ...rec.version, updated_at: new Date().toISOString() };
    const existing = await idbGet<DocumentItem>(db, 'documents', restored.id);
    if (existing) {
      await idbPut(db, 'history', {
        doc_id: existing.id,
        space_id: existing.space_id,
        saved_at: new Date().toISOString(),
        action: 'restore-backup',
        version: existing,
      } as IdbHistoryRecord);
    }
    await idbPut(db, 'documents', restored);
    return restored;
  }
  async listAttachments(docId: string) {
    const db = await this.dbPromise;
    const all = await idbAll<Attachment>(db, 'attachments');
    return all.filter((a) => a.doc_id === docId).sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  async addAttachment(docId: string, file: File) {
    if (file.size > MAX_IDB_ATT_BYTES) throw new Error('FILE_TOO_LARGE_IDB');
    const db = await this.dbPromise;
    const data_url = await fileToDataUrl(file);
    const att: Attachment = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      doc_id: docId,
      name: file.name,
      mime: file.type || 'application/octet-stream',
      size: file.size,
      created_at: new Date().toISOString(),
      data_url,
    };
    await idbPut(db, 'attachments', att);
    return att;
  }
  async downloadAttachment(att: Attachment) {
    if (!att.data_url) return;
    const a = document.createElement('a');
    a.href = att.data_url;
    a.download = att.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  async deleteAttachment(attId: string) {
    const db = await this.dbPromise;
    await idbDel(db, 'attachments', attId);
  }
  async importFile(file: File) {
    return extractFileInBrowser(file);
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
