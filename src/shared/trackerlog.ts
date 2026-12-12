/**
 * Historique des versions du tracker lui-même, lu sur les Releases GitHub du dépôt (déjà interrogées
 * pour la mise à jour). Les notes sont écrites en français (titres des pull requests). Logique pure.
 */
export const REPO = 'RobinGraffinWebDevJr/tarkov-tracker'
export const RELEASES_URL = `https://github.com/${REPO}/releases`

export interface TrackerItem {
  text: string
  /** Numéro de la pull request, null si absent */
  pr: number | null
}

export interface TrackerRelease {
  /** « v0.1.7 » */
  tag: string
  /** « 0.1.7 » */
  version: string
  /** YYYY-MM-DD */
  date: string | null
  url: string
  items: TrackerItem[]
}

export interface TrackerLogData {
  releases: TrackerRelease[]
  fetchedAt: number
  fromCache: boolean
  error?: string
  stale?: boolean
}

export const emptyTrackerLog = (error: string): TrackerLogData => ({
  releases: [],
  fetchedAt: 0,
  fromCache: true,
  error
})

const BULLET = /^\s*[*-]\s+(.+?)\s*$/
// « Titre by @auteur in https://github.com/…/pull/13 » (modèle des notes générées par GitHub)
const GENERATED = /^(.*?)\s+by\s+@\S+\s+in\s+https:\/\/github\.com\/\S+?\/pull\/(\d+)\s*$/

/** Lignes à puces d'une note de release ; l'auteur et l'adresse de la pull request sont retirés. */
export function parseReleaseBody(body: string | null | undefined): TrackerItem[] {
  const items: TrackerItem[] = []
  let skip = false
  for (const line of (body ?? '').split(/\r?\n/)) {
    const h = /^#{1,6}\s*(.+?)\s*$/.exec(line)
    if (h) {
      // « New Contributors » liste des personnes, pas des changements
      skip = /new contributors/i.test(h[1])
      continue
    }
    const m = BULLET.exec(line)
    if (!m || skip) continue
    const g = GENERATED.exec(m[1])
    const text = (g ? g[1] : m[1]).replace(/\*\*/g, '').trim()
    if (text) items.push({ text, pr: g ? Number(g[2]) : null })
  }
  return items
}

export interface RawRelease {
  tag_name?: string
  published_at?: string | null
  html_url?: string
  body?: string | null
  draft?: boolean
}

/** Release brute GitHub → version affichable ; null pour un brouillon ou une entrée sans étiquette. */
export function toRelease(raw: RawRelease): TrackerRelease | null {
  if (raw.draft || !raw.tag_name) return null
  const day = raw.published_at?.slice(0, 10) ?? null
  return {
    tag: raw.tag_name,
    version: raw.tag_name.replace(/^v/, ''),
    date: day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null,
    url: raw.html_url ?? `${RELEASES_URL}/tag/${raw.tag_name}`,
    items: parseReleaseBody(raw.body)
  }
}
