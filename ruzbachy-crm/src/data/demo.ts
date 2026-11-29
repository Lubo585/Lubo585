// Ukážkový (vymyslený) projekt – slúži na vyskúšanie aplikácie bez reálnych dát.
// Skutočné údaje projektu sa do repozitára neukladajú; nahrávajú sa importom JSON.

import type { ProjectParams } from './templates'

export const DEMO_PARAMS: ProjectParams = {
  project: {
    name: 'Ukážkový aparthotel',
    subtitle: 'Aparthotel Pod lesom – vymyslené dáta',
    investor: 'Ukážková s. r. o.',
    investorId: '',
    investorAddress: '',
    location: 'Horské stredisko',
    cadastral: '',
    stage: 'Rozostavaná stavba – príprava dokončenia a financovania',
    permitFinalDate: null,
    permitValidYears: 2,
    notes: 'Dáta v tomto projekte sú vymyslené a slúžia len na predvedenie funkcií aplikácie.',
  },
  startMonth: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`,
  parcels: [
    { number: '500/1', kind: 'zastavaná plocha a nádvorie', area: 1800, use: 'building', pricePerM2: 90, note: '' },
    { number: '500/2', kind: 'zastavaná plocha a nádvorie', area: 700, use: 'building', pricePerM2: 90, note: 'Pozemok pod stavbou.' },
  ],
  building: { code: 'A', name: 'Aparthotel', parcelNumber: '500/2', designRef: '', grossFloorArea: 1500, grossVolume: 5200, note: '' },
  floors: [
    { floor: 1, studios: 8, oneBed: 2, area: 330, balconyArea: 0, note: '' },
    { floor: 2, studios: 9, oneBed: 2, area: 350, balconyArea: 44, note: '' },
    { floor: 3, studios: 7, oneBed: 2, area: 290, balconyArea: 36, note: '' },
  ],
  rates: {
    buildingValue: 450000,
    propertyPaid: true,
    buildPerM2: 1400,
    fitoutPerUnit: 8500,
    commonFitout: 120000,
    siteWorks: 150000,
    softPct: 6,
    contingencyPct: 10,
    basePricePerM2: 4200,
    interestPct: 9,
    oneBedArea: 42,
  },
  tech: [],
  contacts: [],
  documents: [],
}
