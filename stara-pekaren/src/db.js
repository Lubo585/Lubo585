// Tenká vrstva nad Supabase s rovnakým rozhraním, aké používa CRM:
// db.collection('byty').onSnapshot(cb), .doc(id).set(obj), .doc(id).delete()
// Tabuľka tim má ako kľúč e-mail a nemá stĺpce vytvorene / zmenene.
const KEY = { tim: 'email' }
const STRIP = { tim: ['vytvorene', 'zmenene'] }

export function makeDb(sb) {
  const listeners = {}

  async function load(col) {
    const ls = listeners[col] || []
    const key = KEY[col] || 'id'
    const { data, error } = await sb.from(col).select('*')
    if (error) { ls.forEach((l) => l.err && l.err(error)); return }
    const snap = {
      docs: data.map((row) => ({
        id: row[key],
        data: () => { const o = { ...row }; delete o.id; return o },
      })),
    }
    ls.forEach((l) => l.cb(snap))
  }

  return {
    collection(col) {
      const key = KEY[col] || 'id'
      return {
        doc(id) {
          const docId = id || crypto.randomUUID()
          return {
            id: docId,
            async set(body) {
              const row = { ...body }
              ;(STRIP[col] || []).forEach((k) => delete row[k])
              if (key === 'id') row.id = docId
              else {
                row[key] = String(row[key] || '').trim().toLowerCase()
                if (id && id !== row[key]) {            // zmena kľúča = premenovanie záznamu
                  const { error } = await sb.from(col).update(row).eq(key, id)
                  if (error) throw error
                  load(col); return
                }
              }
              const { error } = await sb.from(col).upsert(row, { onConflict: key })
              if (error) throw error
              load(col)
            },
            async delete() {
              const { error } = await sb.from(col).delete().eq(key, docId)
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
