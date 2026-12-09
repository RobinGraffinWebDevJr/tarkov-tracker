import { keyActivate, pressable } from '../a11y'
import { useState, type CSSProperties, type ReactNode } from 'react'
import { stationColor, stationTint } from '../../../shared/colors'

/**
 * Icône hexagonale d'une zone de la planque. Le glyphe (blanc) est recoloré selon la zone (ombre portée décalée : pas de CORS requis) ;
 * un cadre vide la remplace si l'image manque ou ne charge pas (hors-ligne).
 */
export function StationIcon({
  src,
  size = 32,
  stationId
}: {
  src: string | null
  size?: number
  stationId: string
}): ReactNode {
  const [failed, setFailed] = useState(false)
  const style = {
    width: size,
    height: size,
    '--size': size,
    '--station-color': stationColor(stationId),
    '--station-tint': stationTint(stationId)
  } as CSSProperties
  if (!src || failed)
    return <span className="station-icon station-icon-empty" style={style} aria-hidden />
  return (
    <span className="station-icon" style={style} aria-hidden>
      <img className="station-glyph" src={src} alt="" onError={() => setFailed(true)} />
    </span>
  )
}

/** Carte de statistique : un libellé et une valeur */
export function Card({
  label,
  value,
  children,
  className = ''
}: {
  label: string
  value: ReactNode
  children?: ReactNode
  className?: string
}): React.JSX.Element {
  return (
    <div className={`card ${className}`.trim()}>
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      {children}
    </div>
  )
}

/** Boutons exclusifs côte à côte ; l'option active est annoncée (aria-pressed) */
export function Seg<T extends string>({
  options,
  value,
  onChange,
  className = '',
  label
}: {
  options: readonly (readonly [T, ReactNode])[]
  value: T
  onChange: (v: T) => void
  className?: string
  label?: string
}): React.JSX.Element {
  return (
    <div className={`seg ${className}`.trim()} role="group" aria-label={label}>
      {options.map(([k, text]) => (
        <button
          key={k}
          className={value === k ? 'active' : ''}
          aria-pressed={value === k}
          onClick={() => onChange(k)}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

/**
 * En-tête d'une ligne extensible (quête, amélioration de planque…), accessible au clavier.
 * - `title` : seul le titre prend le focus (Entrée/Espace) ; le reste de la ligne, qui peut contenir
 *   des boutons, se clique à la souris sans imbriquer de contrôles interactifs.
 * - sans `title` : toute la ligne est le bouton.
 */
export function ExpandHead({
  open,
  onToggle,
  title,
  children
}: {
  open: boolean
  onToggle: () => void
  title?: ReactNode
  children: ReactNode
}): React.JSX.Element {
  if (title === undefined)
    return (
      <div className="quest-head" aria-expanded={open} {...pressable(onToggle)}>
        {children}
      </div>
    )
  return (
    <div className="quest-head" onClick={onToggle}>
      <span className="grow" aria-expanded={open} {...keyActivate(onToggle)}>
        {title}
      </span>
      {children}
    </div>
  )
}

/** Message de page : avertissement (jaune) ou succès (vert) ; `alert` l'annonce aux lecteurs d'écran */
export function Banner({
  kind = 'warn',
  alert = false,
  children
}: {
  kind?: 'warn' | 'ok'
  alert?: boolean
  children: ReactNode
}): React.JSX.Element {
  return (
    <div className={`warn ${kind === 'ok' ? 'ok' : ''}`.trim()} role={alert ? 'alert' : undefined}>
      {children}
    </div>
  )
}

/**
 * Sélecteur de valeur bornée « − 2 / 3 + » : trois colonnes de largeur fixe (voir .stepper),
 * donc le bloc a toujours la même taille quelle que soit la valeur.
 */
export function Stepper({
  value,
  max,
  min = 0,
  onChange,
  label
}: {
  value: number
  max: number
  min?: number
  onChange: (v: number) => void
  label: string
}): React.JSX.Element {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button
        aria-label={`${label} : diminuer`}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <span className="stepper-value">
        {value} / {max}
      </span>
      <button
        aria-label={`${label} : augmenter`}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  )
}

/** Ligne de zone de la planque : icône, nom (qui revient à la ligne sans rien décaler), puis les contrôles */
export function StationRow({
  stationId,
  icon,
  name,
  children
}: {
  stationId: string
  icon: string | null
  name: string
  children: ReactNode
}): React.JSX.Element {
  return (
    <div className="card station-row">
      <StationIcon src={icon} size={28} stationId={stationId} />
      <span className="station-name">{name}</span>
      {children}
    </div>
  )
}
