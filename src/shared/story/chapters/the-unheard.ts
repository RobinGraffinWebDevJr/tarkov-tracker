import { opt, step, steps } from '../build.ts'
import type { StoryChapter } from '../model.ts'

export const theUnheard: StoryChapter = {
  id: 'unheard',
  name: "L'Unheard",
  nameEn: 'The Unheard',
  order: 4,
  summary:
    "Une mystérieuse organisation, l'Unheard, prépare un « protocole » autour du catalyseur Glace bleue. Tu remontes sa piste de TerraGroup jusqu'à l'appartement secret d'A.P.",
  start:
    'Ramasser et lire la note sur la Purification : salle de surveillance du poste de sécurité TerraGroup, ou bureau TerraGroup (armoire près de la salle de réunion), sur les Rues de Tarkov.',
  maps: ['streets-of-tarkov', 'ground-zero', 'the-lab', 'factory', 'shoreline'],
  wiki: 'https://escapefromtarkov.fandom.com/wiki/The_Unheard',
  rewards: ['+128 000 XP', 'Succès « Traînée de miettes de pain »'],
  blocks: [
    steps('unheard.start', "Sur la piste de l'Unheard", [
      step('unheard.learn', "En apprendre plus sur l'Unheard", {
        map: 'streets-of-tarkov',
        where: 'Note sur la Purification (voir « Comment le débloquer »).'
      }),
      step('unheard.tg-activities', 'En apprendre plus sur les activités de TerraGroup', {
        map: 'the-lab',
        where:
          "Document sur les changements dans les relations entre entreprises : labo près du dôme, 1er étage, à côté de l'écran."
      }),
      step('unheard.fuel', 'En apprendre plus sur le « carburant » de la note', {
        map: 'the-lab',
        where:
          'Fax de transport de cargaison : bureau O23 (2e étage), sur le meuble bas près du coffre.'
      }),
      step(
        'unheard.catalyst-shipment',
        "Trouver plus d'informations sur la livraison spéciale de catalyseur",
        {
          map: 'factory',
          where: 'Registre de transport annoté : sur un baril jaune à côté du trou dans le sol.'
        }
      )
    ]),
    steps('unheard.rzhevsky', 'La voiture de Rzhevsky', [
      step('unheard.car', 'Trouver la voiture de service de Rzhevsky', {
        map: 'streets-of-tarkov',
        place: 'streets:lexos',
        where: 'Près de la concession LexOs.'
      }),
      step('unheard.hdd', 'Prendre le disque dur de la voiture de Rzhevsky', {
        map: 'streets-of-tarkov',
        place: 'streets:lexos',
        where: 'Sur la console centrale.'
      }),
      step('unheard.hdd-data', 'Récupérer les données du disque dur', {
        tip: "Fabriquer l'impression du disque dur au Centre de renseignement niv. 1 (électricité nécessaire)."
      }),
      step('unheard.transcript', 'Lire la transcription de la conversation de Rzhevsky')
    ]),
    steps('unheard.blue-ice', 'Le catalyseur Glace bleue', [
      step(
        'unheard.catalyst-docs',
        'Trouver les documents sur la recherche du catalyseur Glace bleue',
        {
          map: 'factory',
          place: 'factory:storage',
          where:
            "Salle de stockage TerraGroup, dans les tunnels près de l'extract Scav « Caméra porte Bunker » : rapport de test (étagère près de la porte ou sur le coffre) et document brûlé (sur la table ou étagère métallique).",
          items: ['Badge de la salle de stockage TerraGroup']
        }
      ),
      step('unheard.plans', "Trouver le plus d'informations possible sur les plans de l'Unheard"),
      step('unheard.learn-2', "En apprendre plus sur l'Unheard")
    ]),
    steps('unheard.ap', 'A.P.', [
      step('unheard.ap-lab', "Chercher toute mention d'A.P. au Labo", {
        map: 'the-lab',
        where:
          "Un des 2 tableaux blancs (bureau O23 ou bureau administratif R22), puis les 2 cassettes de l'amphithéâtre (R16) : sur les marches et à côté d'un portable."
      }),
      step('unheard.ap-activities', "En apprendre plus sur les activités d'A.P."),
      step('unheard.ap-role', "En apprendre plus sur le rôle d'A.P."),
      step('unheard.ap-room', "Trouver la chambre d'A.P. à la station thermale", {
        map: 'shoreline',
        place: 'shoreline:resort-east',
        where: 'Aile est, chambre 305.'
      }),
      opt('unheard.guard-note', 'Savoir quelle chambre était attribuée à A.P.', {
        map: 'shoreline',
        place: 'shoreline:resort',
        where:
          "Note du poste de garde : 1er étage de l'aile ouest, bureau près de la salle de sécurité (entrée sud)."
      }),
      step('unheard.ap-belongings', "Récupérer les affaires personnelles d'A.P.", {
        map: 'shoreline',
        place: 'shoreline:resort-east',
        where:
          "Clé d'appartement TerraGroup sur la table de nuit de droite (fragment de document facultatif sur celle de gauche)."
      }),
      step('unheard.ap-drive', "Récupérer la clé USB d'A.P.", {
        map: 'shoreline',
        place: 'shoreline:resort-east',
        where: 'Clé USB Sliderkey marquée A.P., branchée sur le portable de la table.'
      }),
      step('unheard.ap-storage', "Obtenir le support de données d'A.P."),
      step('unheard.decrypt', "Déchiffrer la clé USB de la chambre d'A.P.", {
        tip: 'Fabrication au Centre de renseignement niv. 1 (électricité nécessaire).'
      }),
      step('unheard.ask-mechanic', "Demander de l'aide au Mécano", { npc: 'Le Mécano' }),
      step('unheard.pay-mechanic', "Remettre 5 000 000 ₽ et la clé USB d'A.P. au Mécano", {
        npc: 'Le Mécano',
        items: ['5 000 000 roubles', 'Clé USB Sliderkey déchiffrée marquée A.P.']
      }),
      step('unheard.wait-elektronik', "Attendre des nouvelles d'Elektronik", {
        wait: "6 à 12 h puis voir le Mécano ; 1 h 30 si tu as déjà parlé à M. Kerman (c'est lui qui appelle)"
      }),
      step('unheard.green-card', "Intégrer les fichiers d'A.P. à un badge TerraGroup", {
        tip: 'Fabriquer le badge reprogrammé vert au Centre de renseignement niv. 1. Le bleu et le rouge sont de fausses pistes.'
      })
    ]),
    steps('unheard.apartment', "L'appartement d'A.P.", [
      step('unheard.ap-apartment', "Entrer dans l'appartement d'entreprise d'A.P.", {
        map: 'streets-of-tarkov',
        place: 'streets:ap-apartment',
        where: "Appartement 1, 2e étage du complexe Cardinal (clé d'appartement TerraGroup)."
      }),
      step('unheard.investigate', "Fouiller l'appartement d'A.P.", {
        map: 'streets-of-tarkov',
        place: 'streets:ap-apartment'
      }),
      step('unheard.hidden-room', "Ouvrir la pièce cachée de l'appartement", {
        map: 'streets-of-tarkov',
        place: 'streets:ap-hidden',
        where: 'Au bout du couloir, avec le badge reprogrammé vert.'
      }),
      step('unheard.order', "Étudier la documentation TerraGroup du bureau d'A.P.", {
        map: 'streets-of-tarkov',
        place: 'streets:ap-hidden',
        where: 'Ordre du siège de TerraGroup Worldwide, par terre près des colis.'
      }),
      step('unheard.report-copy', 'Étudier le rôle du catalyseur Glace bleue dans le protocole', {
        map: 'streets-of-tarkov',
        place: 'streets:ap-hidden',
        where: 'Copie du rapport pour TG Worldwide, bord gauche du bureau.'
      }),
      step('unheard.protocol', "En apprendre plus sur le protocole de l'Unheard", {
        map: 'streets-of-tarkov',
        place: 'streets:ap-hidden',
        where: 'Document mentionnant un protocole, sur la pile de documents.'
      }),
      step('unheard.warden', "Comprendre le lien entre l'Unheard et Tarkov", {
        map: 'streets-of-tarkov',
        place: 'streets:ap-hidden',
        where: 'Document mentionnant le Gardien, bord droit du bureau.',
        tip: "C'est une preuve majeure pour M. Kerman (Le ticket)."
      })
    ])
  ]
}
