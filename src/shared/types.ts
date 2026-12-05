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
  svgPath: string
  /** Groupe SVG du rez-de-chaussée : les étages sont masqués */
  layer: string
  /** Rotation en degrés appliquée aux coordonnées du jeu */
  rotation: number
  /** Coins de l'image en coordonnées du jeu : [[x, z], [x, z]] */
  bounds: [[number, number], [number, number]]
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
