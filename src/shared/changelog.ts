/**
 * Changelog du jeu, lu sur la page « Changelog » du wiki Escape from Tarkov (API MediaWiki).
 * Texte du wiki sous licence CC BY-NC-SA : la source est toujours affichée et liée.
 * Logique pure, testée sans réseau.
 */

export const CHANGELOG_PAGE = 'Changelog'
export const CHANGELOG_URL = 'https://escapefromtarkov.fandom.com/wiki/Changelog'
/** Notes de patch officielles, en français (liste des actualités : pas d'adresse stable par patch) */
export const OFFICIAL_NEWS_FR = 'https://www.escapefromtarkov.com/news?lang=fr'
export const CHANGELOG_LICENSE = 'CC BY-NC-SA'

export type ChangeKind = 'changes' | 'fixes' | 'other'

export interface ChangeItem {
  title: string
  /** Premier paragraphe nettoyé (peut être vide) */
  text: string
  /** Gros ajout : quête, carte, planque, marchand, événement… */
  highlight: boolean
}

export interface ChangelogEntry {
  /** « 1.3.5.1.48982 » */
  build: string
  /** Date telle qu'écrite sur le wiki (« 9 December 2026 ») */
  date: string
  /** Date ISO (YYYY-MM-DD), null si illisible */
  iso: string | null
  changes: ChangeItem[]
  fixes: ChangeItem[]
  other: ChangeItem[]
}

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december'
]

/** « 9 December 2026 » → « 2026-12-09 » ; null si le format est inattendu. */
export function isoDate(text: string): string | null {
  const m = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(text.trim())
  if (!m) return null
  const month = MONTHS.indexOf(m[2].toLowerCase())
  if (month < 0) return null
  const [year, day] = [Number(m[3]), Number(m[1])]
  // Jour hors du mois (31 février, 0…) : date refusée plutôt qu'affichée fausse
  if (day < 1 || day > new Date(Date.UTC(year, month + 1, 0)).getUTCDate()) return null
  return `${m[3]}-${String(month + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`
}

const MOIS_FR = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre'
]

/** « 2026-12-09 » → « 9 décembre 2026 » ; null si la date est illisible. */
export function dateFr(iso: string | null): string | null {
  const m = iso ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso) : null
  if (!m || Number(m[2]) < 1 || Number(m[2]) > 12) return null
  const day = Number(m[3])
  return `${day === 1 ? '1er' : day} ${MOIS_FR[Number(m[2]) - 1]} ${m[1]}`
}

/**
 * Rubrique d'une puce écrite directement sous la version (correctifs rapides) d'après son premier mot :
 * « Fixed… » = correctif, « Added… / Reworked… » = changement ; le reste reste en « divers ».
 */
export function kindOfBullet(text: string): ChangeKind {
  if (/^fix(ed|es)?\b/i.test(text)) return 'fixes'
  if (
    /^(added|add|new|introduced|reworked|improved|changed|reverted|updated|increased|decreased|adjusted|optimi[sz]ed)\b/i.test(
      text
    )
  )
    return 'changes'
  return 'other'
}

/** Retire le balisage wiki : liens, gras, italique, modèles, références, HTML. */
export function cleanWiki(text: string): string {
  return text
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<ref[^>]*\/>/gi, '')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/\[\[(?:File|Image):[^\]]*\]\]/gi, '')
    .replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g, '$2')
    .replace(/\[\[([^\]]*)\]\]/g, '$1')
    .replace(/\[https?:\/\/\S+\s+([^\]]+)\]/g, '$1')
    .replace(/'{2,}/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*;$/, '')
    .trim()
}

/** Mots qui signalent un gros ajout (en anglais : le wiki est en anglais). */
const HIGHLIGHT =
  /\b(new|added|add|introduc\w*|quests?|tasks?|maps?|locations?|hideout|traders?|events?|expansion|wipe|reworks?|raid|boss(?:es)?|weapons?)\b/i

export const isHighlight = (title: string): boolean => HIGHLIGHT.test(title)

const HEADING = /^(={2,6})\s*(.*?)\s*\1\s*$/
const VERSION = /^(\d+(?:\.\d+){3,4})\s*\((.+)\)$/

function kindOf(title: string): ChangeKind {
  const t = title.trim().toLowerCase()
  if (t === 'changes' || t === 'added' || t === 'additions') return 'changes'
  if (t === 'fixes' || t === 'bug fixes') return 'fixes'
  return 'other'
}

/** Découpe le wikitext d'une section de version (titre inclus) en entrée structurée. */
export function parseVersionSection(wikitext: string): ChangelogEntry | null {
  const lines = wikitext.split(/\r?\n/)
  let entry: ChangelogEntry | null = null
  let kind: ChangeKind = 'other'
  let current: { title: string; body: string[] } | null = null

  const add = (item: ChangeItem): void => {
    if (entry && item.title)
      entry[kind].push({ ...item, highlight: kind === 'changes' && item.highlight })
  }
  const flush = (): void => {
    if (current) {
      const first = current.body.map((l) => l.trim()).find((l) => l.length > 0)
      const text = first ? cleanWiki(first.replace(/^[*#:;]+\s*/, '')) : ''
      const title = cleanWiki(current.title)
      add({ title, text, highlight: isHighlight(title) })
    }
    current = null
  }

  for (const line of lines) {
    const h = HEADING.exec(line)
    if (!h) {
      if (current) current.body.push(line)
      else if (entry) {
        // Puce directement sous « Changes » / « Fixes » : une entrée chacune
        const bullet = /^\*\s*(.+)$/.exec(line)
        if (bullet) {
          const title = cleanWiki(bullet[1])
          const saved = kind
          // Sous « Changes » / « Fixes » la rubrique est déjà donnée ; sinon on la déduit de la phrase
          if (kind === 'other') kind = kindOfBullet(title)
          add({ title, text: '', highlight: isHighlight(title) })
          kind = saved
        }
      }
      continue
    }
    const level = h[1].length
    if (level === 2) {
      const v = VERSION.exec(cleanWiki(h[2]))
      flush()
      if (!v) return entry
      entry = { build: v[1], date: v[2], iso: isoDate(v[2]), changes: [], fixes: [], other: [] }
      kind = 'other'
    } else if (!entry) {
      continue
    } else if (level === 3) {
      flush()
      kind = kindOf(cleanWiki(h[2]))
    } else if (level === 4) {
      flush()
      current = { title: h[2], body: [] }
    } else if (current) {
      // Sous-sections plus profondes : leur titre complète le texte de l'entrée
      current.body.push(cleanWiki(h[2]))
    }
  }
  flush()
  return entry
}

export interface VersionSectionRef {
  /** Numéro de section MediaWiki */
  index: string
  build: string
  date: string
}

/** Sections de niveau 2 qui sont des versions (« 1.3.5.1.48982 (9 December 2026) »), dans l'ordre de la page. */
export function versionSections(
  sections: { index: string; level: string | number; line: string }[]
): VersionSectionRef[] {
  const out: VersionSectionRef[] = []
  for (const s of sections) {
    if (Number(s.level) !== 2) continue
    const m = VERSION.exec(cleanWiki(s.line))
    if (m) out.push({ index: s.index, build: m[1], date: m[2] })
  }
  return out
}

export interface ChangelogData {
  entries: ChangelogEntry[]
  /** Build le plus récent du changelog */
  latestBuild: string | null
  fetchedAt: number
  fromCache: boolean
  error?: string
  stale?: boolean
}

export const emptyChangelog = (error: string): ChangelogData => ({
  entries: [],
  latestBuild: null,
  fetchedAt: 0,
  fromCache: true,
  error
})
