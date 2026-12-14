/** Minuteurs en raid : calculs, sans horloge ni son (testés sans Electron) */
import type { LogEvent } from './gamelog'

/** Raid lu dans les logs (ou lancé à la main) */
export interface RaidClock {
  /** Début (ms) */
  start: number
  map: string | null
  side: 'pmc' | 'scav' | null
}

/** Ce qu'on retient des logs pour le minuteur */
export interface RaidTracking {
  raid: RaidClock | null
  /** Camp du prochain raid, annoncé avant son début */
  side: 'pmc' | 'scav' | null
}

export const noRaid = (): RaidTracking => ({ raid: null, side: null })

/** Suit le début et la fin d'un raid d'après les événements des logs ; `map` = carte en cours */
export function trackRaid(t: RaidTracking, e: LogEvent, map: string | null): RaidTracking {
  switch (e.kind) {
    case 'raid-settings':
      return { ...t, side: e.side }
    case 'raid-start': {
      const start = logTimeMs(e.time)
      return { raid: start === null ? null : { start, map, side: t.side }, side: null }
    }
    // Recherche d'une nouvelle partie ou départ par transit : le raid précédent est fini
    case 'matching':
    case 'transit':
      return { ...t, raid: null }
    case 'raid-end':
      return noRaid()
    default:
      return t
  }
}

/** Seuils d'alerte : temps restant du raid, en secondes */
export const RAID_ALERTS = [600, 300]
/** Au-delà, une alerte manquée (machine en veille) n'a plus de sens */
const LATE_MS = 60_000

/** Horodatage des logs (heure locale) → ms ; null s'il est illisible */
export function logTimeMs(time: string): number | null {
  const ms = new Date(time.replace(' ', 'T')).getTime()
  return Number.isFinite(ms) ? ms : null
}

/** Secondes restantes, 0 à la fin */
export const remaining = (end: number, now: number): number =>
  Math.max(0, Math.ceil((end - now) / 1000))

/** 83 → « 1:23 » ; 3723 → « 1:02:03 » */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  const two = (n: number): string => String(n).padStart(2, '0')
  const h = Math.floor(s / 3600)
  const m = Math.floor(s / 60) % 60
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`
}

/** L'instant `at` vient-il d'être franchi entre deux passages ? */
export const crossed = (at: number, before: number, now: number): boolean =>
  before < at && at <= now && now - at < LATE_MS

/** Alertes de fin de raid franchies entre deux passages (secondes restantes annoncées) */
export const raidAlerts = (end: number, before: number, now: number): number[] =>
  RAID_ALERTS.filter((s) => crossed(end - s * 1000, before, now))

/** Un raid dont la fin n'a jamais été écrite (jeu fermé) n'est plus affiché */
export const raidOver = (end: number, now: number): boolean => now > end + 10 * 60_000

/** Un scav arrive en cours de partie ; au-delà d'une heure, on n'en parle plus */
const SCAV_NOTE_MS = 60 * 60_000

export interface ShownRaid {
  /** Fin prévue (ms), null s'il n'y a rien à décompter */
  end: number | null
  source: 'log' | 'manual' | null
  /** Raid scav en cours : son temps restant n'est pas connu */
  unknownScav: boolean
}

/**
 * Quel minuteur de raid montrer : celui des logs quand on sait quand il finit, sinon celui lancé à
 * la main. `duration` = durée de la carte du raid lu (ms), null si elle n'est pas connue.
 */
export function shownRaid(
  log: RaidClock | null,
  duration: number | null,
  manual: { start: number; minutes: number } | null,
  /** Début du raid des logs que le joueur a fermé */
  hidden: number,
  now: number
): ShownRaid {
  const read = log && log.start !== hidden ? log : null
  const unknownScav = read?.side === 'scav' && now - read.start < SCAV_NOTE_MS
  if (read && read.side !== 'scav' && duration !== null) {
    const end = read.start + duration
    if (!raidOver(end, now)) return { end, source: 'log', unknownScav }
  }
  const end = manual ? manual.start + manual.minutes * 60_000 : null
  return end !== null && !raidOver(end, now)
    ? { end, source: 'manual', unknownScav }
    : { end: null, source: null, unknownScav }
}

/** Fin du délai scav : celui des logs sauf s'il a été fermé, ou celui lancé à la main */
export const scavEnd = (log: number, dismissed: number, manual: number): number =>
  Math.max(log === dismissed ? 0 : log, manual)
