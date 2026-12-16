/**
 * Sortie du script OCR : une ligne par image, « numéro<tab>texte ». Le script l'écrit image après
 * image, un arrêt en cours de route (délai dépassé) laisse donc les lectures déjà faites.
 */
export function parseOcrOutput(text: string, count: number): { reads: string[]; done: number } {
  const reads = Array.from({ length: count }, () => '')
  let done = 0
  for (const line of text.split(/\r?\n/)) {
    const k = line.indexOf('\t')
    if (k < 0) continue
    const i = Number(line.slice(0, k))
    if (!Number.isInteger(i) || i < 0 || i >= count) continue
    reads[i] = line.slice(k + 1).trim()
    done++
  }
  return { reads, done }
}

const MAX_IMAGE_BYTES = 300_000
/** Plafond de la taille cumulée des images envoyées par l'interface */
export const MAX_TOTAL_BYTES = 200_000_000

/** Chaque image est un Uint8Array de taille raisonnable, et le total reste sous le plafond */
export function imagesAreValid(pngs: unknown, maxTotal = MAX_TOTAL_BYTES): boolean {
  if (!Array.isArray(pngs)) return false
  let total = 0
  for (const p of pngs) {
    if (!(p instanceof Uint8Array) || p.length > MAX_IMAGE_BYTES) return false
    total += p.length
    if (total > maxTotal) return false
  }
  return true
}
