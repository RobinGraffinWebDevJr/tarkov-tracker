import { app } from 'electron'
import { REPO, issueState, type IssueState } from '../shared/feedback'

/**
 * État public d'un signalement GitHub suivi par le joueur. Lecture sans compte ni jeton : GitHub ne
 * voit que le numéro demandé.
 */
export async function getIssue(raw: unknown): Promise<IssueState> {
  const n = Number(raw)
  if (!Number.isInteger(n) || n < 1) throw new Error('Numéro de signalement invalide.')
  const res = await fetch(`https://api.github.com/repos/${REPO}/issues/${n}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': `tarkov-tracker/${app.getVersion()}`
    },
    signal: AbortSignal.timeout(20_000)
  }).catch(() => null)
  if (!res) throw new Error('GitHub est injoignable.')
  if (res.status === 404 || res.status === 410) throw new Error(`Signalement #${n} introuvable.`)
  if (!res.ok) throw new Error(`GitHub a répondu avec l’erreur ${res.status}.`)
  const state = issueState(await res.json())
  if (!state) throw new Error(`#${n} n’est pas un signalement.`)
  return state
}
