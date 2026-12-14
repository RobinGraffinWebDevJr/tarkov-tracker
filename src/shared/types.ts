import type { MapFloor } from './floors'
import type { RaidClock } from './timers'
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

/** Ce qu'un niveau de zone exige en dehors des objets. */
export interface HideoutLevel {
  level: number
  requirements: HideoutReq[]
  /** Durée de construction en secondes */
  time: number
  /** Niveaux d'autres zones à avoir d'abord */
  stationReqs: { stationId: string; level: number }[]
  /** Niveaux de marchand à avoir (le niveau du joueur n'est pas connu du tracker) */
  traderReqs: { trader: string; level: number }[]
  /** Compétences à avoir (idem) */
  skillReqs: { skill: string; level: number }[]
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
  error?: string /** Données du cache en cours de mise à jour en arrière-plan (jamais écrit sur disque) */
  stale?: boolean
}

/** done = terminée, active = commencée, failed = échouée. Une quête absente n'est pas commencée. */
export type QuestStatus = 'done' | 'active' | 'failed'

/** D'où vient l'état des quêtes enregistré (pour l'afficher et savoir quand il a été importé). */
export interface QuestsImportInfo {
  at: number
  source: 'logs'
  /** Messages de quête lus dans les logs pour le wipe en cours */
  events: number
  /** Début et fin de la période couverte (ms) */
  since: number | null
  until: number | null
}

export interface Progress {
  /** Niveau actuel de chaque zone (0 = non construite) */
  stationLevels: Record<string, number>
  /** Quantité possédée par item */
  inventory: Record<string, number>
  /** État des quêtes par identifiant de quête */
  quests: Record<string, QuestStatus>
  /** Quêtes comptées terminées parce qu'une quête suivante est commencée (aucun message de fin dans les logs) */
  questsInferred: string[]
  questsImport: QuestsImportInfo | null
}

export const emptyProgress = (): Progress => ({
  stationLevels: {},
  inventory: {},
  quests: {},
  questsInferred: [],
  questsImport: null
})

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

export interface ScanPage {
  /** Numéro de page lu dans la pagination du jeu, null s'il n'a pas pu être lu */
  page: number | null
  file: string
  /** Coin haut-gauche de la grille dans l'image, pour la reconnaissance (absent des anciens scans) */
  gx?: number
  gy?: number
}

/** État de la lecture de la fenêtre « Recherche d'objet » (stash). */
export interface SearchScan {
  /** La fenêtre est visible dans la dernière capture */
  active: boolean
  /** Pages enregistrées : une image par page, quelle que soit la vitesse à laquelle tu les tournes */
  pages: ScanPage[]
  /** Page affichée en ce moment, null si inconnue */
  current: number | null
  /** Pages que la pagination a montrées mais qui n'ont pas encore été enregistrées */
  missing: number[]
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
  search: SearchScan
  /** Dernières lignes du journal de la session (le journal complet est dans scan.log, dans le dossier de la session) */
  log: string[]
}

/** Un objet du jeu, pour la reconnaissance dans la grille du stash. */
export interface CatalogEntry {
  id: string
  name: string
  shortName: string
  /** Taille en cases */
  w: number
  h: number
  /** Taille maximale d'une pile (1 = objet qui ne s'empile pas) */
  stack: number
  /** Types de tarkov.dev : ammo, ammoBox, grenade, mods, gun, keys, barter… */
  types: string[]
  /** Image de l'objet sur une grille de cases, chez tarkov.dev */
  gridUrl: string
}

export interface CatalogData {
  mode: GameMode
  items: CatalogEntry[]
  fetchedAt: number
  error?: string
}

/** Un objet du flea market, avec les prix utiles à l'affichage. Prix en roubles. */
export interface MarketItem {
  id: string
  name: string
  shortName: string
  iconLink: string | null
  /** Taille en cases : sert au prix par case */
  slots: number
  avg24h: number | null
  low24h: number | null
  high24h: number | null
  /** Variation du prix sur 48 h, en % (null si inconnue) */
  change48hPct: number | null
  /** Nombre d'offres en vente : une liquidité faible veut dire qu'il se vend mal */
  offers: number
  /** Types de tarkov.dev (barter, keys, meds, provisions…) */
  types: string[]
  /** Vendable sur le flea (faux pour les objets réservés aux marchands ou aux quêtes) */
  onFlea: boolean
}

export interface MarketData {
  mode: GameMode
  items: MarketItem[]
  fetchedAt: number
  fromCache: boolean
  error?: string /** Données du cache en cours de mise à jour en arrière-plan (jamais écrit sur disque) */
  stale?: boolean
}

/** Un objet demandé par un objectif de quête. */
export interface TaskObjectiveItem {
  id: string
  name: string
  iconLink: string | null
  /** Objet de quête (n'existe pas sur le flea) */
  questItem: boolean
}

export interface TaskObjective {
  id: string
  /** visit, shoot, giveItem, findItem, plantItem, extract, mark… */
  type: string
  /** Texte de l'objectif, en français */
  text: string
  count: number | null
  optional: boolean
  /** Objet à ramener en raid (trouvé en raid) */
  foundInRaid: boolean
  /** Objets acceptés (vide si trop nombreux : voir itemChoices) */
  items: TaskObjectiveItem[]
  /** Nombre d'objets différents acceptés, quand la liste est trop longue pour être affichée */
  itemChoices: number
  /** Cartes concernées (noms français) */
  maps: string[]
  /** L'objectif a une position connue sur la carte */
  located: boolean
}

/** Une quête du jeu, avec ce qu'il faut pour l'afficher et déduire ses prérequis. */
export interface QuestTask {
  id: string
  name: string
  traderId: string
  trader: string
  minLevel: number
  /** Quêtes à terminer avant celle-ci */
  requires: string[]
  objectives: TaskObjective[]
  /** Cartes de la quête (toutes celles de ses objectifs) */
  maps: string[]
  experience: number
  /** Peut être recommencée après l'avoir terminée */
  restartable: boolean
  /** Any, USEC ou BEAR */
  faction: string
  wikiLink: string | null
}

export interface TasksData {
  mode: GameMode
  tasks: QuestTask[]
  fetchedAt: number
  fromCache: boolean
  error?: string /** Données du cache en cours de mise à jour en arrière-plan (jamais écrit sur disque) */
  stale?: boolean
}

export type QuestEventKind = 'start' | 'fail' | 'done'

/** Un message de quête du jeu : début, échec ou fin. */
export interface QuestEvent {
  id: string
  kind: QuestEventKind
  /** Heure du message (ms) */
  at: number
}

/** Résultat de la lecture des logs, à valider par l'utilisateur avant d'être appliqué. */
export interface QuestLogImport {
  ok: boolean
  /** L'utilisateur a fermé la fenêtre de choix du dossier */
  canceled?: boolean
  error?: string
  dir: string
  /** Fichiers de notifications lus */
  files: number
  /** Messages de quête distincts lus, tous wipes confondus */
  totalEvents: number
  /** Messages de quête écartés parce qu'ils viennent de l'autre mode ou d'une session au mode inconnu */
  otherMode: number
  /** Modes (autres que celui demandé) dans lesquels les logs contiennent des quêtes */
  otherModes: GameMode[]
  /** Wipes repérés avant le dernier (une quête terminée puis recommencée = nouveau wipe) */
  wipes: number
  /** Messages du wipe en cours, début et fin de la période */
  events: number
  since: number | null
  until: number | null
  quests: Record<string, QuestStatus>
  inferred: string[]
  /** Quêtes des logs que les données de tarkov.dev ne connaissent pas */
  unknown: number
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
  /** Une vue détaillée (tuiles) existe en plus du schéma */
  detail?: boolean
  /** Hauteurs des étages, pour choisir le niveau d'après une capture */
  floors?: MapFloor[]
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

export type KeyRarity = 'tres-rare' | 'rare' | 'peu-courante' | 'courante'

/** Clé d'une carte : portes ouvertes et loot qui peut s'y trouver (estimation, voir mapkeys.ts) */
export interface MapKey {
  id: string
  name: string
  shortName: string
  iconLink: string | null
  /** Clé marquée : ouvre une pièce à fort loot */
  marked: boolean
  uses: number | null
  /** Prix moyen sur 24 h au marché ; null si la clé n'y est pas vendue */
  price: number | null
  offers: number | null
  rarity: KeyRarity
  doors: { x: number; y: number; z: number; type: string }[]
  loot: {
    /** Points d'apparition de loot au sol à proximité d'une porte */
    spots: number
    items: { name: string; price: number; spots: number }[]
    containers: { name: string; count: number }[]
  }
}

/** Objet qui peut apparaître au sol sur une carte, avec ses points d'apparition (sans probabilité) */
export interface MapLootItem {
  id: string
  name: string
  shortName: string
  iconLink: string | null
  /** Prix de base */
  price: number
  /** tarkov.dev : n'apparaît que dans les pièces à clé marquée */
  markedOnly: boolean
  /** keys : clés des portes proches du point (estimation) ; absent = accès libre */
  spots: { x: number; y: number; z: number; keys?: string[] }[]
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
  /** Clés qui ouvrent une porte ou un conteneur sur cette carte */
  keys: MapKey[]
  /** Loot au sol qui peut apparaître sur cette carte, objets précieux d'abord */
  loot: MapLootItem[]
  /** Points d'apparition PMC, pour choisir d'où part le tracé */
  spawns: { x: number; y: number; z: number }[]
  view: MapView | null
}

export interface MapsData {
  mode: GameMode
  maps: MapInfo[]
  fetchedAt: number
  fromCache: boolean
  error?: string /** Données du cache en cours de mise à jour en arrière-plan (jamais écrit sur disque) */
  stale?: boolean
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
  /** Clés exigées (ids d'objets) : une seule par groupe suffit */
  requiredKeys?: string[][]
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

export interface QuestRewards {
  xp?: number
  items: { name: string; count: number }[]
  /** Réputation auprès des marchands (ex. +0,02) */
  standing: { trader: string; value: number }[]
  skills: { skill: string; level: number }[]
  /** Objets débloqués chez un marchand, recettes, accès à un marchand */
  unlocks: string[]
}

export interface Quest {
  id: string
  name: string
  /** Nom anglais quand le français vient de notre traduction (recherche, wiki) */
  nameEn?: string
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
  /** Récompenses prévues à la fin de la quête (le jeu les affiche, pas les logs) */
  rewards?: QuestRewards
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
  error?: string /** Données du cache en cours de mise à jour en arrière-plan (jamais écrit sur disque) */
  stale?: boolean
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
  /** Raid en cours lu dans les logs, pour le minuteur */
  raid: RaidClock | null
  lastEvent: string | null
  questsUpdated: number
  message: string
  /** Réseau en direct pendant un raid (non conservé) */
  live: { ping: number | null; lose: number | null; connected: boolean; at: string | null }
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
