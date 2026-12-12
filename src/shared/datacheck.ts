/**
 * Verdicts du script d'audit des sources (`tools/check-data.ts`). Pur : reçoit ce que le réseau a
 * répondu, ne fait aucun appel. Le but est de NOMMER la cause d'un échec : une page de contrôle
 * Cloudflare (blocage) n'est ni une panne ni une donnée absente.
 */
export type ProbeStatus = 'ok' | 'blocked' | 'missing' | 'down' | 'badshape'

export interface ProbeResponse {
  status: number
  contentType: string
  body: string
}

/** Page de contrôle d'un pare-feu anti-robots (Cloudflare : « Just a moment… »). */
export const looksBlocked = (r: ProbeResponse): boolean =>
  /just a moment|cf-chl|challenge-platform|attention required/i.test(r.body.slice(0, 20_000))

export function classifyHttp(r: ProbeResponse, expect: 'json' | 'binary'): ProbeStatus {
  if (r.status === 403 || r.status === 429 || r.status === 503) {
    return looksBlocked(r) || r.status !== 503 ? 'blocked' : 'down'
  }
  if (r.status === 404) return 'missing'
  if (r.status >= 500 || r.status === 0) return 'down'
  if (r.status < 200 || r.status >= 300) return 'down'
  if (/text\/html/i.test(r.contentType) && looksBlocked(r)) return 'blocked'
  if (expect === 'json' && !/json/i.test(r.contentType)) return 'badshape'
  if (expect === 'binary' && /text\/html|json/i.test(r.contentType)) return 'badshape'
  return 'ok'
}

const get = (o: unknown, path: string): unknown =>
  path
    .split('.')
    .reduce<unknown>(
      (v, k) => (v && typeof v === 'object' ? (v as Record<string, unknown>)[k] : undefined),
      o
    )

/**
 * Champs manquants. Avec `collection`, la réponse est « { data: { id: {…} } } » : on vérifie les
 * champs sur chaque valeur et on rapporte ceux absents de TOUTES les entrées (un champ optionnel
 * absent d'une entrée n'est pas une dérive), ou « (vide) » si la collection est vide.
 */
export function missingFields(json: unknown, fields: string[], collection?: string): string[] {
  const root = collection ? get(json, collection) : json
  if (collection) {
    if (!root || typeof root !== 'object') return [collection]
    const entries = Object.values(root as Record<string, unknown>)
    if (entries.length === 0) return ['(vide)']
    return fields.filter((f) => entries.every((e) => get(e, f) === undefined))
  }
  return fields.filter((f) => get(root, f) === undefined)
}

/** Horodatages de dernière révision d'une réponse « action=query&prop=revisions » (titre → ISO). */
export function parseWikiRevisions(json: unknown): Record<string, string> {
  const pages = get(json, 'query.pages')
  const out: Record<string, string> = {}
  if (!pages || typeof pages !== 'object') return out
  for (const p of Object.values(
    pages as Record<string, { title?: string; revisions?: { timestamp?: string }[] }>
  )) {
    const ts = p.revisions?.[0]?.timestamp
    if (p.title && ts) out[p.title] = ts
  }
  // MediaWiki normalise les titres (« Character_skills » → « Character skills ») : déjà en forme normale ici
  return out
}

/** Pages du registre que le wiki ne connaît plus (renommées ou supprimées) : la source est à retrouver. */
export const missingWikiPages = (titles: string[], revisions: Record<string, string>): string[] =>
  [...new Set(titles)].filter((t) => !revisions[t])

/** Clés du dictionnaire absentes de tous les textes de tarkov.dev fournis : candidates à la suppression. */
export const orphanKeys = (keys: string[], texts: Set<string>): string[] =>
  keys.filter((k) => !texts.has(k))

/**
 * Textes que tarkov.dev renvoie encore en anglais (identiques en français) et que notre traduction
 * ne change pas non plus. Phrases seulement (un mot seul est souvent un nom propre).
 */
export function untranslatedTexts(
  en: Record<string, string>,
  fr: Record<string, string>,
  translate: (text: string) => string
): string[] {
  const out = new Set<string>()
  for (const [key, text] of Object.entries(en)) {
    if (fr[key] !== text || !/\s/.test(text.trim()) || text.trim().length <= 3) continue
    if (translate(text) === text) out.add(text)
  }
  return [...out]
}

/** Sections connues de l'API tarkov.dev : tout ce qui s'ajoute mérite un coup d'œil (l'histoire, par exemple). */
export const KNOWN_ENDPOINTS = [
  'barters',
  'crafts',
  'hideout',
  'items',
  'maps',
  'price history',
  'status',
  'tasks',
  'traders',
  'season'
]
export const KNOWN_TASK_SECTIONS = ['tasks', 'questItems', 'achievements', 'prestige']

/** Noms qui annoncent des chapitres d'histoire. */
export const STORY_WORDS = /stor(y|ies)|chapter|campaign|ending/i

export interface NewSections {
  added: string[]
  /** Parmi les ajouts, ceux dont le nom évoque l'histoire */
  story: string[]
}

/** Sections apparues dans l'API depuis la dernière revue (absentes de `known`). */
export function newSections(known: string[], actual: string[]): NewSections {
  const added = actual.filter((n) => !known.includes(n))
  return { added, story: added.filter((n) => STORY_WORDS.test(n)) }
}

export const STATUS_LABEL: Record<ProbeStatus, string> = {
  ok: 'OK',
  blocked: 'BLOQUÉ (pare-feu anti-robots)',
  missing: 'INTROUVABLE (404)',
  down: 'EN PANNE',
  badshape: 'FORME INATTENDUE'
}
