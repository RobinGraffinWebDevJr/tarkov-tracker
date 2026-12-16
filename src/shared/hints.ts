/**
 * Aide contextuelle : un « ? » par écran et par fonction discrète. Ce qui a été ouvert est retenu,
 * pour ne mettre en surbrillance que ce que le joueur n'a pas encore découvert.
 */
import type { Tab } from './nav'

export interface Hint {
  id: string
  /** Écran où se trouve le « ? » */
  tab: Tab
  title: string
  text: string
}

export const HINTS: Hint[] = [
  {
    id: 'quests',
    tab: 'quests',
    title: 'Quêtes',
    text: 'Passe en « en cours » les quêtes que tu as en jeu : elles apparaissent sur les cartes et dans « À garder ». « Terminée » coche aussi tout ce qu’il fallait faire avant.'
  },
  {
    id: 'quests-tree',
    tab: 'quests',
    title: 'Arbre des quêtes',
    text: '« Arbre » range chaque quête sous celle à faire juste avant. Dans la liste, ouvre une quête pour voir ce qu’elle demande et ce qu’elle débloque.'
  },
  {
    id: 'planner',
    tab: 'planner',
    title: 'Parcours',
    text: 'Tes quêtes regroupées en raids, map par map, avec les transits. « Voir la carte » trace le chemin des objectifs.'
  },
  {
    id: 'story',
    tab: 'story',
    title: 'Histoire',
    text: 'Les 10 chapitres de l’histoire, avec un lien vers le wiki pour le détail. Coche les chapitres terminés ; les lieux des autres sont repérables sur les cartes.'
  },
  {
    id: 'skills',
    tab: 'skills',
    title: 'Compétences',
    text: 'La liste des compétences (avec lien vers le wiki), la maîtrise des armes et le calculateur de points.'
  },
  {
    id: 'hideout',
    tab: 'hideout',
    title: 'Planque',
    text: 'Renseigne le niveau de tes zones : l’appli liste ce qu’il te manque et son coût estimé.'
  },
  {
    id: 'maps',
    tab: 'maps',
    title: 'Maps',
    text: 'Extracts, transits, boss, quêtes et lieux d’histoire. Coche les calques voulus ; « Mon spawn » puis un clic trace ta route. « Niveau » change d’étage.'
  },
  {
    id: 'maps-position',
    tab: 'maps',
    title: 'Ta position en raid',
    text: 'Active-le et choisis le dossier des captures du jeu. En raid, la touche de capture te place sur la carte, au bon étage, avec les extracts les plus proches.'
  },
  {
    id: 'timers',
    tab: 'maps',
    title: 'Minuteurs',
    text: 'Temps restant du raid et délai du scav, avec des bips. Ils se lancent seuls avec le suivi par les logs, sinon à la main sous « Minuteurs ».'
  },
  {
    id: 'keep',
    tab: 'keep',
    title: 'À garder',
    text: 'Les objets à ne pas vendre, pour tes quêtes et ta planque.'
  },
  {
    id: 'loot',
    tab: 'loot',
    title: 'Loot et clés',
    text: 'Où un objet peut apparaître, et ce que chaque clé ouvre. Coche « Je l’ai » : le tracé en tient compte.'
  },
  {
    id: 'journal',
    tab: 'journal',
    title: 'Journal de jeu',
    text: 'Active le suivi (facultatif) : quêtes mises à jour, raids et temps par carte, ventes, problèmes réseau. Seuls les logs du jeu sont lus.'
  },
  {
    id: 'changelog',
    tab: 'changelog',
    title: 'Nouveautés',
    text: 'Ce qui change dans le jeu et dans le tracker, version par version.'
  },
  {
    id: 'market',
    tab: 'market',
    title: 'Marché',
    text: 'Les prix du marché aux puces. Un clic sur un objet montre sa semaine et dit s’il est temps de vendre.'
  },
  {
    id: 'price',
    tab: 'price',
    title: 'Prix en jeu',
    text: 'Survole un objet en jeu et appuie sur le raccourci : son prix s’affiche. Tu peux aussi poser des alertes de prix.'
  },
  {
    id: 'scan',
    tab: 'scan',
    title: 'Scan inventaire',
    text: 'En préparation : enregistre des images de ton inventaire pour calibrer la reconnaissance.'
  }
]

/** Liste des « ? » déjà ouverts, telle qu'enregistrée ; les identifiants inconnus sont écartés */
export function parseSeen(raw: string | null): string[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(list)) return []
    return HINTS.map((h) => h.id).filter((id) => list.includes(id))
  } catch {
    return []
  }
}
