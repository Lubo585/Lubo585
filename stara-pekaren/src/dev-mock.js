// Len pre lokálny vývoj (npm run dev) bez pripojenej databázy: údaje žijú v pamäti.
export function makeMockDb() {
  const data = { byty: [], zaujemcovia: [], najomcovia: [], investori: [], dodavatelia: [], ulohy: [], dokumenty: [], ekonomika: [] }
  const area = { A: [60.1, 60.1, 61.5, 61.5], B: [60.7, 60.7, 62.0, 62.0] }
  for (const dom of ['A', 'B']) for (let np = 3; np <= 8; np++) for (let n = 1; n <= 4; n++) {
    const plocha = area[dom][n - 1]
    data.byty.push({ id: `${dom}${np}0${n}`, dom, podlazie: np, cislo: `${np}0${n}`, dispozicia: '3-izbový', plocha, balkon: n <= 2 ? 5.4 : 5.7, cena: Math.round(plocha * 3000), naklad: Math.round(plocha * 2100), stav: 'Voľný', zaujemca: null, poznamka: null })
  }
  data.ulohy.push({ id: 'u1', text: 'Ukážková úloha (vývojový režim)', oblast: 'Byty', termin: null, hotovo: false, poznamka: null })
  const listeners = {}
  const emit = (col) => (listeners[col] || []).forEach((cb) => cb({ docs: data[col].map((r) => ({ id: r.id, data: () => { const o = { ...r }; delete o.id; return o } })) }))
  return {
    collection(col) {
      return {
        doc(id) {
          const docId = id || crypto.randomUUID()
          return {
            id: docId,
            async set(body) { const i = data[col].findIndex((r) => r.id === docId); const row = { ...body, id: docId }; if (i >= 0) data[col][i] = row; else data[col].push(row); emit(col) },
            async delete() { data[col] = data[col].filter((r) => r.id !== docId); emit(col) },
          }
        },
        onSnapshot(cb) { (listeners[col] = listeners[col] || []).push(cb); setTimeout(() => emit(col), 50) },
      }
    },
    reloadAll() {},
  }
}
