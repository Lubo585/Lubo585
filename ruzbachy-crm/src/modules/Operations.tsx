import { Plus, Trash2 } from 'lucide-react'
import { useMemo } from 'react'
import { eur, eurShort, num, pct, uid } from '../lib/format'
import { hotelAssumptions, hotelModel } from '../lib/hotel'
import { useStore } from '../store'
import type { HotelAssumptions, HotelScenario } from '../types'
import { Badge, Button, Card, Field, IconButton, Note, NumInput, PageHead, Select, Stat, TextInput } from '../ui/kit'
import { Num } from '../ui/Num'

/** Zoznam čísel ako text „8; 10; 12“ a späť. */
const listText = (v: number[]) => v.map((x) => num(x, x % 1 ? 1 : 0)).join('; ')
const parseList = (t: string): number[] =>
  t
    .split(/[;\s]+/)
    .map((x) => Number(x.replace(',', '.')))
    .filter((x) => Number.isFinite(x) && x > 0)
    .slice(0, 6)

export default function Operations() {
  const { data, r, setSettings } = useStore()
  const a = hotelAssumptions(data)
  const m = useMemo(() => hotelModel(data, r), [data, r])

  const setHotel = (fn: (h: HotelAssumptions) => HotelAssumptions) => setSettings((s) => ({ ...s, hotel: fn(hotelAssumptions({ ...data, settings: s })) }))
  const patchScenario = (id: string, p: Partial<HotelScenario>) => setHotel((h) => ({ ...h, scenarios: h.scenarios.map((x) => (x.id === id ? { ...x, ...p } : x)) }))

  const baseIdx = m.rows.indexOf(m.base)
  const midCap = Math.floor(a.capRates.length / 2)
  const gap = m.valueGap
  const cover = m.loan.cover

  return (
    <>
      <PageHead
        title="Prevádzka a financovanie"
        sub="Z obsadenosti a ceny za noc vychádzajú tržby a prevádzkový zisk. Z neho sa počíta, akú pôžičku prevádzka unesie a akú hodnotu má hotový objekt."
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:gap-4 xl:grid-cols-5">
        <Stat label={`Tržby za rok – ${m.base.scenario.name.toLowerCase()} scenár`} value={<Num value={m.base.revenue} format={eurShort} />} sub={`${num(m.base.nights, 0)} nocí × ${eur(m.base.scenario.adr)}`} />
        <Stat label="Prevádzkový zisk (EBITDA)" value={<Num value={m.base.ebitda} format={eurShort} />} sub={`marža ${pct(m.base.scenario.marginPct, 0)}`} tone="good" />
        <Stat label="Výnos z investície" value={<Num value={m.yieldOnCost} format={(v) => pct(v)} />} sub={`EBITDA k ${eurShort(m.invested)}`} />
        <Stat
          label="Hodnota po dokončení"
          value={`${eurShort(m.baseValue.min)} – ${eurShort(m.baseValue.max)}`}
          sub={`náklady na dokončenie ${eurShort(m.completion)}`}
          tone={gap < 0 ? 'crit' : 'good'}
        />
        <Stat
          label="Krytie úrokov"
          value={cover === null ? '—' : `${num(cover, 2)}×`}
          sub={cover === null ? 'pôžička nie je zadaná' : `úrok ${eurShort(m.loan.interest)} ročne`}
          tone={cover === null ? 'neutral' : cover < a.interestCover ? 'crit' : 'good'}
        />
      </div>

      {gap < 0 && (
        <div className="mt-4">
          <Note tone="warn" title="Hodnota hotového objektu je nižšia než náklady na dokončenie">
            V scenári {m.base.scenario.name.toLowerCase()} a pri výnosovej miere {num(a.capRates[midCap] ?? 0, 1)} % vychádza hodnota o {eur(-gap)} nižšia než
            rozpočet dokončenia. Výšku pôžičky preto odvádzajte od hodnoty a od krytia úrokov; rozdiel musia pokryť vlastné zdroje.
          </Note>
        </div>
      )}

      <div className="mt-5 grid gap-5">
        <Card
          title="Scenáre prevádzky"
          hint={`${m.units} apartmánov × 365 dní = ${num(m.capacityNights, 0)} apartmánových nocí ročne. Hodnoty platia po nábehu prevádzky.`}
          action={
            <Button
              icon={<Plus size={15} />}
              onClick={() => setHotel((h) => ({ ...h, scenarios: [...h.scenarios, { id: uid('hs'), name: 'Nový scenár', occupancyPct: 40, adr: 70, marginPct: 38 }] }))}
            >
              Scenár
            </Button>
          }
          pad={false}
        >
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Scenár</th>
                  <th className="num">Obsadenosť %</th>
                  <th className="num">Cena za noc bez DPH</th>
                  <th className="num">Marža %</th>
                  <th className="num">Predané noci</th>
                  <th className="num">Tržby z ubytovania</th>
                  <th className="num">Tržby spolu</th>
                  <th className="num">EBITDA</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {m.rows.map((x, i) => (
                  <tr key={x.scenario.id} className={i === baseIdx ? 'total' : undefined}>
                    <td style={{ minWidth: 150 }}>
                      <TextInput cell value={x.scenario.name} onChange={(v) => patchScenario(x.scenario.id, { name: v })} ariaLabel="Názov scenára" />
                    </td>
                    <td className="num"><NumInput cell decimals={1} min={0} max={100} value={x.scenario.occupancyPct} onChange={(v) => patchScenario(x.scenario.id, { occupancyPct: v })} ariaLabel="Obsadenosť" /></td>
                    <td className="num"><NumInput cell min={0} value={x.scenario.adr} onChange={(v) => patchScenario(x.scenario.id, { adr: v })} ariaLabel="Cena za noc" /></td>
                    <td className="num"><NumInput cell decimals={1} min={0} max={100} value={x.scenario.marginPct} onChange={(v) => patchScenario(x.scenario.id, { marginPct: v })} ariaLabel="Marža" /></td>
                    <td className="num">{num(x.nights, 0)}</td>
                    <td className="num">{eur(x.roomRevenue)}</td>
                    <td className="num">{eur(x.revenue)}</td>
                    <td className="num font-semibold">{eur(x.ebitda)}</td>
                    <td>
                      {m.rows.length > 1 && (
                        <IconButton title="Odstrániť scenár" tone="crit" onClick={() => setHotel((h) => ({ ...h, scenarios: h.scenarios.filter((s) => s.id !== x.scenario.id) }))}>
                          <Trash2 size={15} />
                        </IconButton>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid gap-4 p-5 sm:grid-cols-3 sm:p-6">
            <Field label="Základný scenár" hint="Z neho vychádzajú hlavné ukazovatele.">
              <Select value={m.base.scenario.id} onChange={(v) => setHotel((h) => ({ ...h, baseScenarioId: v }))} options={a.scenarios.map((s) => ({ value: s.id, label: s.name }))} />
            </Field>
            <Field label="Doplnkové služby" hint="Reštaurácia a wellness ako prirážka k tržbám z ubytovania.">
              <NumInput decimals={1} min={0} value={a.extrasPct} onChange={(v) => setHotel((h) => ({ ...h, extrasPct: v }))} suffix="%" />
            </Field>
            <div className="self-end text-[12.5px] leading-relaxed text-muted">
              Ceny, obsadenosť a marže sú pracovné predpoklady. Overte, či marža počíta s províziami rezervačných portálov, poplatkom prevádzkovateľovi a rezervou na obnovu zariadenia.
            </div>
          </div>
        </Card>

        <div className="grid gap-5 xl:grid-cols-2">
          <Card title="Akú pôžičku unesie prevádzka" hint={`Prevádzkový zisk má pokryť ročné úroky ${num(a.interestCover, 2)}-násobne.`} pad={false}>
            <div className="tbl-wrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Úrok ročne</th>
                    {m.rows.map((x) => (
                      <th key={x.scenario.id} className="num">{x.scenario.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {a.loanRates.map((rate, k) => (
                    <tr key={rate}>
                      <td>{num(rate, rate % 1 ? 1 : 0)} %</td>
                      {m.rows.map((x) => (
                        <td key={x.scenario.id} className="num">{eurShort(x.loanCapacity[k] ?? 0)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
              <Field label="Požadované krytie úrokov" hint="Násobok ročných úrokov.">
                <NumInput decimals={2} min={0.5} value={a.interestCover} onChange={(v) => setHotel((h) => ({ ...h, interestCover: v }))} suffix="×" />
              </Field>
              <Field label="Úrokové sadzby na porovnanie" hint="Oddelené bodkočiarkou, napr. 8; 10; 12.">
                <TextInput value={listText(a.loanRates)} onChange={(v) => { const l = parseList(v); if (l.length) setHotel((h) => ({ ...h, loanRates: l })) }} />
              </Field>
            </div>
          </Card>

          <Card title="Hodnota po dokončení" hint="Prevádzkový zisk delený výnosovou mierou. Od tejto hodnoty závisí refinancovanie aj predaj celku." pad={false}>
            <div className="tbl-wrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Výnosová miera</th>
                    {m.rows.map((x) => (
                      <th key={x.scenario.id} className="num">{x.scenario.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {a.capRates.map((rate, k) => (
                    <tr key={rate}>
                      <td>{num(rate, rate % 1 ? 1 : 0)} %</td>
                      {m.rows.map((x) => {
                        const v = x.value[k] ?? 0
                        return (
                          <td key={x.scenario.id} className="num" style={v < m.completion ? { color: 'var(--crit-ink)' } : undefined}>{eurShort(v)}</td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
              <Field label="Výnosové miery" hint="Pracovný predpoklad – overte so znalcom alebo bankou.">
                <TextInput value={listText(a.capRates)} onChange={(v) => { const l = parseList(v); if (l.length) setHotel((h) => ({ ...h, capRates: l })) }} />
              </Field>
              <div className="self-end text-[12.5px] leading-relaxed text-muted">
                Červené hodnoty sú nižšie než náklady na dokončenie {eur(m.completion)}.
              </div>
            </div>
          </Card>
        </div>

        <Card title="Požadovaná pôžička" hint="Suma a úrok, o ktoré žiadate investora. Kým nie sú zadané, krytie úrokov sa nepočíta.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Výška pôžičky">
              <NumInput min={0} value={a.loanAmount} onChange={(v) => setHotel((h) => ({ ...h, loanAmount: v }))} suffix="€" />
            </Field>
            <Field label="Úrok ročne">
              <NumInput decimals={2} min={0} value={a.loanInterestPct} onChange={(v) => setHotel((h) => ({ ...h, loanInterestPct: v }))} suffix="%" />
            </Field>
            <div>
              <div className="text-[12.5px] text-muted">Ročný úrok</div>
              <div className="mt-1 text-[19px] font-semibold tracking-[-0.02em]">{m.loan.amount > 0 ? eur(m.loan.interest) : '—'}</div>
              {m.loan.amount > 0 && <div className="mt-1 text-[12.5px] text-ink-2">{pct(m.loan.ltc, 0)} rozpočtu dokončenia</div>}
            </div>
            <div>
              <div className="text-[12.5px] text-muted">Krytie úrokov v základnom scenári</div>
              <div className="mt-1 flex items-center gap-2 text-[19px] font-semibold tracking-[-0.02em]">
                {cover === null ? '—' : `${num(cover, 2)}×`}
                {cover !== null && <Badge tone={cover < a.interestCover ? 'crit' : 'good'}>{cover < a.interestCover ? 'pod požiadavkou' : 'spĺňa'}</Badge>}
              </div>
            </div>
          </div>
          <p className="mt-4 text-[12.5px] leading-relaxed text-muted">
            Rozpočet dokončenia {eur(m.completion)} neobsahuje úroky počas výstavby a nábehu prevádzky. Financovanie výstavby po mesiacoch nastavíte v časti{' '}
            <a href="#ekonomika">Ekonomika → Financovanie</a>.
          </p>
        </Card>
      </div>
    </>
  )
}
