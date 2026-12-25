import type { SupabaseClient } from '@supabase/supabase-js'
import type { Snapshot, TableName } from '../lib/types'
import type { Backend } from './backend'

const BUCKET = 'attachments'
const PAGE = 1000

// Stĺpce vypisujeme explicitne – user_id do aplikácie nepotrebujeme, dopĺňa ho databáza.
const COLUMNS: Record<TableName, string> = {
  companies: 'id,name,color,note,created_at,updated_at',
  projects: 'id,company_id,name,description,status,due_date,created_at,updated_at',
  tasks: 'id,project_id,title,notes,status,priority,due_date,completed_at,created_at,updated_at',
  subtasks: 'id,task_id,title,is_done,position,created_at,updated_at',
  attachments: 'id,task_id,file_name,storage_path,mime_type,size_bytes,created_at',
}

function extension(fileName: string): string {
  const match = /\.([A-Za-z0-9]{1,10})$/.exec(fileName)
  return match ? `.${match[1].toLowerCase()}` : ''
}

export function createSupabaseBackend(client: SupabaseClient, userId: string): Backend {
  const cacheKey = `agenda.cache.${userId}`

  async function fetchAll<T extends TableName>(table: T): Promise<Snapshot[T]> {
    const rows: unknown[] = []
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await client
        .from(table)
        .select(COLUMNS[table])
        .order('created_at', { ascending: true })
        .order('id', { ascending: true })
        .range(from, from + PAGE - 1)
      if (error) throw error
      rows.push(...data)
      if (data.length < PAGE) break
    }
    return rows as Snapshot[T]
  }

  return {
    mode: 'cloud',

    readCache() {
      try {
        const raw = localStorage.getItem(cacheKey)
        return raw ? (JSON.parse(raw) as Snapshot) : null
      } catch {
        return null
      }
    },
    writeCache(data) {
      try {
        localStorage.setItem(cacheKey, JSON.stringify(data))
      } catch {
        // Plné úložisko prehliadača nesmie zablokovať prácu – cache je len pohodlie.
      }
    },
    clearCache() {
      localStorage.removeItem(cacheKey)
    },

    async load() {
      const [companies, projects, tasks, subtasks, attachments] = await Promise.all([
        fetchAll('companies'),
        fetchAll('projects'),
        fetchAll('tasks'),
        fetchAll('subtasks'),
        fetchAll('attachments'),
      ])
      return { companies, projects, tasks, subtasks, attachments }
    },

    async insert(table, rows) {
      if (rows.length === 0) return
      // Klient nemá vygenerované typy databázy, preto riadky posielame ako všeobecné objekty.
      const { error } = await client.from(table).insert(rows as object[])
      if (error) throw error
    },
    async update(table, id, patch) {
      const { error } = await client.from(table).update(patch as object).eq('id', id)
      if (error) throw error
    },
    async remove(table, ids) {
      if (ids.length === 0) return
      const { error } = await client.from(table).delete().in('id', ids)
      if (error) throw error
    },

    // Kľúč v úložisku je čisto technický (bez diakritiky a medzier); pôvodný názov je v databáze.
    storagePath(taskId, attachmentId, fileName) {
      return `${userId}/${taskId}/${attachmentId}${extension(fileName)}`
    },
    async uploadFile(path, file, mimeType) {
      const { error } = await client.storage.from(BUCKET).upload(path, file, { contentType: mimeType, upsert: false })
      if (error) throw error
    },
    async removeFiles(paths) {
      if (paths.length === 0) return
      const { error } = await client.storage.from(BUCKET).remove(paths)
      if (error) throw error
    },
    async fileBlob(attachment) {
      const { data, error } = await client.storage.from(BUCKET).download(attachment.storage_path)
      if (error) throw error
      return data
    },

    subscribe(onChange) {
      const channel = client
        .channel(`agenda-sync-${userId}`)
        .on('postgres_changes', { event: '*', schema: 'public' }, () => onChange())
        .subscribe()
      return () => {
        void client.removeChannel(channel)
      }
    },
  }
}
