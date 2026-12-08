import { accidentalWitness } from './chapters/accidental-witness.ts'
import { batya } from './chapters/batya.ts'
import { blueFire } from './chapters/blue-fire.ts'
import { boreas } from './chapters/boreas.ts'
import { fallingSkies } from './chapters/falling-skies.ts'
import { theLabyrinth } from './chapters/the-labyrinth.ts'
import { theTicket } from './chapters/the-ticket.ts'
import { theUnheard } from './chapters/the-unheard.ts'
import { theyAreAlreadyHere } from './chapters/they-are-already-here.ts'
import { tour } from './chapters/tour.ts'
import type { StoryChapter } from './model.ts'

export * from './model.ts'
export { PLACES, PRECISION_LABEL, placeOf } from './places.ts'
export type { PlaceId, PlacePrecision, StoryPlace } from './places.ts'
export { ENDINGS } from './chapters/the-ticket.ts'

/** Les 10 chapitres, dans l'ordre de l'histoire */
export const CHAPTERS: StoryChapter[] = [
  tour,
  fallingSkies,
  batya,
  theUnheard,
  blueFire,
  theyAreAlreadyHere,
  accidentalWitness,
  theLabyrinth,
  theTicket,
  boreas
].sort((a, b) => a.order - b.order)

export const STORY_SOURCE =
  'Source : Escape from Tarkov Wiki (Fandom), licence CC BY-NC-SA. Noms français officiels : tarkov.dev.'
