import { choice, is, opt, step, steps, when } from '../build.ts'
import type { Ending, StoryChapter, StoryStep } from '../model.ts'

const KERMAN = 'M. Kerman (ordinateur du Centre de renseignement)'

/** Les 9 preuves majeures existantes : 8 suffisent */
const MAJOR: StoryStep[] = [
  opt('ticket.major.audio', 'Cassette audio compromettante (Témoin accidentel)', {
    map: 'shoreline',
    where: 'Planque de Kozlov : dans le parterre de fleurs devant la maison n° 3, village ouest.'
  }),
  opt('ticket.major.agents', "Rapport de déploiement du réseau d'agents (Batya)", {
    map: 'lighthouse',
    place: 'lighthouse:lightkeeper',
    where: 'Zone fermée de Lightkeeper : sur la caisse rouge à droite en entrant.'
  }),
  opt('ticket.major.1156', "Spécifications de l'objet n° 1156 (Flammes bleues)", {
    map: 'streets-of-tarkov',
    place: 'streets:rus-post-car',
    where:
      'Coffre de la voiture de la Poste russe, devant le bureau de poste. Clé de la voiture nécessaire.'
  }),
  opt('ticket.major.icebreaker', 'Données des archives du brise-glace (Boreas)', {
    where: 'Reçues par message après avoir aidé le Mécano à décoder les disques durs.'
  }),
  opt('ticket.major.labyrinth', 'Rapport de recherche du Labyrinthe (Le labyrinthe)', {
    map: 'shoreline',
    place: 'shoreline:pier',
    where:
      "Sur la rive juste avant la jetée, à droite du pont : au pied du pilier, à gauche du tuyau d'évacuation."
  }),
  opt('ticket.major.warden', "Document mentionnant le Gardien (L'Unheard)", {
    map: 'streets-of-tarkov',
    place: 'streets:ap-hidden',
    where:
      "Pièce cachée de l'appartement d'A.P. (clé d'appartement TerraGroup + badge reprogrammé vert), bord droit du bureau."
  }),
  opt('ticket.major.catalyst', "Rapport de test du catalyseur (L'Unheard)", {
    map: 'factory',
    place: 'factory:storage',
    where: 'Salle de stockage TerraGroup (badge), plusieurs emplacements possibles.'
  }),
  opt('ticket.major.arrs', 'Spécifications du système ARRS (They Are Already Here)', {
    where: 'Reçues par message à la fin du chapitre « They Are Already Here ».'
  }),
  opt('ticket.major.ms-a', 'Transcription de la conversation avec Mme A. (hors chapitre)', {
    map: 'streets-of-tarkov',
    place: 'streets:cardinal',
    where:
      "Coffre de la chambre d'un appartement Cardinal (clé d'appartement Cardinal). Il faut un badge noir des laboratoires sur soi, aucune utilisation n'est consommée."
  })
]

/** 36 preuves mineures, toutes facultatives (succès « Little Triumphs » si tout est remis) */
const MINOR: StoryStep[] = [
  opt('ticket.minor.fsb', 'Rapport du FSB', {
    map: 'streets-of-tarkov',
    place: 'streets:zmeisky-3',
    where: 'Zmeisky 3 : tiroir sous la télé ou rebord de fenêtre.'
  }),
  opt('ticket.minor.kozlov-letter', 'Lettre de la chambre de Kozlov', {
    map: 'customs',
    place: 'customs:dorm-110',
    where: 'Chambre 110 : sous une tasse sur la table de nuit.'
  }),
  opt('ticket.minor.reshala-letter', 'Lettre du baraquement de Reshala', {
    map: 'customs',
    place: 'customs:reshala',
    where: 'Dans un sac à gauche.'
  }),
  opt('ticket.minor.mailbox', 'Lettre de la boîte aux lettres', {
    map: 'streets-of-tarkov',
    place: 'streets:chekannaya',
    where: "Boîte aux lettres de l'entrée droite de l'immeuble Chekannaya 13."
  }),
  opt('ticket.minor.report-tape', 'Cassette audio avec rapport', {
    map: 'interchange',
    where: 'Avant-poste Gnezdo : dans la tente, près de la radio.'
  }),
  opt('ticket.minor.ops-report', "Rapport d'opérations de l'escouade Bogatyr", {
    map: 'interchange',
    where: 'Avant-poste Gnezdo : sous la guitare, sur une caisse de munitions.'
  }),
  opt('ticket.minor.hostage', "Rapport d'évacuation d'otages de Voevoda", {
    map: 'woods',
    where: 'Avant-poste Ryabina (au nord de la scierie) : sur des palettes.'
  }),
  opt('ticket.minor.moreman-file', 'Dossier personnel de Moreman', {
    map: 'interchange',
    where: 'Avant-poste Gnezdo : sur le lit dans le coin de la tente.'
  }),
  opt('ticket.minor.strelets-file', 'Dossier personnel de Strelets', {
    map: 'interchange',
    place: 'interchange:idea',
    where: 'Avant-poste Carrousel (ULTRA, face aux caisses IDEA) : fauteuil du 2e étage.'
  }),
  opt('ticket.minor.taran-file', 'Dossier personnel de Taran', {
    map: 'interchange',
    place: 'interchange:idea',
    where: "Avant-poste Carrousel : entre les lits militaires, près d'un sac."
  }),
  opt('ticket.minor.voevoda-file', 'Dossier personnel de Voevoda', {
    map: 'interchange',
    place: 'interchange:idea',
    where: 'Avant-poste Carrousel : table du 2e étage.'
  }),
  opt('ticket.minor.scientist-tape', 'Cassette du scientifique du Boreas', {
    place: 'icebreaker:c3-door',
    map: 'icebreaker',
    where: 'Laboratoire du niveau 1 (badge compartiment C-3), sur le bureau.'
  }),
  opt('ticket.minor.c1-log', "Registre d'accès du compartiment C-1", {
    place: 'icebreaker:c1-door',
    map: 'icebreaker',
    where: 'Niveau 7, au mur à côté de la porte du compartiment C-1.'
  }),
  opt('ticket.minor.paradigm', 'Directive de Paradigm Shipping', {
    map: 'lighthouse',
    place: 'lighthouse:train-yard',
    where: 'Entrepôt de la gare de fret au nord : sur la table à côté de la lampe.'
  }),
  opt('ticket.minor.sailor', 'Journal du marin', {
    place: 'icebreaker:crew-quarters',
    map: 'icebreaker',
    where: "Cabine 18, niveau 4 (badge des quartiers de l'équipage), sur le bureau."
  }),
  opt('ticket.minor.transcript', "Transcription de l'équipage", {
    map: 'shoreline',
    place: 'shoreline:chairman',
    where: 'Maison du président : sous le matelas du lit renversé (Tombé du ciel).'
  }),
  opt('ticket.minor.group12', "Notes de l'assistant sur le groupe n° 12", {
    place: 'labyrinth:observation',
    map: 'the-labyrinth',
    where: "Derrière la porte de la salle d'observation, sous le scientifique mort."
  }),
  opt('ticket.minor.group3-10', "Notes de l'assistant sur les groupes n° 3 et 10", {
    map: 'the-labyrinth',
    where: 'Sous le bras du scientifique mort n° 3.'
  }),
  opt('ticket.minor.group3', "Notes de l'assistant sur le groupe n° 3", {
    map: 'the-labyrinth',
    where: 'Dans la main du scientifique mort n° 1 (salle de la bombe).'
  }),
  opt('ticket.minor.group8', "Notes de l'assistant sur le groupe n° 8", {
    map: 'the-labyrinth',
    where: 'À côté du scientifique mort n° 2.'
  }),
  opt('ticket.minor.tg-vi-24', "Notes de l'assistant sur les sujets de test TG-Vi-24", {
    map: 'the-labyrinth',
    where: 'Sous la tête du scientifique mort n° 5.'
  }),
  opt('ticket.minor.leshy', 'Journal de Leshy', {
    place: 'labyrinth:torture',
    map: 'the-labyrinth',
    where: 'À côté du PMC mort près de la salle de torture.'
  }),
  opt('ticket.minor.ap-tape-1', "Cassette de la réunion d'A.P., partie 1", {
    map: 'the-lab',
    where: 'Amphithéâtre (R16) : par terre sur les marches.'
  }),
  opt('ticket.minor.ap-tape-2', "Cassette de la réunion d'A.P., partie 2", {
    map: 'the-lab',
    where: "Amphithéâtre (R16) : à côté d'un ordinateur au 2e rang."
  }),
  opt('ticket.minor.fax', 'Fax de transport de cargaison', {
    map: 'the-lab',
    where: 'Bureau O23 (2e étage) : entre une plante et une imprimante.'
  }),
  opt('ticket.minor.tg-copy', 'Copie du rapport pour TG Worldwide', {
    map: 'streets-of-tarkov',
    place: 'streets:ap-hidden',
    where: "Pièce cachée de l'appartement d'A.P."
  }),
  opt('ticket.minor.protocol', 'Document mentionnant un protocole', {
    map: 'streets-of-tarkov',
    place: 'streets:ap-hidden',
    where: "Pièce cachée de l'appartement d'A.P."
  }),
  opt(
    'ticket.minor.enterprise',
    'Document sur les changements dans les relations entre entreprises',
    {
      map: 'the-lab',
      where: 'Zone de confinement, dans un préfabriqué blanc (1er étage, près du dôme).'
    }
  ),
  opt('ticket.minor.hdd-printout', 'Impression du disque dur', {
    where:
      "Fabrication au Centre de renseignement niv. 1 avec le disque dur de la voiture de Rzhevsky (L'Unheard)."
  }),
  opt('ticket.minor.hq-order', 'Ordre du siège de TerraGroup Worldwide', {
    map: 'streets-of-tarkov',
    place: 'streets:ap-hidden',
    where: "Pièce cachée de l'appartement d'A.P."
  }),
  opt('ticket.minor.transport-log', 'Registre de transport annoté', {
    map: 'factory',
    where: 'Sur un baril jaune à côté du trou dans le sol.'
  }),
  opt('ticket.minor.arrival-book', "Livre de l'Arrivée", {
    map: 'streets-of-tarkov',
    place: 'streets:cult-victim',
    where: "Appartement de la victime des cultistes : sur l'étagère à livres."
  }),
  opt('ticket.minor.victim-tape-1', 'Cassette de la victime des cultistes n° 1', {
    map: 'streets-of-tarkov',
    place: 'streets:cult-victim',
    where: 'Appartement de la victime : sur le bureau.'
  }),
  opt('ticket.minor.victim-tape-2', 'Cassette de la victime des cultistes n° 2', {
    map: 'lighthouse',
    where: 'Maison de torture des cultistes : sur la chaise au milieu de la pièce.'
  }),
  opt('ticket.minor.arrival-note', "Note sur les préparatifs de l'Arrivée", {
    map: 'streets-of-tarkov',
    place: 'streets:cult-victim',
    where: 'Appartement de la victime : sur le bureau.'
  }),
  opt(
    'ticket.minor.norvinsk',
    'Dossier de renseignements sur les installations de la région de Norvinsk',
    {
      map: 'the-lab',
      where: 'Bureau de Kruglov (R22) : dans le coffre (badge noir des laboratoires).'
    }
  )
]

/** Les 4 dossiers de preuves du Labo demandés par Prapor (fin Survivant) */
const LAB_FOLDERS: StoryStep[] = [
  opt('ticket.folder.reports', 'Dossier de preuves des laboratoires TerraGroup (Rapports)', {
    map: 'the-lab',
    where:
      "Salle du badge rouge (R23) sur le bureau, ou étagère du bureau G21 face à l'extract Monte-charge, ou bureaux sombres O23."
  }),
  opt('ticket.folder.staff', 'Dossier de preuves TerraGroup (Personnel)', {
    map: 'the-lab',
    where:
      'Pièce vitrée R22 à côté du bureau de Kruglov, ou salle du bouton des portes du parking (Y21), ou table ronde de la zone expérimentale (O11).'
  }),
  opt('ticket.folder.dev', 'Dossier de preuves des laboratoires TerraGroup (Développements)', {
    map: 'the-lab',
    where:
      "Amphithéâtre (R16) au dernier rang, ou salle du badge de l'unité résidentielle, ou sous la table de conférence près du bureau O21."
  }),
  opt('ticket.folder.finances', 'Dossier de preuves TerraGroup (Finances)', {
    map: 'the-lab',
    where:
      "Bureau du milieu près de la salle R23, ou bureau du directeur (O21) près de l'imprimante, ou salle des serveurs (B22)."
  })
]

/** Fin par fin : objet d'accès au Terminal et récompenses */
export const ENDINGS: Record<
  Ending,
  { access: string; retry: string; rewards: string[]; text: string }
> = {
  savior: {
    access:
      'Badge RFID reprogrammé avec les codes de hachage de M. Kerman + conteneur sécurisé Alpha-1 avec les preuves',
    retry:
      'En cas de mort, refabriquer le badge (nouveau badge RFID vierge) ; un nouveau conteneur Alpha-1 arrive par message.',
    text: "Tu as fait confiance à Kerman : les secrets de TerraGroup sont révélés au monde. Tu quittes Tarkov pour l'humanité.",
    rewards: [
      'Plaque, brassard « For Humanity », succès « Sauveur », affiche, décor de planque, fond de menu « Peaceful Sky »',
      '+320 000 XP',
      '200 000 $ (40 000 en JcE)',
      'Étuis (plaques, chargeurs, médecine, argent, THICC armes et objets, 2 munitions)',
      '3 exemplaires de AS VAL MOD.4, PKP, M32A1, Mk-18 .338, Saiga-12K et TKPD, plus munitions et grenades'
    ]
  },
  debtor: {
    access: 'Badge RFID au nom inconnu (donné par Lightkeeper)',
    retry:
      'En cas de mort, en racheter un chez Lightkeeper contre 1 document TerraGroup « Blue Folders » (une fois par raid, emplacement spécial libre).',
    text: 'Tu tournes le dos à Kerman et passes un marché avec Lightkeeper. Tu sors de Tarkov, mais avec une dette.',
    rewards: [
      'Plaque, brassard « Lighthouse », succès « Débiteur », affiche, décor de planque, fond de menu « Storm Front »',
      '+224 000 XP',
      '120 000 € (30 000 en JcE)',
      'Étuis (plaques, chargeurs, argent, THICC armes, 2 munitions)',
      '3 exemplaires de AXMC, AA-12, RShG-2, MCX-SPEAR, TRG M10 et M60E6, plus munitions'
    ]
  },
  survivor: {
    access: "Lettre de Prapor pour le poste de contrôle du port (bouton d'appel de l'interphone)",
    retry:
      'En cas de mort, racheter une lettre chez Prapor : 5 000 000 ₽, 2 fois par renouvellement de stock.',
    text: 'Ni Kerman ni TerraGroup : tu payes Prapor et tu sors de Tarkov coûte que coûte.',
    rewards: [
      'Plaque, brassard « Survivor », succès « Survivant », affiche, décor de planque, fond de menu « Bleak Horizon »',
      '+192 000 XP'
    ]
  },
  fallen: {
    access: 'Badge RFID reprogrammé avec les codes de hachage de Prapor',
    retry: 'En cas de mort, refabriquer le badge (nouveau badge RFID vierge).',
    text: "Tu refuses d'aider Kerman et suis Prapor jusqu'au bout. Tu sors de Tarkov, mais tu sombres dans les ténèbres.",
    rewards: [
      'Plaque, brassard « To Fall in the Darkness », succès « Sombré », affiche, décor de planque, fond de menu « Dusk of Humanity »',
      '+272 000 XP',
      '10 000 000 ₽ (3 000 000 en JcE)',
      'Étui à argent'
    ]
  }
}

export const theTicket: StoryChapter = {
  id: 'ticket',
  name: 'Le ticket',
  nameEn: 'The Ticket',
  order: 9,
  summary:
    "Le chapitre final. La mallette de l'avion contient un « ticket » pour quitter Tarkov. M. Kerman, Prapor, Lightkeeper et Fence ont chacun leur plan : tes choix décident de la fin (Sauveur, Débiteur, Survivant ou Sombré).",
  start: 'Après Tombé du ciel, en construisant le Centre de renseignement niveau 1.',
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
    'ground-zero'
  ],
  wiki: 'https://escapefromtarkov.fandom.com/wiki/The_Ticket',
  blocks: [
    steps('ticket.open', 'Premier contact', [
      step('ticket.ic1', 'Construire le Centre de renseignement niveau 1'),
      step('ticket.talk-kerman-1', 'Parler à M. Kerman', { npc: KERMAN }),
      step('ticket.wait-kerman', 'Attendre que M. Kerman reprenne contact', {
        npc: 'M. Kerman',
        wait: '2 à 6 h'
      }),
      step('ticket.talk-prapor-1', 'Parler à Prapor', { npc: 'Prapor' }),
      step('ticket.talk-kerman-2', 'Reparler à M. Kerman', { npc: KERMAN })
    ]),
    when(
      'ticket.lk-case',
      'Si tu as remis la mallette à Prapor : la récupérer chez Lightkeeper',
      is('fs.case', 'give'),
      [
        steps('ticket.lk', undefined, [
          step('ticket.prapor-camp', 'Trouver le camp des hommes de Prapor sur Phare', {
            map: 'lighthouse',
            where: 'Le camp BEAR de Phare.'
          }),
          step(
            'ticket.prapor-clues',
            'Trouver des indices sur les intentions des hommes de Prapor',
            {
              map: 'lighthouse',
              where:
                'Note des hommes de Prapor : sur des caisses médicales ou dans une caisse de ravitaillement du camp.'
            }
          ),
          step('ticket.talk-kerman-lk', 'Parler à M. Kerman', { npc: KERMAN }),
          step('ticket.lk-access', 'Avoir accès à Lightkeeper', {
            map: 'lighthouse',
            place: 'lighthouse:lightkeeper',
            where: "Zone fermée au 3e étage du phare, sur la presqu'île.",
            items: ['Émetteur radio DSP numérique sécurisé, encodé'],
            tip: "Sans émetteur encodé, Zryachiy tire et les claymores du pont explosent. Il s'obtient avec la quête « Vers la lumière - Faire confiance mais vérifier »."
          }),
          step('ticket.lk-talk', 'Parler à Lightkeeper', {
            npc: 'Lightkeeper',
            map: 'lighthouse',
            place: 'lighthouse:lightkeeper'
          }),
          step('ticket.lk-standing', 'Rester en bons termes avec Lightkeeper', {
            npc: 'Lightkeeper',
            tip: "Jusqu'à ce qu'il te rende la mallette."
          }),
          step(
            'ticket.lk-folders',
            'Remettre 3 documents TerraGroup « Blue Folders » à Lightkeeper',
            {
              npc: 'Lightkeeper',
              items: [
                '3 documents TerraGroup « Blue Folders » (pas besoin de les avoir trouvés en raid)'
              ]
            }
          ),
          step('ticket.lk-flare', "Tirer une fusée jaune devant l'entrée principale d'ULTRA", {
            map: 'interchange',
            items: ['Fusée RSP-30 jaune, ou pistolet SP-81 avec cartouche jaune']
          }),
          step('ticket.lk-15-kills', 'Éliminer 15 cibles en un seul raid sur Échangeur', {
            map: 'interchange',
            tip: "Les transits sont permis mais les éliminations doivent être faites sur Échangeur. Sortir avant d'en avoir 15 oblige à refaire aussi la fusée."
          }),
          step('ticket.lk-get-case', 'Récupérer la mallette blindée auprès de Lightkeeper', {
            npc: 'Lightkeeper',
            tip: 'Il faut un emplacement spécial libre pour la recevoir.',
            rewards: ['Mallette blindée']
          })
        ])
      ]
    ),
    steps('ticket.case', 'Ouvrir la mallette', [
      step('ticket.ask-mechanic', "Demander de l'aide au Mécano", { npc: 'Le Mécano' }),
      step('ticket.jammer', 'Obtenir le brouilleur de signal expérimental', {
        map: 'the-lab',
        where:
          '3 emplacements : labo vitré à gauche dans la zone de confinement (bureaux du milieu), espace détente R21 (table ronde du « Cat », près de la salle du badge rouge), ou amphithéâtre R16 (salle de conférence sous la cuisine).',
        items: ["Badge d'accès au Labo (facultatif si tu y as déjà accès)"]
      }),
      step('ticket.unlock-case', 'Déverrouiller la mallette blindée', {
        tip: "Fabrication à l'Établi niveau 1 avec le brouilleur."
      }),
      step('ticket.get-ticket', 'Obtenir le « ticket »', {
        tip: 'Clic droit sur la mallette ouverte puis « Déballer » : badge RFID de Kruglov et notice dans le manuel.'
      }),
      step('ticket.read-manual', 'Lire les instructions de la mallette', {
        tip: 'Notice du badge RFID, dans le manuel (Handbook).'
      }),
      step('ticket.contact-kerman', 'Contacter M. Kerman', { npc: KERMAN })
    ]),
    choice(
      'ticket.kerman',
      "M. Kerman propose de t'aider à activer le badge. Accepter son offre ?",
      [
        {
          id: 'accept',
          label: "Accepter l'offre de Kerman",
          consequences: ['Ouvre les fins Sauveur, Débiteur et Sombré.', 'Ferme la fin Survivant.'],
          rewards: [
            'Débloque la fabrication du badge RFID activé de Kruglov (Centre de renseignement niv. 1)'
          ],
          blocks: [
            steps('ticket.accept', 'Activer le badge de Kruglov', [
              step('ticket.activate-card', 'Activer le badge RFID de la mallette'),
              opt('ticket.solar-early', "Construire l'Énergie solaire niveau 1"),
              opt('ticket.blank-rfid', 'Obtenir un badge RFID vierge'),
              step('ticket.master-pass', 'Obtenir le passe principal du Labo', {
                map: 'the-lab',
                where:
                  "Dans le coffre du bureau de Kruglov (R22). Il faut 2 passages de badge noir des laboratoires. Mets-le dans l'inventaire de quête pour ne pas le perdre.",
                items: [
                  'Badge noir des laboratoires TerraGroup (2 utilisations)',
                  "Badge d'accès au Labo"
                ]
              }),
              step('ticket.encryption-fail', 'Obtenir un appareil de chiffrement de badge RFID', {
                map: 'the-lab',
                tip: 'Objectif prévu pour échouer : survis 30 minutes au total sur le Labo (en un ou plusieurs raids). M. Kerman te dira alors de demander au Mécano.'
              }),
              step('ticket.talk-kerman-3', 'Parler à M. Kerman', { npc: KERMAN }),
              step('ticket.talk-mechanic-rfid', 'Parler au Mécano', { npc: 'Le Mécano' }),
              step('ticket.wait-mechanic', 'Attendre la réponse du Mécano', {
                npc: 'Le Mécano',
                wait: '6 à 12 h'
              }),
              step('ticket.bitcoins', 'Remettre 40 bitcoins physiques au Mécano', {
                npc: 'Le Mécano',
                items: ['40 bitcoins physiques (pas besoin de les avoir trouvés en raid)'],
                rewards: [
                  "Clé d'Elektronik",
                  "Échange pour la clé d'Elektronik chez le Mécano niv. 2"
                ]
              }),
              step('ticket.collect-device', "Récupérer l'appareil de chiffrement chez Elektronik", {
                map: 'streets-of-tarkov',
                place: 'streets:elektronik',
                where:
                  "Appartement d'Elektronik (immeuble Klimova 14A) : sous la table basse du salon.",
                tip: "L'objet n'apparaît qu'après l'étape des bitcoins."
              }),
              step(
                'ticket.craft-activated',
                "Activer le badge de Kruglov avec l'appareil de chiffrement",
                {
                  tip: 'Fabrication au Centre de renseignement niveau 1.'
                }
              ),
              step('ticket.swipe-1', "Passer le badge au lecteur de l'interphone du Terminal", {
                map: 'shoreline',
                place: 'shoreline:terminal',
                tip: 'Le badge est refusé : M. Kerman veut te parler.'
              })
            ]),
            choice(
              'ticket.dirt',
              'M. Kerman te demande de trouver des preuves compromettantes contre TerraGroup. Accepter ?',
              [
                {
                  id: 'agree',
                  label: 'Accepter de chercher des preuves',
                  consequences: ['Ouvre les fins Sauveur et Débiteur.', 'Ferme la fin Sombré.'],
                  blocks: [
                    steps('ticket.agree', undefined, [
                      step('ticket.ic3', 'Construire le Centre de renseignement niveau 3', {
                        tip: 'Nécessaire pour envoyer les preuves à M. Kerman.'
                      })
                    ]),
                    choice(
                      'ticket.majors',
                      'Après 2 preuves majeures remises, M. Kerman demande si tu continues.',
                      [
                        {
                          id: 'all',
                          label: 'Continuer : remettre les 8 preuves majeures',
                          ending: 'savior',
                          consequences: ['Mène à la fin Sauveur (si la réputation du BTR suit).'],
                          blocks: [
                            steps(
                              'ticket.majors-list',
                              'Preuves majeures : en remettre 8 sur 9',
                              MAJOR
                            ),
                            steps(
                              'ticket.minors-list',
                              'Preuves mineures : facultatives (succès « Little Triumphs »)',
                              MINOR
                            ),
                            steps('ticket.savior', 'Fence, le contact de Kerman', [
                              step(
                                'ticket.deliver-majors',
                                'Remettre les 8 preuves majeures à M. Kerman',
                                {
                                  npc: KERMAN
                                }
                              ),
                              opt(
                                'ticket.deliver-minors',
                                'Remettre les 36 preuves mineures à M. Kerman',
                                {
                                  npc: KERMAN,
                                  rewards: ['Succès « Little Triumphs »'],
                                  tip: 'À faire avant de confirmer : après, les preuves mineures ne sont plus acceptées.'
                                }
                              ),
                              step('ticket.negotiate', 'Négocier avec M. Kerman', { npc: KERMAN }),
                              step(
                                'ticket.confirm-evidence',
                                'Confirmer à M. Kerman que toutes les preuves sont remises',
                                {
                                  npc: KERMAN,
                                  rewards: [
                                    'Conteneur sécurisé Alpha-1 avec les preuves contre TerraGroup'
                                  ]
                                }
                              ),
                              step(
                                'ticket.wait-contact',
                                'Attendre que le contact de confiance de M. Kerman se manifeste',
                                {
                                  wait: "12 à 24 h (c'est Fence)"
                                }
                              ),
                              step('ticket.talk-fence', 'Parler à Fence', { npc: 'Fence' }),
                              step(
                                'ticket.fence-rep',
                                'Atteindre 4,0 de réputation chez Fence et la garder pendant les missions',
                                {
                                  npc: 'Fence'
                                }
                              ),
                              step(
                                'ticket.fence-woods',
                                "Sortir par le pont de l'Amitié (Co-op) sur Bois",
                                {
                                  map: 'woods',
                                  place: 'woods:friendship-bridge',
                                  tip: "Sans tuer de Scav ni les Goons. Attire un Scav jusqu'à l'extract (grenades fumigènes). En JcE : éliminer 5 PMC sur Échangeur en un raid sans tuer de Scav."
                                }
                              ),
                              step(
                                'ticket.fence-reserve',
                                'Sortir par les Territoires scavs (Co-op) sur Base militaire',
                                {
                                  map: 'reserve',
                                  place: 'reserve:scav-lands',
                                  tip: 'Mêmes règles. En JcE : éliminer 5 PMC sur Littoral en un raid sans tuer de Scav.'
                                }
                              ),
                              step(
                                'ticket.btr-rep',
                                'Atteindre 0,4 de réputation avec le conducteur du BTR',
                                {
                                  npc: 'Conducteur du BTR',
                                  tip: "Terminer la quête « Le prix de l'indépendance ». Terminer « Choisis bien tes amis » fait échouer cet objectif et ferme la fin Sauveur."
                                }
                              ),
                              step(
                                'ticket.tell-fence',
                                'Dire à Fence que la mission est terminée',
                                {
                                  npc: 'Fence',
                                  rewards: [
                                    'Clé USB avec les codes de hachage de M. Kerman (par message)'
                                  ]
                                }
                              ),
                              step('ticket.solar-savior', "Construire l'Énergie solaire niveau 1", {
                                rewards: [
                                  'Débloque la fabrication du badge reprogrammé avec les codes de M. Kerman (Centre de renseignement niv. 1)'
                                ]
                              })
                            ])
                          ]
                        },
                        {
                          id: 'stop2',
                          label: "S'arrêter à 2 preuves majeures",
                          ending: 'debtor',
                          consequences: [
                            'Mène à la fin Débiteur, avec Lightkeeper.',
                            'Ferme la fin Sauveur.'
                          ],
                          rewards: [
                            'Succès « Demi-tour »',
                            'Débloque « Vers la lumière - Faire connaissance » chez Lightkeeper'
                          ],
                          blocks: [
                            steps('ticket.debtor', 'Le marché de Lightkeeper', [
                              step(
                                'ticket.two-majors',
                                'Remettre 2 preuves majeures puis refuser de continuer',
                                {
                                  npc: KERMAN,
                                  tip: "Une preuve majeure s'obtient sans chapitre (coffre d'un appartement Cardinal), la 2e demande d'avancer au moins un chapitre."
                                }
                              ),
                              step(
                                'ticket.debtor-ask',
                                'Demander aux marchands comment quitter Tarkov',
                                {
                                  npc: 'Tous les marchands, Lightkeeper en dernier',
                                  rewards: [
                                    'Débloque la fabrication de la clé USB militaire avec les relevés topographiques'
                                  ]
                                }
                              ),
                              opt('ticket.topo-lighthouse', 'Relevés topographiques de Phare', {
                                map: 'lighthouse',
                                where:
                                  "Chalet noir (sous-sol, chaise verte près de la cheminée ; ou chambre du fond à gauche) ou chalet bleu (chambre du 3e étage près d'un vase ; ou chambre de gauche au matelas déplacé)."
                              }),
                              opt('ticket.topo-factory', "Relevés topographiques de l'usine", {
                                map: 'factory',
                                place: 'factory:storage',
                                where:
                                  'Salle de stockage TerraGroup (badge) : étagères derrière la porte ou table aux bouteilles de bière.'
                              }),
                              opt('ticket.topo-city', 'Relevés topographiques de la ville', {
                                map: 'ground-zero',
                                place: 'ground-zero:science-office',
                                where:
                                  'Bureau scientifique TerraGroup (clé) : bureaux, étagère renversée ou derrière une imprimante.'
                              }),
                              opt('ticket.topo-customs', 'Relevés topographiques des Douanes', {
                                map: 'customs',
                                place: 'customs:director',
                                where:
                                  "Bureau du directeur d'entreprise (clé) : étagère face à l'entrée, meuble près du bureau ou sur le bureau."
                              }),
                              opt(
                                'ticket.topo-woods',
                                'Relevés topographiques de la réserve naturelle',
                                {
                                  map: 'woods',
                                  place: 'woods:usec-camp',
                                  where:
                                    'Dans un SUV noir : au poste de contrôle USEC (siège conducteur), à la scierie (porte entrouverte) ou au camp USEC (porte à refermer pour ramasser).'
                                }
                              ),
                              step(
                                'ticket.topo-drive',
                                'Remettre la clé USB militaire avec les relevés à Lightkeeper',
                                {
                                  npc: 'Lightkeeper',
                                  map: 'lighthouse',
                                  place: 'lighthouse:lightkeeper',
                                  tip: 'Fabrication au Centre de renseignement niv. 1 avec les 5 relevés et une clé USB militaire. À refaire si tu meurs avec.'
                                }
                              ),
                              step('ticket.woods-30-pmc', 'Éliminer 30 PMC sur Bois', {
                                map: 'woods'
                              }),
                              step(
                                'ticket.100-tags',
                                "Remettre 100 plaques d'identité PMC à Lightkeeper",
                                {
                                  npc: 'Lightkeeper',
                                  items: ["100 plaques d'identité PMC (pas de remise partielle)"]
                                }
                              ),
                              opt('ticket.amulet-customs', 'Amulette sacrée de la chambre 314', {
                                map: 'customs',
                                place: 'customs:dorm-314',
                                where: 'Chambre 314 marquée (clé marquée).'
                              }),
                              opt(
                                'ticket.amulet-streets-1',
                                "Amulette sacrée de l'usine abandonnée",
                                {
                                  map: 'streets-of-tarkov',
                                  place: 'streets:abandoned-factory',
                                  where:
                                    "Pièce marquée de l'usine abandonnée (clé marquée) : autour du pilier au crâne."
                                }
                              ),
                              opt(
                                'ticket.amulet-streets-2',
                                'Amulette sacrée de la pièce mystérieuse',
                                {
                                  map: 'streets-of-tarkov',
                                  place: 'streets:mysterious-room',
                                  where:
                                    'Pièce mystérieuse marquée (clé marquée) : crâne, livre, bol sacrificiel ou croix.'
                                }
                              ),
                              opt('ticket.amulet-rb-vo', 'Amulette sacrée de RB-VO', {
                                map: 'reserve',
                                place: 'reserve:rb-vo',
                                where: 'Pièce marquée RB-VO (clé marquée).'
                              }),
                              opt('ticket.amulet-rb-pkpm', 'Amulette sacrée de RB-PKPM', {
                                map: 'reserve',
                                place: 'reserve:rb-pkpm',
                                where: 'Pièce marquée RB-PKPM (clé marquée), dans les souterrains.'
                              }),
                              opt('ticket.amulet-rb-bk', 'Amulette sacrée de RB-BK', {
                                map: 'reserve',
                                place: 'reserve:rb-bk',
                                where: 'Pièce marquée RB-BK (clé marquée).'
                              }),
                              step(
                                'ticket.stash-amulets',
                                'Déposer les 6 amulettes dans la planque de Lightkeeper sur Phare',
                                {
                                  map: 'lighthouse',
                                  place: 'lighthouse:island-stash',
                                  where: "Salle au 2e étage, sur l'île.",
                                  items: ["Clé de la planque de l'île du phare"]
                                }
                              ),
                              step('ticket.report-lk', 'Faire ton rapport à Lightkeeper', {
                                npc: 'Lightkeeper',
                                rewards: [
                                  'Badge RFID au nom inconnu',
                                  'Rachat possible du badge chez Lightkeeper'
                                ]
                              })
                            ])
                          ]
                        }
                      ]
                    )
                  ]
                },
                {
                  id: 'refuse',
                  label: 'Refuser',
                  ending: 'fallen',
                  consequences: [
                    'Mène à la fin Sombré, avec Prapor.',
                    'Ferme les fins Sauveur et Débiteur.'
                  ],
                  rewards: ['Succès « Assez jouer ! »'],
                  blocks: [
                    steps('ticket.fallen-ask', undefined, [
                      step('ticket.fallen-prapor', 'Demander à Prapor comment quitter Tarkov', {
                        npc: 'Prapor'
                      })
                    ]),
                    when(
                      'ticket.fallen-kept',
                      'Si tu as gardé la mallette : les tâches de Prapor',
                      is('fs.case', 'keep'),
                      [
                        steps('ticket.fallen-tasks', undefined, [
                          step(
                            'ticket.fallen-electronics',
                            'Remettre 50 composants électroniques militaires ou avancés à Prapor',
                            {
                              npc: 'Prapor',
                              items: [
                                "50 au total, au choix : module thermique Iridium, câble militaire, convertisseur de courant avancé, amplificateur GPS, carte microcontrôleur, circuit imprimé militaire, émetteur COFDM, gyrotachymètre, filtre de puissance militaire, élément d'antenne réseau, lecteur RFID UHF, processeur Virtex"
                              ]
                            }
                          ),
                          step(
                            'ticket.fallen-container',
                            'Remettre un conteneur sécurisé Theta, Epsilon ou Kappa à Prapor',
                            {
                              npc: 'Prapor'
                            }
                          ),
                          step('ticket.fallen-repair', 'Remettre 40 kits de réparation à Prapor', {
                            npc: 'Prapor',
                            items: [
                              "40 kits de réparation d'arme ou d'armure, mélangés comme tu veux (pas besoin d'être pleins)"
                            ]
                          })
                        ])
                      ]
                    ),
                    steps('ticket.fallen', 'La cargaison dangereuse', [
                      step(
                        'ticket.dangerous-case',
                        'Remettre la mallette à cargaison dangereuse à Prapor',
                        {
                          npc: 'Prapor',
                          map: 'reserve',
                          place: 'reserve:rb-pkpts',
                          where:
                            "Pièce RB-PKPTS (clé) : étagère de gauche près d'un jerrican, étagère du fond derrière une boîte jaune, ou sur la chaise à droite.",
                          items: ['Clé RB-PKPTS']
                        }
                      ),
                      step('ticket.fallen-report', 'Faire ton rapport à Prapor', { npc: 'Prapor' }),
                      step('ticket.million-usd', 'Remettre 1 000 000 $ à Prapor', {
                        npc: 'Prapor',
                        rewards: ['Succès « Will It Blow? »']
                      }),
                      step('ticket.fallen-wait', 'Attendre les informations de Prapor', {
                        npc: 'Prapor',
                        wait: '18 à 24 h'
                      }),
                      step(
                        'ticket.fallen-hash',
                        'Récupérer les codes de hachage mis à jour auprès de Prapor',
                        {
                          npc: 'Prapor',
                          rewards: [
                            'Débloque la fabrication du badge reprogrammé avec les codes de Prapor (Centre de renseignement niv. 1)'
                          ]
                        }
                      ),
                      step('ticket.solar-fallen', "Construire l'Énergie solaire niveau 1")
                    ])
                  ]
                }
              ]
            )
          ]
        },
        {
          id: 'refuse',
          label: "Refuser l'offre de Kerman",
          ending: 'survivor',
          consequences: [
            'Mène à la fin Survivant, avec Prapor.',
            'Ferme les fins Sauveur, Débiteur et Sombré.'
          ],
          rewards: [
            'Débloque la fabrication du badge RFID activé de Kruglov (Centre de renseignement niv. 1)'
          ],
          blocks: [
            steps('ticket.survivor', 'Le prix de Prapor', [
              step(
                'ticket.survivor-swipe',
                "Passer le badge au lecteur de l'interphone du Terminal",
                {
                  map: 'shoreline',
                  place: 'shoreline:terminal',
                  tip: 'Le badge est refusé.'
                }
              ),
              step('ticket.survivor-prapor', 'Parler à Prapor', {
                npc: 'Prapor',
                rewards: ['Succès « Chemin facile »']
              })
            ]),
            when('ticket.pay-300', 'Mallette remise à Prapor : 300 M ₽', is('fs.case', 'give'), [
              steps('ticket.pay-300-s', undefined, [
                step('ticket.pay-300m', 'Remettre 300 000 000 ₽ à Prapor', { npc: 'Prapor' })
              ])
            ]),
            when('ticket.pay-500', 'Mallette gardée : 500 M ₽', is('fs.case', 'keep'), [
              steps('ticket.pay-500-s', undefined, [
                step('ticket.pay-500m', 'Remettre 500 000 000 ₽ à Prapor', { npc: 'Prapor' })
              ])
            ]),
            steps(
              'ticket.survivor-folders',
              'Dossiers de preuves du Labo (pour la clé SSD)',
              LAB_FOLDERS
            ),
            steps('ticket.survivor-tasks', "Les tâches de Prapor, dans l'ordre, en moins de 72 h", [
              step('ticket.ssd', 'Numériser les dossiers de preuves sur un SSD', {
                tip: 'Fabrication du SSD avec les preuves au Centre de renseignement niv. 1, avec les 4 dossiers.'
              }),
              step('ticket.streets-50', 'Éliminer 50 cibles sur les Rues de Tarkov', {
                map: 'streets-of-tarkov',
                tip: 'Sur plusieurs raids si besoin.'
              }),
              step('ticket.4-pmc', 'Éliminer 4 PMC en un seul raid', {
                tip: "N'importe quelle map ; les transits sont permis."
              })
            ]),
            choice(
              'ticket.prapor72',
              'As-tu fini les 3 tâches de Prapor en moins de 72 h ?',
              [
                {
                  id: 'intime',
                  label: 'Oui, dans les temps',
                  consequences: [],
                  rewards: ['Succès « I Am Speed »'],
                  blocks: []
                },
                {
                  id: 'late',
                  label: 'Non, délai dépassé',
                  consequences: ['Il faut remettre un conteneur sécurisé Kappa à Prapor.'],
                  blocks: [
                    steps('ticket.late', undefined, [
                      step('ticket.give-kappa', 'Remettre un conteneur sécurisé Kappa à Prapor', {
                        npc: 'Prapor'
                      })
                    ])
                  ]
                }
              ],
              { irreversible: false, outcome: true }
            ),
            steps('ticket.survivor-end', undefined, [
              step('ticket.survivor-report', 'Faire ton rapport à Prapor', {
                npc: 'Prapor',
                rewards: ['Lettre de Prapor pour le poste de contrôle du port']
              })
            ])
          ]
        }
      ],
      { note: 'Point de non-retour : décide des fins encore possibles.' }
    ),
    steps('ticket.terminal', 'Le Terminal : identique pour toutes les fins', [
      step(
        'ticket.terminal-arrive',
        "Se présenter à l'entrée du Terminal du port, entre 21 h et 6 h",
        {
          map: 'shoreline',
          place: 'shoreline:terminal',
          where:
            "Interphone sur la tour de guet devant le Terminal. Objet à présenter selon la fin : Sauveur, badge reprogrammé (codes de M. Kerman) + conteneur Alpha-1 dans l'inventaire de quête ; Débiteur, badge RFID au nom inconnu ; Survivant, lettre de Prapor (bouton d'appel de l'interphone) ; Sombré, badge reprogrammé (codes de Prapor).",
          tip: 'Hors de ces heures, ou sans le bon objet, la garde te renvoie.'
        }
      ),
      step('ticket.terminal-swipe', "Passer le badge au lecteur de l'interphone", {
        map: 'shoreline',
        place: 'shoreline:terminal'
      }),
      step('ticket.terminal-access', 'Accéder au Terminal du port', {
        map: 'shoreline',
        place: 'shoreline:terminal',
        tip: "Prends la route de gauche jusqu'à la zone de transit, arme baissée. La garnison tire si tu dépasses la première barrière antichar sans objet d'accès, si tu sors de la route ou si tu ressors une arme."
      }),
      step('ticket.security-check', 'Passer le contrôle de sécurité', { map: 'terminal' }),
      opt('ticket.armory', "Trouver l'armurerie avec ton équipement confisqué", {
        map: 'terminal',
        where:
          "La clé de l'armurerie est sur un soldat RUAF mort (devant le bâtiment de départ ou sur le chemin) ou sur une table. Équipement dans un casier au hasard ; Alpha-1 (Sauveur) sur le bureau sous la fenêtre.",
        tip: 'Une escouade Black Division arrive quand tu ressors.'
      }),
      opt('ticket.bd-keycard', 'Obtenir le badge Black Division du passage de service', {
        map: 'terminal',
        where:
          "Bâtiment du terminal maritime (MS), à l'ouest de l'armurerie : caisse d'armes sur un distributeur renversé. Gardé par Black Division."
      }),
      opt('ticket.loading-zone', 'Accéder à la zone de chargement du Terminal', {
        map: 'terminal',
        place: 'terminal:bd-door',
        where: 'Bâtiment administratif (D3) : badge Black Division au lecteur près de la porte.'
      }),
      opt('ticket.fuel-depot', 'Trouver le passage vers le dépôt de carburant', {
        map: 'terminal',
        tip: 'Portail métallique : charge explosive SZ-1 (7 emplacements alentour), Force au niveau Élite, ou à deux joueurs.'
      }),
      opt('ticket.pump-power', 'Rétablir le courant de la station de pompage', {
        map: 'terminal',
        items: ['Trousse à outils (réparation sûre, non consommée)'],
        tip: '3 trousses à outils se trouvent sur place. Panneaux à réparer selon le nombre de joueurs : seul, le n° 9 ou 10. À mains nues, la réparation rate souvent et blesse les bras.'
      }),
      opt('ticket.drain', "Vider l'eau de la station de pompage", {
        map: 'terminal',
        tip: 'Bouton dans la station, une fois les panneaux réparés.'
      }),
      opt('ticket.pier-key', 'Obtenir la clé du portail de la route de la jetée', {
        map: 'terminal',
        where: "Dans le coffre de la station de pompage, une fois l'eau vidée."
      }),
      opt('ticket.pier-door', 'Trouver la sortie vers la jetée', {
        map: 'terminal',
        place: 'terminal:pier-door',
        tip: "3 chemins par les quais : à l'est (évite le boss Scav, plus long), au centre (boss et Black Division) ou à l'ouest le long de l'eau."
      }),
      opt('ticket.zubr', "Atteindre la zone d'évacuation de la jetée", {
        map: 'terminal',
        tip: 'La porte ouverte, tout le monde a 3 minutes pour atteindre le Zubr au bout de la jetée, quel que soit le temps de raid restant.'
      }),
      step('ticket.escape', 'Quitter Tarkov', {
        map: 'terminal',
        tip: "Mort ou sortie : ton personnage revient à son état d'avant le Terminal, seul l'objet d'accès est consommé."
      })
    ])
  ]
}
