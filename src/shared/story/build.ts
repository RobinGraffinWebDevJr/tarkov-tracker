import type { PlaceId } from './places.ts'
import type { StoryBlock, StoryCond, StoryOption, StoryStep } from './model.ts'

/** Raccourcis d'écriture des chapitres */

type StepOpts = Omit<Partial<StoryStep>, 'id' | 'text' | 'place'> & { place?: PlaceId }

export const step = (id: string, text: string, o: StepOpts = {}): StoryStep => ({ id, text, ...o })

/** Étape facultative */
export const opt = (id: string, text: string, o: StepOpts = {}): StoryStep => ({
  id,
  text,
  optional: true,
  ...o
})

export const steps = (id: string, title: string | undefined, list: StoryStep[]): StoryBlock => ({
  kind: 'steps',
  id,
  title,
  steps: list
})

export const when = (
  id: string,
  title: string,
  cond: StoryCond,
  blocks: StoryBlock[]
): StoryBlock => ({
  kind: 'when',
  id,
  title,
  when: cond,
  blocks
})

export const choice = (
  id: string,
  question: string,
  options: StoryOption[],
  o: { irreversible?: boolean; outcome?: boolean; note?: string } = {}
): StoryBlock => ({
  kind: 'choice',
  id,
  question,
  irreversible: o.irreversible ?? true,
  outcome: o.outcome,
  note: o.note,
  options
})

export const is = (choiceId: string, option: string): StoryCond => ({
  choice: choiceId,
  is: option
})
