import { opt, step, steps } from '../build.ts'
import type { StoryChapter } from '../model.ts'

/** Objectifs : textes officiels FR des données tarkov.dev (le wiki du chapitre n'est pas encore exporté) */
export const theLabyrinth: StoryChapter = {
  id: 'laby',
  name: 'Le labyrinthe',
  nameEn: 'The Labyrinth',
  order: 8,
  summary:
    'Sous la station thermale de Littoral, Knossos LLC, un sous-traitant de TerraGroup, cache un bunker. Une escouade BEAR y a disparu : Jaeger veut savoir ce qui lui est arrivé.',
  start: 'Débloqué avec la sortie de la map Le labyrinthe.',
  maps: ['shoreline', 'the-labyrinth'],
  wiki: 'https://escapefromtarkov.fandom.com/wiki/The_Labyrinth_(story_chapter)',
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
        rewards: ["Carte d'accès Labrys"]
      }),
      opt(
        'laby.entrance',
        "Localiser l'entrée des installations souterraines situées sous la station thermale",
        {
          map: 'shoreline',
          place: 'shoreline:labyrinth',
          where:
            "Sous-sol de l'aile ouest de la station thermale (clé des installations Knossos LLC).",
          items: ['Clé des installations Knossos LLC', "Carte d'accès Labrys"]
        }
      ),
      opt('laby.enter', 'Accéder aux installations', {
        map: 'shoreline',
        place: 'shoreline:labyrinth',
        tip: "Transit de Littoral vers Le labyrinthe. L'assurance ne s'applique pas sur cette map."
      })
    ]),
    steps('laby.bear', "L'escouade BEAR", [
      opt('laby.bear-traces', "Localiser les traces de l'escouade BEAR dans le labyrinthe", {
        map: 'the-labyrinth'
      }),
      opt(
        'laby.regroup',
        "Enquêter sur le lieu de regroupement de l'escouade BEAR au niveau de l'objet 1156",
        {
          map: 'the-labyrinth'
        }
      ),
      opt('laby.squad-leader', "Localiser le chef d'escouade", { map: 'the-labyrinth' }),
      opt('laby.squad-info', "Obtenir davantage d'informations sur l'escouade", {
        map: 'the-labyrinth'
      }),
      opt('laby.locked-office', 'Accéder au bureau verrouillé', { map: 'the-labyrinth' }),
      opt('laby.staff-bodies', 'Examiner les corps du personnel du labo', {
        map: 'the-labyrinth',
        where:
          "5 notes de l'assistant sur les scientifiques morts (preuves mineures pour M. Kerman)."
      }),
      step('laby.office-tape', 'Écouter la cassette audio du bureau', { map: 'the-labyrinth' }),
      step('laby.what-happened', "Découvrir ce qui est arrivé à l'escouade BEAR"),
      step('laby.give-tape', 'Remettre la cassette à Jaeger', { npc: 'Jaeger' })
    ]),
    steps('laby.report', 'Le rapport de recherche', [
      opt(
        'laby.get-report',
        'Localiser et obtenir le rapport de recherches sur les installations du labyrinthe',
        {
          map: 'shoreline',
          place: 'shoreline:pier',
          where:
            "Sur la rive juste avant la jetée, à droite du pont : au pied du pilier, à gauche du tuyau d'évacuation."
        }
      ),
      step(
        'laby.read-report',
        'Lire le rapport de recherches sur les installations du labyrinthe',
        {
          tip: "C'est une preuve majeure pour M. Kerman (Le ticket)."
        }
      )
    ])
  ]
}
