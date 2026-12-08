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
