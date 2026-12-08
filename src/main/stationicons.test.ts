import { test } from 'node:test'
import assert from 'node:assert/strict'

/**
 * Les icônes des zones de la planque viennent du champ `imageLink` de json.tarkov.dev.
 * Ce test (réseau) vérifie que chaque zone en a une et que l'image est bien servie.
 * Sans réseau, il est ignoré plutôt que de casser la suite.
 */
const BASE = 'https://json.tarkov.dev'
const ICON_URL = /^https:\/\/assets\.tarkov\.dev\/station-[a-z0-9-]+\.png$/

type Raw = { id: string; normalizedName?: string; imageLink: string | null }

async function fetchStations(mode: string): Promise<Raw[] | null> {
  try {
    const res = await fetch(`${BASE}/${mode}/hideout`, { signal: AbortSignal.timeout(30_000) })
    if (!res.ok) return null
    const json = (await res.json()) as { data: Record<string, Raw> }
    return Object.values(json.data)
  } catch {
    return null
  }
}

for (const mode of ['regular', 'pve']) {
  test(`planque ${mode} : chaque zone a une icône disponible`, async (t) => {
    const stations = await fetchStations(mode)
    if (!stations) return t.skip('tarkov.dev injoignable')

    assert.ok(stations.length >= 25, `${stations.length} zones seulement`)

    const sansLien = stations.filter((s) => !s.imageLink).map((s) => s.normalizedName ?? s.id)
    assert.deepEqual(sansLien, [], 'zones sans imageLink')

    const malFormes = stations.filter((s) => !ICON_URL.test(s.imageLink ?? ''))
    assert.deepEqual(
      malFormes.map((s) => s.imageLink),
      [],
      'imageLink inattendus (CSP : assets.tarkov.dev, PNG)'
    )

    const absentes: string[] = []
    await Promise.all(
      stations.map(async (s) => {
        const res = await fetch(s.imageLink as string, {
          method: 'HEAD',
          signal: AbortSignal.timeout(30_000)
        })
        const type = res.headers.get('content-type') ?? ''
        if (!res.ok || !type.startsWith('image/')) {
          absentes.push(`${s.imageLink} (HTTP ${res.status}, ${type})`)
        }
      })
    )
    assert.deepEqual(absentes, [], 'images introuvables')
  })
}
