import type { StoryChapter } from './model.ts'

/**
 * Les 10 chapitres de l'histoire : squelette propre à l'appli (identifiant, nom officiel français de
 * tarkov.dev, nom anglais, ordre, maps, lien vers le wiki, lieux mesurés dans places.ts). Aucun texte
 * du wiki n'est recopié : le détail des chapitres se lit sur le wiki, via le lien.
 */
export const CHAPTERS: StoryChapter[] = [
  {
    id: 'tour',
    name: 'Excursion',
    nameEn: 'Tour',
    order: 1,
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
    places: [
      'ground-zero:skyside',
      'shoreline:terminal',
      'factory:lab-transit',
      'streets:lab-transit',
      'lab:manager-office'
    ]
  },
  {
    id: 'fs',
    name: 'Tombé du ciel',
    nameEn: 'Falling Skies',
    order: 2,
    maps: ['woods', 'shoreline'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Falling_Skies',
    places: [
      'woods:plane-recorder',
      'shoreline:gwagon',
      'shoreline:island',
      'shoreline:chairman',
      'woods:plane-case'
    ]
  },
  {
    id: 'batya',
    name: 'Batya',
    nameEn: 'Batya',
    order: 3,
    maps: ['customs', 'woods', 'shoreline', 'reserve', 'lighthouse', 'interchange'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Batya',
    places: [
      'woods:convoy',
      'woods:ryabina',
      'interchange:idea',
      'interchange:gnezdo',
      'woods:zb-016',
      'lighthouse:lightkeeper',
      'shoreline:island',
      'customs:dorm-314'
    ]
  },
  {
    id: 'unheard',
    name: "L'Unheard",
    nameEn: 'The Unheard',
    order: 4,
    maps: ['streets-of-tarkov', 'ground-zero', 'the-lab', 'factory', 'shoreline'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/The_Unheard',
    places: [
      'streets:lexos',
      'factory:storage',
      'shoreline:resort-east',
      'shoreline:resort',
      'streets:ap-apartment',
      'streets:ap-hidden'
    ]
  },
  {
    id: 'bf',
    name: 'Flammes bleues',
    nameEn: 'Blue Fire',
    order: 5,
    maps: ['streets-of-tarkov', 'the-lab', 'ground-zero', 'lighthouse'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Blue_Fire',
    places: [
      'streets:mysterious-room',
      'ground-zero:science-office',
      'streets:post-office',
      'streets:rus-post-car'
    ]
  },
  {
    id: 'taah',
    name: 'They Are Already Here',
    nameEn: 'They Are Already Here',
    order: 6,
    maps: [
      'lighthouse',
      'streets-of-tarkov',
      'customs',
      'woods',
      'shoreline',
      'reserve',
      'interchange'
    ],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/They_Are_Already_Here',
    places: [
      'streets:cult-victim',
      'customs:dorm-314',
      'woods:cultist-village',
      'shoreline:radio-tower',
      'interchange:kord'
    ]
  },
  {
    id: 'aw',
    name: 'Témoin accidentel',
    nameEn: 'Accidental Witness',
    order: 7,
    maps: ['customs', 'streets-of-tarkov', 'shoreline'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Accidental_Witness',
    places: [
      'customs:dorm-110',
      'streets:zmeisky-3',
      'streets:chekannaya',
      'customs:dorms',
      'customs:reshala'
    ]
  },
  {
    id: 'laby',
    name: 'Le labyrinthe',
    nameEn: 'The Labyrinth',
    order: 8,
    maps: ['shoreline', 'the-labyrinth'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/The_Labyrinth_(story_chapter)',
    places: ['shoreline:labyrinth', 'labyrinth:torture', 'labyrinth:observation', 'shoreline:pier']
  },
  {
    id: 'ticket',
    name: 'Le ticket',
    nameEn: 'The Ticket',
    order: 9,
    maps: [
      'lighthouse',
      'interchange',
      'the-lab',
      'streets-of-tarkov',
      'shoreline',
      'terminal',
      'woods',
      'reserve',
      'customs',
      'factory',
      'ground-zero',
      'icebreaker',
      'the-labyrinth'
    ],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/The_Ticket',
    places: [
      'lighthouse:lightkeeper',
      'streets:elektronik',
      'shoreline:terminal',
      'streets:rus-post-car',
      'shoreline:pier',
      'streets:ap-hidden',
      'factory:storage',
      'streets:cardinal',
      'streets:zmeisky-3',
      'customs:dorm-110',
      'customs:reshala',
      'streets:chekannaya',
      'interchange:idea',
      'icebreaker:c3-door',
      'icebreaker:c1-door',
      'lighthouse:train-yard',
      'icebreaker:crew-quarters',
      'shoreline:chairman',
      'labyrinth:observation',
      'labyrinth:torture',
      'streets:cult-victim',
      'woods:friendship-bridge',
      'reserve:scav-lands',
      'ground-zero:science-office',
      'customs:director',
      'woods:usec-camp',
      'customs:dorm-314',
      'streets:abandoned-factory',
      'streets:mysterious-room',
      'reserve:rb-vo',
      'reserve:rb-pkpm',
      'reserve:rb-bk',
      'lighthouse:island-stash',
      'reserve:rb-pkpts',
      'terminal:bd-door',
      'terminal:pier-door'
    ]
  },
  {
    id: 'boreas',
    name: 'Boreas',
    nameEn: 'Boreas',
    order: 10,
    maps: [
      'woods',
      'lighthouse',
      'reserve',
      'customs',
      'shoreline',
      'interchange',
      'icebreaker',
      'the-lab'
    ],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Boreas',
    places: [
      'lighthouse:train-yard',
      'reserve:woods-transit',
      'shoreline:icebreaker',
      'icebreaker:engine-door',
      'icebreaker:crew-quarters',
      'icebreaker:c1-door',
      'icebreaker:c1-room'
    ]
  }
].sort((a, b) => a.order - b.order)
