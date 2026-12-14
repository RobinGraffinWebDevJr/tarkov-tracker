/**
 * Étages d'une carte, d'après la carte interactive tarkov.dev (maps.json) : à chaque étage, des
 * tranches de hauteur (y du jeu), parfois limitées à des rectangles (un bâtiment).
 */
export interface FloorExtent {
  height: [number, number]
  /** Rectangles [[x, z], [x, z]] ; vide = toute la carte */
  boxes: [[number, number], [number, number]][]
}

export interface MapFloor {
  name: string
  /** Groupe du plan SVG à montrer ; null pour une carte en tuiles */
  layer: string | null
  /** Indice du niveau d'une carte en tuiles ; null pour un plan SVG */
  level: number | null
  extents: FloorExtent[]
}

export interface UpstreamFloor {
  name?: string
  svgLayer?: string
  tilePath?: string
  extents?: { height?: number[]; bounds?: unknown[] }[]
}

const FRENCH: Record<string, string> = {
  '2nd Floor': '2e niveau',
  '3rd Floor': '3e niveau',
  '4th Floor': '4e niveau',
  '5th Floor': '5e niveau',
  Underground: 'Sous-sol',
  Bunkers: 'Bunkers',
  Tunnels: 'Tunnels',
  Garage: 'Garage'
}

const point = (p: unknown): [number, number] | null =>
  Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])
    ? [p[0] as number, p[1] as number]
    : null

function extentsOf(layer: UpstreamFloor): FloorExtent[] {
  return (layer.extents ?? []).flatMap((e) => {
    const [min, max] = e.height ?? []
    if (!Number.isFinite(min) || !Number.isFinite(max)) return []
    const boxes = (e.bounds ?? []).flatMap((b): FloorExtent['boxes'] => {
      if (!Array.isArray(b)) return []
      const a = point(b[0])
      const c = point(b[1])
      return a && c ? [[a, c]] : []
    })
    // Des rectangles annoncés mais illisibles : mieux vaut ignorer la tranche que l'étendre à tout
    if ((e.bounds?.length ?? 0) > 0 && boxes.length === 0) return []
    return [{ height: [min, max] as [number, number], boxes }]
  })
}

/**
 * Les étages qu'on sait afficher : un groupe du plan SVG, ou un niveau de tuiles déjà connu
 * (`tilePaths`, dans l'ordre des niveaux). Les autres sont ignorés.
 */
export function parseFloors(layers: UpstreamFloor[], tilePaths: string[] | null): MapFloor[] {
  return layers.flatMap((l): MapFloor[] => {
    const extents = extentsOf(l)
    if (!extents.length) return []
    const level = tilePaths ? tilePaths.findIndex((p) => l.tilePath?.includes(`/${p}/{z}/`)) : null
    if (level !== null && level < 0) return []
    const layer = tilePaths ? null : (l.svgLayer ?? null)
    if (!tilePaths && !layer) return []
    const name = l.name ?? ''
    return [{ name: FRENCH[name] ?? name, layer, level, extents }]
  })
}

const between = (v: number, a: number, b: number): boolean =>
  v >= Math.min(a, b) && v <= Math.max(a, b)

/** L'étage où se trouve un point ; null = rez-de-chaussée (ou étage qu'on ne sait pas montrer) */
export function floorAt(floors: MapFloor[], x: number, y: number, z: number): MapFloor | null {
  return (
    floors.find((f) =>
      f.extents.some(
        (e) =>
          y >= e.height[0] &&
          y < e.height[1] &&
          (e.boxes.length === 0 ||
            e.boxes.some(([a, b]) => between(x, a[0], b[0]) && between(z, a[1], b[1])))
      )
    ) ?? null
  )
}

/** Choix du menu « Niveau » : ceux des tuiles, sinon le rez-de-chaussée puis les étages du plan */
export function levelNames(levels: string[] | undefined, floors: MapFloor[]): string[] {
  if (levels) return levels
  const svg = floors.filter((f) => f.layer)
  return svg.length ? ['Rez-de-chaussée', ...svg.map((f) => f.name)] : []
}

/** Numéro de niveau à afficher pour un point */
export function levelAt(floors: MapFloor[], x: number, y: number, z: number): number {
  const floor = floorAt(floors, x, y, z)
  if (!floor) return 0
  return floor.level ?? floors.filter((f) => f.layer).indexOf(floor) + 1
}

export interface UpstreamGroup {
  normalizedName: string
  maps?: { projection?: string; layers?: UpstreamFloor[] }[]
}

/**
 * Étages de chaque carte d'après le fichier de tarkov.dev. `tilePathsOf` : chemins des niveaux d'une
 * carte en tuiles, null pour un plan SVG, undefined pour une carte qu'on n'affiche pas.
 */
export function floorsByMap(
  groups: UpstreamGroup[],
  tilePathsOf: (name: string) => string[] | null | undefined
): Map<string, MapFloor[]> {
  const out = new Map<string, MapFloor[]>()
  for (const g of groups) {
    const layers = g.maps?.find((m) => m.projection === 'interactive')?.layers
    const paths = tilePathsOf(g.normalizedName)
    if (!layers || paths === undefined) continue
    const floors = parseFloors(layers, paths)
    if (floors.length) out.set(g.normalizedName, floors)
  }
  return out
}

/** Calque du plan SVG à montrer pour un niveau ; null au rez-de-chaussée et sur les tuiles */
export function layerOf(
  levels: string[] | undefined,
  floors: MapFloor[],
  level: number
): string | null {
  if (levels || level <= 0) return null
  return floors.filter((f) => f.layer)[level - 1]?.layer ?? null
}

/**
 * Style qui ne laisse voir que le rez-de-chaussée, ou un étage par-dessus le rez-de-chaussée pâli.
 * Le nom du calque vient de l'interface : tout ce qui n'est pas un identifiant simple est ignoré.
 */
export function floorStyle(ground: string, layer: string | null): string {
  const floor = layer && /^[A-Za-z0-9_-]{1,64}$/.test(layer) && layer !== ground ? layer : null
  return floor
    ? `<style>svg > g:not(#${ground}):not(#${floor}) { display: none } svg > g#${ground} { opacity: 0.35 }</style>`
    : `<style>svg > g:not(#${ground}) { display: none }</style>`
}
