/**
 * Compare les compétences et la maîtrise d'armes écrites à la main (wiki) aux données du jeu que
 * publie tarkov.dev (endpoint items : `skills`, `mastering`). L'API fait foi pour les chiffres ;
 * le wiki décide de ce qui s'affiche. Logique pure, testée sans réseau.
 */

export interface ApiSkill {
  id: string
  normalizedName: string
}
export interface ApiMastery {
  id: string
  weapons: string[]
  level2: number
  level3: number
}
export interface OurWeapon {
  name: string
  level2: number
  level3: number
}

/** Identifiant d'ici → normalizedName de l'API, quand ils diffèrent. */
export const SKILL_API_ALIAS: Record<string, string> = {
  'bolt-action': 'bolt-action-rifles',
  hmgs: 'heavy-machine-guns',
  lmgs: 'light-machine-guns',
  smgs: 'submachine-guns',
  underbarrel: 'underbarrel-launchers'
}

/**
 * Compétences de l'API que la page Compétences n'affiche pas (absentes de « Character skills » du
 * wiki : compétences de faction, internes ou retirées). À confirmer en campagne « competences » ;
 * une compétence qui n'est PAS dans cette liste et pas affichée est signalée comme nouvelle.
 */
export const SKILLS_NOT_LISTED = [
  'auctions',
  'bear-ak-systems',
  'bear-assault-operations',
  'bear-authority',
  'bear-heavy-caliber',
  'bear-raw-power',
  'clean-operations',
  'field-medicine',
  'first-aid',
  'lockpicking',
  'night-ops',
  'shadow-connections',
  'silent-ops',
  'task-performance'
]

export interface SkillDrift {
  /** Compétences publiées par l'API, ni affichées ni connues comme écartées */
  newInApi: string[]
  /** Compétences affichées ici qui n'existent plus dans l'API */
  goneFromApi: string[]
}

export function compareSkills(ourIds: string[], api: ApiSkill[]): SkillDrift {
  const apiNames = api.map((s) => s.normalizedName)
  const ours = ourIds.map((id) => SKILL_API_ALIAS[id] ?? id)
  return {
    newInApi: apiNames.filter((n) => !ours.includes(n) && !SKILLS_NOT_LISTED.includes(n)),
    goneFromApi: ourIds.filter((_, i) => !apiNames.includes(ours[i]))
  }
}

const norm = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]/g, '')

export interface MasteryDrift {
  /** « SR-25 : ici 350/300, API 350/500 » */
  diffs: string[]
  /** Armes d'ici qu'aucun groupe de l'API n'a pu être associé (nom différent) : non comparées */
  unmatched: string[]
}

/**
 * Seuils de maîtrise (EXP aux niveaux 2 et 3) par arme. Une arme d'ici est associée à un groupe
 * de l'API par son nom ou nom court (`enNames` : « <id objet> Name / ShortName » de items_en) ou par
 * l'identifiant du groupe. Les armes non associées ne sont pas comparées.
 */
export function compareMastery(
  ours: OurWeapon[],
  api: ApiMastery[],
  enNames: Record<string, string>
): MasteryDrift {
  const byName = new Map<string, ApiMastery>()
  for (const m of api) {
    byName.set(norm(m.id), m)
    for (const w of m.weapons)
      for (const k of ['ShortName', 'Name']) {
        const t = enNames[`${w} ${k}`]
        if (t) byName.set(norm(t), m)
      }
  }
  const diffs: string[] = []
  const unmatched: string[] = []
  for (const w of ours) {
    const m = byName.get(norm(w.name))
    if (!m) unmatched.push(w.name)
    else if (m.level2 !== w.level2 || m.level3 !== w.level3)
      diffs.push(`${w.name} : ici ${w.level2}/${w.level3}, API ${m.level2}/${m.level3}`)
  }
  return { diffs, unmatched }
}
