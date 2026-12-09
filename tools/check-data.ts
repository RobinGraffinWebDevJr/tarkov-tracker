/**
 * Audit des sources de données : `npm run check-data` (options : --strict, --json, --verbose).
 *
 * 1. Sonde chaque source distante (joignable ? bloquée ? forme attendue ?).
 * 2. Lit l'horodatage de révision des pages du wiki dont dépend une donnée écrite à la main.
 * 3. Lit le dernier build du jeu dans le changelog du wiki.
 * 4. Dit quelles données fixes sont à revérifier (voir docs/donnees-statiques.md).
 *
 * Le script s'annonce par un User-Agent honnête : un faux navigateur est bloqué (403) par le
 * pare-feu de tarkov.dev et du wiki. Code retour 1 si une source indispensable est en échec ;
 * avec --strict, aussi si une donnée fixe est à revérifier.
 */
import {
  MAPS_UPSTREAM_URL,
  STATIC_DATA,
  REMOTE_SOURCES,
  describeReason,
  staleReasons
} from '../src/shared/datasources.ts'
import {
  STATUS_LABEL,
  KNOWN_ENDPOINTS,
  KNOWN_TASK_SECTIONS,
  missingWikiPages,
  newSections,
  classifyHttp,
  missingFields,
  parseWikiRevisions,
  untranslatedTexts,
  type ProbeStatus
} from '../src/shared/datacheck.ts'
import { NO_ITEMS, toFrench } from '../src/shared/questfr.ts'
import {
  ALT_VIEWS,
  VIEWS,
  compareViews,
  type UpstreamMap,
  type ViewDrift
} from '../src/shared/mapviews.ts'
import { MASTERY_CATEGORIES, SKILLS } from '../src/shared/skills.ts'
import {
  compareMastery,
  compareSkills,
  type ApiMastery,
  type ApiSkill,
  type MasteryDrift,
  type SkillDrift
} from '../src/shared/skillcheck.ts'
import { CHANGELOG_PAGE, versionSections } from '../src/shared/changelog.ts'

const USER_AGENT = 'tarkov-tracker-datacheck/1.0'
const WIKI_API = 'https://escapefromtarkov.fandom.com/api.php'
const args = new Set(process.argv.slice(2))

async function get(url: string): Promise<{ status: number; contentType: string; body: string }> {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(60_000)
    })
    return {
      status: res.status,
      contentType: res.headers.get('content-type') ?? '',
      body: res.headers.get('content-type')?.startsWith('image/') ? '' : await res.text()
    }
  } catch (e) {
    return { status: 0, contentType: '', body: e instanceof Error ? e.message : String(e) }
  }
}

interface SourceResult {
  id: string
  url: string
  status: ProbeStatus
  detail: string
  required: boolean
}

async function probe(): Promise<SourceResult[]> {
  return Promise.all(
    REMOTE_SOURCES.map(async (s): Promise<SourceResult> => {
      const r = await get(s.url)
      let status = classifyHttp(r, s.kind)
      let detail = `HTTP ${r.status}`
      if (status === 'ok' && s.kind === 'json' && s.fields) {
        try {
          const missing = missingFields(JSON.parse(r.body), s.fields, s.collection)
          if (missing.length > 0) {
            status = 'badshape'
            detail = `champs absents : ${missing.join(', ')}`
          }
        } catch {
          status = 'badshape'
          detail = 'JSON illisible'
        }
      }
      return { id: s.id, url: s.url, status, detail, required: s.required }
    })
  )
}

async function wikiRevisions(): Promise<Record<string, string> | null> {
  const titles = [...new Set(STATIC_DATA.flatMap((d) => d.wikiPages))]
  if (titles.length === 0) return {}
  const url = `${WIKI_API}?action=query&prop=revisions&rvprop=timestamp&format=json&titles=${encodeURIComponent(titles.join('|'))}`
  const r = await get(url)
  if (r.status !== 200) return null
  try {
    return parseWikiRevisions(JSON.parse(r.body))
  } catch {
    return null
  }
}

async function latestBuild(): Promise<string | null> {
  const r = await get(
    `${WIKI_API}?action=parse&page=${encodeURIComponent(CHANGELOG_PAGE)}&prop=sections&format=json`
  )
  if (r.status !== 200) return null
  try {
    const sections = (JSON.parse(r.body) as { parse?: { sections?: never[] } }).parse?.sections
    return versionSections(sections ?? [])[0]?.build ?? null
  } catch {
    return null
  }
}

/** Phrases de quêtes encore en anglais chez tarkov.dev et non traduites par le tracker (PvP et PvE). */
async function untranslated(): Promise<string[] | null> {
  const base = 'https://json.tarkov.dev'
  const files = await Promise.all(
    ['regular', 'pve']
      .flatMap((m) => [`${m}/tasks_en`, `${m}/tasks_fr`])
      .map((p) => get(`${base}/${p}`))
  )
  if (files.some((r) => r.status !== 200)) return null
  try {
    const [en1, fr1, en2, fr2] = files.map(
      (r) => (JSON.parse(r.body) as { data: Record<string, string> }).data
    )
    return [
      ...new Set([
        ...untranslatedTexts(en1, fr1, (t) => toFrench(t, NO_ITEMS)),
        ...untranslatedTexts(en2, fr2, (t) => toFrench(t, NO_ITEMS))
      ])
    ]
  } catch {
    return null
  }
}

/** Pose des cartes d'ici comparée à celle de la carte interactive tarkov.dev (null : source illisible). */
async function mapDrift(): Promise<ViewDrift[] | null> {
  const r = await get(MAPS_UPSTREAM_URL)
  if (r.status !== 200) return null
  try {
    return compareViews(VIEWS, ALT_VIEWS, JSON.parse(r.body) as UpstreamMap[], [
      'ground-zero-tutorial'
    ])
  } catch {
    return null
  }
}

/** Sections publiées par tarkov.dev que nous ne connaissons pas encore (null : illisible). */
async function apiSections(): Promise<{ endpoints: string[]; tasks: string[] } | null> {
  const [ep, tk] = await Promise.all([
    get('https://json.tarkov.dev/endpoints'),
    get('https://json.tarkov.dev/regular/tasks')
  ])
  if (ep.status !== 200 || tk.status !== 200) return null
  try {
    const endpoints = (JSON.parse(ep.body) as { data: { endpoints: { name: string }[] } }).data
      .endpoints
    const tasks = (JSON.parse(tk.body) as { data: Record<string, unknown> }).data
    return { endpoints: endpoints.map((e) => e.name), tasks: Object.keys(tasks) }
  } catch {
    return null
  }
}

/** Compétences et maîtrise d'armes d'ici comparées à l'endpoint items de tarkov.dev (null : illisible). */
async function skillDrift(): Promise<{ skills: SkillDrift; mastery: MasteryDrift } | null> {
  const [items, names] = await Promise.all([
    get('https://json.tarkov.dev/regular/items'),
    get('https://json.tarkov.dev/regular/items_en')
  ])
  if (items.status !== 200 || names.status !== 200) return null
  try {
    const data = (
      JSON.parse(items.body) as { data: { skills: ApiSkill[]; mastering: ApiMastery[] } }
    ).data
    const en = (JSON.parse(names.body) as { data: Record<string, string> }).data
    return {
      skills: compareSkills(
        SKILLS.map((s) => s.id),
        data.skills
      ),
      mastery: compareMastery(
        MASTERY_CATEGORIES.flatMap((c) => c.weapons),
        data.mastering,
        en
      )
    }
  } catch {
    return null
  }
}

const today = new Date().toISOString().slice(0, 10)
const [sources, revisions, build, english, drift, sections, skillsDrift] = await Promise.all([
  probe(),
  wikiRevisions(),
  latestBuild(),
  untranslated(),
  mapDrift(),
  apiSections(),
  skillDrift()
])

const stale = STATIC_DATA.map((d) => ({
  d,
  reasons: staleReasons(d, { today, wikiRevisions: revisions, latestBuild: build })
}))
const lostPages = revisions
  ? missingWikiPages(
      STATIC_DATA.flatMap((d) => d.wikiPages),
      revisions
    )
  : []
const sourceFailed = sources.filter((s) => s.required && s.status !== 'ok')
const staleCount = stale.filter((s) => s.reasons.length > 0).length

if (args.has('--json')) {
  console.log(
    JSON.stringify(
      {
        today,
        latestBuild: build,
        sources,
        untranslated: english,
        mapDrift: drift,
        apiSections: sections,
        skills: skillsDrift,
        stale: stale.map((s) => ({ id: s.d.id, reasons: s.reasons }))
      },
      null,
      2
    )
  )
} else {
  console.log(`Audit des données — ${today}\n`)
  console.log('Sources distantes')
  for (const s of sources)
    console.log(
      `  ${s.status === 'ok' ? '✔' : s.required ? '✖' : '!'} ${s.id.padEnd(12)} ${STATUS_LABEL[s.status]}${s.status === 'ok' ? '' : ` — ${s.detail}`}`
    )
  console.log(`\nDernier build du jeu (changelog du wiki) : ${build ?? 'illisible'}`)
  if (!revisions) console.log('Horodatages du wiki : illisibles (source indisponible ou bloquée)')
  if (lostPages.length > 0)
    console.log(`Pages du wiki introuvables (renommées ?) : ${lostPages.join(', ')}`)
  if (english)
    console.log(
      `Textes de quêtes restés en anglais, non traduits par le tracker : ${english.length}${args.has('--verbose') ? `\n${english.map((t) => `    ${t}`).join('\n')}` : ' (--verbose pour la liste)'}`
    )
  if (drift)
    console.log(
      drift.length === 0
        ? 'Pose des cartes : identique à la carte interactive tarkov.dev'
        : `Pose des cartes : ${drift.length} écart(s) avec la carte interactive tarkov.dev\n${drift.map((d) => `    ${d.map}.${d.field} : ici ${JSON.stringify(d.ours)}, là-bas ${JSON.stringify(d.theirs)}`).join('\n')}`
    )
  else console.log('Pose des cartes : source GitHub illisible')
  if (sections) {
    const a = newSections(KNOWN_ENDPOINTS, sections.endpoints)
    const b = newSections(KNOWN_TASK_SECTIONS, sections.tasks)
    const all = [...a.added, ...b.added]
    const story = [...a.story, ...b.story]
    console.log(
      all.length === 0
        ? 'API tarkov.dev : aucune section nouvelle (pas encore d’histoire publiée)'
        : `API tarkov.dev : section(s) nouvelle(s) : ${all.join(', ')}${story.length ? ` — HISTOIRE PUBLIÉE ? ${story.join(', ')} (comparer avec src/shared/story, ticket pair-w77w.5)` : ''}`
    )
  }
  if (skillsDrift) {
    const { skills, mastery } = skillsDrift
    console.log(
      skills.newInApi.length + skills.goneFromApi.length === 0
        ? 'Compétences : concordent avec l’API'
        : `Compétences : nouvelles dans l’API [${skills.newInApi.join(', ')}], disparues [${skills.goneFromApi.join(', ')}]`
    )
    console.log(
      mastery.diffs.length === 0
        ? `Maîtrise d’armes : seuils concordants (${mastery.unmatched.length} arme(s) non associées, non comparées)`
        : `Maîtrise d’armes : ${mastery.diffs.length} écart(s)\n${mastery.diffs.map((d) => `    ${d}`).join('\n')}`
    )
  } else console.log('Compétences et maîtrise : API illisible')
  console.log('\nDonnées écrites à la main')
  for (const { d, reasons } of stale) {
    const flag = reasons.length === 0 ? '✔' : '!'
    console.log(`  ${flag} ${d.label} (vérifiée le ${d.verifiedAt}, campagne « ${d.campaign} »)`)
    for (const r of reasons) console.log(`      → ${describeReason(r)}`)
  }
  console.log(
    `\n${sourceFailed.length} source(s) indispensable(s) en échec, ${staleCount} donnée(s) à revérifier.`
  )
}

process.exit(
  sourceFailed.length > 0 ||
    lostPages.length > 0 ||
    (drift?.length ?? 0) > 0 ||
    (skillsDrift
      ? skillsDrift.skills.newInApi.length + skillsDrift.mastery.diffs.length > 0
      : false) ||
    (args.has('--strict') && staleCount > 0)
    ? 1
    : 0
)
