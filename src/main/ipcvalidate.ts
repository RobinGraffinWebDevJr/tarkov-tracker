import type { GameMode, Progress, QuestProgress } from '../shared/types'

/**
 * Validation des données qui arrivent de l'interface par IPC. Fonctions pures (sans Electron) pour
 * pouvoir les tester : une donnée de forme inattendue est refusée avant d'écraser un fichier.
 */

/** Le mode sert dans des noms de fichiers et des URL : seules deux valeurs sont acceptées. */
export const asMode = (m: unknown): GameMode => (m === 'pve' ? 'pve' : 'regular')

export const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' &&
  v !== null &&
  !Array.isArray(v) &&
  (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null)

const MAX_LIST = 100_000

const isStringList = (v: unknown): v is string[] =>
  Array.isArray(v) && v.length <= MAX_LIST && v.every((x) => typeof x === 'string')

const isNumberMap = (v: unknown): boolean =>
  isPlainObject(v) && Object.values(v).every((x) => typeof x === 'number' && Number.isFinite(x))

/** Progression de la planque : les champs présents doivent avoir la bonne forme. */
export function validateProgress(p: unknown): Progress {
  if (!isPlainObject(p)) throw new Error('Progression de la planque invalide.')
  if (p.stationLevels !== undefined && !isNumberMap(p.stationLevels))
    throw new Error('Progression de la planque invalide (niveaux).')
  if (p.inventory !== undefined && !isNumberMap(p.inventory))
    throw new Error('Progression de la planque invalide (inventaire).')
  if (p.quests !== undefined && !isPlainObject(p.quests))
    throw new Error('Progression de la planque invalide (quêtes).')
  if (p.questsInferred !== undefined && !isStringList(p.questsInferred))
    throw new Error('Progression de la planque invalide (quêtes déduites).')
  if (p.questsImport != null && !isPlainObject(p.questsImport))
    throw new Error('Progression de la planque invalide (import).')
  return p as unknown as Progress
}

/** Progression des quêtes : niveau entier, faction connue, listes d'identifiants. */
export function validateQuestProgress(p: unknown): QuestProgress {
  if (!isPlainObject(p)) throw new Error('Progression des quêtes invalide.')
  if (p.level !== undefined && !(Number.isInteger(p.level) && (p.level as number) >= 1))
    throw new Error('Progression des quêtes invalide (niveau).')
  if (p.faction !== undefined && p.faction !== 'BEAR' && p.faction !== 'USEC')
    throw new Error('Progression des quêtes invalide (faction).')
  if (p.done !== undefined && !isStringList(p.done))
    throw new Error('Progression des quêtes invalide (terminées).')
  if (p.active !== undefined && !isStringList(p.active))
    throw new Error('Progression des quêtes invalide (en cours).')
  return p as unknown as QuestProgress
}

/** Progression de l'histoire : seule la forme générale est vérifiée (le modèle la normalise). */
export function validateStoryProgress(p: unknown): Record<string, unknown> {
  if (!isPlainObject(p)) throw new Error("Progression de l'histoire invalide.")
  return p
}
