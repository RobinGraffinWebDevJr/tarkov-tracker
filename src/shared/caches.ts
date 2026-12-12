/**
 * Anciennes versions des fichiers de cache : quand le format change, la version est incrémentée
 * dans le nom du fichier et l'ancien reste sur le disque. On les repère pour les supprimer.
 */
const OBSOLETE = [
  /^prices-cache-(v[0-2]-)?(regular|pve)\.json$/,
  /^quests-cache-(v[0-5]-)?(regular|pve)\.json$/,
  /^maps-cache-(v[0-4]-)?(regular|pve)\.json$/,
  /^tasks-cache-(v[0-2]-)?(regular|pve)\.json$/,
  /^changelog-cache-v1\.json$/
]

export function obsoleteCaches(names: string[]): string[] {
  return names.filter((n) => OBSOLETE.some((re) => re.test(n)))
}
