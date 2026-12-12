import type { MapView } from './types.ts'
import { tileToGame, type TileTransform } from './mapview.ts'

/**
 * Pose des cartes, reprise de la carte interactive de tarkov.dev
 * (github.com/the-hideout/tarkov-dev, src/data/maps.json). Cartes SVG : svgPath, svgLayer,
 * coordinateRotation, svgBounds ou bounds. Labo, Labyrinthe et Brise-glace n'existent qu'en tuiles :
 * transform, tileSize, tilePath et layers ; les tuiles sont assemblées en une image (getMapImage).
 */
export interface SvgView extends MapView {
  svgPath: string
  /** Groupe SVG du rez-de-chaussée : les étages sont masqués */
  layer: string
}
export interface TileView extends MapView {
  tiles: TileTransform & {
    /** Zoom des tuiles assemblées : 2^zoom tuiles de côté */
    zoom: number
    /** Chemin des tuiles de chaque niveau ({z}/{x}/{y}), dans l'ordre de levels */
    paths: string[]
    key: string
  }
}
export type View = SvgView | TileView

export const TILES = 'https://assets.tarkov.dev/maps'

/** Bounds = carré complet des tuiles, quand ceux de tarkov.dev ne correspondent pas à la carte */
function fullSquare(t: TileTransform): MapView['bounds'] {
  const a = tileToGame(t, 0, 0)
  const b = tileToGame(t, t.tileSize, t.tileSize)
  return [
    [a.x, a.z],
    [b.x, b.z]
  ]
}

const ICEBREAKER_LEVELS: [string, string][] = [
  ['Infirmerie', '06_infirmary'],
  ['Salle de contrôle', '00_control_room'],
  ['Salle des machines', '01_engine_room'],
  ['Salle des machines (haut)', '02_engine_room_upper'],
  ['Pompes à carburant (bas)', '03_fuel_pumps_lower'],
  ['Pompes à carburant', '04_fuel_pumps'],
  ['Stockage et sécurité', '05_storage_ecurity'],
  ['Héliport', '07_helipad'],
  ['Gymnase et cantine', '08_gym-canteen'],
  ["Quartiers de l'équipage (bas)", '09_accommodation_lower'],
  ["Quartiers de l'équipage (milieu)", '10_accommodation_mid'],
  ["Quartiers de l'équipage (haut)", '11_accommodation_upper'],
  ['Pont des officiers', '12_officers_deck'],
  ['Escalier (bloqué)', '13_stairs_blocked'],
  ['Passerelle', '14_bridge'],
  ['Toit de la passerelle', '15_bridge_roof']
]
/**
 * Le transform publié pour le Brise-glace ([2, 125, 3.5, 91]) place l'extract hors de l'image.
 * Recalé à la main sur les tuiles : échelle horizontale publiée gardée (2), décalage et échelle
 * verticale ajustés pour que l'extract hélicoptère tombe sur l'héliport et que les portes à clé et
 * objets au sol tombent dans la superstructure (niveaux Héliport et Quartiers de l'équipage).
 */
const icebreakerTiles: TileTransform = {
  transform: [2, 128.4, 1.48, 133.8],
  rotation: 180,
  tileSize: 256
}

export const TILE_VIEWS: Record<string, TileView> = {
  'the-lab': {
    rotation: 270,
    bounds: [
      [-80, -477],
      [-287, -193]
    ],
    levels: ['1er niveau', '2e niveau', 'Sous-sol technique'],
    tiles: {
      key: 'labs_v4',
      transform: [0.575, 281.2, 0.575, 193.7],
      rotation: 270,
      tileSize: 175,
      zoom: 4,
      paths: ['labs_v4/1st', 'labs_v4/2nd', 'labs_v4/technical']
    }
  },
  'the-labyrinth': {
    rotation: 270,
    bounds: [
      [-52, -37],
      [53, 76]
    ],
    tiles: {
      key: 'labyrinth',
      transform: [2.115, 85.5, 2.115, 128],
      rotation: 270,
      tileSize: 256,
      zoom: 4,
      paths: ['labyrinth/main']
    }
  },
  // Les bounds publiés pour le Brise-glace sont ceux de l'Usine (copie) : on prend le carré complet
  icebreaker: {
    rotation: 180,
    bounds: fullSquare(icebreakerTiles),
    levels: ICEBREAKER_LEVELS.map(([n]) => n),
    tiles: {
      key: 'icebreaker',
      ...icebreakerTiles,
      zoom: 4,
      paths: ICEBREAKER_LEVELS.map(([, p]) => `icebreaker/${p}`)
    }
  }
}

/**
 * Vue détaillée des cartes SVG : les tuiles « vues de dessus » de la carte interactive tarkov.dev
 * (tilePath et transform de maps.json, rez-de-chaussée seulement). Même rotation et mêmes bounds que
 * le schéma, les repères tombent donc au même endroit. Rues, Phare et Terminal n'en ont pas.
 */
export const DETAIL_TILES: Record<string, Pick<TileTransform, 'transform'> & { path: string }> = {
  customs: { transform: [0.239, 168.65, 0.239, 136.35], path: 'customs_0.16/main' },
  factory: { transform: [1.629, 119.9, 1.629, 139.3], path: 'factory/main' },
  woods: { transform: [0.1855, 112.95, 0.1855, 167.85], path: 'woods/main_0.16' },
  shoreline: { transform: [0.16, 83.2, 0.16, 111.1], path: 'shoreline/main_summer' },
  reserve: { transform: [0.395, 122, 0.395, 137.65], path: 'reserve/main' },
  interchange: { transform: [0.265, 150.6, 0.265, 134.6], path: 'interchange/main' },
  'ground-zero': { transform: [0.524, 167.3, 0.524, 65.1], path: 'groundzero/main_summer' }
}

/** La vue détaillée d'une carte SVG, sous la forme d'une carte en tuiles ; null s'il n'y en a pas */
export function detailView(name: string, view: View): TileView | null {
  if ('tiles' in view || !Object.hasOwn(DETAIL_TILES, name)) return null
  const { transform, path } = DETAIL_TILES[name]
  return {
    rotation: view.rotation,
    bounds: view.bounds,
    tiles: {
      key: `detail-${name}`,
      transform,
      rotation: view.rotation,
      tileSize: 256,
      zoom: 4,
      paths: [path]
    }
  }
}

export const SVG = 'https://assets.tarkov.dev/maps/svg'
export const VIEWS: Record<string, View> = {
  ...TILE_VIEWS,
  customs: {
    svgPath: `${SVG}/Customs.svg`,
    layer: 'Ground_Level',
    rotation: 180,
    bounds: [
      [698, -307],
      [-372, 237]
    ]
  },
  factory: {
    svgPath: `${SVG}/Factory.svg`,
    layer: 'Ground_Floor',
    rotation: 90,
    bounds: [
      [77, -64.5],
      [-65.5, 67.4]
    ]
  },
  woods: {
    svgPath: `${SVG}/Woods.svg`,
    layer: 'Ground_Level',
    rotation: 180,
    bounds: [
      [646, -914],
      [-761, 442]
    ]
  },
  lighthouse: {
    svgPath: `${SVG}/Lighthouse.svg`,
    layer: 'Ground_Level',
    rotation: 180,
    bounds: [
      [515, -998],
      [-545, 725]
    ]
  },
  shoreline: {
    svgPath: `${SVG}/Shoreline.svg`,
    layer: 'Ground_Level',
    rotation: 180,
    bounds: [
      [504, -415],
      [-1056, 618]
    ]
  },
  reserve: {
    svgPath: `${SVG}/Reserve.svg`,
    layer: 'Ground_Level',
    rotation: 180,
    bounds: [
      [289, -293],
      [-303, 244]
    ]
  },
  interchange: {
    svgPath: `${SVG}/Interchange.svg`,
    layer: 'Ground_Level',
    rotation: 180,
    bounds: [
      [598, -442],
      [-433, 426]
    ]
  },
  'streets-of-tarkov': {
    svgPath: `${SVG}/StreetsOfTarkov.svg`,
    layer: 'Ground_Level',
    rotation: 180,
    bounds: [
      [323, -295],
      [-280, 532]
    ]
  },
  'ground-zero': {
    svgPath: `${SVG}/GroundZero.svg`,
    layer: 'Ground_Level',
    rotation: 180,
    bounds: [
      [249, -124],
      [-99, 364]
    ]
  },
  terminal: {
    svgPath: `${SVG}/Terminal.svg`,
    layer: 'Ground_Level',
    rotation: 180,
    bounds: [
      [463, -580],
      [-433, 475]
    ]
  }
}
/** Variantes qui partagent la carte d'une autre map */
export const ALT_VIEWS: Record<string, string> = {
  'night-factory': 'factory',
  'infected-factory': 'factory',
  'ground-zero-21': 'ground-zero',
  'the-lab-dark': 'the-lab',
  'infected-lab': 'the-lab'
}

/** Écarts voulus avec la carte interactive de tarkov.dev (clé « carte.champ ») et leur raison. */
export const KNOWN_DEVIATIONS: Record<string, string> = {
  'icebreaker.bounds': 'bounds publiés = ceux de l’Usine (copie) : carré complet des tuiles',
  'icebreaker.transform': 'transform publié place l’extract hors de l’image : recalé à la main'
}

/** Une entrée de src/data/maps.json de la carte interactive tarkov.dev (champs utiles seulement). */
export interface UpstreamMap {
  normalizedName: string
  maps?: {
    key?: string
    projection?: string
    coordinateRotation?: number
    bounds?: [[number, number], [number, number]]
    transform?: [number, number, number, number]
    tileSize?: number
    svgPath?: string
    svgLayer?: string
    tilePath?: string
  }[]
}

export interface ViewDrift {
  map: string
  field: string
  ours: unknown
  theirs: unknown
}

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)
const file = (url: string): string => url.slice(url.lastIndexOf('/') + 1)

/**
 * Écarts entre la pose des cartes d'ici et celle de la carte interactive de tarkov.dev, hors
 * écarts voulus (KNOWN_DEVIATIONS). Une carte publiée qu'on ne connaît pas sort en « absente ».
 */
export function compareViews(
  ours: Record<string, View>,
  alt: Record<string, string>,
  upstream: UpstreamMap[],
  ignored: string[] = []
): ViewDrift[] {
  const out: ViewDrift[] = []
  const push = (map: string, field: string, a: unknown, b: unknown): void => {
    if (!same(a, b) && !(`${map}.${field}` in KNOWN_DEVIATIONS))
      out.push({ map, field, ours: a, theirs: b })
  }
  for (const u of upstream) {
    const key = u.normalizedName
    const live = u.maps?.find((m) => m.projection === 'interactive')
    const mine = Object.hasOwn(ours, key) ? ours[key] : undefined
    if (!mine) {
      // Sans version interactive (2D seulement), la carte ne se pose pas : rien à comparer
      if (live && !Object.hasOwn(alt, key) && !ignored.includes(key))
        out.push({ map: key, field: 'absente', ours: null, theirs: key })
      continue
    }
    if (!live) continue
    push(key, 'rotation', mine.rotation, live.coordinateRotation)
    if ('tiles' in mine) {
      push(key, 'transform', mine.tiles.transform, live.transform)
      if (live.tileSize !== undefined) push(key, 'tileSize', mine.tiles.tileSize, live.tileSize)
      push(key, 'bounds', mine.bounds, live.bounds)
    } else {
      push(key, 'bounds', mine.bounds, live.bounds)
      push(key, 'svgPath', file(mine.svgPath), live.svgPath ? file(live.svgPath) : undefined)
      push(key, 'svgLayer', mine.layer, live.svgLayer)
      const detail = Object.hasOwn(DETAIL_TILES, key) ? DETAIL_TILES[key] : undefined
      if (detail && live.transform !== undefined)
        push(key, 'transform', detail.transform, live.transform)
      if (detail && live.tilePath !== undefined)
        push(key, 'tilePath', `${TILES}/${detail.path}/{z}/{x}/{y}.png`, live.tilePath)
    }
  }
  return out
}
