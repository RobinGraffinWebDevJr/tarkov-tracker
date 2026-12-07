/**
 * Icône de l'appli au choix du joueur : les portraits des boss de tarkov.dev (téléchargés à
 * l'exécution, comme les portraits des marchands ; rien du jeu n'est inclus dans l'appli).
 */
export interface BossIcon {
  id: string
  name: string
  portrait: string
}

export interface RawMob {
  name: string
  normalizedName: string
  imagePortraitLink?: string | null
}

/** Ni gardes, ni infectés génériques, ni portraits manquants */
const EXCLUDED = /guard|^infected$|^af$|^unknown/

/** Une entrée par boss, triée par nom ; seulement les images hébergées par tarkov.dev */
export function bossIcons(mobs: RawMob[], tr: Record<string, string>): BossIcon[] {
  const out = new Map<string, BossIcon>()
  for (const m of mobs) {
    const link = m.imagePortraitLink ?? ''
    if (EXCLUDED.test(m.normalizedName) || out.has(m.normalizedName)) continue
    if (!isPortraitUrl(link) || link.includes('unknown-npc')) continue
    out.set(m.normalizedName, { id: m.normalizedName, name: tr[m.name] ?? m.name, portrait: link })
  }
  return [...out.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr'))
}

/** Seules les images de tarkov.dev sont téléchargées (l'URL vient du renderer) */
export const isPortraitUrl = (url: string): boolean =>
  /^https:\/\/assets\.tarkov\.dev\/[\w.-]+\.(png|webp|jpe?g)$/.test(url)
