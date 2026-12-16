import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  emptyRaidOpen,
  hashId,
  raidOpen,
  latestLogFolder,
  WATCHED_LOG,
  parseEvents,
  scrubText,
  splitEntries,
  topItems,
  type LogEvent
} from './gamelog.ts'
import {
  avgPing,
  buildView,
  closeOpenRaid,
  currencyTotals,
  emptyLogData,
  LIMITS,
  reduceLog,
  restoreLogData
} from './logdata.ts'

// Fixtures synthétiques : identifiants, pseudos et IP inventés, jamais copiés d'un vrai log.
const V = '1.3.5.1.48982'
let clock = 0
const t = (): string => {
  clock++
  const s = String(clock % 60).padStart(2, '0')
  const m = String(Math.floor(clock / 60) % 60).padStart(2, '0')
  return `2026-12-07 20:${m}:${s}.000`
}
const line = (component: string, text: string, level = 'Info'): string =>
  `${t()}|${V}|${level}|${component}|${text}\n`
const notif = (name: string, json: unknown): string =>
  `${t()}|${V}|Info|push-notifications|Got notification | ${name}\n${JSON.stringify(json, null, 2)}\n`
const parse = (text: string): LogEvent[] => splitEntries(text).entries.flatMap(parseEvents)

const ME = { id: 'aaaaaaaaaaaaaaaaaaaaaaaa', aid: 1111111, nick: 'PseudoInvente' }
const MATE = { id: 'bbbbbbbbbbbbbbbbbbbbbbbb', aid: 2222222, nick: 'Coequipier' }
const RUB = '5449016a4bdc2d6f028b456f'
const RIFLE = 'cccccccccccccccccccccccc'
const ARMOR = 'dddddddddddddddddddddddd'

const raidReady = (who: typeof ME, level: number, side = 'Usec'): string =>
  notif('GroupMatchRaidReady', {
    type: 'groupMatchRaidReady',
    eventId: 'e1',
    extendedProfile: {
      _id: who.id,
      aid: who.aid,
      Info: {
        Nickname: who.nick,
        Side: side,
        Level: level,
        GameVersion: 'unheard_edition',
        PrestigeLevel: 1,
        SavageNickname: 'ScavInvente',
        SavageLockTime: 1795805541,
        unlockedLocations: ['bigmap', 'Woods']
      },
      isLeader: true,
      PlayerVisualRepresentation: {
        Equipment: {
          Id: 'root',
          Items: [
            { _id: 'root', _tpl: 'eqroot' },
            { _id: 'w', _tpl: RIFLE, parentId: 'root', slotId: 'FirstPrimaryWeapon' },
            { _id: 'w-mag', _tpl: 'magtpl', parentId: 'w', slotId: 'mod_magazine' },
            { _id: 'a', _tpl: ARMOR, parentId: 'root', slotId: 'ArmorVest' },
            { _id: 'p', _tpl: 'pockets', parentId: 'root', slotId: 'Pockets' }
          ]
        }
      }
    }
  })

const confirmed = (who: typeof ME): string =>
  notif('UserConfirmed', {
    type: 'userConfirmed',
    profileid: who.id,
    profileToken: 'jeton-secret-invente',
    ip: '10.20.30.40',
    port: 17016,
    location: 'bigmap',
    raidMode: 'Online'
  })

test('latestLogFolder : noms réels avec numéro de version du jeu', () => {
  assert.equal(
    latestLogFolder([
      'log_2026.12.07_9-14-33_1.3.5.1.48982',
      'log_2026.12.07_14-30-12_1.3.5.1.48982',
      'log_2025.12.08_21-02-11_1.0.0.2.41000'
    ]),
    'log_2026.12.07_14-30-12_1.3.5.1.48982'
  )
})

test('WATCHED_LOG : fichiers utiles lus, bruit exclu', () => {
  const ok = [
    'application_000.log',
    'push-notifications_001.log',
    'network-connection_000.log',
    'errors_000.log',
    'player_000.log',
    '2025.01.01_12-00-00_0.16.0 application.log'
  ]
  const no = [
    'aiErrors_000.log',
    'aiData_000.log',
    'output_000.log',
    'backend_000.log',
    'inventory_000.log'
  ]
  for (const n of ok) assert.ok(WATCHED_LOG.test(n), n)
  for (const n of no) assert.ok(!WATCHED_LOG.test(n), n)
})

test('parseEvents : profil du raid, sans aucune donnée d’identité en clair', () => {
  const ev = parse(raidReady(ME, 44))
  assert.equal(ev.length, 1)
  const e = ev[0]
  assert.equal(e.kind, 'profile')
  if (e.kind !== 'profile') return
  assert.equal(e.profile.level, 44)
  assert.equal(e.profile.side, 'USEC')
  assert.equal(e.profile.edition, 'unheard_edition')
  assert.equal(e.profile.prestige, 1)
  assert.deepEqual(e.profile.unlocked, ['bigmap', 'Woods'])
  assert.equal(e.profile.savageLockTime, 1795805541)
  assert.deepEqual(e.profile.equipment, [
    { slot: 'FirstPrimaryWeapon', tpl: RIFLE },
    { slot: 'ArmorVest', tpl: ARMOR }
  ])
  const dump = JSON.stringify(ev)
  for (const secret of [ME.id, String(ME.aid), ME.nick, 'ScavInvente'])
    assert.ok(!dump.includes(secret), `${secret} ne doit pas sortir du parseur`)
})

test('parseEvents : userConfirmed ne garde ni jeton ni IP', () => {
  const ev = parse(confirmed(ME))
  assert.deepEqual(ev, [{ kind: 'self', profileHash: hashId(ME.id), time: ev[0].time }])
  const dump = JSON.stringify(ev)
  assert.ok(!dump.includes('jeton') && !dump.includes('10.20.30.40'))
})

test('parseEvents : cycle du raid dans application', () => {
  const ev = parse(
    line('application', 'MatchingCompleted:42.5') +
      line('application', 'scene preset path:maps/shoreline_preset.bundle') +
      line('application', 'LocationLoaded:75.2 real:80.1 diff:4.9') +
      line(
        'application',
        "TRACE-NetworkGameCreate profileStatus: 'Profileid: aaaaaaaaaaaaaaaaaaaaaaaa, Status: Busy, RaidMode: Online, Ip: 10.0.0.1, Port: 17000, Location: Shoreline, Sid: x'"
      ) +
      line('application', 'GameStarted') +
      line('application', '[Transit] Flag:Common, RaidId:123, Count:1, Locations:Shoreline ->') +
      line('application', 'Network game matching aborted. ErrorCode:3') +
      line('application', 'Network game matching cancelled.') +
      line('application', 'Reconnecting to the game failed, reason x') +
      line('application', 'Reason:Stuck, Position:(1.0, 2.0, 3.0), CurrentState:Run')
  )
  assert.deepEqual(
    ev.map((e) => e.kind),
    [
      'matching',
      'scene',
      'location-loaded',
      'raid-map',
      'self',
      'raid-start',
      'transit',
      'matching-failed',
      'matching-failed',
      'reconnect-failed',
      'position-fix'
    ]
  )
  assert.equal((ev[0] as { seconds: number }).seconds, 42.5)
  assert.equal((ev[1] as { map: string }).map, 'shoreline')
  assert.equal((ev[6] as { from: string }).from, 'shoreline')
  assert.deepEqual(
    [ev[7], ev[8]].map((e) => (e.kind === 'matching-failed' ? [e.reason, e.code] : null)),
    [
      ['aborted', 3],
      ['cancelled', null]
    ]
  )
  assert.ok(!JSON.stringify(ev).includes('10.0.0.1'), 'pas d’IP')
  assert.ok(!JSON.stringify(ev).includes('1.0, 2.0'), 'pas de coordonnées')
})

test('parseEvents : réseau, erreurs du jeu nettoyées, aiErrors ignorés', () => {
  const ev = parse(
    line(
      'network-connection',
      'Statistics (address: 10.0.0.1:17000, rtt: 23, lose: 2, sent: 1520, received: 1498)'
    ) +
      line('network-connection', "Enter to the 'Connected' state (address: 10.0.0.1:17000, x)") +
      line(
        'network-connection',
        'Timeout: Messages timed out after not receiving any message for 4000ms'
      ) +
      line(
        'network-connection',
        "Enter to the 'Disconnected' state (address: 10.0.0.1:17000, reason: 1)"
      ) +
      line(
        'errors',
        'Failed to load bundle C:\\Battlestate Games\\x.bundle for 0123456789abcdef01234567',
        'Error'
      ) +
      line('errors', 'Just a warning', 'Warn') +
      line('aiErrors', 'Bot settings mismatch', 'Error')
  )
  assert.deepEqual(
    ev.map((e) => e.kind),
    ['net-stats', 'net-state', 'net-timeout', 'net-state', 'game-error']
  )
  assert.deepEqual(ev[0], { kind: 'net-stats', rtt: 23, lose: 2, time: ev[0].time })
  assert.equal((ev[2] as { ms: number }).ms, 4000)
  const err = ev[4]
  assert.ok(
    err.kind === 'game-error' &&
      !err.text.includes('Battlestate') &&
      !err.text.includes('0123456789abcdef')
  )
})

test('parseEvents : récompense de quête, vente au flea sans pseudo, réputation', () => {
  const Q = '5936d90786f7742b1420ba5b'
  const ev = parse(
    notif('ChatMessageReceived', {
      type: 'new_message',
      message: {
        type: 12,
        templateId: `${Q} successMessageText`,
        items: {
          stash: 's',
          data: [
            { _id: 'm1', _tpl: RUB, parentId: 's', upd: { StackObjectsCount: 6400 } },
            { _id: 'm2', _tpl: RIFLE, parentId: 's' },
            { _id: 'm3', _tpl: 'scope', parentId: 'm2' }
          ]
        }
      }
    }) +
      notif('ChatMessageReceived', {
        type: 'new_message',
        message: {
          type: 4,
          systemData: { buyerNickname: 'AcheteurInvente', soldItem: ARMOR, itemCount: 2 },
          items: { data: [{ _id: 'r', _tpl: RUB, upd: { StackObjectsCount: 50000 } }] }
        }
      }) +
      notif('RagfairNewRating', { type: 'RagfairNewRating', rating: 0.12, isRatingGrowing: true })
  )
  assert.deepEqual(
    ev.map((e) => e.kind),
    ['quest', 'quest-reward', 'flea-sale', 'flea-rating']
  )
  assert.deepEqual((ev[1] as { items: unknown }).items, [
    { tpl: RUB, count: 6400 },
    { tpl: RIFLE, count: 1 }
  ])
  assert.deepEqual(
    { tpl: (ev[2] as { tpl: string }).tpl, count: (ev[2] as { count: number }).count },
    { tpl: ARMOR, count: 2 }
  )
  assert.ok(!JSON.stringify(ev).includes('AcheteurInvente'))
  assert.equal((ev[3] as { rating: number }).rating, 0.12)
})

test('topItems : regroupe les piles, ignore les pièces montées et les entrées invalides', () => {
  assert.deepEqual(topItems(null), [])
  assert.deepEqual(
    topItems([
      { _id: 'a', _tpl: RUB, upd: { StackObjectsCount: 10 } },
      { _id: 'b', _tpl: RUB, upd: { StackObjectsCount: 5 } },
      { _id: 'c', _tpl: 'mod', parentId: 'a' },
      'x',
      { _id: 'd' }
    ]),
    [{ tpl: RUB, count: 15 }]
  )
})

test('scrubText retire ids, IP et chemins', () => {
  assert.equal(
    scrubText('id 0123456789abcdef01234567 ip 1.2.3.4:80 at D:\\Jeux\\x.log'),
    'id … ip … at …'
  )
})

test('reduceLog : profil d’un coéquipier ignoré, le sien reconnu par userConfirmed', () => {
  const ev = parse(raidReady(MATE, 12, 'Bear') + raidReady(ME, 44) + confirmed(ME))
  const s = reduceLog(emptyLogData(), ev)
  assert.equal(s.profile?.level, 44)
  assert.equal(s.profile?.side, 'USEC')
  assert.equal(s.accountHash, hashId(String(ME.aid)))
  // Raid suivant : le coéquipier repasse, son niveau ne remplace pas le nôtre
  const s2 = reduceLog(s, parse(raidReady(MATE, 60, 'Bear') + raidReady(ME, 45)))
  assert.equal(s2.profile?.level, 45)
  const dump = JSON.stringify(s2)
  for (const secret of [ME.id, MATE.id, String(ME.aid), ME.nick, MATE.nick, 'jeton', '10.20.30.40'])
    assert.ok(!dump.includes(secret), `${secret} ne doit pas être stocké`)
})

test('reduceLog : en solo, le seul profil vu avant le raid est retenu', () => {
  const s = reduceLog(emptyLogData(), parse(raidReady(ME, 30) + line('application', 'GameStarted')))
  assert.equal(s.profile?.level, 30)
  const two = reduceLog(
    emptyLogData(),
    parse(raidReady(ME, 30) + raidReady(MATE, 50) + line('application', 'GameStarted'))
  )
  assert.equal(two.profile, null, 'deux profils sans confirmation : on ne devine pas')
})

test('reduceLog : un raid complet (réglages, attente, réseau, transit, équipement)', () => {
  const ev = parse(
    notif('GroupMatchRaidSettings', {
      type: 'groupMatchRaidSettings',
      raidSettings: { location: 'Woods', timeVariant: 'PAST', side: 'Savage' }
    }) +
      raidReady(ME, 44) +
      confirmed(ME) +
      line('application', 'MatchingCompleted:400') +
      line('application', 'scene preset path:maps/woods_preset.bundle') +
      line('application', 'LocationLoaded:90') +
      line('application', 'GameStarted') +
      line(
        'network-connection',
        'Statistics (address: x, rtt: 20, lose: 0, sent: 1, received: 1)'
      ) +
      line(
        'network-connection',
        'Statistics (address: x, rtt: 40, lose: 3, sent: 1, received: 1)'
      ) +
      line(
        'network-connection',
        'Timeout: Messages timed out after not receiving any message for 4000ms'
      ) +
      line('application', 'Reason:PacketsQueue, Position:(0, 0, 0), CurrentState:Idle') +
      line('application', '[Transit] Flag:Common, RaidId:1, Count:1, Locations:Woods ->') +
      line('application', 'scene preset path:maps/bigmap_preset.bundle') +
      line('application', 'GameStarted') +
      notif('UserMatchOver', { type: 'userMatchOver', location: 'bigmap' })
  )
  const s = reduceLog(emptyLogData(), ev)
  assert.equal(s.raids.length, 2)
  const [woods, customs] = s.raids
  assert.equal(woods.map, 'woods')
  assert.equal(woods.side, 'scav')
  assert.equal(woods.timeVariant, 'PAST')
  assert.equal(woods.matchingSec, 400)
  assert.equal(woods.loadSec, 90)
  assert.equal(woods.toTransit, true)
  assert.ok(woods.end)
  assert.equal(avgPing(woods.net), 30)
  assert.equal(woods.net.pingMax, 40)
  assert.equal(woods.net.loseMax, 3)
  assert.equal(woods.net.timeouts, 1)
  assert.equal(woods.positionFixes, 1)
  assert.deepEqual(
    woods.equipment.map((x) => x.slot),
    ['FirstPrimaryWeapon', 'ArmorVest']
  )
  assert.equal(customs.map, 'customs')
  assert.equal(customs.fromTransit, true)
  assert.deepEqual(customs.equipment, [], 'l’équipement va au raid qui suit le profil')
  assert.ok(customs.end, 'fermé par UserMatchOver')
  assert.equal(s.pending.open, -1)
  assert.deepEqual(s.issues.map((i) => i.key).sort(), ['net-timeout', 'slow-load', 'slow-matching'])
  assert.equal(s.issues.find((i) => i.key === 'net-timeout')?.map, 'woods')
})

test('reduceLog : idempotent à la relecture (filigrane) et problèmes regroupés', () => {
  const text =
    line('application', 'Network game matching aborted. ErrorCode:3') +
    line('application', 'Network game matching aborted. ErrorCode:3') +
    line('application', 'Network game matching failed.')
  const once = reduceLog(emptyLogData(), parse(text))
  assert.deepEqual(
    once.issues.map((i) => [i.key, i.count, i.level]),
    [
      ['matching-aborted-3', 2, 'warn'],
      ['matching-failed-', 1, 'warn']
    ]
  )
  const twice = reduceLog(once, parse(text))
  assert.deepEqual(twice.issues, once.issues, 'relire les mêmes lignes ne change rien')
})

test('reduceLog : gains, ventes, réputation et limites de conservation', () => {
  const Q = '5936d90786f7742b1420ba5b'
  const ev: LogEvent[] = []
  for (let i = 0; i < LIMITS.sales + 5; i++)
    ev.push({
      kind: 'flea-sale',
      tpl: ARMOR,
      count: 1,
      items: [{ tpl: RUB, count: 1000 }],
      time: t()
    })
  ev.push({ kind: 'quest-reward', questId: Q, items: [{ tpl: RUB, count: 6400 }], time: t() })
  ev.push({ kind: 'flea-rating', rating: 0.5, growing: true, time: t() })
  const s = reduceLog(emptyLogData(), ev)
  assert.equal(s.sales.length, LIMITS.sales)
  assert.equal(s.rewards.length, 1)
  assert.deepEqual(currencyTotals(s.rewards[0].items), { '₽': 6400 })
  assert.equal(s.ratings[0].rating, 0.5)
})

test('reduceLog : le raid ouvert reste juste après la purge des plus anciens', () => {
  const ev: LogEvent[] = []
  for (let i = 0; i < LIMITS.raids + 3; i++) ev.push({ kind: 'raid-start', time: t() })
  ev.push({ kind: 'net-stats', rtt: 50, lose: 0, time: t() })
  const s = reduceLog(emptyLogData(), ev)
  assert.equal(s.raids.length, LIMITS.raids)
  assert.equal(s.pending.open, LIMITS.raids - 1)
  assert.equal(s.raids[s.pending.open].net.samples, 1)
})

test('restoreLogData : fichier absent, ancien ou incomplet', () => {
  assert.deepEqual(restoreLogData(null), emptyLogData())
  assert.deepEqual(restoreLogData({ version: 99 }), emptyLogData())
  const r = restoreLogData({ version: 1, lastTime: 'x', raids: [{}, {}, {}], pending: { open: 2 } })
  assert.equal(r.lastTime, 'x')
  assert.equal(r.pending.open, 2)
  assert.equal(restoreLogData({ version: 1, pending: { open: 2 } }).pending.open, -1)
  assert.equal(r.raids.length, 3)
})

test('reduceLog : raid jamais terminé dans les logs, puis nouvelle session', () => {
  const s = reduceLog(emptyLogData(), [
    { kind: 'raid-start', time: t() },
    { kind: 'raid-start', time: t() }
  ])
  assert.equal(s.raids[0].end, null, 'pas de durée inventée jusqu’au raid suivant')
  assert.equal(s.pending.open, 1)
  const c = closeOpenRaid(s)
  assert.equal(c.pending.open, -1)
  assert.equal(closeOpenRaid(c), c)
  const after = reduceLog(c, [{ kind: 'net-stats', rtt: 10, lose: 0, time: t() }])
  assert.equal(after.raids[1].net.samples, 0, 'les mesures ne vont plus à un raid fermé')
})

test('buildView : objets, quêtes et maps résolus, du plus récent au plus ancien', () => {
  const Q = '5936d90786f7742b1420ba5b'
  let s = reduceLog(emptyLogData(), parse(raidReady(ME, 44) + line('application', 'GameStarted')))
  s = reduceLog(s, [
    { kind: 'quest-reward', questId: Q, items: [{ tpl: RUB, count: 100 }], time: t() },
    {
      kind: 'quest-reward',
      questId: Q,
      items: [
        { tpl: RUB, count: 50 },
        { tpl: 'x', count: 1 }
      ],
      time: t()
    },
    { kind: 'flea-sale', tpl: ARMOR, count: 2, items: [{ tpl: RUB, count: 9000 }], time: t() },
    { kind: 'flea-sale', tpl: null, count: 1, items: [], time: t() }
  ])
  const v = buildView(
    'pve',
    s,
    (tpl) =>
      tpl === RIFLE
        ? { name: 'Fusil', icon: 'i.png' }
        : tpl === ARMOR
          ? { name: 'Gilet', icon: null }
          : null,
    (id) => (id === Q ? 'Débutant' : null)
  )
  assert.equal(v.mode, 'pve')
  assert.deepEqual(v.unlockedMaps, ['Customs', 'Woods'])
  assert.deepEqual(
    v.raids[0].equipment.map((e) => [e.slot, e.name, e.icon]),
    [
      ['FirstPrimaryWeapon', 'Fusil', 'i.png'],
      ['ArmorVest', 'Gilet', null]
    ]
  )
  assert.equal(v.rewards[0].items[0].count, 50, 'le plus récent d’abord')
  assert.equal(v.rewards[0].questName, 'Débutant')
  assert.equal(v.rewards[0].items[0].name, 'Roubles', 'monnaie nommée même sans index de prix')
  assert.equal(v.rewards[0].items[1].name, 'objet inconnu')
  assert.deepEqual(v.totals, { rewards: { '₽': 150 }, sales: { '₽': 9000 } })
  assert.equal(v.sales[0].item, null)
  assert.deepEqual(v.sales[1].item, { tpl: ARMOR, name: 'Gilet', icon: null, count: 2 })
  assert.equal(
    buildView(
      'pve',
      s,
      () => null,
      () => null,
      1
    ).rewards.length,
    1,
    'limite'
  )
})

/** Cartes ouvertes automatiquement pour une suite d'événements */
const openings = (ev: LogEvent[]): string[] => {
  let st = emptyRaidOpen()
  const out: string[] = []
  for (const e of ev) {
    const r = raidOpen(st, e)
    st = r.state
    if (r.open) out.push(r.open)
  }
  return out
}

test('issue #8 : raid scav sans matching, la carte s’ouvre et rien n’est inventé', () => {
  // Séquence relevée dans un vrai raid scav sur Point zéro (identifiants remplacés)
  const ev = parse(
    line('application', 'MatchingCompleted:0 real:0 diff:0') +
      line('application', 'scene preset path:maps/sandbox_preset.bundle') +
      line('application', 'LocationLoaded:37.33') +
      line('application', '[Transit] Flag:Common, RaidId:abc, Count:0, Locations:Sandbox ->') +
      line('application', 'GameStarted')
  )
  assert.deepEqual(
    ev.map((e) => e.kind),
    ['matching', 'scene', 'location-loaded', 'raid-start'],
    'la ligne [Transit] Count:0 n’est pas un transit'
  )
  assert.deepEqual(openings(ev), ['ground-zero'])
  const raid = reduceLog(emptyLogData(), ev).raids[0]
  assert.equal(raid.map, 'ground-zero')
  assert.equal(raid.fromTransit, false)
  assert.equal(raid.side, null, 'côté inconnu : pas de PMC présumé')
  assert.equal(raid.loadSec, 37.33)
})

test('raidOpen : raid PMC avec matching, une seule ouverture quel que soit l’ordre', () => {
  const trace = line(
    'application',
    "TRACE-NetworkGameCreate profileStatus: 'Profileid: x, Status: Busy, RaidMode: Online, Location: Woods, Sid: y'"
  )
  const scene = line('application', 'scene preset path:maps/woods_preset.bundle')
  assert.deepEqual(openings(parse(trace + scene + line('application', 'GameStarted'))), ['woods'])
  assert.deepEqual(openings(parse(scene + trace + line('application', 'GameStarted'))), ['woods'])
})

test('raidOpen : hors ligne, raids successifs, vrai transit', () => {
  const offline = line(
    'application',
    "TRACE-NetworkGameCreate profileStatus: 'Profileid: x, RaidMode: Local, Location: Woods, Sid: y'"
  )
  assert.deepEqual(
    openings(parse(offline + line('application', 'scene preset path:maps/woods_preset.bundle'))),
    [],
    'raid hors ligne : pas d’ouverture'
  )
  // Deux raids de suite sur la même map : la carte se rouvre au second lancement
  const raid = (map: string): string =>
    line('application', 'MatchingCompleted:0 real:0 diff:0') +
    line('application', `scene preset path:maps/${map}_preset.bundle`) +
    line('application', 'GameStarted')
  assert.deepEqual(openings(parse(raid('sandbox') + raid('sandbox'))), [
    'ground-zero',
    'ground-zero'
  ])
  // Vrai transit (Count:1) : la map d'arrivée s'ouvre, le raid suivant est marqué
  const ev = parse(
    raid('sandbox_high') +
      line('application', '[Transit] Flag:Common, RaidId:abc, Count:1, Locations:Sandbox_high ->') +
      line('application', 'scene preset path:maps/tarkovstreets_preset.bundle') +
      line('application', 'GameStarted')
  )
  assert.deepEqual(openings(ev), ['ground-zero-21', 'streets-of-tarkov'])
  const s = reduceLog(emptyLogData(), ev)
  assert.deepEqual(
    s.raids.map((r) => [r.map, r.fromTransit, r.toTransit]),
    [
      ['ground-zero-21', false, true],
      ['streets-of-tarkov', true, false]
    ]
  )
})

test('parseEvents : erreurs du jeu sans intérêt filtrées', () => {
  const ev = parse(
    line('errors', 'Wrong settings on backend: VisibleAngle 160 for bot type x', 'Error') +
      line('errors', 'Real problem while loading', 'Error')
  )
  assert.deepEqual(
    ev.map((e) => (e.kind === 'game-error' ? e.text : e.kind)),
    ['Real problem while loading']
  )
})
