import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import type { BackdropImage } from '../lib/types'
import { useProfile } from '../state/profile'
import { useStore } from '../state/StoreContext'
import { useStoredImage } from './goals'

type SlotKind = 'wide' | 'tall' | 'any'

interface Slot {
  col: string
  row: string
  kind: SlotKind
}

// Rozloženie je pevné (žiadne preskakovanie pri načítaní): veľké, široké aj vysoké dlaždice.
const WIDE_LAYOUT = {
  cols: 6,
  rows: 4,
  slots: [
    { col: '1 / span 2', row: '1 / span 2', kind: 'any' },
    { col: '3', row: '1', kind: 'any' },
    { col: '4 / span 2', row: '1', kind: 'wide' },
    { col: '6', row: '1 / span 2', kind: 'tall' },
    { col: '3', row: '2', kind: 'any' },
    { col: '4', row: '2', kind: 'any' },
    { col: '5', row: '2', kind: 'any' },
    { col: '1', row: '3', kind: 'any' },
    { col: '2', row: '3 / span 2', kind: 'tall' },
    { col: '3 / span 2', row: '3 / span 2', kind: 'any' },
    { col: '5 / span 2', row: '3', kind: 'wide' },
    { col: '1', row: '4', kind: 'any' },
    { col: '5', row: '4', kind: 'any' },
    { col: '6', row: '4', kind: 'any' },
  ] satisfies Slot[],
}

const NARROW_LAYOUT = {
  cols: 3,
  rows: 5,
  slots: [
    { col: '1 / span 2', row: '1 / span 2', kind: 'tall' },
    { col: '3', row: '1', kind: 'tall' },
    { col: '3', row: '2', kind: 'tall' },
    { col: '1', row: '3', kind: 'tall' },
    { col: '2 / span 2', row: '3 / span 2', kind: 'tall' },
    { col: '1', row: '4', kind: 'tall' },
    { col: '1 / span 2', row: '5', kind: 'wide' },
    { col: '3', row: '5', kind: 'tall' },
  ] satisfies Slot[],
}

/** Ako dlho zostane fotka, kým ju v niektorej dlaždici vystrieda ďalšia. */
const SWAP_MS = 4200

function shuffle<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

/** Širokú kartu nedávame do vysokej dlaždice a naopak – orezala by sa na nepoznanie. */
function fits(kind: SlotKind, image: BackdropImage): boolean {
  const ratio = image.height > 0 ? image.width / image.height : 1
  if (kind === 'wide') return ratio >= 1.15
  if (kind === 'tall') return ratio <= 1.45
  return ratio >= 0.6 && ratio <= 1.7
}

/** Vyberie z radu prvú fotku, ktorá sa do dlaždice hodí; inak tú, ktorá je na rade. */
function take(queue: BackdropImage[], kind: SlotKind): BackdropImage | undefined {
  const at = queue.findIndex((image) => fits(kind, image))
  return at >= 0 ? queue.splice(at, 1)[0] : queue.shift()
}

function useMedia(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const update = () => setMatches(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [query])
  return matches
}

/** Jedna dlaždica: nová fotka sa plynulo objaví nad predchádzajúcou. */
function Tile({ path, slot }: { path: string; slot: Slot }) {
  const url = useStoredImage(path)
  const [layers, setLayers] = useState<{ url: string; key: number }[]>([])
  const last = layers[layers.length - 1]
  if (url && last?.url !== url) {
    // Ponecháme len predošlú vrstvu, aby pod novou fotkou pri prelínaní nebolo prázdno.
    setLayers([...layers.slice(-1), { url, key: (last?.key ?? 0) + 1 }])
  }
  return (
    <div className="backdrop-tile" style={{ gridColumn: slot.col, gridRow: slot.row }}>
      {layers.map((layer) => (
        <img key={layer.key} src={layer.url} alt="" decoding="async" draggable={false} />
      ))}
    </div>
  )
}

function Mosaic({ images, wide }: { images: BackdropImage[]; wide: boolean }) {
  const { store } = useStore()
  const layout = wide ? WIDE_LAYOUT : NARROW_LAYOUT
  const [start] = useState(() => {
    const queue = shuffle(images)
    const shown = layout.slots.map((slot) => {
      const image = take(queue, slot.kind) ?? images[0]
      // Pri malom počte fotiek sa môžu opakovať; rad sa potom netočí.
      if (queue.length === 0 && images.length <= layout.slots.length) queue.push(...shuffle(images))
      return image
    })
    return { shown, queue: images.length > layout.slots.length ? queue : [] }
  })
  const [shown, setShown] = useState(start.shown)
  const state = useRef({ shown: start.shown, queue: start.queue, turn: 0, order: shuffle(layout.slots.map((_, i) => i)) })

  useEffect(() => {
    const s = state.current
    if (s.queue.length === 0) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(() => {
      if (document.hidden) return
      const tile = s.order[s.turn++ % s.order.length]
      const next = take(s.queue, layout.slots[tile].kind)
      if (!next) return
      // Fotku najprv načítame, až potom vymeníme – dlaždica nikdy nezostane prázdna.
      store.imageUrl(next.storage_path).then(
        () => {
          s.queue.push(s.shown[tile])
          s.shown = s.shown.map((image, i) => (i === tile ? next : image))
          setShown(s.shown)
        },
        () => s.queue.push(next),
      )
    }, SWAP_MS)
    return () => clearInterval(timer)
  }, [layout, store])

  return (
    <div className="backdrop" aria-hidden>
      <div className="backdrop-grid" style={{ '--cols': layout.cols, '--rows': layout.rows } as CSSProperties}>
        {layout.slots.map((slot, i) => (
          <Tile key={i} path={shown[i].storage_path} slot={slot} />
        ))}
      </div>
      <div className="backdrop-scrim" />
    </div>
  )
}

/** Koláž vlastných fotiek za celou aplikáciou. Fotky sa v dlaždiciach pomaly striedajú. */
export function Backdrop() {
  const { data } = useStore()
  const { backdrop } = useProfile()
  const wide = useMedia('(min-width: 768px)')
  const images = data.backdrop_images
  const active = backdrop.enabled && images.length > 0

  useEffect(() => {
    const root = document.documentElement
    if (active) root.dataset.backdrop = backdrop.intensity
    else delete root.dataset.backdrop
    return () => {
      delete root.dataset.backdrop
    }
  }, [active, backdrop.intensity])

  // Pri zmene zostavy fotiek alebo šírky obrazovky sa koláž poskladá nanovo.
  const key = useMemo(() => `${wide ? 'w' : 'n'}:${images.map((i) => i.id).join(',')}`, [images, wide])
  if (!active) return null
  return <Mosaic key={key} images={images} wide={wide} />
}
