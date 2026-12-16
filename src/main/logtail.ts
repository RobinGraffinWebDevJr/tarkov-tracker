import { StringDecoder } from 'string_decoder'

/** Position de lecture d'un fichier de log suivi (pure, sans E/S : testable). */
export interface TailState {
  pos: number
  rest: string
  decoder: StringDecoder
}

export const newTail = (pos: number): TailState => ({
  pos,
  rest: '',
  decoder: new StringDecoder('utf8')
})

/**
 * Fichier plus court que la position lue : il a été recréé ou tronqué. On repart du début et on
 * oublie le reste de ligne et l'octet coupé en attente, sinon ils se colleraient au nouveau contenu.
 */
export function rewindIfTruncated(f: TailState, size: number): boolean {
  if (size >= f.pos) return false
  f.pos = 0
  f.rest = ''
  f.decoder = new StringDecoder('utf8')
  return true
}
