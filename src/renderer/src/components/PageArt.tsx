/**
 * Illustration de fond d'une page (fan art, en faible opacité, derrière le contenu).
 * Les images se déposent dans assets/art/ : `<page>.webp|png|jpg|avif` (ex. quests.webp, hideout.png),
 * ou `default.*` pour toutes les pages sans image dédiée. Sans image, un emblème neutre prend la place.
 * L'opacité, le filtre et le masque dépendent du thème (variables --art-*).
 */
const IMAGES = import.meta.glob<string>('../assets/art/*.{png,jpg,jpeg,webp,avif}', {
  eager: true,
  query: '?url',
  import: 'default'
})

const byName = new Map<string, string>()
for (const [path, url] of Object.entries(IMAGES)) {
  const name = path
    .split('/')
    .pop()!
    .replace(/\.[^.]+$/, '')
  byName.set(name, url)
}

/** Emblème de repli : hexagone et réticule, teinté par la couleur d'accent du thème */
function Emblem(): React.JSX.Element {
  return (
    <svg viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <polygon points="100,10 178,55 178,145 100,190 22,145 22,55" />
      <polygon points="100,40 152,70 152,130 100,160 48,130 48,70" opacity=".6" />
      <circle cx="100" cy="100" r="22" />
      <path d="M100 20v48M100 132v48M30 100h48M122 100h48" />
    </svg>
  )
}

export default function PageArt({ page }: { page: string }): React.JSX.Element {
  const src = byName.get(page) ?? byName.get('default')
  return (
    <div className="page-art" aria-hidden>
      {src ? <img src={src} alt="" draggable={false} /> : <Emblem />}
    </div>
  )
}
