import HelpHint from './HelpHint'
import { useEffect, useRef, useState } from 'react'
import { beep } from '../beep'
import { useGameMode } from '../gameMode'
import { sharedMaps } from '../shared'
import {
  clock,
  crossed,
  raidAlerts,
  remaining,
  scavEnd,
  shownRaid,
  type RaidClock
} from '../../../shared/timers'
import type { MapInfo } from '../../../shared/types'

interface ManualRaid {
  start: number
  minutes: number
}

const stored = <T,>(key: string): T | null => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null
  } catch {
    return null
  }
}
const store = (key: string, value: unknown): void =>
  value === null ? localStorage.removeItem(key) : localStorage.setItem(key, JSON.stringify(value))

/**
 * Temps restant du raid et délai du scav, dans la barre latérale. Le début du raid et le délai du
 * scav viennent des logs quand le suivi est activé ; sinon on les lance à la main.
 */
export default function RaidTimers(): React.JSX.Element {
  const { mode } = useGameMode()
  const [logRaid, setLogRaid] = useState<RaidClock | null>(null)
  const [logMode, setLogMode] = useState(mode)
  const [maps, setMaps] = useState<MapInfo[]>([])
  const [logScav, setLogScav] = useState(0)
  const [manualRaid, setManualRaid] = useState(() => stored<ManualRaid>('timerRaid'))
  const [manualScav, setManualScav] = useState(() => stored<number>('timerScav') ?? 0)
  const [hidden, setHidden] = useState(0)
  /** Délai scav lu dans les logs que le joueur a fermé */
  const [dismissedScav, setDismissedScav] = useState(() => stored<number>('timerScavHidden') ?? 0)
  const [sound, setSound] = useState(() => localStorage.getItem('timerSound') !== 'off')
  const [raidMinutes, setRaidMinutes] = useState(35)
  const [scavMinutes, setScavMinutes] = useState(20)
  const [now, setNow] = useState(() => Date.now())
  const before = useRef(now)

  useEffect(() => {
    let alive = true
    const read = (s: { raid: RaidClock | null; mode: typeof mode | null }): void => {
      if (!alive) return
      setLogRaid(s.raid)
      if (s.mode) setLogMode(s.mode)
      setNow(Date.now())
    }
    void window.api.getGameLog().then((r) => read(r.status))
    const off = window.api.onGameLog(read)
    return () => {
      alive = false
      off()
    }
  }, [])

  useEffect(() => {
    if (!logRaid) return
    let alive = true
    void sharedMaps(logMode)
      .then((d) => alive && setMaps(d.maps))
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [logRaid, logMode])

  useEffect(() => {
    let alive = true
    const load = (): void => {
      void window.api.getLogData(mode).then((v) => {
        if (!alive) return
        setLogScav((v.profile?.savageLockTime ?? 0) * 1000)
        setNow(Date.now())
      })
    }
    load()
    const off = window.api.onLogData((m) => m === mode && load())
    return () => {
      alive = false
      off()
    }
  }, [mode])

  const logMap = logRaid ? maps.find((m) => m.normalizedName === logRaid.map) : undefined
  const { end, source, unknownScav } = shownRaid(
    logRaid,
    logMap ? logMap.raidDuration * 60_000 : null,
    manualRaid,
    hidden,
    now
  )
  const scavAt = scavEnd(logScav, dismissedScav, manualScav)
  const scavShown = scavAt > 0 && now - scavAt < 60 * 60_000
  const ticking = end !== null || unknownScav || scavAt > now

  useEffect(() => {
    if (!ticking) return
    before.current = Date.now()
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [ticking])

  useEffect(() => {
    const last = before.current
    before.current = now
    if (!sound) return
    if (end !== null && raidAlerts(end, last, now).length) beep(2)
    if (scavAt > 0 && crossed(scavAt, last, now)) beep(3)
  }, [now, end, scavAt, sound])

  const startRaid = (): void => {
    const r = { start: Date.now(), minutes: raidMinutes }
    store('timerRaid', r)
    setManualRaid(r)
    setNow(r.start)
  }
  const stopRaid = (): void => {
    if (source === 'log' && logRaid) return setHidden(logRaid.start)
    store('timerRaid', null)
    setManualRaid(null)
  }
  const startScav = (): void => {
    const t = Date.now()
    const at = t + scavMinutes * 60_000
    store('timerScav', at)
    setManualScav(at)
    setNow(t)
  }
  const stopScav = (): void => {
    store('timerScav', null)
    setManualScav(0)
    store('timerScavHidden', logScav)
    setDismissedScav(logScav)
  }
  const minutes = (value: string): number =>
    Math.min(180, Math.max(1, Math.round(Number(value)) || 1))

  return (
    <div className="timers">
      {end !== null && (
        <div className="timer" role="timer" aria-label="Temps restant du raid">
          <span className="muted">Raid</span>
          <strong>{clock(remaining(end, now))}</strong>
          <button className="link" aria-label="Arrêter le minuteur du raid" onClick={stopRaid}>
            ✕
          </button>
        </div>
      )}
      {unknownScav && <div className="muted small">Raid scav : temps restant inconnu.</div>}
      {scavShown && (
        <div className="timer" role="timer" aria-label="Délai du scav">
          <span className="muted">Scav</span>
          <strong>{scavAt > now ? clock(remaining(scavAt, now)) : 'prêt'}</strong>
          <button className="link" aria-label="Arrêter le minuteur du scav" onClick={stopScav}>
            ✕
          </button>
        </div>
      )}
      <div className="timers-more">
        <details>
          <summary>Minuteurs</summary>
          <label>
            Raid (min)
            <input
              type="number"
              min={1}
              max={180}
              value={raidMinutes}
              onChange={(e) => setRaidMinutes(minutes(e.target.value))}
            />
            <button onClick={startRaid}>Lancer</button>
          </label>
          <label>
            Scav (min)
            <input
              type="number"
              min={1}
              max={180}
              value={scavMinutes}
              onChange={(e) => setScavMinutes(minutes(e.target.value))}
            />
            <button onClick={startScav}>Lancer</button>
          </label>
          <label>
            <input
              type="checkbox"
              checked={sound}
              onChange={(e) => {
                localStorage.setItem('timerSound', e.target.checked ? 'on' : 'off')
                setSound(e.target.checked)
                if (e.target.checked) beep(1)
              }}
            />{' '}
            Alerte sonore
          </label>
        </details>
        <HelpHint id="timers" />
      </div>
    </div>
  )
}
