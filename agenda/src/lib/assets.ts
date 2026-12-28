import { roundCents } from './money'
import type { Asset } from './types'

/** Skupiny, ktoré aplikácia ponúka vždy; ďalšie si používateľ napíše sám. */
export const ASSET_CATEGORIES = ['Majetok súkromný', 'Majetok firemný – budovy', 'Majetok firemný – autá']

export const NO_ASSET_CATEGORY = 'Ostatný majetok'

export interface AssetGroup {
  /** Prázdny názov = majetok bez skupiny. */
  category: string
  items: Asset[]
  total: number
}

/** Skupiny v pevnom poradí (ponúkané prvé, ostatné podľa vzniku); vnútri skupiny v poradí pridania. */
export function groupAssets(assets: Asset[]): AssetGroup[] {
  const groups = new Map<string, AssetGroup>()
  const ordered = [...assets].sort((a, b) => a.created_at.localeCompare(b.created_at))
  for (const asset of ordered) {
    const category = (asset.category ?? '').trim()
    let group = groups.get(category)
    if (!group) {
      group = { category, items: [], total: 0 }
      groups.set(category, group)
    }
    group.items.push(asset)
    group.total = roundCents(group.total + asset.value)
  }
  const rank = (category: string) => {
    const at = ASSET_CATEGORIES.indexOf(category)
    return at === -1 ? ASSET_CATEGORIES.length : at
  }
  // Stabilné triedenie zachová poradie vzniku medzi vlastnými skupinami.
  return [...groups.values()].sort((a, b) => rank(a.category) - rank(b.category))
}

export function sumAssets(assets: Asset[]): { total: number; count: number; pieces: number; unvalued: number } {
  let total = 0
  let pieces = 0
  let unvalued = 0
  for (const a of assets) {
    total += a.value
    pieces += a.quantity
    if (a.value === 0) unvalued += 1
  }
  return { total: roundCents(total), count: assets.length, pieces, unvalued }
}

/** Ponúkané skupiny doplnené o tie, ktoré už používateľ použil. */
export function assetCategories(assets: Asset[]): string[] {
  const used = assets.map((a) => (a.category ?? '').trim()).filter(Boolean)
  return [...new Set([...ASSET_CATEGORIES, ...used])]
}

export function assetOwners(assets: Asset[]): string[] {
  return [...new Set(assets.map((a) => (a.owner ?? '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'sk'))
}
