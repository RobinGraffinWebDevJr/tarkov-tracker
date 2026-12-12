import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FR_DICTIONARY } from '../shared/fr/dictionary.ts'
import { MAPS_UPSTREAM_URL, STATIC_DATA } from '../shared/datasources.ts'
import { ALT_VIEWS, VIEWS, compareViews, type UpstreamMap } from '../shared/mapviews.ts'
import { MASTERY_CATEGORIES, SKILLS } from '../shared/skills.ts'
import {
  compareMastery,
  compareSkills,
  type ApiMastery,
  type ApiSkill
} from '../shared/skillcheck.ts'
import { missingWikiPages, orphanKeys, parseWikiRevisions } from '../shared/datacheck.ts'

/**
 * Compare les données écrites à la main aux sources réelles (tarkov.dev, wiki). Sans réseau, ou si
 * le pare-feu répond, le test est ignoré plutôt que de casser la suite. Le même contrôle, avec
 * le détail et les dates, est dans `npm run check-data`.
 */
const UA = { 'User-Agent': 'tarkov-tracker-datacheck/1.0' }

async function json<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(60_000) })
    return res.ok ? ((await res.json()) as T) : null
  } catch {
    return null
  }
}

test('dictionnaire FR : peu de clés orphelines (absentes des quêtes actuelles, PvP et PvE)', async (t) => {
  const [pvp, pve] = await Promise.all([
    json<{ data: Record<string, string> }>('https://json.tarkov.dev/regular/tasks_fr'),
    json<{ data: Record<string, string> }>('https://json.tarkov.dev/pve/tasks_fr')
  ])
  if (!pvp || !pve) return t.skip('tarkov.dev injoignable')
  const texts = new Set([...Object.values(pvp.data), ...Object.values(pve.data)])
  const orphans = orphanKeys(Object.keys(FR_DICTIONARY), texts)
  // Une quête retirée par BSG laisse une entrée orpheline : à nettoyer (ticket pair-w77w.2), pas une panne
  assert.ok(
    orphans.length <= Object.keys(FR_DICTIONARY).length * 0.05,
    `${orphans.length} clés orphelines : ${orphans.slice(0, 10).join(' | ')}`
  )
})

test('registre : toutes les pages du wiki citées existent encore', async (t) => {
  const titles = [...new Set(STATIC_DATA.flatMap((d) => d.wikiPages))]
  const url = `https://escapefromtarkov.fandom.com/api.php?action=query&prop=revisions&rvprop=timestamp&format=json&titles=${encodeURIComponent(titles.join('|'))}`
  const res = await json<unknown>(url)
  if (!res) return t.skip('wiki injoignable ou bloqué')
  assert.deepEqual(missingWikiPages(titles, parseWikiRevisions(res)), [])
})

test('cartes : pose identique à la carte interactive tarkov.dev (hors écarts voulus)', async (t) => {
  const upstream = await json<UpstreamMap[]>(MAPS_UPSTREAM_URL)
  if (!upstream) return t.skip('GitHub injoignable')
  const drift = compareViews(VIEWS, ALT_VIEWS, upstream, ['ground-zero-tutorial'])
  assert.deepEqual(drift, [], 'pose des cartes à mettre à jour (shared/mapviews.ts)')
})

test('compétences et maîtrise d’armes : concordent avec l’endpoint items de tarkov.dev', async (t) => {
  const [items, names] = await Promise.all([
    json<{ data: { skills: ApiSkill[]; mastering: ApiMastery[] } }>(
      'https://json.tarkov.dev/regular/items'
    ),
    json<{ data: Record<string, string> }>('https://json.tarkov.dev/regular/items_en')
  ])
  if (!items || !names) return t.skip('tarkov.dev injoignable')
  const skills = compareSkills(
    SKILLS.map((s) => s.id),
    items.data.skills
  )
  assert.deepEqual(skills, { newInApi: [], goneFromApi: [] })
  const mastery = compareMastery(
    MASTERY_CATEGORIES.flatMap((c) => c.weapons),
    items.data.mastering,
    names.data
  )
  assert.deepEqual(mastery.diffs, [])
})
