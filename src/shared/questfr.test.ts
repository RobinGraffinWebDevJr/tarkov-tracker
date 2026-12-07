import { test } from 'node:test'
import assert from 'node:assert/strict'
import { itemsFr, mapsFr, toFrench, type FrContext } from './questfr.ts'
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
