import { describe, expect, it } from 'vitest'
import { assetCategories, assetOwners, groupAssets, sumAssets } from './assets'
import type { Asset } from './types'

const asset = (name: string, category: string, value: number, created: string, extra: Partial<Asset> = {}): Asset => ({
  id: name,
  name,
  category,
  owner: '',
  quantity: 1,
  value,
  note: '',
  created_at: created,
  updated_at: created,
  ...extra,
})

describe('groupAssets', () => {
  it('ponúkané skupiny idú prvé v pevnom poradí, vlastné za nimi podľa vzniku', () => {
    const groups = groupAssets([
      asset('Lešenie', 'Náradie', 50_000, '1'),
      asset('Porsche', 'Majetok firemný – autá', 0, '2'),
      asset('Areál', 'Majetok firemný – budovy', 1_850_000, '3'),
      asset('Areál 2', 'Majetok firemný – budovy', 450_000, '4'),
      asset('Obraz', '', 1000, '5'),
    ])
    expect(groups.map((g) => g.category)).toEqual(['Majetok firemný – budovy', 'Majetok firemný – autá', 'Náradie', ''])
    expect(groups[0].total).toBe(2_300_000)
    expect(groups[0].items.map((a) => a.name)).toEqual(['Areál', 'Areál 2'])
  })
})

describe('sumAssets', () => {
  it('sčíta hodnotu, kusy a položky bez hodnoty', () => {
    const s = sumAssets([asset('DAF', 'x', 0, '1', { quantity: 3 }), asset('Areál', 'y', 450_000.5, '2'), asset('Plato', 'x', 0, '3')])
    expect(s).toEqual({ total: 450_000.5, count: 3, pieces: 5, unvalued: 2 })
  })
})

describe('našepkávanie', () => {
  it('skupiny obsahujú ponúkané aj použité, vlastníci sú bez opakovania', () => {
    const list = [asset('A', 'Náradie', 0, '1', { owner: 'IQ House' }), asset('B', 'Náradie', 0, '2', { owner: 'Bauhaus Europe' }), asset('C', '', 0, '3', { owner: 'IQ House' })]
    expect(assetCategories(list)).toEqual(['Majetok súkromný', 'Majetok firemný – budovy', 'Majetok firemný – autá', 'Náradie'])
    expect(assetOwners(list)).toEqual(['Bauhaus Europe', 'IQ House'])
  })
})
