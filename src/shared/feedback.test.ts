import { test } from 'node:test'
import assert from 'node:assert/strict'
import { REPO_URL, issueNumber, issueState, newIssueUrl } from './feedback.ts'

test('newIssueUrl : version et système préremplis', () => {
  const url = new URL(newIssueUrl('0.1.7', 'Windows'))
  assert.equal(url.origin + url.pathname, `${REPO_URL}/issues/new`)
  assert.match(url.searchParams.get('body')!, /0\.1\.7[\s\S]*Windows/)
})

test('issueNumber : numéro, dièse ou adresse de ce dépôt seulement', () => {
  assert.equal(issueNumber(' #12 '), 12)
  assert.equal(issueNumber('7'), 7)
  assert.equal(issueNumber(`${REPO_URL}/issues/34`), 34)
  assert.equal(issueNumber('https://github.com/autre/depot/issues/3'), null)
  assert.equal(issueNumber('0'), null)
  assert.equal(issueNumber('12abc'), null)
})

test('issueState : résolu, fermé sans suite, ouvert ; une PR n’est pas un signalement', () => {
  const base = { number: 1, title: 't' }
  assert.equal(issueState({ ...base, state: 'open' })?.state, 'open')
  assert.equal(issueState({ ...base, state: 'closed', state_reason: 'completed' })?.state, 'solved')
  assert.equal(
    issueState({ ...base, state: 'closed', state_reason: 'not_planned' })?.state,
    'closed'
  )
  assert.equal(issueState({ ...base, state: 'open', pull_request: {} }), null)
  assert.equal(issueState({ message: 'Not Found' }), null)
})
