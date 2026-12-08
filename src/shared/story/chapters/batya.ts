import { opt, step, steps } from '../build.ts'
import type { StoryChapter } from '../model.ts'

const RADIO =
  'Station radio du Centre de renseignement : fréquence 35.70, code en trois groupes : 27, 893 et 2000'

export const batya: StoryChapter = {
  id: 'batya',
  name: 'Batya',
  nameEn: 'Batya',
  order: 3,
  summary:
    "Sur la piste de l'escouade spéciale BEAR « Bogatyr » : ses avant-postes, son embuscade, ses traîtres, et le lien entre les cultistes et le Général.",
  start:
    "Visiter l'un de ces lieux : matelas sous l'inscription « жопа » au 2e étage de la base Scav (Douanes), radôme de la Reine blanche (Base militaire), bunker au nord de la station thermale (Littoral), matelas sur le gros rocher du camp USEC (Bois).",
  maps: ['customs', 'woods', 'shoreline', 'reserve', 'lighthouse', 'interchange'],
  wiki: 'https://escapefromtarkov.fandom.com/wiki/Batya',
  rewards: [
    '+144 000 XP',
    'Enregistreur audio de Voevoda',
    "Succès « Tout n'est (pas) que coïncidences »"
  ],
  blocks: [
    steps('batya.traces', 'Les traces des Bogatyrs', [
      step('batya.patch', "Trouver les traces de l'escouade spéciale BEAR", {
        where:
          "Ramasser et lire l'écusson des Bogatyrs, au choix : Douanes (canapé de la cabane sur la colline au sud-ouest de la nouvelle station-service), Bois (au sol près du BRDM du convoi), Base militaire (colis sur le toit du Roi blanc) ou Phare (sac de couchage du camp BEAR).",
        place: 'woods:convoy',
        map: 'woods',
        tip: "Garde l'écusson : il sera à remettre à Lightkeeper."
      }),
      step('batya.ask-jaeger', "Interroger les marchands sur l'escouade Bogatyr", {
        npc: 'Jaeger'
      }),
      step('batya.ryabina', "Trouver l'avant-poste Ryabina", {
        map: 'woods',
        place: 'woods:ryabina',
        where: 'Au nord de la scierie.'
      }),
      step('batya.ryabina-info', "En apprendre plus sur l'escouade Bogatyr", {
        map: 'woods',
        place: 'woods:ryabina',
        where:
          "Rapport d'évacuation d'otages sur une palette du camp ; amulette de Strelets sur une caisse verte au nid de sniper à côté.",
        tip: "Mets l'amulette de Strelets dans l'inventaire de quête : elle servira plus tard."
      })
    ]),
    steps('batya.carousel', "L'avant-poste Carrousel (Échangeur)", [
      step('batya.carousel-find', "Trouver l'avant-poste Carrousel", {
        map: 'interchange',
        place: 'interchange:idea',
        where: 'Dans le centre commercial ULTRA, face aux caisses du magasin IDEA.'
      }),
      step('batya.carousel-notes', "Trouver les notes personnelles de l'escouade", {
        map: 'interchange',
        place: 'interchange:idea',
        where: 'Note de Strelets près des bouteilles, à côté du fauteuil du 2e étage.'
      }),
      step('batya.strelets', 'En apprendre plus sur Strelets', {
        map: 'interchange',
        place: 'interchange:idea',
        where: 'Dossier personnel de Strelets sur un fauteuil du 2e étage.'
      }),
      step('batya.taran', 'En apprendre plus sur Taran', {
        map: 'interchange',
        place: 'interchange:idea',
        where: 'Dossier personnel de Taran entre les lits.'
      }),
      step('batya.taran-postcard', "Récupérer un objet personnel d'un Bogatyr", {
        map: 'interchange',
        place: 'interchange:idea',
        where: 'Carte postale de Taran par terre à côté des lits.',
        tip: "À garder dans l'inventaire de quête."
      }),
      step('batya.voevoda', 'En apprendre plus sur Voevoda', {
        map: 'interchange',
        place: 'interchange:idea',
        where: 'Dossier personnel de Voevoda sur un bureau du 2e étage.'
      }),
      step('batya.voevoda-tape', 'Trouver les affaires personnelles de Voevoda', {
        map: 'interchange',
        place: 'interchange:idea',
        where: 'Cassette « pensées de Voevoda » sur la table de la radio.'
      }),
      step('batya.voevoda-recorder', "Récupérer l'enregistreur du chef d'escouade", {
        map: 'interchange',
        place: 'interchange:idea',
        where: 'Enregistreur audio de Voevoda sur la table de la radio.',
        tip: "À garder dans l'inventaire de quête."
      })
    ]),
    steps('batya.gnezdo', "L'avant-poste Gnezdo (Échangeur)", [
      step('batya.gnezdo-find', "Trouver l'avant-poste Gnezdo", {
        map: 'interchange',
        place: 'interchange:gnezdo',
        where: "À l'est du centre commercial ULTRA."
      }),
      step('batya.gnezdo-search', "Fouiller l'avant-poste Gnezdo", {
        map: 'interchange',
        place: 'interchange:gnezdo',
        where:
          "Cassette avec rapport (table de la radio, tente), dossier de Moreman (lit de la tente), carte du signal triangulé (sac de couchage sous le rocher), rapport d'opérations (près de la guitare), 1er morceau du code (palette au tissu vert), note BEAR (chaise bleue près du baril)."
      }),
      step('batya.what-happened', "Comprendre ce qui est arrivé à l'escouade"),
      step('batya.where-ambush', "Trouver où l'escouade est tombée dans une embuscade"),
      step('batya.activities', "En apprendre plus sur les activités de l'escouade"),
      step('batya.members', "En apprendre plus sur les membres de l'escouade")
    ]),
    steps('batya.ambush', "L'embuscade", [
      step('batya.grave', "Trouver le lieu de l'embuscade", {
        map: 'woods',
        place: 'woods:zb-016',
        where: "Tombe de Moreman, près de l'extract ZB-016 à l'est de Bois."
      }),
      step('batya.grave-search', 'Examiner le corps de Moreman', {
        map: 'woods',
        place: 'woods:zb-016',
        where:
          '2e morceau du code dans une botte ; téléphone de Moreman au sol près de la croix ; plaque de Moreman sur le sac de couchage.',
        tip: "Garde la plaque de Moreman dans l'inventaire de quête."
      }),
      step('batya.phone', 'Récupérer les informations du téléphone de Moreman', {
        tip: "Fabriquer les cassettes n° 1 et n° 2 de Moreman à l'Établi niv. 1 (électricité nécessaire), puis les écouter."
      }),
      step('batya.ic3', 'Construire le Centre de renseignement niveau 3'),
      step('batya.contact', "Contacter l'escouade Bogatyr", { npc: RADIO })
    ]),
    steps('batya.lightkeeper', 'Lightkeeper et Voevoda', [
      step('batya.lk-access', 'Avoir accès à Lightkeeper', {
        map: 'lighthouse',
        place: 'lighthouse:lightkeeper',
        items: ['Émetteur radio DSP numérique sécurisé, encodé'],
        tip: 'Sans émetteur encodé, Zryachiy tire et les claymores du pont explosent.'
      }),
      step('batya.lk-standing', 'Rester en bons termes avec Lightkeeper'),
      step('batya.lk-items', "Remettre à Lightkeeper tous les objets de l'escouade", {
        npc: 'Lightkeeper',
        map: 'lighthouse',
        place: 'lighthouse:lightkeeper',
        items: [
          'Écusson des Bogatyrs',
          'Plaque de Moreman',
          'Amulette de Strelets',
          'Carte postale de Taran',
          'Enregistreur audio de Voevoda'
        ]
      }),
      step('batya.wait-voevoda', 'Attendre que Voevoda prenne contact', {
        wait: '6 à 12 h',
        npc: RADIO
      }),
      step('batya.lmg', 'Atteindre le niveau 5 en Mitrailleuses légères'),
      step('batya.ar', "Atteindre le niveau 10 en Fusils d'assaut"),
      step('batya.stress', 'Atteindre le niveau 10 en Résistance au stress'),
      step('batya.strength', 'Atteindre le niveau 15 en Force'),
      step('batya.kills', 'Éliminer 15 cibles sans mourir'),
      step('batya.pmc', 'Éliminer 4 PMC sans mourir'),
      step('batya.contact-voevoda', 'Contacter Voevoda', { npc: RADIO })
    ]),
    steps('batya.traitors', 'Les traîtres et le Général', [
      step('batya.traitors-traces', 'Trouver les traces des traîtres', {
        map: 'lighthouse',
        where: 'Note mentionnant Prapor, sur la table de la radio du camp BEAR de Phare.'
      }),
      opt('batya.reserve-bunker', 'Examiner le bunker de commandement de Base militaire', {
        map: 'reserve'
      }),
      opt('batya.interchange-camp', "Examiner le camp BEAR à l'est d'ULTRA", {
        map: 'interchange'
      }),
      step('batya.interrogate', 'Interroger Prapor', { npc: 'Prapor' }),
      step('batya.cultists', 'Comprendre le lien entre les cultistes et le Général', {
        where:
          "Photo de Voevoda avec la marque des cultistes (Littoral, maison de l'île) + note mentionnant le Général : Bois (cercle marqué à l'ouest de la scierie, près du poste de contrôle) ou Douanes (chambre 314 marquée).",
        map: 'shoreline',
        place: 'shoreline:island'
      }),
      opt('batya.circle-customs', 'Examiner la pièce marquée des Douanes', {
        map: 'customs',
        place: 'customs:dorm-314'
      }),
      step('batya.talk-lk', 'Parler à Lightkeeper', {
        npc: 'Lightkeeper',
        map: 'lighthouse',
        place: 'lighthouse:lightkeeper'
      }),
      step('batya.lk-docs', "Attendre que Lightkeeper prépare les documents sur l'Unheard", {
        map: 'lighthouse',
        place: 'lighthouse:lightkeeper',
        wait: '6 h',
        where:
          "Dans un nouveau raid, ramasser le rapport de déploiement du réseau d'agents sur la caisse rouge de la zone de Lightkeeper.",
        tip: "C'est une preuve majeure pour M. Kerman (Le ticket)."
      })
    ])
  ]
}
