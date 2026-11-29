// Tenká vrstva nad Supabase s rovnakým rozhraním, aké používa CRM:
// db.collection('byty').onSnapshot(cb), .doc(id).set(obj), .doc(id).delete()
export function makeDb(sb) {
  const listeners = {}

  async function load(col) {
    const ls = listeners[col] || []
    const { data, error } = await sb.from(col).select('*')
    if (error) { ls.forEach((l) => l.err && l.err(error)); return }
    const snap = {
      docs: data.map((row) => ({
        id: row.id,
        data: () => { const o = { ...row }; delete o.id; return o },
      })),
    }
    ls.forEach((l) => l.cb(snap))
  }

  return {
    collection(col) {
      return {
        doc(id) {
          const docId = id || crypto.randomUUID()
          return {
            id: docId,
            async set(body) {
              const { error } = await sb.from(col).upsert({ ...body, id: docId })
              if (error) throw error
              load(col)
            },
            async delete() {
              const { error } = await sb.from(col).delete().eq('id', docId)
              if (error) throw error
              load(col)
            },
          }
        },
        onSnapshot(cb, err) {
          (listeners[col] = listeners[col] || []).push({ cb, err })
          load(col)
          // Zmeny od kolegov: realtime, ak je pre tabuľku zapnutý.
          sb.channel('crm-' + col)
            .on('postgres_changes', { event: '*', schema: 'public', table: col }, () => load(col))
            .subscribe()
        },
      }
    },
    reloadAll() { Object.keys(listeners).forEach(load) },
  }
}
