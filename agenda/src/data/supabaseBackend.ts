import type { SupabaseClient } from '@supabase/supabase-js'
import { normalizeSnapshot, type Snapshot, type TableName } from '../lib/types'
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
  goals: 'id,title,why,category,year,target_date,status,cover_image_id,position,created_at,updated_at',
  goal_steps: 'id,goal_id,title,is_done,due_date,position,created_at,updated_at',
  goal_images: 'id,goal_id,storage_path,file_name,mime_type,size_bytes,width,height,created_at',
  backdrop_images: 'id,storage_path,file_name,mime_type,size_bytes,width,height,position,created_at',
  thanks: 'id,person,reason,happened_on,message,sent_on,created_at,updated_at',
  debts: 'id,debtor,kind,reason,amount,due_date,interest_rate,note,paid_on,created_at,updated_at',
  debt_costs: 'id,debt_id,title,amount,incurred_on,created_at',
  loans: 'id,name,counterparty,direction,category,principal,interest_rate,note,created_at,updated_at',
  loan_payments: 'id,loan_id,due_date,amount,paid_on,created_at',
  assets: 'id,name,category,owner,quantity,value,note,created_at,updated_at',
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
        return raw ? normalizeSnapshot(JSON.parse(raw) as Partial<Snapshot>) : null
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
      const tables = Object.keys(COLUMNS) as TableName[]
      const rows = await Promise.all(tables.map((table) => fetchAll(table)))
      const snapshot = Object.fromEntries(tables.map((table, i) => [table, rows[i]])) as unknown as Snapshot
      // Postgres vracia peňažné stĺpce (numeric) niekedy ako text – v aplikácii s nimi počítame.
      snapshot.debts = snapshot.debts.map((d) => ({ ...d, amount: Number(d.amount), interest_rate: Number(d.interest_rate) }))
      snapshot.debt_costs = snapshot.debt_costs.map((c) => ({ ...c, amount: Number(c.amount) }))
      snapshot.loans = snapshot.loans.map((l) => ({ ...l, principal: Number(l.principal), interest_rate: Number(l.interest_rate) }))
      snapshot.loan_payments = snapshot.loan_payments.map((p) => ({ ...p, amount: Number(p.amount) }))
      snapshot.assets = snapshot.assets.map((a) => ({ ...a, value: Number(a.value) }))
      return snapshot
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
    storagePath(ownerId, fileId, fileName) {
      return `${userId}/${ownerId}/${fileId}${extension(fileName)}`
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
    async fileBlob(path) {
      const { data, error } = await client.storage.from(BUCKET).download(path)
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
