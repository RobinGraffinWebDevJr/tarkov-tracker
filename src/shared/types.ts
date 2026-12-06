import type { PriceItem, PriceSummary } from './pricecheck'
import type { KeepReason } from './keep'
export type GameMode = 'regular' | 'pve'

export type ReqKind = 'flea' | 'trader' | 'fir' | 'currency'

export interface HideoutReq {
  itemId: string
  name: string
  shortName: string
  iconLink: string | null
  count: number
  /** fir = à trouver en raid, flea = achetable sur le marché, trader = achetable chez un marchand uniquement, currency = roubles/dollars/euros */
  kind: ReqKind
  /** Prix moyen unitaire en roubles (null si inconnu) */
  unitPrice: number | null
  priceSource: 'flea-avg' | 'flea-low' | 'trader' | 'base' | null
}

export interface HideoutLevel {
  level: number
  requirements: HideoutReq[]
}

export interface HideoutStation {
  id: string
  name: string
  imageLink: string | null
  levels: HideoutLevel[]
}

export interface HideoutData {
  mode: GameMode
  stations: HideoutStation[]
  fetchedAt: number
  /** true si les données viennent du cache disque (API injoignable ou cache encore frais) */
  fromCache: boolean
  error?: string
}

export interface Progress {
  /** Niveau actuel de chaque zone (0 = non construite) */
  stationLevels: Record<string, number>
  /** Quantité possédée par item */
  inventory: Record<string, number>
}

export const emptyProgress = (): Progress => ({ stationLevels: {}, inventory: {} })

export interface UpdateState {
  kind: 'disabled' | 'up-to-date' | 'available' | 'downloading' | 'failed'
  version: string
  /** Dernière version publiée (available, downloading) */
  latest?: string
  /** Raison de l'état : pourquoi désactivée, erreur de vérification ou d'installation */
  message?: string
  /** Heure de la dernière vérification terminée (ms) */
  checkedAt?: number
}

export interface ScanStatus {
  running: boolean
  /** Fenêtre du jeu trouvée dans la dernière capture */
  found: boolean
  width: number
  height: number
  /** Captures faites / images enregistrées sur disque pendant cette session */
  frames: number
  saved: number
  /** Image noire : le jeu est en plein écran exclusif, la capture ne voit rien */
  black: boolean
  dir: string
  message: string
  /** Aperçu (data URL) de la dernière capture */
  preview: string | null
}

/** unknown : tarkov.dev ne précise pas qui peut sortir (ex. Usine de nuit) */
export type Faction = 'pmc' | 'scav' | 'shared' | 'unknown'

/** Comment poser la carte SVG de tarkov.dev sur les coordonnées du jeu (x, z). */
export interface MapView {
  /** Rotation en degrés appliquée aux coordonnées du jeu */
  rotation: number
  /** Coins de l'image en coordonnées du jeu : [[x, z], [x, z]] */
  bounds: [[number, number], [number, number]]
  /** Niveaux affichables (cartes à plusieurs étages) : le premier est celui par défaut */
  levels?: string[]
}

export interface MapExtract {
  id: string
  name: string
  faction: Faction
  x: number
  z: number
}

export interface MapTransit {
  id: string
  name: string
  /** Map d'arrivée */
  target: string | null
  x: number
  z: number
}

export interface MapBoss {
  id: string
  name: string
  /** 0 à 1 */
  chance: number
  zones: string[]
}

export interface MapInfo {
  id: string
  normalizedName: string
  name: string
  raidDuration: number
  players: string
  wiki: string | null
  extracts: MapExtract[]
  transits: MapTransit[]
  bosses: MapBoss[]
  view: MapView | null
}

export interface MapsData {
  mode: GameMode
  maps: MapInfo[]
  fetchedAt: number
  fromCache: boolean
  error?: string
}

export interface MapPoint {
  x: number
  z: number
}

/** Zone d'un objectif (aller à, marquer, poser, éliminer dans la zone) */
export interface QuestZone {
  map: string
  outline: MapPoint[]
  x: number
  z: number
  /** Hauteur du centre, pour indiquer un étage */
  y: number
}

export interface QuestObjective {
  id: string
  text: string
  type: string
  optional: boolean
  /** Prérequis cachés (clé, arme ou tenue imposées, distance…), en français */
  needs?: string[]
  zones: QuestZone[]
  /** Emplacements possibles d'un objet de quête */
  points: (MapPoint & { map: string; y: number })[]
  /** Objets à remettre, poser ou marquer : un seul parmi la liste suffit */
  items?: string[]
  count?: number
  foundInRaid?: boolean
  /** Maps où l'objectif se fait (vide : n'importe où) */
  maps?: string[]
}

export type QuestFaction = 'Any' | 'BEAR' | 'USEC'

export interface QuestRequirement {
  id: string
  /** Statuts de la quête requise qui débloquent celle-ci : complete, active, failed */
  status: string[]
}

export interface Quest {
  id: string
  name: string
  traderId: string
  minLevel: number
  faction: QuestFaction
  kappa: boolean
  lightkeeper: boolean
  wiki: string | null
  /** Map principale de la quête (id de map), null si plusieurs ou aucune */
  map: string | null
  requires: QuestRequirement[]
  /** Clés à avoir sur soi pour la quête, en français */
  needs?: string[]
  objectives: QuestObjective[]
}

export interface Trader {
  id: string
  name: string
  imageLink: string | null
}

export interface QuestMediaView {
  /** Dossier où le joueur dépose les images */
  folder: string
  wikiUrl: string
  /** src : image lue (data URL), null tant que le fichier n'est pas dans le dossier */
  images: { file: string; caption: string; src: string | null }[]
}

export interface QuestsData {
  mode: GameMode
  quests: Quest[]
  /** Dans l'ordre du jeu */
  traders: Trader[]
  fetchedAt: number
  fromCache: boolean
  error?: string
}

export interface QuestProgress {
  level: number
  faction: 'BEAR' | 'USEC'
  /** Quêtes terminées */
  done: string[]
  /** Quêtes en cours (affichées sur la carte) */
  active: string[]
}

export const emptyQuestProgress = (): QuestProgress => ({
  level: 1,
  faction: 'USEC',
  done: [],
  active: []
})

/** Raccourci prix (voir main/pricecheck.ts) */
export interface PriceCheckSettings {
  enabled: boolean
  /** Accélérateur Electron, ex. F7 ou Alt+Q */
  accelerator: string
  /** Mode dont on affiche les prix */
  mode: GameMode
}

export interface PriceCheckResult {
  status: 'reading' | 'ok' | 'notfound' | 'error'
  /** Texte lu (ou message d'erreur) */
  text: string
  ms: number
  /** Date des prix (ms) */
  pricesAt: number
  item?: PriceItem
  /** Ressemblance entre le texte lu et le nom, 0 à 1 */
  score?: number
  /** Nombre d'autres objets portant le même nom */
  variants?: number
  summary?: PriceSummary
  /** Pourquoi garder l'objet (vide : rien ne le demande) */
  keep?: KeepReason[]
}

/** Suivi automatique par les logs du jeu (voir main/gamelog.ts) */
export interface GameLogSettings {
  enabled: boolean
  /** Dossier Logs choisi à la main, null = détection automatique */
  logsPath: string | null
  /** Ouvrir la carte de la map au chargement d'un raid */
  openMap: boolean
}

export interface GameLogStatus {
  watching: boolean
  logsPath: string | null
  /** Session de jeu suivie (dossier log_…) */
  folder: string | null
  mode: GameMode | null
  /** Map du dernier raid (nom normalisé tarkov.dev) */
  map: string | null
  inRaid: boolean
  lastEvent: string | null
  questsUpdated: number
  message: string
}

/** Alerte de prix vue par l'interface : l'alerte et le prix courant de l'objet */
export interface PriceAlertView {
  id: string
  itemId: string
  name: string
  iconLink: string | null
  target: number | null
  dropPercent: number | null
  /** Prix courant (null si l'objet n'a pas de prix) */
  price: number | null
  fired: boolean
  firedAt: number | null
}

export interface PriceAlertHit {
  name: string
  message: string
}

export interface PriceSearchItem {
  id: string
  name: string
  iconLink: string | null
  price: number | null
}
