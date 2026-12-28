/** Dlhšia strana uloženej fotky v pixeloch – stačí na celú obrazovku a načíta sa rýchlo. */
const MAX_EDGE = 2000

export interface PrepareOptions {
  /** Dlhšia strana výsledku v pixeloch. */
  maxEdge?: number
  /** Kvalita JPEG od 0 do 1. */
  quality?: number
}

export interface PreparedImage {
  blob: Blob
  width: number
  height: number
}

/**
 * Zmenší fotku a uloží ju ako JPEG. Fotky z telefónu mávajú 5–10 MB;
 * po úprave majú zvyčajne pod 1 MB a zobrazujú sa plynulo aj na mobilných dátach.
 */
export async function prepareImage(file: Blob, options: PrepareOptions = {}): Promise<PreparedImage> {
  const { maxEdge = MAX_EDGE, quality = 0.86 } = options
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  try {
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas nie je dostupný.')
    // Priehľadné obrázky by v JPEG stmavli, preto pod ne dáme biele pozadie.
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(bitmap, 0, 0, width, height)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (!blob) throw new Error('Obrázok sa nepodarilo spracovať.')
    return { blob, width, height }
  } finally {
    bitmap.close()
  }
}
