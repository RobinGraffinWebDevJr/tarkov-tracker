import { opt, step, steps } from '../build.ts'
import type { StoryChapter } from '../model.ts'

export const theyAreAlreadyHere: StoryChapter = {
  id: 'taah',
  name: 'They Are Already Here',
  nameEn: 'They Are Already Here',
  order: 6,
  summary:
    "Des hommes encapuchonnés laissent l'« Œil du monde » partout dans Tarkov. La piste d'une victime des cultistes mène à une station secrète de l'ONG Cobalt sous Échangeur.",
  start:
    "Ramasser et lire la note sur l'Œil du monde : pièce marquée des dortoirs 3 étages (Douanes), pièces marquées RB-BK, RB-VO ou RB-PKPM (Base militaire), cercle marqué du village délabré au nord de Bois, ou maison de l'île (Littoral).",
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
  rewards: [
    '+128 000 XP',
    "Succès « À travers les yeux d'un autre »",
    'Succès « When the Light Fades »'
  ],
  blocks: [
    steps('taah.victim', 'La victime des cultistes', [
      step('taah.learn-victim', 'En apprendre plus sur la victime'),
      step('taah.torture-house', "Trouver un lieu lié à l'Œil du monde", {
        map: 'lighthouse',
        where:
          'Maison de torture des cultistes sur Phare : cassette n° 2 de la victime sur la chaise.',
        tip: "La clé de l'appartement de la victime peut aussi se trouver dans cette maison (étagère renversée, chaise, table en bois ou table métallique)."
      }),
      step('taah.torture-tape', 'En apprendre plus sur la victime de la salle de torture'),
      opt('taah.victim-key', "Obtenir la clé de l'appartement de la victime", {
        map: 'lighthouse'
      }),
      step('taah.apartment', "Trouver l'appartement de la victime", {
        map: 'streets-of-tarkov',
        place: 'streets:cult-victim',
        where: '3e étage du vieil immeuble derrière le centre commercial Klimov, appartement 5.'
      }),
      step('taah.investigate', "Fouiller l'appartement de la victime", {
        map: 'streets-of-tarkov',
        place: 'streets:cult-victim',
        tip: 'La porte du bureau doit être enfoncée.'
      }),
      step('taah.tape-1', 'Récupérer la première cassette de la victime', {
        map: 'streets-of-tarkov',
        place: 'streets:cult-victim',
        where: 'Sur le bureau.'
      }),
      step('taah.book', 'Récupérer et lire le livre déposé par les cultistes chez Igor', {
        map: 'streets-of-tarkov',
        place: 'streets:cult-victim',
        where:
          "Livre de l'Arrivée sur l'étagère ; note sur les préparatifs de l'Arrivée sur le bureau."
      })
    ]),
    steps('taah.eye', "L'Œil du monde", [
      step('taah.ask-mechanic', "Interroger le Mécano sur l'Œil du monde", { npc: 'Le Mécano' }),
      step('taah.priest', 'Trouver et éliminer un prêtre cultiste', {
        tip: "Sur n'importe quelle map où les cultistes apparaissent."
      }),
      step('taah.priest-note', "Obtenir plus d'informations sur l'Œil du monde", {
        where:
          "Note du prêtre cultiste dans une pièce marquée : chambre 314 (Douanes), usine abandonnée (Rues), RB-BK, RB-PKPM ou RB-VO (Base militaire). N'apparaît qu'après l'élimination du prêtre.",
        map: 'customs',
        place: 'customs:dorm-314'
      }),
      step('taah.chalet', "Trouver le lieu marqué de l'Œil du monde sur Phare", {
        map: 'lighthouse',
        where: 'Petite chambre sud au 2e étage du chalet bleu nord.'
      }),
      step('taah.chalet-room', 'Fouiller la pièce des cultistes saccagée du chalet', {
        map: 'lighthouse',
        where: 'Note de la victime sur le balcon attenant.'
      }),
      opt('taah.victim-belongings', 'Trouver les affaires de la victime', { map: 'lighthouse' }),
      step('taah.arshavin-pass', 'Trouver la clé mentionnée dans la note de la victime', {
        map: 'lighthouse',
        where:
          "Badge d'Arshavin K. pour la station 14-4 KORD (abîmé), sur un quad devant le garage en face du chalet."
      }),
      step('taah.woods-house', "Trouver le lieu marqué de l'Œil du monde sur Bois", {
        map: 'woods',
        place: 'woods:cultist-village',
        where: 'Une maison du village délabré au nord de Bois.'
      }),
      step('taah.woods-clipping', "Fouiller la maison des cultistes marquée de l'Œil du monde", {
        map: 'woods',
        place: 'woods:cultist-village',
        where: 'Coupure de journal sur le tableau blanc près du bureau.'
      }),
      step('taah.shoreline-mark', "Trouver le lieu marqué de l'Œil du monde sur Littoral", {
        map: 'shoreline',
        place: 'shoreline:radio-tower',
        where:
          "Cabane en métal rouge au pied de la tour radio, près de l'extract « Route vers les douanes »."
      }),
      step('taah.sordi-area', 'Fouiller les abords de la tour de communication Sordi', {
        map: 'shoreline',
        place: 'shoreline:radio-tower',
        where: 'Note du programmeur dans la main droite du corps près de la tour.'
      }),
      step('taah.repair-sordi', 'Réparer la tour Sordi', {
        map: 'shoreline',
        place: 'shoreline:radio-tower',
        items: ['Trousse à outils (consommée)'],
        where: 'Dans la cabane.'
      })
    ]),
    steps('taah.kord', 'La station 14-4 KORD', [
      step('taah.ask-mechanic-2', 'Interroger le Mécano sur la station 14-4 KORD', {
        npc: 'Le Mécano'
      }),
      step('taah.restore-pass', "Restaurer le badge d'Arshavin", {
        tip: 'Fabrication au Centre de renseignement niv. 1 (électricité nécessaire).'
      }),
      step('taah.cobalt', "Entrer dans l'installation secrète de l'ONG Cobalt", {
        map: 'interchange',
        place: 'interchange:kord',
        where: 'Sous-sol de la centrale électrique, avec le badge restauré.'
      }),
      step('taah.power', 'Rétablir le courant de la station', {
        map: 'interchange',
        place: 'interchange:kord',
        where: "Passer le badge au panneau juste à côté de la porte d'entrée."
      }),
      step('taah.cooling', 'Allumer le refroidissement de la salle des serveurs', {
        map: 'interchange',
        place: 'interchange:kord',
        where: 'Derrière la porte grillagée : levier au fond.'
      }),
      step('taah.flash-drive', 'Installer une clé USB pour télécharger les données', {
        map: 'interchange',
        place: 'interchange:kord',
        where: 'Déposer la clé USB sécurisée à gauche du levier de refroidissement.',
        items: ['Clé USB sécurisée']
      }),
      step('taah.investigate-kord', 'Fouiller la station ARRS 14-4 KORD', {
        map: 'interchange',
        place: 'interchange:kord',
        where:
          "Cassette mystérieuse dans le coffre près de l'entrée (il s'ouvre avec le refroidissement)."
      }),
      step('taah.extract-1', "Survivre et sortir d'Échangeur", { map: 'interchange' }),
      step('taah.disconnect', 'Trouver comment couper la station des agents extérieurs', {
        map: 'interchange',
        place: 'interchange:kord',
        where: 'Notes du mécanicien de la station ARRS sur le grand bureau (nouveau raid).'
      }),
      step('taah.backup', 'Remettre la station ARRS sur ses réglages de secours', {
        map: 'interchange',
        place: 'interchange:kord',
        where:
          'Rallumer le courant puis appuyer sur le bouton sous la table de la salle des serveurs.',
        tip: "Un seul joueur par raid peut le faire. Indispensable avant l'étape suivante pour obtenir la preuve majeure."
      }),
      step('taah.collect-drive', 'Récupérer la clé USB de la station ARRS', {
        map: 'interchange',
        place: 'interchange:kord',
        where: 'Sur le serveur à côté du levier de refroidissement.'
      }),
      step('taah.extract-2', "Survivre et sortir d'Échangeur", { map: 'interchange' }),
      step('taah.give-drive', 'Remettre la clé USB avec les données au Mécano', {
        npc: 'Le Mécano'
      }),
      step('taah.specs', 'Lire les spécifications de la station ARRS', {
        tip: "Dans le manuel. C'est une preuve majeure pour M. Kerman (Le ticket)."
      })
    ])
  ]
}
