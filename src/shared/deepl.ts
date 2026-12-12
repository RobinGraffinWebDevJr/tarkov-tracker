/**
 * Traduction du changelog par l'API DeepL, avec la clé du joueur. Tout ce qui ne touche pas le
 * réseau est ici (lots, quota, cache, erreurs) pour être testé : le quota gratuit est de 500 000
 * caractères par mois, on n'appelle jamais l'API sans avoir vérifié qu'il reste de quoi payer.
 */
import type { ChangelogEntry, ChangeItem } from './changelog.ts'

export const FREE_MONTHLY_CHARS = 500_000

/** Les clés du compte gratuit finissent par « :fx » et ont leur propre adresse. */
export const deeplHost = (key: string): string =>
  key.endsWith(':fx') ? 'https://api-free.deepl.com' : 'https://api.deepl.com'

/** Forme d'une clé DeepL (uuid, éventuellement suivi de « :fx ») : évite d'envoyer n'importe quoi. */
export const isPlausibleKey = (key: string): boolean =>
  /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}(:fx)?$/i.test(key.trim())

export interface DeeplUsage {
  used: number
  limit: number
}

export interface DeeplStatus {
  hasKey: boolean
  /** Le chiffrement du système est indisponible : la clé est alors stockée en clair sur le disque */
  plainStorage: boolean
  usage: DeeplUsage | null
  error?: string
}

export interface DeeplResult {
  /** Anglais → français, pour les textes du changelog affiché ; vide sans clé */
  translations: Record<string, string>
  usage: DeeplUsage | null
  /** Caractères envoyés à DeepL pendant cet appel */
  sent: number
  error?: string
}

/** Reste-t-il assez de caractères ? Un quota inconnu (limite 0) n'autorise rien. */
export const canAfford = (chars: number, usage: DeeplUsage, reserve = 1000): boolean =>
  usage.limit > 0 && usage.limit - usage.used - reserve >= chars

export const charCount = (texts: string[]): number => texts.reduce((n, t) => n + t.length, 0)

/** Textes distincts à traduire : titres et premiers paragraphes, dans l'ordre d'apparition. */
export function textsOf(entries: ChangelogEntry[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  const add = (t: string): void => {
    const s = t.trim()
    if (s && !seen.has(s)) {
      seen.add(s)
      out.push(s)
    }
  }
  for (const e of entries)
    for (const list of [e.changes, e.fixes, e.other])
      for (const it of list) {
        add(it.title)
        add(it.text)
      }
  return out
}

/** Découpe en lots acceptés par l'API (nombre de textes et taille bornés), ordre conservé. */
export function batches(texts: string[], maxItems = 50, maxChars = 20_000): string[][] {
  const out: string[][] = []
  let cur: string[] = []
  let size = 0
  for (const t of texts) {
    if (cur.length > 0 && (cur.length >= maxItems || size + t.length > maxChars)) {
      out.push(cur)
      cur = []
      size = 0
    }
    cur.push(t)
    size += t.length
  }
  if (cur.length > 0) out.push(cur)
  return out
}

/** Message lisible d'un code d'erreur DeepL. */
export function deeplError(status: number): string {
  if (status === 403) return 'Clé DeepL refusée : vérifie qu’elle est correcte et active.'
  if (status === 456)
    return 'Quota DeepL du mois épuisé : la traduction reprendra le mois prochain.'
  if (status === 429) return 'DeepL reçoit trop de requêtes : réessaie dans un moment.'
  if (status === 0) return 'DeepL injoignable.'
  return `DeepL : erreur HTTP ${status}.`
}

/** Garde au plus `max` entrées (les plus récentes), pour que le fichier de cache reste petit. */
export function trimCache(cache: Record<string, string>, max = 3000): Record<string, string> {
  const keys = Object.keys(cache)
  if (keys.length <= max) return cache
  return Object.fromEntries(keys.slice(keys.length - max).map((k) => [k, cache[k]]))
}

const tr = (t: string, map: Record<string, string>): string => map[t.trim()] ?? t
const trItem = (it: ChangeItem, map: Record<string, string>): ChangeItem => ({
  ...it,
  title: tr(it.title, map),
  text: it.text ? tr(it.text, map) : it.text
})

/** Entrées avec les textes traduits quand une traduction existe ; le reste garde l'anglais. */
export const applyTranslations = (
  entries: ChangelogEntry[],
  map: Record<string, string>
): ChangelogEntry[] =>
  entries.map((e) => ({
    ...e,
    changes: e.changes.map((i) => trItem(i, map)),
    fixes: e.fixes.map((i) => trItem(i, map)),
    other: e.other.map((i) => trItem(i, map))
  }))
