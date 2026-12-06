import { opt, step, steps } from '../build.ts'
import type { StoryChapter } from '../model.ts'

export const theLabyrinth: StoryChapter = {
  id: 'laby',
  name: 'Le labyrinthe',
  nameEn: 'The Labyrinth',
  order: 8,
  summary:
    'Sous la station thermale de Littoral, Knossos LLC, un sous-traitant de TerraGroup, cache un abri souterrain : « le Labyrinthe ». Une escouade BEAR y a disparu, et Jaeger veut savoir ce qui lui est arrivé.',
  start:
    "Trouver le transit vers Le labyrinthe sur Littoral : sous-sol de l'aile ouest de la station thermale (clé des installations Knossos LLC).",
  maps: ['shoreline', 'the-labyrinth'],
  wiki: 'https://escapefromtarkov.fandom.com/wiki/The_Labyrinth_(story_chapter)',
  rewards: ['+160 000 XP', 'Succès « Theseus »'],
  blocks: [
    steps('laby.access', "L'accès aux installations", [
      step(
        'laby.ask-traders',
        'Demander aux marchands des infos sur les installations souterraines',
        {
          npc: 'Jaeger'
        }
      ),
      opt(
        'laby.ask-therapist',
        'Demander à la Toubib comment accéder aux installations souterraines',
        {
          npc: 'La Toubib'
        }
      ),
      step('laby.wait-jaeger', "Attendre que Jaeger rassemble les cartes d'accès", {
        npc: 'Jaeger',
        wait: '12 à 24 h, puis lui reparler du Labyrinthe',
        rewards: [
          "2 cartes d'accès Labrys par message",
          "Échange chez Jaeger pour en obtenir d'autres"
        ]
      }),
      opt(
        'laby.entrance',
        "Localiser l'entrée des installations souterraines sous la station thermale",
        {
          map: 'shoreline',
          place: 'shoreline:labyrinth',
          where: "Sous-sol de l'aile ouest de la station thermale.",
          items: ['Clé des installations Knossos LLC', "Carte d'accès Labrys"]
        }
      ),
      opt('laby.enter', 'Accéder aux installations', {
        map: 'shoreline',
        place: 'shoreline:labyrinth',
        tip: "Transit de Littoral vers Le labyrinthe. Pas d'assurance sur cette map, et chaque salle d'apparition a un piège à désamorcer pour en sortir : renseigne-toi avant d'y aller."
      })
    ]),
    steps('laby.bear', "Ce qui est arrivé à l'escouade BEAR", [
      opt('laby.bear-traces', "Localiser les traces de l'escouade BEAR dans le labyrinthe", {
        map: 'the-labyrinth',
        where:
          "Ordres de Leshy dans une caisse de nourriture, par terre devant la salle d'apparition n° 2."
      }),
      opt(
        'laby.regroup',
        "Enquêter sur le lieu de regroupement de l'escouade BEAR près de l'objet n° 1156",
        {
          map: 'the-labyrinth',
          where: "Zone de l'arme prototype."
        }
      ),
      opt('laby.squad-leader', "Localiser le chef d'escouade", {
        place: 'labyrinth:torture',
        map: 'the-labyrinth',
        where: 'Dans la salle de torture.'
      }),
      opt('laby.squad-info', "Obtenir davantage d'informations sur l'escouade", {
        place: 'labyrinth:torture',
        map: 'the-labyrinth',
        where: 'Journal de Leshy, à côté de son corps dans la salle de torture.'
      }),
      opt('laby.staff-bodies', 'Examiner les corps des 5 membres du personnel du labo', {
        map: 'the-labyrinth',
        where:
          "5 notes de l'assistant à côté des scientifiques morts (groupes n° 3, n° 8, n° 3 et 10, n° 12, sujets TG-Vi-24). La n° 4 demande la clé de la salle d'observation. Ce sont aussi des preuves mineures pour M. Kerman."
      }),
      opt('laby.locked-office', 'Accéder au bureau verrouillé', {
        place: 'labyrinth:observation',
        map: 'the-labyrinth',
        where: "C'est la salle d'observation.",
        items: ["Clé de la salle d'observation"]
      }),
      step('laby.office-tape', 'Écouter la cassette audio du bureau', {
        place: 'labyrinth:observation',
        map: 'the-labyrinth',
        where:
          "Cassette du scientifique décédé, par terre sous sa main droite, dans la salle d'observation."
      }),
      step('laby.give-tape', 'Remettre la cassette à Jaeger', {
        npc: 'Jaeger',
        items: ['Cassette audio du scientifique décédé (trouvée en raid)'],
        rewards: [
          '500 000 ₽',
          'Fusil de précision AXMC .338 LM avec 2 chargeurs 10 coups',
          '2 boîtes de .338 Lapua Magnum FMJ (20 cartouches)'
        ]
      })
    ]),
    steps('laby.report', 'Le rapport de recherche', [
      opt(
        'laby.get-report',
        'Localiser et obtenir le rapport de recherche sur les installations du Labyrinthe',
        {
          map: 'shoreline',
          place: 'shoreline:pier',
          where:
            "Au tuyau d'évacuation à côté de la jetée de Littoral : sur la rive juste avant la jetée, à droite du pont, au pied du pilier."
        }
      ),
      step('laby.read-report', 'Lire le rapport de recherche sur les installations du Labyrinthe', {
        tip: "C'est une preuve majeure pour M. Kerman (Le ticket)."
      })
    ])
  ]
}
