import { opt, step, steps } from '../build.ts'
import type { StoryChapter } from '../model.ts'

export const tour: StoryChapter = {
  id: 'tour',
  name: 'Excursion',
  nameEn: 'Tour',
  order: 1,
  summary:
    "Après l'assaut raté du bureau TerraGroup, tu te retrouves seul. Les marchands t'ouvrent les accès à Tarkov, map après map, et tu découvres le Terminal du port : la seule sortie.",
  start: 'Ajouté automatiquement au début de la partie.',
  maps: [
    'ground-zero',
    'streets-of-tarkov',
    'interchange',
    'customs',
    'factory',
    'woods',
    'shoreline',
    'reserve',
    'lighthouse',
    'the-lab'
  ],
  wiki: 'https://escapefromtarkov.fandom.com/wiki/Tour',
  rewards: ['Débloque le Labo dans le choix des maps', 'Succès « Pathfinder »'],
  blocks: [
    steps('tour.gz', 'Point zéro', [
      step('tour.escape-gz', 'Sortir de Point zéro', {
        map: 'ground-zero',
        place: 'ground-zero:skyside',
        where: "Extract « Rue Klimov », derrière le centre d'affaires Skyside (raid tutoriel).",
        tip: "Les conseils affichés pendant le tutoriel n'ont pas besoin d'être suivis."
      })
    ]),
    steps('tour.streets', 'La Toubib : accès aux Rues de Tarkov', [
      step('tour.talk-therapist', 'Parler à la Toubib', { npc: 'La Toubib' }),
      step('tour.pay-therapist', 'Remettre 250 000 ₽ à la Toubib', {
        npc: 'La Toubib',
        items: ['250 000 roubles'],
        rewards: ['Débloque les Rues de Tarkov']
      })
    ]),
    steps('tour.interchange', 'Ragman : Échangeur', [
      step('tour.talk-ragman', 'Parler à Ragman', { npc: 'Ragman' }),
      step('tour.survive-interchange', "Survivre et sortir d'Échangeur, ou y aller 3 fois", {
        map: 'interchange',
        tip: 'Statut « Survécu » ou « Traversée » accepté.'
      }),
      step('tour.report-ragman', 'Raconter à Ragman ce que tu as vu pendant la reconnaissance', {
        npc: 'Ragman',
        rewards: ['Débloque Skier', 'Débloque Douanes']
      })
    ]),
    steps('tour.customs', 'Skier : Douanes', [
      step('tour.talk-skier', 'Parler à Skier', { npc: 'Skier' }),
      step('tour.survive-customs', 'Survivre et sortir de Douanes, ou y aller 3 fois', {
        map: 'customs'
      }),
      step('tour.give-building', 'Remettre 5 matériaux de construction trouvés en raid à Skier', {
        npc: 'Skier',
        items: ['5 objets de la catégorie matériaux de construction ou outils (trouvés en raid)'],
        rewards: ['Débloque le Mécano', 'Débloque Usine'],
        tip: 'Pas de remise partielle : les 5 en une fois.'
      })
    ]),
    steps('tour.factory', 'Le Mécano : Usine', [
      step('tour.talk-mechanic', 'Parler au Mécano', { npc: 'Le Mécano' }),
      step('tour.survive-factory', "Survivre et sortir d'Usine, ou y aller 3 fois", {
        map: 'factory'
      }),
      step('tour.give-weapons', 'Remettre 2 armes trouvées en raid au Mécano', {
        npc: 'Le Mécano',
        items: ['2 armes (trouvées en raid)'],
        rewards: ['Débloque Prapor', 'Débloque Bois']
      })
    ]),
    steps('tour.woods', 'Skier : Bois', [
      step('tour.talk-skier-2', 'Reparler à Skier', { npc: 'Skier' }),
      step('tour.kill-woods', 'Éliminer 3 cibles sur Bois', {
        map: 'woods',
        tip: "Les éliminations n'ont pas besoin d'être faites dans le même raid que la sortie."
      }),
      step('tour.survive-woods', 'Survivre et sortir de Bois, ou y aller 3 fois', {
        map: 'woods',
        rewards: ['Débloque Peacekeeper', 'Débloque Littoral']
      })
    ]),
    steps('tour.terminal', 'Le Terminal du port', [
      step('tour.find-terminal', "Trouver l'entrée du Terminal du port", {
        map: 'shoreline',
        place: 'shoreline:terminal'
      }),
      step('tour.contact-soldiers', 'Trouver un moyen de contacter les soldats du Terminal', {
        map: 'shoreline',
        place: 'shoreline:terminal'
      }),
      step('tour.use-intercom', "Utiliser l'interphone pour contacter la garnison du port", {
        map: 'shoreline',
        place: 'shoreline:terminal',
        where: 'Interphone sur la tour de guet devant le Terminal, coin sud-est de Littoral.',
        tip: "Ne t'approche pas du mur du Terminal : les gardes tirent à vue et ne ratent pas. Insister à l'interphone après avoir été renvoyé te fait aussi tuer."
      }),
      step('tour.learn-escape', 'Apprendre comment quitter Tarkov')
    ]),
    steps('tour.reserve', 'Prapor : Base militaire', [
      step('tour.survive-shoreline', 'Survivre et sortir de Littoral, ou y aller 3 fois', {
        map: 'shoreline'
      }),
      step('tour.give-dogtags', "Remettre 5 plaques d'identité PMC à Prapor", {
        npc: 'Prapor',
        items: ["5 plaques d'identité PMC (pas besoin de les avoir tués toi-même)"],
        rewards: ['Débloque Base militaire']
      })
    ]),
    steps('tour.lighthouse', 'Le Mécano : Phare', [
      step('tour.pay-mechanic', 'Remettre 8 000 $ au Mécano', {
        npc: 'Le Mécano',
        items: ['8 000 dollars (achetables chez Peacekeeper)'],
        rewards: ['Débloque Phare']
      })
    ]),
    steps('tour.lab', 'Le complexe secret de TerraGroup : le Labo', [
      opt('tour.lab-card', "Obtenir un badge d'accès au Labo", {
        items: ["Badge d'accès des laboratoires TerraGroup (un seul passage)"]
      }),
      opt('tour.lab-entry-factory', "Trouver l'entrée du complexe sur Usine", {
        map: 'factory',
        place: 'factory:lab-transit',
        where:
          "Dans le tunnel d'égout relié à la zone inondée du sous-sol. Transit disponible 1 min après le début du raid."
      }),
      opt('tour.lab-entry-streets', "Trouver l'entrée du complexe sur les Rues de Tarkov", {
        map: 'streets-of-tarkov',
        place: 'streets:lab-transit',
        where:
          "Entrée souterraine devant l'immeuble Klimova 16A (fresque du cosmonaute). Transit disponible 1 min après le début du raid."
      }),
      step('tour.enter-lab', 'Entrer dans le complexe secret de TerraGroup', { map: 'the-lab' }),
      step('tour.lab-offices', 'Fouiller les bureaux de la direction du Labo', {
        place: 'lab:manager-office',
        map: 'the-lab',
        where: 'Bureau du directeur des laboratoires (O21), 2e niveau.'
      }),
      step('tour.lab-servers', 'Fouiller la salle des serveurs du Labo', {
        map: 'the-lab',
        where: 'À côté du hangar, 1er niveau.'
      }),
      step('tour.lab-drainage', "Trouver la sortie par le réseau d'évacuation", {
        map: 'the-lab',
        where:
          "Au sous-sol, à l'extract « Conduit d'égout ». Pas besoin de l'activer ni de survivre."
      })
    ])
  ]
}
