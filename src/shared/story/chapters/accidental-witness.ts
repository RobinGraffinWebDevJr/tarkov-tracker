import { opt, step, steps } from '../build.ts'
import type { StoryChapter } from '../model.ts'

export const accidentalWitness: StoryChapter = {
  id: 'aw',
  name: 'Témoin accidentel',
  nameEn: 'Accidental Witness',
  order: 7,
  summary:
    'Près des dortoirs, une berline couverte de menaces : Kozlov avait des dettes. Sa piste mène à Skier, Reshala, une journaliste nommée Anastasia et une cassette compromettante.',
  start: 'Trouver la voiture blanche taguée dans la cour des dortoirs, sur Douanes.',
  maps: ['customs', 'streets-of-tarkov', 'shoreline'],
  wiki: 'https://escapefromtarkov.fandom.com/wiki/Accidental_Witness',
  rewards: ['+64 000 XP', 'Succès « Payer sa dette »'],
  blocks: [
    steps('aw.kozlov', 'Kozlov', [
      step('aw.where-lived', 'Découvrir où vivait Kozlov', {
        map: 'customs',
        place: 'customs:dorm-110',
        where: 'Chambre 110, rez-de-chaussée des dortoirs à 2 étages.'
      }),
      step('aw.door-note', 'Lire le mot sur la porte de Kozlov', {
        map: 'customs',
        place: 'customs:dorm-110',
        where: 'Sous le numéro de la chambre.'
      }),
      step('aw.involved', 'Découvrir dans quoi Kozlov était impliqué', {
        map: 'customs',
        place: 'customs:dorm-110',
        where:
          'Lettre sur la table de nuit de la chambre 110 (clé de la chambre 110 des dortoirs).',
        items: ['Clé de la chambre 110 des dortoirs']
      }),
      opt('aw.repair-note', "Note de l'atelier de réparation", {
        map: 'customs',
        place: 'customs:dorm-110',
        where: 'Au mur de la cuisine, à côté de la chambre 110.'
      })
    ]),
    steps('aw.accomplice', 'Le complice de Skier', [
      step('aw.ask-anastasia', 'Interroger les marchands sur Anastasia', { npc: 'Skier' }),
      step('aw.zmeisky', "Entrer dans l'appartement du complice de Skier", {
        map: 'streets-of-tarkov',
        place: 'streets:zmeisky-3',
        where: "Rez-de-chaussée de l'immeuble Zmeisky 3, entrée côté cour.",
        items: ["Clé d'appartement de Zmeisky 3"]
      }),
      step('aw.zmeisky-docs', "Lire les documents de l'appartement du complice", {
        map: 'streets-of-tarkov',
        place: 'streets:zmeisky-3',
        where:
          '4 documents à ramasser et lire (emplacements variables) : rapport du FSB, The Ninth Circle n° 14 et n° 19, résumé du Tarkov Herald.'
      }),
      step('aw.extract-streets', 'Survivre et sortir des Rues de Tarkov', {
        map: 'streets-of-tarkov'
      }),
      step('aw.report-skier', 'Faire ton rapport à Skier', { npc: 'Skier' }),
      step('aw.talk-ragman', 'Parler à Ragman', { npc: 'Ragman' })
    ]),
    steps('aw.anastasia', 'Anastasia', [
      step('aw.anastasia-apartment', "Trouver l'appartement d'Anastasia", {
        map: 'streets-of-tarkov',
        place: 'streets:chekannaya',
        where: "1er étage de l'immeuble Chekannaya 13."
      }),
      step('aw.mailbox', "Fouiller l'entrée de l'immeuble d'Anastasia", {
        map: 'streets-of-tarkov',
        place: 'streets:chekannaya',
        where:
          "Redescendre : lettre et journal Tarkov Herald (article d'A. Mikhailova) dans la boîte aux lettres."
      }),
      step('aw.pasha', "Retrouver le coursier Pasha et fouiller le lieu de l'embuscade", {
        map: 'customs',
        place: 'customs:dorms',
        where: 'À côté des dortoirs à 2 étages : enveloppe ouverte près du vélo.'
      }),
      step('aw.talk-skier', 'Parler à Skier', { npc: 'Skier' })
    ]),
    steps('aw.reshala', 'Reshala et la planque de Kozlov', [
      opt('aw.kill-reshala', 'Trouver et neutraliser Reshala', { map: 'customs' }),
      step('aw.reshala-stash', 'Fouiller le baraquement de Reshala', {
        map: 'customs',
        place: 'customs:reshala',
        where:
          '3 notes à ramasser et lire : note avec une adresse, note avec un avertissement, lettre du baraquement.',
        items: ['Clé du baraquement de Reshala']
      }),
      step('aw.kozlov-hideout', 'Trouver la planque de Kozlov', {
        map: 'shoreline',
        where: 'Maison n° 3, partie est du village ouest de Littoral.'
      }),
      step('aw.evidence', 'Récupérer les preuves de Kozlov', {
        map: 'shoreline',
        where:
          "Cassette audio avec les preuves compromettantes dans le parterre de fleurs près de l'entrée (coupure de journal avec la photo d'Anastasia facultative, par terre dans la maison).",
        tip: "C'est une preuve majeure pour M. Kerman (Le ticket)."
      })
    ])
  ]
}
