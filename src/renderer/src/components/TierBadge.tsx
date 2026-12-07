import { TIER_COLORS, TIER_LEGEND, type ItemTier } from '../../../shared/itemtier'

/** Repère de classe d'un objet : « Cl. 4 » (protection) ou « P4 » (pénétration) */
export function TierBadge({ tier }: { tier?: ItemTier | null }): React.JSX.Element | null {
  if (!tier) return null
  return (
    <span
      className={`tier-badge ${tier.kind} l${tier.level}`}
      style={{ ['--tier' as string]: TIER_COLORS[tier.level] }}
      title={tier.title}
    >
      {tier.label}
    </span>
  )
}

/** Légende des repères, repliable */
export function TierLegend(): React.JSX.Element {
  return (
    <details className="tier-legend">
      <summary>Légende des classes</summary>
      {TIER_LEGEND.map((l) => (
        <p key={l} className="muted">
          {l}
        </p>
      ))}
    </details>
  )
}
