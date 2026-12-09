import { staticNotice } from '../../../shared/datasources'
import { useLatestBuild } from '../changelogSeen'

/**
 * Avertit quand une page s'appuie sur des données écrites à la main que le jeu a pu dépasser
 * (nouveau build, ou trop longtemps sans vérification). Rien d'affiché tant que tout est à jour.
 */
export default function StaticDataNotice({ ids }: { ids: string[] }): React.JSX.Element | null {
  const latestBuild = useLatestBuild()
  const today = new Date().toISOString().slice(0, 10)
  const messages = ids
    .map((id) => staticNotice(id, { today, latestBuild }))
    .filter((m): m is string => m !== null)
  if (messages.length === 0) return null
  return (
    <div className="warn" role="status">
      {messages.map((m) => (
        <div key={m}>{m}</div>
      ))}
    </div>
  )
}
