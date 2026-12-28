import { Building2, Car, Gem, Home, Package, Plus, type LucideIcon } from 'lucide-react'
import { useMemo, useState, type CSSProperties, type FormEvent } from 'react'
import { LargeTitle, MoneyCount } from '../components/apple'
import { useConfirm } from '../components/confirm'
import { Dialog } from '../components/Dialog'
import { assetCategories, assetOwners, groupAssets, NO_ASSET_CATEGORY, sumAssets } from '../lib/assets'
import { amountInput, formatMoney, parseAmount } from '../lib/money'
import { plural } from '../lib/text'
import type { Asset } from '../lib/types'
import { useStore } from '../state/StoreContext'

/** Ikona a farba podľa názvu skupiny – budovy, autá, súkromný majetok, ostatné. */
function look(category: string): { icon: LucideIcon; tint: string } {
  const c = category.toLowerCase()
  if (/budov|nehnute|areál|dom/.test(c)) return { icon: Building2, tint: 'linear-gradient(145deg, #c79a3a, #7a5412)' }
  if (/aut|vozid|stroj/.test(c)) return { icon: Car, tint: 'linear-gradient(145deg, #3478f6, #1b2a6b)' }
  if (/súkrom/.test(c)) return { icon: Home, tint: 'linear-gradient(145deg, #34c759, #1f7a3c)' }
  return { icon: Package, tint: 'linear-gradient(145deg, #8e8e93, #48484a)' }
}

function AssetDialog({ asset, category, onClose }: { asset?: Asset; category?: string; onClose: () => void }) {
  const { store, data } = useStore()
  const confirm = useConfirm()
  const [name, setName] = useState(asset?.name ?? '')
  const [group, setGroup] = useState(asset?.category ?? category ?? '')
  const [owner, setOwner] = useState(asset?.owner ?? '')
  const [quantity, setQuantity] = useState(String(asset?.quantity ?? 1))
  const [value, setValue] = useState(asset && asset.value > 0 ? amountInput(asset.value) : '')
  const [note, setNote] = useState(asset?.note ?? '')
  const categories = assetCategories(data.assets)
  const owners = assetOwners(data.assets)

  const valueNumber = value.trim() === '' ? 0 : parseAmount(value)
  const pieces = Number(quantity) || 0
  const valid = name.trim() !== '' && valueNumber !== null && pieces >= 1

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!valid) return
    const values = {
      name: name.trim(),
      category: group.trim(),
      owner: owner.trim(),
      quantity: pieces,
      value: valueNumber,
      note: note.trim(),
    }
    if (asset) store.updateAsset(asset.id, values)
    else store.addAsset(values)
    onClose()
  }

  const remove = async () => {
    if (!asset) return
    const ok = await confirm({
      title: 'Zmazať položku majetku?',
      message: `Položka „${asset.name}“ sa natrvalo zmaže.`,
      confirmLabel: 'Zmazať',
      danger: true,
    })
    if (!ok) return
    store.deleteAsset(asset.id)
    onClose()
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={asset ? 'Upraviť majetok' : 'Nový majetok'}
      footer={
        <>
          {asset && (
            <button type="button" className="btn btn-ghost text-danger" onClick={remove}>
              Zmazať
            </button>
          )}
          <button type="button" className="btn ml-auto" onClick={onClose}>
            Zrušiť
          </button>
          <button type="submit" form="asset-form" className="btn btn-primary" disabled={!valid}>
            Uložiť
          </button>
        </>
      }
    >
      <form id="asset-form" onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="asset-name">
            Čo to je
          </label>
          <input
            id="asset-name"
            className="field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={200}
            placeholder="napr. Areál, Porsche 911, Lešenie"
            autoFocus={!asset}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="asset-category">
            Skupina
          </label>
          <input
            id="asset-category"
            className="field"
            list="asset-categories"
            value={group}
            onChange={(e) => setGroup(e.target.value)}
            maxLength={100}
            placeholder="napr. Majetok súkromný"
          />
          <datalist id="asset-categories">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>
        <div>
          <label className="label" htmlFor="asset-owner">
            Komu patrí (firma alebo ja)
          </label>
          <input
            id="asset-owner"
            className="field"
            list="asset-owners"
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
            maxLength={200}
          />
          <datalist id="asset-owners">
            {owners.map((o) => (
              <option key={o} value={o} />
            ))}
          </datalist>
        </div>
        <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3">
          <div>
            <label className="label" htmlFor="asset-quantity">
              Počet kusov
            </label>
            <input
              id="asset-quantity"
              className="field tabular-nums"
              inputMode="numeric"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value.replace(/\D/g, '').slice(0, 5))}
              aria-invalid={pieces < 1}
            />
          </div>
          <div>
            <label className="label" htmlFor="asset-value">
              Hodnota spolu (€)
            </label>
            <input
              id="asset-value"
              className="field tabular-nums"
              inputMode="decimal"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="nezadaná"
              aria-invalid={valueNumber === null}
            />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="asset-note">
            Poznámka
          </label>
          <textarea
            id="asset-note"
            className="field min-h-20"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={4000}
            placeholder="napr. znalecký posudok, výbava, ŠPZ"
          />
        </div>
      </form>
    </Dialog>
  )
}

function AssetRow({ asset, order, onOpen }: { asset: Asset; order: number; onOpen: () => void }) {
  const { icon: Icon, tint } = look(asset.category)
  const detail = [asset.owner, asset.note].filter(Boolean).join(' · ')
  return (
    <li className="row-in" style={{ '--i': order } as CSSProperties}>
      <button type="button" className="inset-row" onClick={onOpen} style={{ '--sep': '4.6rem' } as CSSProperties}>
        <span className="flex size-11 flex-none items-center justify-center rounded-[0.85rem] text-white" style={{ background: tint }}>
          <Icon size={21} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-3 font-semibold leading-snug">
            {asset.quantity > 1 && <span className="text-muted">{asset.quantity}× </span>}
            {asset.name}
          </span>
          {detail && <span className="line-clamp-2 text-sm text-muted">{detail}</span>}
        </span>
        <span className="flex-none text-right">
          {asset.value > 0 ? (
            <span className="block text-[0.95rem] font-extrabold tabular-nums sm:text-base">{formatMoney(asset.value)}</span>
          ) : (
            <span className="block text-xs text-muted">bez hodnoty</span>
          )}
        </span>
      </button>
    </li>
  )
}

/** Majetok po skupinách so súčtom hodnoty. */
export function Assets() {
  const { data } = useStore()
  const [dialog, setDialog] = useState<{ asset?: Asset; category?: string } | null>(null)
  const groups = useMemo(() => groupAssets(data.assets), [data.assets])
  const totals = useMemo(() => sumAssets(data.assets), [data.assets])

  return (
    <>
      <LargeTitle
        title="Majetok"
        subtitle="Čo vlastním ja a moje firmy."
        action={
          <button type="button" className="btn btn-primary pressable rounded-full" onClick={() => setDialog({})}>
            <Plus size={18} aria-hidden />
            Pridať
          </button>
        }
      />

      <div className="hero-card rise mb-6" style={{ '--h1': '#c79a3a', '--h2': '#4a330b', '--i': 1 } as CSSProperties}>
        <div className="flex items-center gap-2 text-sm font-semibold text-white/80">
          <Gem size={16} aria-hidden />
          Hodnota majetku
        </div>
        <MoneyCount value={totals.total} className="mt-2 block text-[2.6rem] font-extrabold leading-none tracking-tight sm:text-5xl" />
        <p className="mt-2 text-sm text-white/80">
          {totals.count} {plural(totals.count, 'položka', 'položky', 'položiek')}
          {totals.pieces !== totals.count && ` · ${totals.pieces} ${plural(totals.pieces, 'kus', 'kusy', 'kusov')}`}
          {totals.unvalued > 0 && ` · ${totals.unvalued} bez zadanej hodnoty`}
        </p>
      </div>

      {groups.length === 0 ? (
        <div className="card inset-group row-in px-6 py-10 text-center">
          <p className="font-semibold">Zatiaľ tu nemáte žiadny majetok</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
            Pridajte budovy, autá, stroje či náradie, zaraďte ich do skupiny a pri každom uveďte hodnotu – súčet sa
            spočíta sám.
          </p>
          <button type="button" className="btn btn-primary pressable mt-4" onClick={() => setDialog({})}>
            Pridať majetok
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map((group, g) => (
            <section key={group.category} aria-labelledby={`assets-group-${g}`}>
              <div className="mb-2 flex items-baseline justify-between gap-3">
                <h2 id={`assets-group-${g}`} className="section-title">
                  {group.category || NO_ASSET_CATEGORY}
                </h2>
                <span className="text-sm font-bold tabular-nums text-muted">{formatMoney(group.total)}</span>
              </div>
              <ul className="card inset-group">
                {group.items.map((asset, i) => (
                  <AssetRow key={asset.id} asset={asset} order={i} onOpen={() => setDialog({ asset })} />
                ))}
              </ul>
              <button
                type="button"
                className="mt-2 inline-flex items-center gap-1 px-1 text-sm font-semibold text-accent"
                onClick={() => setDialog({ category: group.category })}
              >
                <Plus size={15} aria-hidden />
                Pridať do skupiny
              </button>
            </section>
          ))}
        </div>
      )}

      {dialog && <AssetDialog asset={dialog.asset} category={dialog.category} onClose={() => setDialog(null)} />}
    </>
  )
}
