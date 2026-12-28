import type { Snapshot, TableName } from '../lib/types'

/**
 * Úložisko údajov. Aplikácia má dve implementácie:
 *  – cloud: Supabase (prihlásenie, PostgreSQL, súkromné úložisko súborov),
 *  – demo: údaje iba v tomto prehliadači (localStorage + IndexedDB).
 */
export interface Backend {
  readonly mode: 'demo' | 'cloud'

  /** Naposledy uložený stav v zariadení – zobrazí sa okamžite, aj bez pripojenia. */
  readCache(): Snapshot | null
  writeCache(data: Snapshot): void
  clearCache(): void

  /** Načíta všetky údaje. Demo režim pri úplne prvom spustení vytvorí ukážkové dáta. */
  load(): Promise<Snapshot>

  insert<T extends TableName>(table: T, rows: Snapshot[T]): Promise<void>
  update<T extends TableName>(table: T, id: string, patch: Partial<Snapshot[T][number]>): Promise<void>
  /** Zmaže riadky; podriadené záznamy zmaže databáza kaskádou. */
  remove(table: TableName, ids: string[]): Promise<void>

  /** Kľúč súboru v úložisku; `ownerId` je úloha alebo cieľ, ku ktorému súbor patrí (pri koláži priečinok „pozadie“). */
  storagePath(ownerId: string, fileId: string, fileName: string): string
  uploadFile(path: string, file: Blob, mimeType: string): Promise<void>
  removeFiles(paths: string[]): Promise<void>
  /** Obsah súboru. Sťahuje sa ako prihlásený používateľ, žiadny verejný odkaz nevzniká. */
  fileBlob(path: string): Promise<Blob>

  /** Upozorní na zmeny z iného zariadenia alebo okna. Vracia funkciu na odhlásenie. */
  subscribe(onChange: () => void): () => void
}

export const MAX_FILE_BYTES = 25 * 1024 * 1024
