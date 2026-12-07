import { test } from 'node:test'
import assert from 'node:assert/strict'
import { frItemContext, isMapList, itemsFr, mapsFr, toFrench, type FrContext } from './questfr.ts'
import { FR_DICTIONARY } from './fr/dictionary.ts'

const ITEMS: Record<string, string> = {
  'Simple wallet': 'Portefeuille simple',
  'Graphics card': 'Carte graphique',
  'Gas analyzer': 'Analyseur de gaz'
}
const ctx: FrContext = { item: (en) => ITEMS[en] ?? null }
const fr = (s: string): string => toFrench(s, ctx)

test('toFrench : objets à trouver, remettre, obtenir (noms d’objets traduits)', () => {
  assert.equal(fr('Find the item in raid: Simple wallet'), 'Trouver en raid : Portefeuille simple')
  assert.equal(fr('Find the item raid: Graphics card'), 'Trouver en raid : Carte graphique')
  assert.equal(fr('Find the item in raid Medical bloodset'), 'Trouver en raid : Medical bloodset')
  assert.equal(
    fr('Hand over the found in raid item: Gas analyzer'),
    'Remettre l’objet trouvé en raid : Analyseur de gaz'.replace('’', "'")
  )
  assert.equal(fr('Hand over the item: Unknown thing'), "Remettre l'objet : Unknown thing")
  assert.equal(fr('Obtain the item: Simple wallet'), "Obtenir l'objet : Portefeuille simple")
  assert.equal(fr('Hand over the item'), "Remettre l'objet")
  assert.equal(fr('Hand over the items'), 'Remettre les objets')
  assert.equal(
    fr('Hand over any found in raid items from the Eyewear category'),
    'Remettre des objets trouvés en raid de la catégorie lunettes'
  )
  assert.equal(
    fr('Find the items from the Medkits category in raid'),
    'Trouver en raid des objets de la catégorie trousses de soins'
  )
})

test('toFrench : maps, transits, extraction, neutralisation', () => {
  assert.equal(
    fr('Use the transit from Streets of Tarkov to Interchange'),
    'Emprunter le transit de Rues de Tarkov vers Échangeur'
  )
  assert.equal(
    fr('Survive and extract from Factory or Customs with the "Survived" exit status'),
    "Survivre et s'extraire (Usine ou Douanes) avec le statut « Survécu »"
  )
  assert.equal(
    fr('Survive and extract from Lighthouse through Road to Military Base V-Ex'),
    "Survivre et s'extraire (Phare) par Road to Military Base V-Ex"
  )
  assert.equal(
    fr('Visit the Railway Exfil exit on Interchange'),
    "Se rendre à l'extraction Railway Exfil sur Échangeur"
  )
  assert.equal(
    fr('Locate and neutralize Knight (in one raid)'),
    'Trouver et neutraliser Knight (en un seul raid)'
  )
  assert.equal(
    fr('Eliminate any target in The Lab'),
    "Éliminer n'importe quelle cible dans le labo"
  )
  assert.equal(
    fr('Eliminate Scavs on Interchange, Ground Zero, or Woods'),
    'Éliminer des Scavs sur Échangeur, Point zéro ou Bois'
  )
  assert.equal(fr('Transit to Shoreline'), 'Transit vers Littoral')
  assert.equal(fr('Infected Lab'), 'Labo infecté')
})

test('toFrench : un texte déjà français ou un nom propre ne bouge pas', () => {
  for (const s of ['Remettre l’objet', 'Débuts', 'Reshala', 'Terminal', '1BD1PortAmbush1', ''])
    assert.equal(fr(s), s)
})

test('mapsFr et itemsFr : listes et noms inconnus', () => {
  assert.equal(
    mapsFr('on Woods, Ground Zero, or Streets or Tarkov'),
    'on Bois, Point zéro, or Rues de Tarkov'
  )
  assert.equal(itemsFr('Simple wallet', ctx), 'Portefeuille simple')
  assert.equal(
    itemsFr('Simple wallet or Gas analyzer', ctx),
    'Portefeuille simple ou Analyseur de gaz'
  )
  assert.equal(
    itemsFr('Simple wallet, Graphics card, or Mystery', ctx),
    'Portefeuille simple, Carte graphique ou Mystery'
  )
  assert.equal(itemsFr('Mystery', ctx), 'Mystery')
})

test('dictionnaire : clés et valeurs propres', () => {
  for (const [en, frText] of Object.entries(FR_DICTIONARY)) {
    assert.equal(en, en.trim(), `clé avec espaces : ${en}`)
    assert.ok(frText.trim().length > 0, `traduction vide : ${en}`)
    assert.equal(toFrench(en, ctx), frText, 'le dictionnaire passe avant les motifs')
  }
})

test('toFrench : autres phrases types', () => {
  assert.equal(fr('Find the item: Gas analyzer'), "Trouver l'objet : Analyseur de gaz")
  assert.equal(
    fr('Hand over any items from the Food category'),
    'Remettre des objets de la catégorie nourriture'
  )
  assert.equal(fr('Hand over the found item'), "Remettre l'objet trouvé")
  assert.equal(fr('Complete the task Hold the Lead'), 'Terminer la quête Garder la tête')
  assert.equal(fr('Complete the task Inconnue'), 'Terminer la quête Inconnue')
  assert.equal(fr('Eliminate any target on Woods'), "Éliminer n'importe quelle cible sur Bois")
  assert.equal(fr('Eliminate any target in Factory'), "Éliminer n'importe quelle cible sur Usine")
  assert.equal(
    fr('Eliminate PMC operatives on Interchange'),
    'Éliminer des opérateurs PMC sur Échangeur'
  )
  assert.equal(fr('Transit to Infected Factory'), 'Transit vers Usine infectée')
})

test('toFrench : un motif qui ne couvrirait qu’une partie de la phrase renonce', () => {
  // Phrases inventées (absentes du dictionnaire) : rester en anglais plutôt que mélanger
  for (const s of [
    'Locate and neutralize any Rogue with a pistol',
    'Locate and neutralize the masked men',
    'Find the item in raid: any Mystery helmet',
    'Eliminate any target in the old warehouse on Customs',
    'Eliminate PMC operatives on the bridge',
    'Survive and extract from the bunker',
    'Use the transit from the dock to Woods',
    'Visit the Gate exit on the roof'
  ])
    assert.equal(fr(s), s, s)
  assert.equal(fr('Locate and neutralize Big Pipe'), 'Trouver et neutraliser Big Pipe')
})

test('isMapList : seulement des noms de maps', () => {
  assert.ok(isMapList('Woods'))
  assert.ok(isMapList('Woods, Ground Zero, or Customs'))
  assert.ok(isMapList('The Lab or Lighthouse'))
  assert.ok(!isMapList('basement tunnel network on Factory'))
  assert.ok(!isMapList(''))
})

test('frItemContext : noms ambigus écartés, noms identiques ignorés', () => {
  const c = frItemContext([
    ['Simple wallet', 'Portefeuille simple'],
    ['Girl poster', 'Poster d’une fille №1'],
    ['Girl poster', 'Poster d’une fille №2'],
    ['Same', 'Same'],
    ['Twice', 'Deux fois'],
    ['Twice', 'Deux fois'],
    ['Missing', undefined]
  ])
  assert.equal(c.item('Simple wallet'), 'Portefeuille simple')
  assert.equal(c.item('Girl poster'), null, 'ambigu : on ne choisit pas au hasard')
  assert.equal(c.item('Same'), null)
  assert.equal(c.item('Twice'), 'Deux fois', 'même traduction répétée : gardée')
  assert.equal(c.item('Missing'), null)
})
