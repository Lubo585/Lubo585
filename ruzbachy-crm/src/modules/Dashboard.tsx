import { ArrowRight, TriangleAlert } from 'lucide-react'
import { useMemo } from 'react'
import { hotelModel } from '../lib/hotel'
import { addYears, daysUntil, eur, eurShort, fmtDate, monthLabel, monthShort, num, pct } from '../lib/format'
import { coverOf, useMediaVersion } from '../lib/media'
import { useStore } from '../store'
import { SERIES } from '../ui/chartUtils'
import { BarList, LineChart, SegBar } from '../ui/charts'
import { CoverArt } from '../ui/CoverArt'
import { Badge, Card, LinkButton, Meter, Note, Stat } from '../ui/kit'
import { Num } from '../ui/Num'
import { PIPELINE, riskTone, UNIT_STATUS, UNIT_STATUS_ORDER } from '../ui/labels'

export default function Dashboard() {
  const { data, r } = useStore()
  const s = data.settings
  const labels = useMemo(() => Array.from({ length: r.n }, (_, i) => monthShort(s.startMonth, i)), [r.n, s.startMonth])

  const h = useMemo(() => hotelModel(data, r), [data, r])
  const midCap = Math.floor(h.a.capRates.length / 2)
  const valueMid = h.base.value[midCap] ?? 0
  const below = h.valueGap < 0

  const deadline = data.project.permitFinalDate ? addYears(data.project.permitFinalDate, data.project.permitValidYears) : null
  const deadlineDays = daysUntil(deadline)

  const tasks = data.tasks
    .filter((t) => t.status !== 'done')
    .sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999') || a.priority - b.priority)
    .slice(0, 6)
  const risks = data.risks
    .filter((x) => x.status !== 'closed')
    .sort((a, b) => b.probability * b.impact - a.probability * a.impact)
    .slice(0, 5)
  const permitsDone = data.permits.filter((p) => p.status === 'done').length
  const permitsAll = data.permits.filter((p) => p.status !== 'na').length
  const completion = r.phases.find((p) => p.tag === 'completion')
  const activeClients = data.clients.filter((c) => c.stage !== 'lost')
  useMediaVersion()
  const cover = coverOf(data.media)
  const area = data.units.reduce((acc, u) => acc + u.interior, 0)

  return (
    <>
      <section className="hero mb-5">
        <div className="relative z-[1] grid items-end gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-10 lg:p-10">
          <div className="min-w-0">
            <p className="m-0 text-[12.5px] font-semibold uppercase tracking-[0.1em] text-accent">{data.project.location}</p>
            <h1 className="m-0 mt-2 text-[40px] font-bold leading-[1.02] tracking-[-0.04em] sm:text-[54px]">{data.project.name}</h1>
            <p className="m-0 mt-3 max-w-md text-[15.5px] leading-snug text-ink-2">{data.project.stage}</p>
            <dl className="m-0 mt-6 flex flex-wrap gap-x-8 gap-y-3">
              {[
                ['Apartmány', String(data.units.length)],
                ['Stále lôžka', String(data.units.length * 2)],
                ['Ubytovacia plocha', `${num(area, 0)} m²`],
                ['Otvorenie', monthLabel(s.startMonth, r.ms.handover)],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[12px] text-muted">{k}</dt>
                  <dd className="m-0 text-[19px] font-semibold tracking-[-0.02em]">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="no-print mt-7 flex flex-wrap gap-2">
              <LinkButton href="#prevadzka" variant="primary" icon={<ArrowRight size={15} aria-hidden />}>Prevádzka a financovanie</LinkButton>
              <LinkButton href="#galeria">Galéria</LinkButton>
            </div>
          </div>
          <a href="#galeria" aria-label="Otvoriť galériu" className="relative block h-[150px] text-ink-2 sm:h-[200px] lg:h-[260px]">
            <CoverArt item={cover} className="absolute inset-0 h-full w-full" position="center bottom" />
          </a>
        </div>
      </section>

      {r.finance.gap > 1 && (
        <div className="mb-4">
          <Note tone="warn" title="Financovanie výstavby ešte nie je nastavené">
            Vlastné zdroje a pôžička zatiaľ nepokrývajú {eur(r.finance.gap)}. Doplňte ich v časti <a href="#ekonomika">Ekonomika výstavby → Financovanie</a>.
          </Note>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:gap-4 xl:grid-cols-6">
        <Stat label="Rozpočet dokončenia" value={<Num value={h.completion} format={eurShort} />} sub={`${eurShort(data.units.length > 0 ? h.completion / data.units.length : 0)} na apartmán`} />
        <Stat label="Hodnota nehnuteľnosti" value={<Num value={h.property} format={eurShort} />} sub="pozemky a rozostavaná stavba" />
        <Stat label="Tržby za rok" value={<Num value={h.base.revenue} format={eurShort} />} sub={`obsadenosť ${pct(h.base.scenario.occupancyPct, 0)}, ${eur(h.base.scenario.adr)} za noc`} />
        <Stat label="Prevádzkový zisk (EBITDA)" value={<Num value={h.base.ebitda} format={eurShort} />} sub={`marža ${pct(h.base.scenario.marginPct, 0)}`} tone="good" />
        <Stat label="Výnos z investície" value={<Num value={h.yieldOnCost} format={(v) => pct(v)} />} sub={`EBITDA k ${eurShort(h.invested)}`} />
        <Stat
          label="Krytie úrokov"
          value={h.loan.cover === null ? '—' : `${num(h.loan.cover, 2)}×`}
          sub={h.loan.cover === null ? 'pôžička nie je zadaná' : `pôžička ${eurShort(h.loan.amount)}`}
          tone={h.loan.cover !== null && h.loan.cover < h.a.interestCover ? 'crit' : 'neutral'}
        />
      </div>

      {data.units.length > 0 && (
        <div className="mt-5 grid gap-5 lg:grid-cols-2" data-vat-rent>
          <section className="rounded-xl border border-line bg-surface px-5 py-5 shadow-[var(--shadow)] sm:px-7 sm:py-6" data-big="value">
            <div className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-muted">Hodnota po dokončení</div>
            <div className="mt-2 text-[40px] font-bold leading-none tracking-[-0.04em] sm:text-[52px]" style={below ? { color: 'var(--crit-ink)' } : undefined}>
              <Num value={valueMid} format={eur} />
            </div>
            <p className="m-0 mt-3 text-[15.5px] font-semibold leading-snug">
              {below ? `O ${eur(-h.valueGap)} menej než rozpočet dokončenia.` : `O ${eur(h.valueGap)} viac než rozpočet dokončenia.`}
            </p>
            <p className="m-0 mt-2 text-[12.5px] leading-relaxed text-muted">
              Scenár {h.base.scenario.name.toLowerCase()}, výnosová miera {num(h.a.capRates[midCap] ?? 0, 1)} %; rozpätie {eurShort(h.baseValue.min)} až {eurShort(h.baseValue.max)}.
              Od tejto hodnoty závisí refinancovanie aj predaj celku. Predpoklady upravíte v časti <a href="#prevadzka">Prevádzka a financovanie</a>.
            </p>
          </section>
          <section className="rounded-xl border border-line bg-surface px-5 py-5 shadow-[var(--shadow)] sm:px-7 sm:py-6" data-big="loan">
            <div className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-muted">Únosná pôžička</div>
            <div className="mt-2 text-[40px] font-bold leading-none tracking-[-0.04em] sm:text-[52px]">
              <Num value={h.base.loanCapacity[Math.floor(h.a.loanRates.length / 2)] ?? 0} format={eur} />
            </div>
            <p className="m-0 mt-3 text-[15.5px] font-semibold leading-snug">
              Pri úroku {num(h.a.loanRates[Math.floor(h.a.loanRates.length / 2)] ?? 0, 1)} % a krytí úrokov {num(h.a.interestCover, 2)}-násobne.
            </p>
            <p className="m-0 mt-2 text-[12.5px] leading-relaxed text-muted">
              Toľko unesie stabilizovaná prevádzka v scenári {h.base.scenario.name.toLowerCase()}. Zvyšok rozpočtu {eur(h.completion)} musia pokryť vlastné zdroje
              alebo vopred dohodnuté splatenie istiny.
            </p>
          </section>
        </div>
      )}

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card title="Peňažné toky projektu" hint="Kumulatívny tok bez financovania, viazané vlastné zdroje a čerpaný úver">
          <LineChart
            ariaLabel="Kumulatívny peňažný tok projektu po mesiacoch"
            labels={labels}
            format={eur}
            marker={{ index: r.nowIdx, label: 'dnes' }}
            series={[
              { name: 'Kumulatívny tok projektu', color: SERIES[0], values: r.cash.cum },
              { name: 'Viazané vlastné zdroje', color: SERIES[1], values: r.finance.equityOutstanding },
              { name: 'Čerpaný úver', color: SERIES[2], values: r.finance.loanBal },
            ]}
          />
          <p className="mt-2 text-[12.5px] text-muted">
            Mesačné hodnoty sú v časti <a href="#ekonomika">Ekonomika výstavby → Cash-flow</a>.
          </p>
        </Card>

        <Card title="Scenáre prevádzky" hint="Stabilizovaný rok po nábehu">
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Scenár</th>
                  <th className="num">Obsadenosť</th>
                  <th className="num">Tržby</th>
                  <th className="num">EBITDA</th>
                </tr>
              </thead>
              <tbody>
                {h.rows.map((x) => (
                  <tr key={x.scenario.id} className={x === h.base ? 'total' : undefined}>
                    <td>{x.scenario.name}</td>
                    <td className="num">{pct(x.scenario.occupancyPct, 1)}</td>
                    <td className="num">{eurShort(x.revenue)}</td>
                    <td className="num">{eurShort(x.ebitda)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[12.5px] text-muted">
            Únosnú pôžičku a hodnotu pre každý scenár nájdete v časti <a href="#prevadzka">Prevádzka a financovanie</a>.
          </p>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
        <Card title="Štruktúra nákladov" hint={`Spolu ${eur(r.kpi.totalCost)} vrátane financovania`}>
          <BarList
            format={eurShort}
            rows={[
              ...r.costs.groups.filter((g) => g.plan > 0).map((g) => ({ label: g.name, value: g.plan })),
              ...(r.finance.cost > 0 ? [{ label: 'Financovanie', value: r.finance.cost }] : []),
            ].sort((a, b) => b.value - a.value)}
          />
        </Card>

        <Card title="Predaj apartmánov investorom" hint={`Variant splatenia istiny · ${data.units.length} jednotiek · cenníková hodnota ${eurShort(r.revenue.gross)}`}>
          <SegBar
            ariaLabel="Jednotky podľa stavu"
            format={(v) => `${v} ks`}
            parts={UNIT_STATUS_ORDER.map((st) => ({
              label: UNIT_STATUS[st].label,
              value: r.revenue.byStatus[st].count,
              color: UNIT_STATUS[st].color,
              darkText: st === 'free' || st === 'reserved',
            }))}
          />
          <div className="mt-4 grid grid-cols-2 gap-3 text-[13px]">
            <div>
              <div className="text-muted">Priemerná cena</div>
              <div className="font-semibold">{eur(r.revenue.avgPerM2)}/m²</div>
            </div>
            <div>
              <div className="text-muted">Voľné jednotky</div>
              <div className="font-semibold">{eurShort(r.revenue.freeGross)}</div>
            </div>
          </div>
        </Card>

        <Card title="Míľniky" hint="Podľa harmonogramu">
          <ul className="m-0 grid list-none gap-2 p-0 text-[13.5px]">
            {[
              ['Začiatok výstavby', monthLabel(s.startMonth, r.ms.constructionStart)],
              ['Obálka budovy uzavretá', monthLabel(s.startMonth, r.ms.shell)],
              ['Kolaudácia', completion ? monthLabel(s.startMonth, completion.start + completion.duration - 1) : '—'],
              ['Otvorenie prevádzky', monthLabel(s.startMonth, r.ms.handover)],
            ].map(([k, v]) => (
              <li key={k} className="flex items-center justify-between gap-3 border-b border-line pb-2 last:border-0 last:pb-0">
                <span className="text-ink-2">{k}</span>
                <span className="font-semibold">{v}</span>
              </li>
            ))}
          </ul>
          <div className={deadline ? 'mt-4' : undefined}>
            {deadline ? (
              <Note tone={deadlineDays !== null && deadlineDays < 180 ? 'warn' : 'neutral'}>
                Stavbu treba začať do <strong>{fmtDate(deadline)}</strong>
                {deadlineDays !== null && (deadlineDays >= 0 ? ` (zostáva ${deadlineDays} dní)` : ` (lehota uplynula pred ${-deadlineDays} dňami)`)}.
              </Note>
            ) : null}
          </div>
          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between text-[13px]">
              <a href="#povolenia" className="text-ink-2">Povolenia a kroky</a>
              <span className="font-semibold">{permitsDone} / {permitsAll}</span>
            </div>
            <Meter value={permitsDone} max={permitsAll} label="Splnené kroky povoľovacieho procesu" />
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
        <Card title="Najbližšie úlohy" action={<a href="#ulohy" className="text-[13px]">Všetky úlohy</a>}>
          {tasks.length === 0 ? (
            <p className="m-0 text-[13px] text-muted">Žiadne otvorené úlohy.</p>
          ) : (
            <ul className="m-0 grid list-none gap-2.5 p-0 text-[13.5px]">
              {tasks.map((t) => {
                const d = daysUntil(t.due)
                return (
                  <li key={t.id} className="flex items-start justify-between gap-3">
                    <span className="min-w-0">
                      {t.title}
                      <span className="block text-[12px] text-muted">{t.area}</span>
                    </span>
                    {d !== null && <Badge tone={d < 0 ? 'crit' : d <= 14 ? 'warn' : 'neutral'}>{d < 0 ? `po termíne ${-d} d` : fmtDate(t.due)}</Badge>}
                  </li>
                )
              })}
            </ul>
          )}
        </Card>

        <Card title="Najväčšie riziká" action={<a href="#rizika" className="text-[13px]">Register rizík</a>}>
          {risks.length === 0 ? (
            <p className="m-0 text-[13px] text-muted">Žiadne otvorené riziká.</p>
          ) : (
            <ul className="m-0 grid list-none gap-2.5 p-0 text-[13.5px]">
              {risks.map((x) => (
                <li key={x.id} className="flex items-start justify-between gap-3">
                  <span className="min-w-0">{x.title}</span>
                  <Badge tone={riskTone(x.probability * x.impact)} title="Pravdepodobnosť × dopad">
                    <TriangleAlert size={12} aria-hidden /> {x.probability * x.impact}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Investori a klienti" action={<a href="#klienti" className="text-[13px]">Otvoriť</a>}>
          {activeClients.length === 0 ? (
            <p className="m-0 text-[13px] text-muted">
              Zatiaľ žiadni investori ani záujemcovia. Pridajte prvého v časti Investori a klienti – uvidíte tu rozloženie podľa fázy rokovania.
            </p>
          ) : (
            <BarList
              format={(v) => `${v}`}
              rows={PIPELINE.filter((p) => p.id !== 'lost')
                .map((p) => ({ label: p.label, value: activeClients.filter((c) => c.stage === p.id).length }))
                .filter((x) => x.value > 0)}
            />
          )}
        </Card>
      </div>
    </>
  )
}
