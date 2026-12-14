import type { GameColorName } from './colors'

export type Tab =
  | 'hideout'
  | 'market'
  | 'maps'
  | 'scan'
  | 'quests'
  | 'planner'
  | 'skills'
  | 'story'
  | 'keep'
  | 'loot'
  | 'price'
  | 'journal'
  | 'changelog'
  | 'help'

/** Les écrans, regroupés : tous restent à un clic. Le guide doit en parler (voir help.test.ts). */
export const NAV: { title: string; color: GameColorName; items: [Tab, string][] }[] = [
  {
    title: 'Progression',
    color: 'orange',
    items: [
      ['quests', 'Quêtes'],
      ['planner', 'Parcours'],
      ['story', 'Histoire'],
      ['skills', 'Compétences'],
      ['hideout', 'Planque']
    ]
  },
  {
    title: 'Terrain',
    color: 'green',
    items: [
      ['maps', 'Maps'],
      ['keep', 'À garder'],
      ['loot', 'Loot'],
      ['journal', 'Journal de jeu'],
      ['changelog', 'Nouveautés'],
      ['help', 'Aide']
    ]
  },
  {
    title: 'Économie',
    color: 'blue',
    items: [
      ['market', 'Marché'],
      ['price', 'Prix'],
      ['scan', 'Scan inventaire']
    ]
  }
]
