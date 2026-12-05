import { choice, step, steps } from '../build.ts'
import type { StoryChapter } from '../model.ts'

export const blueFire: StoryChapter = {
  id: 'bf',
  name: 'Flammes bleues',
  nameEn: 'Blue Fire',
  order: 5,
  summary:
    "Une impulsion électromagnétique a frappé Tarkov. Le Mécano veut comprendre : un fragment d'appareil mène à l'objet n° 1156 et à la Poste russe.",
  start:
    "Ramasser et lire le tract de l'EMERCOM ou la note de l'objet n° 1156 : conteneur vert de la base Scav / camp EMERCOM (Bois), ou tente près de l'extract « Sentier vers la rivière » ou tente de l'autoroute (Échangeur).",
  maps: ['streets-of-tarkov', 'the-lab', 'ground-zero', 'lighthouse'],
  wiki: 'https://escapefromtarkov.fandom.com/wiki/Blue_Fire',
  rewards: ['+112 000 XP', 'Succès « Inferno »'],
  blocks: [
    steps('bf.fragment-hunt', "Le fragment d'appareil", [
      step('bf.talk-mechanic', "Parler au Mécano de l'impulsion électromagnétique", {
        npc: 'Le Mécano'
      }),
      step('bf.get-fragment', "Trouver le fragment d'appareil inconnu", {
        map: 'streets-of-tarkov',
        place: 'streets:mysterious-room',
        where:
          "Au choix : section fermée au 2e étage de la concession LexOs (clé de la section fermée, attention aux claymores) ou pièce marquée de l'immeuble Chekannaya 13 (clé de la pièce mystérieuse, dans le pot de fleurs)."
      }),
      step('bf.give-fragment-device', "Remettre le fragment d'appareil au Mécano", {
        npc: 'Le Mécano'
      }),
      step(
        'bf.plant-hack',
        'Déposer le dispositif de piratage dans la salle des serveurs du Labo',
        {
          map: 'the-lab',
          where: 'Salle des serveurs du 1er étage, à côté des chaises de bureau.',
          tip: "Le Mécano l'envoie par message. Déjà fait pendant Boreas ? L'étape se valide seule."
        }
      ),
      step('bf.talk-mechanic-2', 'Parler au Mécano', { npc: 'Le Mécano' })
    ]),
    choice('bf.fragment', "Que faire du fragment de l'objet n° 1156 ?", [
      {
        id: 'give',
        label: 'Le remettre au Mécano',
        consequences: ['Tu touches 1 500 000 ₽.'],
        rewards: ['1 500 000 ₽'],
        blocks: [
          steps('bf.give', undefined, [
            step('bf.give-1156', "Remettre le fragment de l'objet n° 1156 au Mécano", {
              npc: 'Le Mécano'
            })
          ])
        ]
      },
      {
        id: 'keep',
        label: 'Le garder',
        consequences: ['Tu refuses de vendre une technologie de TerraGroup.'],
        rewards: ['Succès « Better Served »'],
        blocks: [
          steps('bf.keep', undefined, [
            step('bf.keep-1156', "Garder le fragment de l'objet n° 1156", { npc: 'Le Mécano' })
          ])
        ]
      }
    ]),
    steps('bf.1156', "L'objet n° 1156", [
      step('bf.lead', "Trouver une piste sur l'objet n° 1156", {
        where:
          "Note mentionnant l'objet n° 1156, au choix : Point zéro 21+ (bureau n° 4, 2e étage du siège TerraGroup, clé du bureau scientifique), Phare (chalet bleu nord, bibliothèque du 1er étage près de l'escalier central) ou Labo (bureau O22, 2e étage).",
        map: 'ground-zero',
        place: 'ground-zero:science-office'
      }),
      step('bf.post-office', 'Fouiller le bureau de la Poste russe', {
        map: 'streets-of-tarkov',
        place: 'streets:post-office',
        where:
          "3 cassettes à écouter : bureau à l'écran derrière le comptoir, sur la machine à café près de la réserve, bureau du fond par le couloir derrière le comptoir.",
        items: ['Enregistreur audio']
      }),
      step('bf.post-car', 'Trouver la voiture de la Poste russe', {
        map: 'streets-of-tarkov',
        place: 'streets:rus-post-car',
        where: 'Devant le bureau de poste.'
      }),
      step('bf.blueprint', "Obtenir le plan de l'objet n° 1156", {
        map: 'streets-of-tarkov',
        place: 'streets:rus-post-car',
        where:
          "Spécifications de l'objet n° 1156 dans le coffre. Une clé de la voiture apparaît à chaque raid par terre près de la roue arrière droite.",
        tip: "C'est une preuve majeure pour M. Kerman (Le ticket)."
      })
    ])
  ]
}
