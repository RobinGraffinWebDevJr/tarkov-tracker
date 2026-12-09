/**
 * Registre des données écrites à la main (donc qui vieillissent à chaque patch) et des sources
 * distantes sondées par `tools/check-data.ts`. Le détail des campagnes de mise à jour est dans
 * docs/donnees-statiques.md. Logique pure, testée sans réseau.
 */
import { isNewer } from './version.ts'

export interface StaticData {
  id: string
  label: string
  /** Fichiers du dépôt qui contiennent la donnée */
  files: string[]
  /** D'où elle vient */
  source: string
  /** Pages du wiki dont l'horodatage de révision signale un changement (vérifiable par script) */
  wikiPages: string[]
  /** auto : le script sait la comparer à une source ; manual : une campagne de mise à jour est nécessaire */
  method: 'auto' | 'manual'
  /** Dernière vérification complète (YYYY-MM-DD) */
  verifiedAt: string
  /** Build du jeu au moment de la vérification (null : non relevé) */
  gameBuild: string | null
  /** Au-delà de ce nombre de jours sans vérification, elle est « en retard » */
  cadenceDays: number
  /** Campagne de mise à jour à suivre (docs/donnees-statiques.md) */
  campaign: string
}

export const STATIC_DATA: StaticData[] = [
  {
    id: 'skills',
    label: 'Compétences et maîtrise d’armes',
    files: ['src/shared/skills.ts', 'src/shared/skillnames.ts'],
    source: 'Wiki : Character skills, Weapon mastery (traduit)',
    wikiPages: ['Character skills', 'Weapon mastery'],
    method: 'manual',
    verifiedAt: '2026-12-06',
    gameBuild: null,
    cadenceDays: 45,
    campaign: 'competences'
  },
  {
    id: 'story',
    label: 'Histoire (10 chapitres)',
    files: ['src/shared/story/model.ts', 'src/shared/story/chapters'],
    source: 'Wiki : une page par chapitre (rédigé en français)',
    wikiPages: [
      'Accidental Witness',
      'Batya',
      'Blue Fire',
      'Boreas',
      'Falling Skies',
      'The Labyrinth (story chapter)',
      'The Ticket',
      'The Unheard',
      'They Are Already Here',
      'Tour'
    ],
    method: 'manual',
    verifiedAt: '2026-12-06',
    gameBuild: null,
    cadenceDays: 45,
    campaign: 'histoire'
  },
  {
    id: 'story-places',
    label: 'Positions des étapes d’histoire',
    files: ['src/shared/story/places.ts'],
    source: 'Portes et extracts tarkov.dev, mod ManimalTerminal, carte interactive',
    wikiPages: [],
    method: 'manual',
    verifiedAt: '2026-12-08',
    gameBuild: null,
    cadenceDays: 30,
    campaign: 'positions'
  },
  {
    id: 'fr-dictionary',
    label: 'Traductions françaises (dictionnaire et motifs)',
    files: ['src/shared/fr/dictionary.ts', 'src/shared/questfr.ts'],
    source: 'tarkov.dev (textes restés en anglais), relu à la main',
    wikiPages: [],
    method: 'auto',
    verifiedAt: '2026-12-07',
    gameBuild: null,
    cadenceDays: 30,
    campaign: 'traductions'
  },
  {
    id: 'map-views',
    label: 'Cartes : bounds et rotation en dur',
    files: ['src/main/maps.ts'],
    source: 'Carte interactive tarkov.dev et json.tarkov.dev (maps)',
    wikiPages: [],
    method: 'auto',
    verifiedAt: '2026-12-08',
    gameBuild: null,
    cadenceDays: 30,
    campaign: 'cartes'
  },
  {
    id: 'item-tiers',
    label: 'Classes d’armure et paliers de pénétration',
    files: ['src/shared/itemtier.ts'],
    source: 'Règles du jeu (classes 1 à 6)',
    wikiPages: ['Armor vests'],
    method: 'manual',
    verifiedAt: '2026-12-06',
    gameBuild: null,
    cadenceDays: 90,
    campaign: 'objets'
  },
  {
    id: 'quest-media',
    label: 'Images de lieux de quêtes (légendes)',
    files: ['src/shared/questmedia.ts'],
    source: 'Wiki (captures non livrées, enregistrées par le joueur)',
    wikiPages: [],
    method: 'manual',
    verifiedAt: '2026-12-06',
    gameBuild: null,
    cadenceDays: 90,
    campaign: 'images-quetes'
  },
  {
    id: 'boss-icons',
    label: 'Icônes d’appli : filtre des boss',
    files: ['src/shared/bossicons.ts'],
    source: 'Portraits de boss tarkov.dev (filtre en dur)',
    wikiPages: [],
    method: 'auto',
    verifiedAt: '2026-12-07',
    gameBuild: null,
    cadenceDays: 60,
    campaign: 'objets'
  }
]

export type StaleReason =
  | { kind: 'cadence'; days: number; limit: number }
  | { kind: 'wiki'; page: string; revisedAt: string }
  | { kind: 'build'; from: string | null; to: string }
  | { kind: 'date'; value: string }

const DAY_MS = 24 * 3600 * 1000

/** Jours entiers entre deux dates ISO (YYYY-MM-DD) ; null si l'une est illisible. */
export function daysBetween(from: string, to: string): number | null {
  const a = Date.parse(`${from}T00:00:00Z`)
  const b = Date.parse(`${to}T00:00:00Z`)
  if (Number.isNaN(a) || Number.isNaN(b)) return null
  return Math.floor((b - a) / DAY_MS)
}

/**
 * Pourquoi une donnée fixe est à revérifier. Vide : à jour.
 * - cadence : trop longtemps sans vérification ;
 * - wiki : une page source a été modifiée après la dernière vérification (jour de vérification exclu) ;
 * - build : le jeu a changé de build depuis (seulement si la vérification a noté un build).
 */
export function staleReasons(
  d: StaticData,
  ctx: { today: string; wikiRevisions?: Record<string, string> | null; latestBuild?: string | null }
): StaleReason[] {
  const out: StaleReason[] = []
  const age = daysBetween(d.verifiedAt, ctx.today)
  if (age === null) out.push({ kind: 'date', value: d.verifiedAt })
  else if (age > d.cadenceDays) out.push({ kind: 'cadence', days: age, limit: d.cadenceDays })
  for (const page of d.wikiPages) {
    const rev = ctx.wikiRevisions?.[page]
    if (rev && rev.slice(0, 10) > d.verifiedAt) out.push({ kind: 'wiki', page, revisedAt: rev })
  }
  const latest = ctx.latestBuild
  if (latest && d.gameBuild && isNewer(latest, d.gameBuild))
    out.push({ kind: 'build', from: d.gameBuild, to: latest })
  return out
}

export function describeReason(r: StaleReason): string {
  switch (r.kind) {
    case 'cadence':
      return `non vérifiée depuis ${r.days} jours (limite ${r.limit})`
    case 'wiki':
      return `page « ${r.page} » modifiée le ${r.revisedAt.slice(0, 10)}`
    case 'build':
      return `nouveau build du jeu ${r.to} (vérifiée sur ${r.from ?? 'inconnu'})`
    case 'date':
      return `date de vérification illisible (« ${r.value} »)`
  }
}

/** Sources distantes sondées par le script d'audit. */
export interface RemoteSource {
  id: string
  url: string
  kind: 'json' | 'binary'
  /** Champs attendus (pour un JSON) : chemin « a.b » ou « * » = au moins une entrée */
  fields?: string[]
  /** Chemin (« data.tasks ») dont les valeurs sont des objets portant `fields` (cas « data: { id: {…} } ») */
  collection?: string
  /** Indispensable : un échec fait échouer l'audit */
  required: boolean
}

export const REMOTE_SOURCES: RemoteSource[] = [
  {
    id: 'hideout',
    url: 'https://json.tarkov.dev/regular/hideout',
    kind: 'json',
    collection: 'data',
    fields: ['id', 'name', 'imageLink', 'levels'],
    required: true
  },
  {
    id: 'hideout-pve',
    url: 'https://json.tarkov.dev/pve/hideout',
    kind: 'json',
    collection: 'data',
    fields: ['id', 'name', 'imageLink', 'levels'],
    required: true
  },
  {
    id: 'tasks',
    url: 'https://json.tarkov.dev/regular/tasks',
    kind: 'json',
    collection: 'data.tasks',
    fields: ['id', 'name', 'objectives'],
    required: true
  },
  {
    id: 'maps',
    url: 'https://json.tarkov.dev/regular/maps',
    kind: 'json',
    collection: 'data.maps',
    fields: ['id', 'normalizedName'],
    required: true
  },
  {
    id: 'items',
    url: 'https://json.tarkov.dev/regular/items',
    kind: 'json',
    collection: 'data.items',
    fields: ['id', 'name', 'shortName'],
    required: true
  },
  {
    id: 'asset',
    url: 'https://assets.tarkov.dev/station-library.png',
    kind: 'binary',
    required: true
  },
  {
    id: 'wiki-api',
    url: 'https://escapefromtarkov.fandom.com/api.php?action=query&titles=Changelog&prop=revisions&rvprop=timestamp&format=json',
    kind: 'json',
    fields: ['query'],
    required: false
  }
]
