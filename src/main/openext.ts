/**
 * Liens ouverts hors de l'application. Les adresses viennent en partie de données d'API (liens du
 * wiki) : seul https est ouvert, jamais file:, un protocole propre au système ou un lien avec
 * identifiants (https://nom:mdp@hôte).
 */
export function safeExternalUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  let u: URL
  try {
    u = new URL(raw)
  } catch {
    return null
  }
  if (u.protocol !== 'https:' || u.username || u.password) return null
  return u.href
}

/**
 * La fenêtre ne doit pas quitter l'application en suivant un lien : seule une navigation vers la
 * même page (ou son serveur de développement, ancre comprise) est interne.
 */
export function isInternalNavigation(target: string, current: string): boolean {
  let t: URL
  let c: URL
  try {
    t = new URL(target)
    c = new URL(current)
  } catch {
    return false
  }
  if (t.protocol !== c.protocol) return false
  if (t.protocol === 'file:') return t.pathname === c.pathname
  return t.origin === c.origin
}
