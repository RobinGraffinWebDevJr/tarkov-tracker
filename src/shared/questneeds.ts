/**
 * Prérequis cachés d'une quête : clés, arme ou tenue imposées, distance, moment du raid…
 * Ce que le jeu n'écrit pas dans l'objectif mais qu'il faut avoir avant d'y aller.
 * Logique pure : les noms d'objets sont fournis par l'appelant (en français).
 */

export interface NeedsInput {
  requiredKeys?: string[][] | null
  usingWeapon?: string[] | null
  usingWeaponMods?: string[][] | null
  wearing?: { id: string; name?: string }[][] | null
  notWearing?: { id: string; name?: string }[] | null
  distance?: { value: number; compareMethod: string } | null
  bodyParts?: string[] | null
  timeFromHour?: number | null
  timeUntilHour?: number | null
}

const SHOWN = 3

const BODY: Record<string, string> = {
  Head: 'tête',
  Thorax: 'torse',
  Stomach: 'ventre',
  LeftArm: 'bras gauche',
  RightArm: 'bras droit',
  LeftLeg: 'jambe gauche',
  RightLeg: 'jambe droite'
}

/** « A, B, C et 4 autres » : une liste d'armes peut compter des dizaines de noms */
export function listNames(names: string[], joiner = ', '): string {
  const uniq = [...new Set(names)]
  if (uniq.length <= SHOWN) return uniq.join(joiner)
  return `${uniq.slice(0, SHOWN).join(joiner)} (+${uniq.length - SHOWN} autres)`
}

/** Clé(s) à avoir sur soi : une seule parmi chaque groupe suffit */
export function keyNeeds(
  groups: string[][] | null | undefined,
  nameOf: (id: string) => string
): string[] {
  return (groups ?? [])
    .filter((g) => g.length > 0)
    .map((g) => `Clé : ${listNames(g.map(nameOf), ' ou ')}`)
}

export function objectiveNeeds(o: NeedsInput, nameOf: (id: string) => string): string[] {
  const out = keyNeeds(o.requiredKeys, nameOf)
  const named = (x: { id: string; name?: string }): string => nameOf(x.id) || x.name || x.id
  if (o.usingWeapon?.length)
    out.push(`Arme imposée : ${listNames(o.usingWeapon.map(nameOf), ' ou ')}`)
  for (const g of o.usingWeaponMods ?? [])
    if (g.length) out.push(`Avec le module : ${listNames(g.map(nameOf), ' ou ')}`)
  for (const g of o.wearing ?? [])
    if (g.length) out.push(`Tenue exigée : ${listNames(g.map(named), ' ou ')}`)
  if (o.notWearing?.length) out.push(`Sans porter : ${listNames(o.notWearing.map(named))}`)
  if (o.distance && o.distance.value > 0) {
    const how = o.distance.compareMethod === '<=' ? 'au plus' : 'au moins'
    out.push(`Distance : ${how} ${o.distance.value} m`)
  }
  if (o.bodyParts?.length) {
    const parts = o.bodyParts.map((b) => {
      const last = b.slice(b.lastIndexOf('/') + 1)
      return BODY[last] ?? last
    })
    out.push(`Zone touchée : ${[...new Set(parts)].join(', ')}`)
  }
  if (o.timeFromHour != null && o.timeUntilHour != null && o.timeFromHour !== o.timeUntilHour)
    out.push(`Heure du raid : de ${o.timeFromHour} h à ${o.timeUntilHour} h`)
  return out
}
