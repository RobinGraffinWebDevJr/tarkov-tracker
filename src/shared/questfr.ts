/**
 * Traduction des textes que tarkov.dev renvoie encore en anglais dans ses fichiers français
 * (noms de quêtes, objectifs, quelques noms de maps). Deux étages, appliqués seulement à un texte
 * resté en anglais : le dictionnaire (phrase anglaise exacte → français), puis des motifs pour les
 * phrases types d'objectifs. Une traduction tarkov.dev ne ressemble à aucune clé ni à aucun motif :
 * elle passe donc toujours devant. Logique pure, testée sans réseau.
 */
import { FR_DICTIONARY } from './fr/dictionary.ts'

/** Lieux des maps (extracts, zones, maps récentes) absents du fichier maps_fr */
export const MAP_PLACES_FR: Record<string, string> = {
  'Infected Lab': 'Labo infecté',
  'Infected Factory': 'Usine infectée',
  'Railroad to Reserve': 'Voie ferrée vers la Base militaire',
  Crossroads: 'Carrefour',
  Helicopter: 'Hélicoptère',
  Rocks: 'Rochers',
  'Infected Tagilla': 'Tagilla infecté'
}

/** Noms français des maps (ceux du fichier maps_fr de tarkov.dev) */
export const MAPS_FR: Record<string, string> = {
  'Streets of Tarkov': 'Rues de Tarkov',
  'Streets or Tarkov': 'Rues de Tarkov',
  'Streets of tarkov': 'Rues de Tarkov',
  'Night Factory': 'Usine de nuit',
  'Infected Factory': 'Usine infectée',
  'Infected Lab': 'Labo infecté',
  'Ground Zero': 'Point zéro',
  'The Lab': 'Le labo',
  'The Labyrinth': 'Le labyrinthe',
  Factory: 'Usine',
  Customs: 'Douanes',
  Woods: 'Bois',
  Lighthouse: 'Phare',
  Shoreline: 'Littoral',
  Reserve: 'Base militaire',
  Interchange: 'Échangeur',
  Icebreaker: 'Brise-glace',
  Terminal: 'Terminal'
}

const CATEGORIES_FR: Record<string, string> = {
  'Body Armor': 'gilets pare-balles',
  Eyewear: 'lunettes',
  Facecovers: 'cache-visages',
  Headgear: 'couvre-chefs',
  Headsets: 'casques audio',
  Tools: 'outils',
  'Flammable materials': 'matériaux inflammables',
  'Household goods': 'articles ménagers',
  'Injury treatment': 'soins des blessures',
  Medkits: 'trousses de soins',
  Food: 'nourriture'
}

export interface FrContext {
  /** Nom français d'un objet d'après son nom anglais, null si inconnu */
  item: (en: string) => string | null
}

/**
 * Contexte de traduction à partir de couples (nom anglais, nom français) des objets. Un nom
 * anglais porté par plusieurs objets aux noms français différents (« Girl poster ») est écarté :
 * mieux vaut le garder en anglais que choisir au hasard.
 */
export function frItemContext(pairs: Iterable<[string, string | undefined]>): FrContext {
  const map = new Map<string, string | null>()
  for (const [en, fr] of pairs) {
    if (!en || !fr || fr === en) continue
    const prev = map.get(en)
    map.set(en, prev === undefined || prev === fr ? fr : null)
  }
  return { item: (en) => map.get(en) ?? null }
}

/** Contexte sans objets (textes des maps) */
export const NO_ITEMS: FrContext = { item: () => null }

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const MAP_RE = new RegExp(
  `\\b(${Object.keys(MAPS_FR)
    .sort((a, b) => b.length - a.length)
    .map(escape)
    .join('|')})\\b`,
  'g'
)

/** Remplace les noms de maps anglais par leurs noms français */
export const mapsFr = (s: string): string => s.replace(MAP_RE, (m) => MAPS_FR[m] ?? m)

/** « A, B, or C » / « A or B » : chaque nom d'objet traduit s'il est connu */
export function itemsFr(s: string, ctx: FrContext): string {
  const whole = ctx.item(s)
  if (whole) return whole
  const parts = s.split(/, or |, | or /)
  if (parts.length < 2) return s
  const fr = parts.map((p) => ctx.item(p) ?? p)
  return fr.length === 2
    ? `${fr[0]} ou ${fr[1]}`
    : `${fr.slice(0, -1).join(', ')} ou ${fr[fr.length - 1]}`
}

const listFr = (s: string): string => mapsFr(s.replace(/, or /g, ' ou ').replace(/ or /g, ' ou '))
const category = (c: string): string => CATEGORIES_FR[c] ?? c
const oneRaid = (s: string | undefined): string => (s ? ' (en un seul raid)' : '')

/** Liste de maps seulement (« A, B, or C ») : sinon la phrase garde de l'anglais, pas de motif */
export const isMapList = (s: string): boolean =>
  s.split(/, or |, | or /).every((p) => Object.hasOwn(MAPS_FR, p))

/** Traduction, ou null quand le motif ne couvre pas toute la phrase (le motif suivant essaie) */
type Rule = [RegExp, (m: RegExpExecArray, ctx: FrContext) => string | null]
const onMaps = (s: string, fr: () => string): string | null => (isMapList(s) ? fr() : null)

/** Phrases types d'objectifs, de la plus précise à la plus générale */
const RULES: Rule[] = [
  // « any X » demande une tournure française : laissé au dictionnaire
  [
    /^Find the item(?: in)? raid:? (?!any )(.+)$/,
    (m, c) => `Trouver en raid : ${itemsFr(m[1], c)}`
  ],
  [/^Find the item: (.+)$/, (m, c) => `Trouver l'objet : ${itemsFr(m[1], c)}`],
  [
    /^Find the items from the (.+) category in raid$/,
    (m) => `Trouver en raid des objets de la catégorie ${category(m[1])}`
  ],
  [
    /^Hand over the found in raid item: (.+)$/,
    (m, c) => `Remettre l'objet trouvé en raid : ${itemsFr(m[1], c)}`
  ],
  [
    /^Hand over (?:any|the) found in raid items from the (.+) category$/,
    (m) => `Remettre des objets trouvés en raid de la catégorie ${category(m[1])}`
  ],
  [/^Hand over the item: (.+)$/, (m, c) => `Remettre l'objet : ${itemsFr(m[1], c)}`],
  [
    /^Hand over any items from the (.+) category$/,
    (m) => `Remettre des objets de la catégorie ${category(m[1])}`
  ],
  [/^Hand over the item$/, () => "Remettre l'objet"],
  [/^Hand over the items$/, () => 'Remettre les objets'],
  [/^Hand over the found item$/, () => "Remettre l'objet trouvé"],
  [/^Obtain the item: (.+)$/, (m, c) => `Obtenir l'objet : ${itemsFr(m[1], c)}`],
  [
    /^Use the transit from (.+) to (.+)$/,
    (m) =>
      isMapList(m[1]) && isMapList(m[2])
        ? `Emprunter le transit de ${mapsFr(m[1])} vers ${mapsFr(m[2])}`
        : null
  ],
  [
    /^Survive and extract from (.+?) through (.+)$/,
    (m) => onMaps(m[1], () => `Survivre et s'extraire (${listFr(m[1])}) par ${m[2]}`)
  ],
  [
    /^Survive and extract from (.+?)( with the "Survived" exit status)?$/,
    (m) =>
      onMaps(
        m[1],
        () => `Survivre et s'extraire (${listFr(m[1])})${m[2] ? ' avec le statut « Survécu »' : ''}`
      )
  ],
  [
    /^Visit the (.+) exit on (.+)$/,
    (m) => onMaps(m[2], () => `Se rendre à l'extraction ${m[1]} sur ${mapsFr(m[2])}`)
  ],
  [/^Complete the task (.+)$/, (m) => `Terminer la quête ${FR_DICTIONARY[m[1]] ?? m[1]}`],
  [
    // Seulement un nom propre (Knight, Big Pipe…) : « any Boss with… » reste au dictionnaire
    /^Locate and neutralize ([A-Z][\w.'-]*(?: [A-Z][\w.'-]*)*)( \(in one raid\))?$/,
    (m) => `Trouver et neutraliser ${m[1]}${oneRaid(m[2])}`
  ],
  [
    /^Eliminate any target on (.+)$/,
    (m) => onMaps(m[1], () => `Éliminer n'importe quelle cible sur ${listFr(m[1])}`)
  ],
  [
    /^Eliminate any target in (.+?)( \(in one raid\))?$/i,
    (m) =>
      onMaps(
        m[1],
        () =>
          `Éliminer n'importe quelle cible ${m[1] === 'The Lab' ? 'dans le labo' : `sur ${mapsFr(m[1])}`}${oneRaid(m[2])}`
      )
  ],
  [/^Transit to (.+)$/, (m) => onMaps(m[1], () => `Transit vers ${mapsFr(m[1])}`)],
  [
    /^Eliminate PMC operatives on (.+)$/,
    (m) => onMaps(m[1], () => `Éliminer des opérateurs PMC sur ${listFr(m[1])}`)
  ],
  [
    /^Eliminate Scavs on (.+?)( \(In one raid\))?$/i,
    (m) => onMaps(m[1], () => `Éliminer des Scavs sur ${listFr(m[1])}${oneRaid(m[2])}`)
  ]
]

/**
 * Texte en français : le texte tel quel s'il n'est pas reconnu comme de l'anglais à traduire
 * (déjà traduit, nom propre), sinon sa traduction.
 */
export function toFrench(text: string, ctx: FrContext): string {
  const t = text.trim()
  const dict = FR_DICTIONARY[t] ?? MAP_PLACES_FR[t]
  if (dict) return dict
  for (const [re, fn] of RULES) {
    const m = re.exec(t)
    const out = m ? fn(m, ctx) : null
    if (out !== null) return out
  }
  return text
}
