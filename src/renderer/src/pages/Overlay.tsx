import { useEffect, useState } from 'react'
import PriceCard from '../components/PriceCard'
import type { PriceCheckResult } from '../../../shared/types'

/** Fenêtre transparente affichée par-dessus le jeu après la touche prix */
export default function Overlay(): React.JSX.Element | null {
  const [r, setR] = useState<PriceCheckResult | null>(null)
  useEffect(() => window.api.onPrice(setR), [])
  if (!r) return null
  return (
    <div className="overlay">
      <PriceCard r={r} />
    </div>
  )
}
