import { choice, opt, step, steps, when } from '../build.ts'
import type { StoryChapter } from '../model.ts'

const INTERCOM = 'Interphone du niveau 1 du brise-glace, côté est'

export const boreas: StoryChapter = {
  id: 'boreas',
  name: 'Boreas',
  nameEn: 'Boreas',
  order: 10,
  summary:
    'Un signal de détresse vient du Boreas, un brise-glace de Paradigm Shipping pris dans les glaces. À bord : un scientifique survivant, le compartiment C-1 et les archives de TerraGroup.',
  start:
    'Obtenir une affiche de Paradigm Shipping, ou capter le signal de détresse avec la station radio du Centre de renseignement niveau 3.',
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
  rewards: ['+160 000 XP', 'Badge du compartiment C-3'],
  blocks: [
    steps('boreas.signal', 'Le signal de détresse', [
      step(
        'boreas.ask',
        "Interroger les marchands sur le lien entre TerraGroup et Paradigm Shipping, ou demander au Mécano d'où vient le signal",
        {
          npc: 'Le Mécano'
        }
      ),
      step('boreas.tower', "Trouver l'équipement sous l'antenne-relais de Bois", {
        map: 'woods',
        where: "Bunker Scav de Bois, sous l'antenne-relais."
      }),
      step('boreas.repair', "Réparer l'équipement sous l'antenne-relais", {
        map: 'woods',
        items: ['Trousse à outils (consommée)']
      }),
      step('boreas.report-mechanic', 'Faire ton rapport au Mécano', { npc: 'Le Mécano' }),
      step('boreas.directive', 'Trouver la documentation de Paradigm Shipping', {
        map: 'lighthouse',
        place: 'lighthouse:train-yard',
        where:
          "Directive de Paradigm Shipping dans l'entrepôt de la gare de fret, au nord de Phare."
      }),
      step('boreas.tell-mechanic', 'Parler du « Boreas » au Mécano', { npc: 'Le Mécano' }),
      step('boreas.transport', 'Organiser un transport vers le brise-glace', { npc: 'Prapor' })
    ]),
    when(
      'boreas.prapor-give',
      'Mallette remise à Prapor (Tombé du ciel)',
      { choice: 'fs.case', is: 'give' },
      [
        steps('boreas.pg', undefined, [
          step('boreas.amg-give', 'Remettre le fluide AMG-10 à Prapor', {
            npc: 'Prapor',
            map: 'reserve',
            where:
              "Fluide hydraulique AMG-10 (objet de quête, pas celui d'échange) : plusieurs emplacements sur Base militaire."
          })
        ])
      ]
    ),
    when(
      'boreas.prapor-keep',
      'Mallette gardée (Tombé du ciel)',
      { choice: 'fs.case', is: 'keep' },
      [
        steps('boreas.pk', undefined, [
          step(
            'boreas.filters',
            'Remettre 3 filtres de puissance militaires trouvés en raid à Prapor',
            { npc: 'Prapor' }
          ),
          step('boreas.amg-keep', 'Remettre le fluide AMG-10 à Prapor', {
            npc: 'Prapor',
            map: 'reserve',
            where:
              'Fluide hydraulique AMG-10 (objet de quête) : plusieurs emplacements sur Base militaire.'
          })
        ])
      ]
    ),
    when(
      'boreas.prapor-none',
      'Tombé du ciel pas terminé',
      { choice: 'fs.case', undecided: true },
      [
        steps('boreas.pn', undefined, [
          step('boreas.reserve-30', 'Éliminer 30 cibles sur Base militaire', { map: 'reserve' }),
          step('boreas.flare', 'Tirer une fusée jaune au transit vers Bois sur Base militaire', {
            map: 'reserve',
            place: 'reserve:woods-transit'
          }),
          step('boreas.amg-none', 'Remettre le fluide AMG-10 à Prapor', {
            npc: 'Prapor',
            map: 'reserve'
          })
        ])
      ]
    ),
    steps('boreas.btr', 'Un autre transport : le conducteur du BTR', [
      step('boreas.alt-transport', 'Trouver un autre moyen de rejoindre le brise-glace'),
      step('boreas.talk-btr', 'Parler au conducteur du BTR', { npc: 'Conducteur du BTR' })
    ]),
    choice(
      'boreas.btrq',
      'Où en es-tu dans les quêtes du conducteur du BTR ?',
      [
        {
          id: 'independence',
          label: "« Le prix de l'indépendance » terminée",
          consequences: [],
          blocks: [
            steps('boreas.pi', undefined, [
              step('boreas.pi-raid', 'Retourner à la planque (sortir ou mourir en raid)'),
              step('boreas.pi-btr', 'Retourner voir le conducteur du BTR', {
                npc: 'Conducteur du BTR'
              })
            ])
          ]
        },
        {
          id: 'friends',
          label: '« Choisis bien tes amis » terminée',
          consequences: [],
          blocks: [
            steps('boreas.cyfw', undefined, [
              step('boreas.bt-ammo', 'Remettre 200 cartouches 7,62x54 mm R BT gzh', {
                npc: 'Conducteur du BTR'
              }),
              step('boreas.skier-docs', 'Trouver les rapports de Skier sur Douanes', {
                map: 'customs',
                where: 'Dans le fossé entre la base Scav et le laboratoire.'
              }),
              step('boreas.burn-docs', 'Brûler les rapports de Skier sur Douanes', {
                map: 'customs',
                where:
                  "Dans n'importe quel baril de feu ; le plus proche est dans les quartiers du milieu de la base Scav."
              }),
              step(
                'boreas.smugglers-15',
                'Éliminer 15 cibles sur les territoires des contrebandiers',
                {
                  tip: 'Bases des contrebandiers sur Littoral ou Échangeur.'
                }
              ),
              step('boreas.cyfw-report', 'Faire ton rapport au conducteur du BTR', {
                npc: 'Conducteur du BTR'
              })
            ])
          ]
        },
        {
          id: 'none',
          label: 'Aucune des deux',
          consequences: [],
          blocks: [
            steps('boreas.nobtr', undefined, [
              step(
                'boreas.smugglers-10',
                'Éliminer 10 cibles sur les territoires des contrebandiers',
                {
                  tip: 'Bases des contrebandiers sur Littoral ou Échangeur.'
                }
              ),
              step('boreas.none-report', 'Faire ton rapport au conducteur du BTR', {
                npc: 'Conducteur du BTR'
              })
            ])
          ]
        }
      ],
      {
        irreversible: false,
        outcome: true,
        note: 'Dépend de ta progression dans les quêtes du conducteur du BTR.'
      }
    ),
    steps('boreas.board', 'Monter à bord', [
      step('boreas.tell-transport', 'Dire au Mécano que tu as trouvé un transport', {
        npc: 'Le Mécano'
      }),
      step(
        'boreas.hovercraft',
        "Monter dans l'aéroglisseur des contrebandiers sur Littoral ou Phare",
        {
          map: 'shoreline',
          place: 'shoreline:icebreaker',
          items: [
            'Kit de réparation marine Sudak-Tudak (obligatoire pour embarquer)',
            'Fusée verte RSP (facultatif, pour repartir)',
            "2 500 € (facultatif, pour payer l'évacuation)"
          ],
          tip: 'Aussi depuis la jetée de Phare.'
        }
      ),
      step('boreas.arrive', 'Arriver au brise-glace', { map: 'icebreaker' }),
      step('boreas.survivors', "Vérifier s'il reste des survivants à bord", {
        map: 'icebreaker',
        where: INTERCOM + ' : parler au scientifique.'
      }),
      opt('boreas.engine-card', 'Trouver le badge de la salle des machines', {
        map: 'icebreaker',
        where: "Salle médicale centrale du niveau 1, à côté du corps d'un ingénieur."
      }),
      step('boreas.engine-room', 'Accéder à la salle des machines', {
        place: 'icebreaker:engine-door',
        map: 'icebreaker',
        where:
          'Niveau 0 côté est : porte à lecteur de badge à côté de la salle de contrôle, puis escalier vers le niveau 1, portes de la salle des machines, descendre au niveau -2.',
        tip: 'Black Division sort sur les passerelles à mi-chemin.'
      }),
      step('boreas.superstructure', 'Trouver un accès à la superstructure', {
        map: 'icebreaker',
        where:
          "Depuis la zone d'extraction, descendre 2 niveaux, contourner l'héliport, longer le bord du navire et monter au niveau 3 : porte enchaînée.",
        tip: "Black Division attend sur et sous l'héliport. Une fois la porte trouvée, tu peux sortir : la quête « Stick to It » se débloque."
      }),
      step('boreas.ask-mechanic-boom', 'Demander des explosifs au Mécano', { npc: 'Le Mécano' }),
      step('boreas.ask-prapor-boom', 'Demander des explosifs à Prapor', {
        npc: 'Prapor',
        rewards: ['Achat de la charge explosive SZ-1 (Brise-glace) chez Prapor niv. 1']
      })
    ]),
    steps('boreas.upper', 'La superstructure', [
      step('boreas.arrive-2', 'Retourner au brise-glace', { map: 'icebreaker' }),
      step(
        'boreas.chain-door',
        'Atteindre la porte endommagée sur le toit de la salle des machines',
        { map: 'icebreaker' }
      ),
      step('boreas.blow-chain', 'Briser la chaîne avec la charge SZ-1', {
        map: 'icebreaker',
        items: ['Charge explosive SZ-1 (Brise-glace)']
      }),
      step(
        'boreas.enter-super',
        'Entrer dans la superstructure par le toit de la salle des machines',
        {
          map: 'icebreaker',
          tip: "The Wedge occupe les quartiers de l'équipage. Grenade lacrymogène piégée à la porte d'entrée."
        }
      ),
      opt('boreas.crew-quarters', "Fouiller les quartiers de l'équipage", {
        place: 'icebreaker:crew-quarters',
        map: 'icebreaker'
      }),
      step('boreas.upper-way', 'Trouver un chemin vers les ponts supérieurs', {
        map: 'icebreaker',
        where: "Niveau 5 : sortir des quartiers, prendre l'escalier jusqu'à la porte à code."
      }),
      step(
        'boreas.ask-scientist-code',
        'Demander au scientifique comment ouvrir la porte à code du niveau 6',
        {
          map: 'icebreaker',
          where: INTERCOM + '.'
        }
      ),
      step('boreas.ask-mechanic-code', 'Demander au Mécano de trouver la 2e partie du code', {
        npc: 'Le Mécano'
      }),
      step(
        'boreas.hack-lab',
        'Déposer le dispositif de piratage dans la salle des serveurs du Labo',
        {
          map: 'the-lab',
          where: 'Salle des serveurs du 1er étage.',
          tip: "Déjà fait pendant Flammes bleues ? L'objectif se valide seul. Le Mécano envoie le dispositif par message."
        }
      ),
      step('boreas.return-mechanic', 'Retourner voir le Mécano', { npc: 'Le Mécano' })
    ]),
    steps('boreas.c1', 'Le compartiment C-1', [
      step(
        'boreas.arrive-3',
        'Retourner au brise-glace, atteindre la salle des machines et faire sauter la chaîne',
        {
          map: 'icebreaker'
        }
      ),
      step('boreas.code', 'Entrer le bon code', {
        map: 'icebreaker',
        tip: 'Code 3-1-2-2-2-0 : toujours le même, pour toutes les portes de la zone qui mènent dehors.'
      }),
      step('boreas.find-c1', 'Trouver le compartiment C-1', {
        place: 'icebreaker:c1-door',
        map: 'icebreaker',
        where: "Niveau 7, à côté de la sortie vers l'extérieur."
      }),
      opt('boreas.c1-card', 'Trouver le badge du compartiment C-1', { map: 'icebreaker' }),
      step('boreas.upper-decks', 'Atteindre les ponts supérieurs', {
        map: 'icebreaker',
        where: 'Sortir du niveau 7 avec le code 3-1-2-2-2-0 et monter vers la passerelle.'
      }),
      opt('boreas.torch', 'Trouver de quoi dégeler la trappe', {
        map: 'icebreaker',
        where: 'Chalumeau BBQ-S43 dans la cuisine du niveau 3, là où apparaît The Wedge.'
      }),
      step('boreas.thaw', 'Dégeler la trappe sur le toit de la passerelle', {
        map: 'icebreaker',
        items: ['Chalumeau BBQ-S43']
      }),
      step('boreas.captain', 'Secourir le capitaine du brise-glace', {
        map: 'icebreaker',
        where: 'Passerelle, niveau 9 (on trouve son corps).'
      }),
      step('boreas.access-c1', 'Accéder au compartiment C-1', {
        place: 'icebreaker:c1-door',
        map: 'icebreaker',
        items: ['Badge du compartiment C-1']
      }),
      step('boreas.hdd-3', 'Fouiller les étagères du compartiment C-1', {
        place: 'icebreaker:c1-room',
        map: 'icebreaker',
        where: 'Disque dur n° 3 sur les étagères à gauche en entrant.'
      }),
      step('boreas.hdd-1', 'Fouiller le poste de travail du compartiment C-1', {
        place: 'icebreaker:c1-room',
        map: 'icebreaker',
        where: 'Disque dur n° 1 sous le bureau, sur les unités centrales.'
      }),
      step('boreas.hdd-2', 'Fouiller les serveurs du compartiment C-1', {
        place: 'icebreaker:c1-room',
        map: 'icebreaker',
        where: 'Disque dur n° 2 sur les serveurs posés au sol.'
      })
    ]),
    steps('boreas.decode', 'Décoder les disques durs', [
      step('boreas.give-hdd', 'Demander au Mécano de décoder les disques durs du brise-glace', {
        npc: 'Le Mécano',
        items: ['3 disques durs du compartiment C-1 (trouvés en raid)'],
        tip: 'Débloque aussi les quêtes A Wedge Between Us, Fresh Stock, Oil Change et War Never Changes (facultatives).'
      }),
      step(
        'boreas.ultralink',
        'Remettre 3 modules satellites Ultralink trouvés en raid au Mécano',
        { npc: 'Le Mécano' }
      ),
      step('boreas.ram', 'Remettre 4 barrettes de RAM serveur trouvées en raid au Mécano', {
        npc: 'Le Mécano'
      }),
      step('boreas.crypto', 'Remettre 2 processeurs cryptographiques trouvés en raid au Mécano', {
        npc: 'Le Mécano',
        rewards: ['Données des archives du brise-glace']
      }),
      step('boreas.analyse', 'Analyser les données du brise-glace', {
        tip: "Dans le manuel. C'est une preuve majeure pour M. Kerman (Le ticket).",
        rewards: ['Succès « Briser la glace »']
      })
    ]),
    steps('boreas.rescue', 'Évacuer le scientifique', [
      step('boreas.tell-scientist', 'Annoncer la mort du capitaine au scientifique', {
        map: 'icebreaker',
        where: INTERCOM + '.'
      }),
      step(
        'boreas.ask-btr-evac',
        "Demander au conducteur du BTR s'il peut évacuer le scientifique",
        { npc: 'Conducteur du BTR' }
      ),
      step('boreas.rogues', 'Aider les contrebandiers contre les Rogues', {
        tip: 'Terminer la quête « Hangover ».'
      }),
      step('boreas.return-btr', 'Retourner voir le conducteur du BTR', {
        npc: 'Conducteur du BTR'
      }),
      step('boreas.kill-20', 'Éliminer 20 cibles sur le brise-glace', { map: 'icebreaker' }),
      step('boreas.respirators', 'Remettre 5 respirateurs au conducteur du BTR', {
        npc: 'Conducteur du BTR',
        items: [
          '5 au choix : respirateur, Gentex Ops-Core SOTR, masque à gaz GP-5, GP-7 ou Avon M53A1'
        ]
      }),
      step(
        'boreas.plates',
        'Remettre 2 plaques balistiques de classe 5 ou plus au conducteur du BTR',
        {
          npc: 'Conducteur du BTR',
          items: ['2 plaques balistiques de classe 5 ou plus (compatibles avec le gilet Kirasa-N)']
        }
      ),
      step('boreas.kirasa', 'Remettre le gilet pare-balles BNTI Kirasa-N au conducteur du BTR', {
        npc: 'Conducteur du BTR'
      }),
      step('boreas.ready', 'Prévenir le scientifique que tout est prêt pour son évacuation', {
        map: 'icebreaker',
        where: INTERCOM + '.'
      }),
      step('boreas.how-went', "Demander au conducteur du BTR comment s'est passé le sauvetage", {
        npc: 'Conducteur du BTR',
        tip: 'Sur Bois ou les Rues de Tarkov.'
      })
    ])
  ]
}
