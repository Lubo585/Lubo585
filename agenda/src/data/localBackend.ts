import { createSampleData } from '../lib/seed'
import type { Attachment, Snapshot } from '../lib/types'
import type { Backend } from './backend'

const DATA_KEY = 'agenda.demo.v1'
const DB_NAME = 'agenda-files'
const STORE = 'files'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode)
      const req = run(tx.objectStore(STORE))
      tx.oncomplete = () => resolve(req.result)
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

function read(): Snapshot | null {
  try {
    const raw = localStorage.getItem(DATA_KEY)
    return raw ? (JSON.parse(raw) as Snapshot) : null
  } catch {
    return null
  }
}

/** Ukážkový režim: všetko zostáva v tomto prehliadači, nič sa neposiela na server. */
export function createLocalBackend(): Backend {
  return {
    mode: 'demo',

    readCache: read,
    writeCache(data) {
      localStorage.setItem(DATA_KEY, JSON.stringify(data))
    },
    clearCache() {
      localStorage.removeItem(DATA_KEY)
    },

    async load() {
      const existing = read()
      if (existing) return existing
      const sample = createSampleData()
      localStorage.setItem(DATA_KEY, JSON.stringify(sample))
      return sample
    },

    // Stav sa ukladá celý cez writeCache, jednotlivé zápisy netreba.
    async insert() {},
    async update() {},
    async remove() {},

    storagePath(taskId, attachmentId) {
      return `local/${taskId}/${attachmentId}`
    },
    async uploadFile(path, file) {
      await withStore('readwrite', (s) => s.put(file, path))
    },
    async removeFiles(paths) {
      for (const path of paths) await withStore('readwrite', (s) => s.delete(path))
    },
    async fileBlob(attachment: Attachment) {
      const blob = await withStore<Blob | undefined>('readonly', (s) => s.get(attachment.storage_path))
      if (!blob) throw new Error('Súbor sa v tomto prehliadači nenašiel.')
      return blob
    },

    subscribe(onChange) {
      const handler = (e: StorageEvent) => {
        if (e.key === DATA_KEY) onChange()
      }
      window.addEventListener('storage', handler)
      return () => window.removeEventListener('storage', handler)
    },
  }
}
