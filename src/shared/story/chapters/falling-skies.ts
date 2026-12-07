import { choice, opt, step, steps } from '../build.ts'
import type { StoryChapter } from '../model.ts'

const IC = 'Plus avec le Centre de renseignement : +5 % au niveau 1, +15 % au niveau 2'

export const fallingSkies: StoryChapter = {
  id: 'fs',
  name: 'Tombé du ciel',
  nameEn: 'Falling Skies',
  order: 2,
  summary:
    "Un avion s'est écrasé dans la réserve naturelle. Avec Prapor, tu remontes la piste jusqu'à une mallette blindée : la garder ou la lui rendre change toute la suite de l'histoire.",
  start: "Demander au Mécano ce qu'il sait de l'avion abattu, pendant Excursion.",
  maps: ['woods', 'shoreline'],
  wiki: 'https://escapefromtarkov.fandom.com/wiki/Falling_Skies',
  blocks: [
    steps('fs.plane', "L'avion abattu", [
      step('fs.locate-plane', "Trouver l'avion écrasé", {
        map: 'woods',
        place: 'woods:plane-recorder',
        where: 'Côté est de Bois.'
      }),
      step('fs.ask-prapor', "Demander à Prapor ce qu'il sait de l'avion", { npc: 'Prapor' }),
      step('fs.prapor-ll2', 'Atteindre le niveau de loyauté 2 chez Prapor', {
        npc: 'Prapor',
        tip: "Ensuite, lui reparler de l'avion."
      }),
      step('fs.ask-traders', "Interroger les marchands sur l'avion", {
        npc: 'Prapor, la Toubib, Skier, le Mécano, Jaeger'
      }),
      opt('fs.pay-therapist', 'Payer 2 000 $ à la Toubib pour savoir quel SUV fouiller', {
        npc: 'La Toubib',
        items: ['2 000 dollars'],
        tip: "Inutile si tu sais déjà où est le SUV (voir l'étape suivante)."
      })
    ]),
    steps('fs.usb', 'La clé USB du SUV', [
      step('fs.get-gwagon-usb', "Récupérer la clé USB dans l'un des SUV Classe G", {
        map: 'shoreline',
        place: 'shoreline:gwagon',
        where: "Sur le marchepied côté conducteur du SUV, à côté de l'extract « Tunnel ».",
        items: ['Clé USB du SUV Classe G (trouvée en raid)']
      }),
      step('fs.give-gwagon-usb', 'Remettre la clé USB à Prapor', { npc: 'Prapor' }),
      step('fs.wait-1', 'Attendre des nouvelles de Prapor', {
        npc: 'Prapor',
        wait: "30 min, puis lui reparler de l'avion"
      })
    ]),
    steps('fs.recorder', "L'enregistreur de vol", [
      step('fs.get-recorder', "Récupérer l'enregistreur de vol de l'avion", {
        map: 'woods',
        place: 'woods:plane-recorder',
        where: "À droite de l'avion, dans la partie cassée vers l'arrière.",
        items: ["Enregistreur de vol de l'avion écrasé (trouvé en raid)"]
      }),
      step('fs.stash-recorder', "Déposer l'enregistreur de vol à l'endroit indiqué", {
        map: 'shoreline',
        place: 'shoreline:island',
        where: "Dans la pièce détruite de la maison sur l'île de Littoral."
      }),
      step('fs.visit-prapor', 'Aller voir Prapor', { npc: 'Prapor' }),
      step('fs.give-parts', 'Remettre les pièces demandées à Prapor', {
        npc: 'Prapor',
        items: [
          '3 batteries rechargeables (trouvées en raid, fabricables Établi niv. 2)',
          '5 circuits imprimés (trouvés en raid, fabricables Établi niv. 1)',
          '2 trousses à outils (trouvées en raid, fabricables Établi niv. 1)'
        ]
      }),
      step('fs.wait-2', 'Attendre des nouvelles de Prapor', {
        npc: 'Prapor',
        wait: "3 à 5 h, puis lui reparler de l'avion"
      })
    ]),
    steps('fs.chairman', 'La maison du président', [
      step('fs.get-transcript', "Trouver la transcription de l'équipage", {
        map: 'shoreline',
        place: 'shoreline:chairman',
        where: 'Maison du président : sous le matelas du lit renversé.',
        items: ["Transcription de l'équipage (trouvée en raid)"]
      }),
      step('fs.get-elektronik-usb', "Trouver la clé USB sécurisée d'Elektronik", {
        map: 'shoreline',
        place: 'shoreline:chairman',
        where: "Maison du président : sur l'étagère à côté du lit.",
        items: ["Clé USB d'Elektronik (trouvée en raid)"]
      }),
      step('fs.give-both', "Remettre la transcription et la clé USB d'Elektronik à Prapor", {
        npc: 'Prapor',
        rewards: ['300 000 ₽', IC]
      }),
      step('fs.wait-3', 'Attendre des nouvelles de Prapor', {
        npc: 'Prapor',
        wait: '1 à 3 h',
        rewards: ['300 000 ₽ si tu réponds avoir lu la transcription', IC]
      })
    ]),
    steps('fs.case-find', 'La mallette blindée', [
      step('fs.get-case', 'Récupérer la mallette blindée', {
        map: 'woods',
        place: 'woods:plane-case',
        where: "Derrière le cockpit de l'avion écrasé.",
        items: ['Mallette blindée (trouvée en raid)']
      }),
      opt('fs.kerman-note', "Chercher d'autres indices", {
        map: 'woods',
        place: 'woods:plane-case',
        where: 'Note de M. Kerman sur le siège du pilote.'
      })
    ]),
    choice(
      'fs.case',
      'Que faire de la mallette blindée ?',
      [
        {
          id: 'give',
          label: 'La remettre à Prapor',
          consequences: [
            'Le ticket : Prapor demandera 300 M ₽ (au lieu de 500 M) pour la fin Survivant.',
            'Le ticket : il faudra récupérer la mallette chez Lightkeeper (étapes en plus sur Phare et Échangeur).',
            'Sombré : pas de tâches supplémentaires de Prapor.',
            'Boreas : transport vers le brise-glace via Prapor contre du fluide AMG-10.'
          ],
          rewards: ['+80 000 XP', '1 000 000 ₽ (' + IC + ')', 'Succès « Homme de parole »'],
          blocks: [
            steps('fs.give', undefined, [
              step('fs.give-case', 'Remettre la mallette blindée à Prapor', {
                npc: 'Prapor',
                tip: "Faire semblant de ne pas l'avoir trouvée puis la lui remettre revient au même."
              })
            ])
          ]
        },
        {
          id: 'keep',
          label: 'La garder pour toi',
          consequences: [
            'Prapor : −0,7 de réputation.',
            'Le ticket : Prapor demandera 500 M ₽ pour la fin Survivant.',
            'Sombré : Prapor exigera 50 composants électroniques militaires, un conteneur Theta, Epsilon ou Kappa et 40 kits de réparation.',
            'Boreas : transport vers le brise-glace via Prapor contre 3 filtres de puissance militaires et des modules Ultralink.'
          ],
          rewards: ['+80 000 XP', 'Mallette blindée', 'Succès « Just Business »'],
          blocks: [
            steps('fs.keep', undefined, [
              step('fs.keep-case', 'Garder la mallette blindée', { npc: 'Prapor' })
            ])
          ]
        }
      ],
      { note: 'Point de non-retour : ce choix oriente tout le chapitre « Le ticket ».' }
    )
  ]
}
