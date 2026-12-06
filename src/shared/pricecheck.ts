/**
 * Raccourci prix : retrouver l'objet à partir du texte lu (OCR) dans l'infobulle du jeu, puis
 * résumer ses prix. Logique pure, testée sans Electron.
 */

export interface PriceItem {
  id: string
  name: string
  shortName: string
  /** Taille dans l'inventaire, en cases */
  width: number
  height: number
  avg24hPrice: number | null
  low24hPrice: number | null
  changeLast48hPercent: number | null
  /** Interdit au marché aux puces */
  noFlea: boolean
  /** Meilleure reprise par un marchand, en roubles */
  bestTrader: { name: string; priceRUB: number } | null
  iconLink: string | null
  wikiLink: string | null
  /** Meilleure offre du moment sur le marché ; absent des anciens caches */
  lastLowPrice?: number | null
  /** Classe de protection (gilets, casques, armures) ; absent des anciens caches */
  armorClass?: number | string | null
  /** Munitions : pénétration, dégâts et nombre de projectiles */
  penetration?: number | null
  damage?: number | null
  projectileCount?: number | null
}

export interface PriceIndex {
  items: PriceItem[]
  /** Nom et nom court normalisés, dans l'ordre de items */
  keys: { name: string; short: string }[]
}

export interface PriceMatch {
  item: PriceItem
  /** 0 à 1 : 1 = texte identique au nom */
  score: number
  /** Ligne du texte lu qui a servi */
  line: string
  /** Autres objets du même nom (variantes) */
  variants: PriceItem[]
}

/** Minuscules, sans accents ni ponctuation, espaces simples : « Boîte (50 cartouches) » → « boite 50 cartouches » */
export function normalizeName(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[’'`´]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export function buildIndex(items: PriceItem[]): PriceIndex {
  return {
    items,
    keys: items.map((i) => ({ name: normalizeName(i.name), short: normalizeName(i.shortName) }))
  }
}

/** Distance d'édition (insertions, suppressions, substitutions) */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++)
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = cur
  }
  return prev[b.length]
}

/** Ressemblance 0 à 1 entre deux textes normalisés */
export function similarity(a: string, b: string): number {
  if (!a || !b) return 0
  return 1 - levenshtein(a, b) / Math.max(a.length, b.length)
}

/** En dessous, la ligne lue ne ressemble à aucun objet : mieux vaut ne rien afficher qu'un faux prix */
export const MIN_SCORE = 0.75
/** Les noms courts font 2 à 10 caractères : on les exige presque exacts */
const MIN_SHORT_SCORE = 0.9

/**
 * Meilleur objet pour le texte lu. Chaque ligne est comparée aux noms complets et aux noms courts ;
 * deux lignes consécutives sont aussi essayées ensemble (nom long coupé dans l'infobulle).
 */
export function matchItem(text: string, index: PriceIndex): PriceMatch | null {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => normalizeName(l).length >= 2)
  const candidates = [...lines]
  for (let i = 0; i + 1 < lines.length; i++) candidates.push(`${lines[i]} ${lines[i + 1]}`)

  let best: { i: number; score: number; line: string } | null = null
  for (const line of candidates) {
    // Bords de cases ou d'icônes lus comme une lettre isolée en début ou fin de ligne
    const n = normalizeName(line).replace(/^(?:[a-z] )+|(?: [a-z])+$/g, '')
    for (let i = 0; i < index.keys.length; i++) {
      const k = index.keys[i]
      // Écart de longueur trop grand : inutile de calculer la distance
      if (Math.abs(k.name.length - n.length) <= n.length * (1 - MIN_SCORE) + 1) {
        const s = similarity(n, k.name)
        if (!best || s > best.score) best = { i, score: s, line }
      }
      if (k.short && Math.abs(k.short.length - n.length) <= 1) {
        const s = similarity(n, k.short)
        if (s >= MIN_SHORT_SCORE && (!best || s > best.score)) best = { i, score: s, line }
      }
    }
  }
  if (!best || best.score < MIN_SCORE) return null
  const item = index.items[best.i]
  const key = index.keys[best.i].name
  // Même nom affiché, objets différents (préréglages d'armes, variantes) : on garde le plus échangé
  const same = index.items.filter((_, j) => index.keys[j].name === key)
  const main = [...same].sort((a, b) => (b.avg24hPrice ?? 0) - (a.avg24hPrice ?? 0))[0] ?? item
  return {
    item: main,
    score: best.score,
    line: best.line,
    variants: same.filter((v) => v.id !== main.id)
  }
}

export interface PriceSummary {
  /** Prix au marché aux puces (moyenne 24 h, sinon plus bas 24 h), null si interdit ou inconnu */
  flea: number | null
  trader: { name: string; priceRUB: number } | null
  /** Où vendre : le plus offrant des deux */
  best: 'flea' | 'trader' | null
  /** Meilleur prix divisé par le nombre de cases */
  perSlot: number | null
  slots: number
}

export function priceSummary(item: PriceItem): PriceSummary {
  const flea = item.noFlea ? null : (item.avg24hPrice ?? item.low24hPrice ?? null)
  const trader = item.bestTrader
  const best =
    flea == null && !trader
      ? null
      : flea != null && (!trader || flea > trader.priceRUB)
        ? 'flea'
        : 'trader'
  const slots = Math.max(1, item.width * item.height)
  const top = best === 'flea' ? flea : best === 'trader' ? trader!.priceRUB : null
  return { flea, trader, best, perSlot: top == null ? null : Math.round(top / slots), slots }
}

export function formatRub(n: number): string {
  return `${Math.round(n)
    .toLocaleString('fr-FR')
    .replace(/[\u202f\u00a0]/g, ' ')} ₽`
}
