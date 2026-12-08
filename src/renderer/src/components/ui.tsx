import type { ReactNode } from 'react'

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
