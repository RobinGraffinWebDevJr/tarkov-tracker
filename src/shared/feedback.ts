/** Liens vers le dépôt et le suivi des signalements. Rien de personnel n'est mis dans l'adresse. */
export const REPO = 'RobinGraffinWebDevJr/tarkov-tracker'
export const REPO_URL = `https://github.com/${REPO}`

export function newIssueUrl(version: string, system: string): string {
  const body = [
    '**Ce qui se passe**',
    '',
    '',
    '**Ce que tu attendais**',
    '',
    '',
    '**Comment le reproduire**',
    '',
    '',
    '---',
    `Version de l’appli : ${version || 'inconnue'}`,
    `Système : ${system}`
  ].join('\n')
  return `${REPO_URL}/issues/new?${new URLSearchParams({ body })}`
}

/** Numéro saisi par le joueur : « 12 », « #12 » ou l'adresse du signalement de ce dépôt */
export function issueNumber(text: string): number | null {
  const m = new RegExp(`^(?:#?|${REPO_URL.replaceAll('.', '\\.')}/issues/)(\\d{1,7})/?$`).exec(
    text.trim()
  )
  return m && Number(m[1]) > 0 ? Number(m[1]) : null
}

export interface IssueState {
  number: number
  title: string
  state: 'open' | 'solved' | 'closed'
}

/** Réponse de l'API publique GitHub ; null si ce n'est pas un signalement */
export function issueState(raw: unknown): IssueState | null {
  const i = raw as {
    number?: unknown
    title?: unknown
    state?: unknown
    state_reason?: unknown
    pull_request?: unknown
  } | null
  if (!i || typeof i.number !== 'number' || typeof i.title !== 'string' || i.pull_request)
    return null
  const state =
    i.state !== 'closed' ? 'open' : i.state_reason === 'not_planned' ? 'closed' : 'solved'
  return { number: i.number, title: i.title, state }
}
