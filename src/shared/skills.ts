/**
 * Compétences du jeu : ce qu'elles apportent, comment les monter et leurs effets au niveau Élite.
 * Sources : wiki Escape from Tarkov (pages « Character skills » et de chaque compétence), traduit
 * en français. Les chiffres sont ceux du wiki et peuvent évoluer avec les mises à jour du jeu.
 */

export type SkillCategory = 'physical' | 'combat' | 'practical' | 'mental'

export const SKILL_CATEGORIES: { id: SkillCategory; name: string; text: string }[] = [
  { id: 'physical', name: 'Physiques', text: 'Corps, endurance, santé et métabolisme.' },
  { id: 'combat', name: 'Combat', text: 'Maniement de chaque type d’arme et dépannage.' },
  {
    id: 'practical',
    name: 'Pratiques',
    text: 'Fouille, fabrication, planque, armures, chirurgie.'
  },
  { id: 'mental', name: 'Mentales', text: 'Attention, perception, intellect et charisme.' }
]

export interface Skill {
  id: string
  name: string
  category: SkillCategory
  /** Ce que la compétence change, en une phrase */
  summary: string
  /** Effets par niveau (le niveau Élite est le niveau 51) */
  effects: string[]
  /** Effets débloqués au niveau Élite */
  elite: string[]
  /** Comment gagner des points */
  raise: string[]
  /** Quêtes qui donnent des niveaux ou des points (noms du wiki, en anglais) */
  quests: string[]
  /** Page du wiki */
  wiki: string
}

export const SKILLS: Skill[] = [
  {
    id: 'endurance',
    name: 'Endurance',
    category: 'physical',
    summary: 'Endurance, souffle et saut : plus d’endurance, moins d’épuisement.',
    effects: [
      'Endurance accrue (+1 % par niveau, +50 % au niveau Élite)',
      'Saut moins coûteux en endurance (−0,6 % par niveau, −30 %)',
      'Apnée plus longue (+2 % par niveau, +100 %)',
      'Récupération du souffle plus rapide (−1 % par niveau, −50 %)'
    ],
    elite: [
      'Endurance accrue (+20 %, +70 % au total)',
      'Endurance des bras améliorée',
      'La respiration ne dépend plus de l’énergie'
    ],
    raise: [
      'Marcher ou courir sans être surchargé (moins de 33,77 % du poids total)',
      'S’entraîner à la salle de sport de la planque'
    ],
    quests: ['A Life Lesson', 'Never Too Late To Learn'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Endurance'
  },
  {
    id: 'health',
    name: 'Santé',
    category: 'physical',
    summary: 'Récupération après les dégâts, moins de fractures, moins de faim et de soif.',
    effects: [
      'Moins de risques de fracture (−1,2 % par niveau, −60 %)',
      'Consommation d’énergie réduite (−0,6 % par niveau, −30 %)',
      'Déshydratation ralentie (−0,6 % par niveau, −30 %)'
    ],
    elite: ['Absorption des dégâts (effet réel inconnu selon le wiki)'],
    raise: ['Gagne 25 % des points obtenus en Endurance, Force et Vitalité'],
    quests: ['Get a Foothold', 'Profit Retention', 'Beneath The Streets'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Health'
  },
  {
    id: 'immunity',
    name: 'Immunité',
    category: 'physical',
    summary: 'Sensibilité aux maladies et efficacité de leur traitement.',
    effects: [
      'Réduit tous les effets négatifs des stimulants, de la nourriture et de l’eau (+1 % par niveau, +50 %)',
      'Réduit la force des poisons (+1 % par niveau, +50 %)',
      'Durée d’action des antidouleurs allongée (+0,6 % par niveau, +30 %)'
    ],
    elite: [
      'Chance d’être immunisé aux effets négatifs des stimulants, nourriture et eau (+90 %)',
      'Chance d’être immunisé aux poisons (+90 %)'
    ],
    raise: [
      'Utiliser des stimulants et des provisions et survivre à leurs effets négatifs (les points arrivent à la fin de la période d’effet)'
    ],
    quests: ['Get a Foothold', 'Profit Retention', 'Decontamination Service', 'Crisis'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Immunity'
  },
  {
    id: 'metabolism',
    name: 'Métabolisme',
    category: 'physical',
    summary: 'Manger et boire est plus efficace et les effets négatifs durent moins longtemps.',
    effects: [
      'Effets positifs de la nourriture et des boissons accrus (+1 % par niveau, +50 %)',
      'Durée des effets négatifs des stimulants, nourriture et eau réduite (−1 % par niveau, −50 %)'
    ],
    elite: ['Plus de dégâts dus à l’épuisement et à la déshydratation'],
    raise: [
      'Restaurer de l’énergie et de l’hydratation avec des provisions : les points dépendent de la quantité restaurée, pas du nombre d’objets',
      'Consommer les provisions en raid : les points ne sont donnés qu’en raid, pas dans la cachette'
    ],
    quests: ['Never Too Late To Learn', 'A Life Lesson'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Metabolism'
  },
  {
    id: 'strength',
    name: 'Force',
    category: 'physical',
    summary: 'Saut, sprint, coups, lancer et poids porté.',
    effects: [
      'Saut plus haut (+0,4 % par niveau, +20 %)',
      'Poids porté accru (+0,6 % par niveau, +30 % : 100 kg)',
      'Coups de mêlée plus puissants (+0,6 % par niveau, +30 %)',
      'Déplacement et sprint plus rapides (+0,4 % par niveau, +20 %)',
      'Lancer plus loin (+0,4 % par niveau, +20 %)',
      'Moins d’endurance perdue en visant (+0,4 % par niveau, +20 %)'
    ],
    elite: [
      'Les armes à la bretelle et dans le dos ne comptent plus dans le poids',
      'Chance de coup critique en mêlée (+50 %)'
    ],
    raise: [
      'Marcher ou courir en étant surchargé (plus de 33,77 % du poids total)',
      'Lancer des armes de jet, utiliser des armes de mêlée',
      'S’entraîner à la salle de sport'
    ],
    quests: ['A Life Lesson', 'Never Too Late To Learn'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Strength'
  },
  {
    id: 'stress-resistance',
    name: 'Résistance au stress',
    category: 'physical',
    summary: 'Choc de la douleur, mains qui tremblent et tremblements.',
    effects: [
      'Moins de risque de choc de douleur (−1 % par niveau, −50 %)',
      'Tremblements réduits (−1,2 % par niveau, −60 %)'
    ],
    elite: ['Accès au mode Berserk'],
    raise: [
      '0,033 point par seconde avec moins de 130 de santé',
      '0,33 point à chaque état « Douleur »'
    ],
    quests: [
      'Profitable Venture',
      'Bullshit',
      'Safety Guarantee',
      'Get a Foothold',
      'Profit Retention',
      'The Guide',
      'Night Sweep',
      'TerraGroup Employee'
    ],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Stress_Resistance'
  },
  {
    id: 'vitality',
    name: 'Vitalité',
    category: 'physical',
    summary: 'Moins de saignements et de mort par perte d’un membre.',
    effects: [
      'Saignements moins probables (−1,2 % par niveau, −60 %)',
      'Moins de risque de mourir en perdant un membre (−0,5 % par niveau, −20 %)'
    ],
    elite: [
      'Meilleure régénération de santé en combat',
      'Tous les saignements s’arrêtent seuls (20 s pour un léger, 30 s pour un lourd)'
    ],
    raise: ['0,01 point pour 5 points de dégâts reçus', '0,3 point à chaque saignement'],
    quests: ['Get a Foothold', 'Profit Retention', 'Decontamination Service'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Vitality'
  },
  {
    id: 'aim-drills',
    name: 'Exercices de visée',
    category: 'combat',
    summary: 'Visée plus rapide et plus discrète.',
    effects: [
      'Visée plus rapide (+1 % par niveau, +50 %)',
      'Bruit de visée réduit (−1 % par niveau, −50 %)'
    ],
    elite: [
      'Mains stables quelle que soit l’endurance pendant les 2 premières secondes de visée',
      'Tremblement réduit en cas de tremblement ou de fracture pendant les 2 premières secondes'
    ],
    raise: ['0,2 point par tir touchant un ennemi en visant'],
    quests: ['Profitable Venture', 'Consolation Prize', 'Safety Guarantee'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Aim_Drills'
  },
  {
    id: 'assault-rifles',
    name: 'Fusils d’assaut',
    category: 'combat',
    summary: 'Maniement des fusils d’assaut et des carabines d’assaut.',
    effects: [
      'Recharge plus rapide (+0,4 % par niveau, +20 % au niveau Élite)',
      'Changement d’arme plus rapide (+0,8 % par niveau, +40 % au niveau Élite)',
      'Recul réduit (−0,3 % par niveau, −15 % au niveau Élite)',
      'Ergonomie améliorée (+0,2 % par niveau, +10 % au niveau Élite)'
    ],
    elite: [
      'Visée stable pendant les 3 premières secondes, quelle que soit l’endurance',
      'Double le gain de maîtrise d’arme'
    ],
    raise: [
      'Toucher des ennemis, recharger et faire cycler l’arme avec des fusils d’assaut et carabines d’assaut'
    ],
    quests: ['Consolation Prize'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Assault_Rifles'
  },
  {
    id: 'bolt-action',
    name: 'Fusils à verrou',
    category: 'combat',
    summary: 'Maniement des fusils à verrou.',
    effects: [
      'Recharge plus rapide (+0,4 % par niveau, +20 % au niveau Élite)',
      'Changement d’arme plus rapide (+0,8 % par niveau, +40 % au niveau Élite)',
      'Recul réduit (−0,3 % par niveau, −15 % au niveau Élite)',
      'Ergonomie améliorée (+0,2 % par niveau, +10 % au niveau Élite)'
    ],
    elite: [
      'Visée stable pendant les 3 premières secondes, quelle que soit l’endurance',
      'Double le gain de maîtrise d’arme'
    ],
    raise: ['Toucher des ennemis, recharger et faire cycler l’arme avec des fusils à verrou'],
    quests: ['Shooter Born in Heaven', 'Psycho Sniper', 'Hunting Trip'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Bolt-action_Rifles'
  },
  {
    id: 'dmrs',
    name: 'Fusils de précision semi-automatiques',
    category: 'combat',
    summary: 'Maniement des fusils de tireur d’élite semi-automatiques (DMR).',
    effects: [
      'Recharge plus rapide (+0,4 % par niveau, +20 % au niveau Élite)',
      'Changement d’arme plus rapide (+0,8 % par niveau, +40 % au niveau Élite)',
      'Recul réduit (−0,3 % par niveau, −15 % au niveau Élite)',
      'Ergonomie améliorée (+0,2 % par niveau, +10 % au niveau Élite)'
    ],
    elite: [
      'Visée stable pendant les 3 premières secondes, quelle que soit l’endurance',
      'Double le gain de maîtrise d’arme'
    ],
    raise: ['Toucher des ennemis, recharger et faire cycler l’arme avec des DMR'],
    quests: ['The Guide', 'Consolation Prize'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/DMRs'
  },
  {
    id: 'hmgs',
    name: 'Mitrailleuses lourdes',
    category: 'combat',
    summary: 'Maniement des mitrailleuses lourdes.',
    effects: [
      'Recharge plus rapide (+0,4 % par niveau, +20 % au niveau Élite)',
      'Changement d’arme plus rapide (+0,8 % par niveau, +40 % au niveau Élite)',
      'Recul réduit (−0,3 % par niveau, −15 % au niveau Élite)',
      'Ergonomie améliorée (+0,2 % par niveau, +10 % au niveau Élite)'
    ],
    elite: [
      'Visée stable pendant les 3 premières secondes, quelle que soit l’endurance',
      'Double le gain de maîtrise d’arme'
    ],
    raise: [],
    quests: ['Consolation Prize', 'Getting Some Air', 'Unique Experience'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Heavy_Machine_Guns'
  },
  {
    id: 'lmgs',
    name: 'Mitrailleuses légères',
    category: 'combat',
    summary: 'Maniement des mitrailleuses légères.',
    effects: [
      'Recharge plus rapide (+0,4 % par niveau, +20 % au niveau Élite)',
      'Changement d’arme plus rapide (+0,8 % par niveau, +40 % au niveau Élite)',
      'Recul réduit (−0,3 % par niveau, −15 % au niveau Élite)',
      'Ergonomie améliorée (+0,2 % par niveau, +10 % au niveau Élite)'
    ],
    elite: [
      'Visée stable pendant les 3 premières secondes, quelle que soit l’endurance',
      'Double le gain de maîtrise d’arme'
    ],
    raise: [
      'Toucher des ennemis avec des mitrailleuses légères et des armes fixes, recharger et faire cycler l’arme'
    ],
    quests: ['Consolation Prize', 'Getting Some Air', 'Unique Experience'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Light_Machine_Guns'
  },
  {
    id: 'melee',
    name: 'Mêlée',
    category: 'combat',
    summary: 'Maniement des armes de mêlée.',
    effects: [
      'Recharge plus rapide (+0,4 % par niveau, +20 % au niveau Élite)',
      'Changement d’arme plus rapide (+0,8 % par niveau, +40 % au niveau Élite)',
      'Recul réduit (−0,3 % par niveau, −15 % au niveau Élite)',
      'Ergonomie améliorée (+0,2 % par niveau, +10 % au niveau Élite)'
    ],
    elite: [
      'Visée stable pendant les 3 premières secondes, quelle que soit l’endurance',
      'Double le gain de maîtrise d’arme'
    ],
    raise: ['Toucher des ennemis avec des armes de mêlée'],
    quests: ['Consolation Prize'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Melee'
  },
  {
    id: 'pistols',
    name: 'Pistolets',
    category: 'combat',
    summary: 'Maniement des pistolets.',
    effects: [
      'Recharge plus rapide (+0,4 % par niveau, +20 % au niveau Élite)',
      'Changement d’arme plus rapide (+0,8 % par niveau, +40 % au niveau Élite)',
      'Recul réduit (−0,3 % par niveau, −15 % au niveau Élite)',
      'Ergonomie améliorée (+0,2 % par niveau, +10 % au niveau Élite)'
    ],
    elite: [
      'Visée stable pendant les 3 premières secondes, quelle que soit l’endurance',
      'Double le gain de maîtrise d’arme'
    ],
    raise: ['Toucher des ennemis, recharger et faire cycler l’arme avec des pistolets'],
    quests: ['Consolation Prize', 'Special Equipment', 'Trophies'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Pistols'
  },
  {
    id: 'revolvers',
    name: 'Revolvers',
    category: 'combat',
    summary: 'Maniement des revolvers.',
    effects: [
      'Recharge plus rapide (+0,4 % par niveau, +20 % au niveau Élite)',
      'Changement d’arme plus rapide (+0,8 % par niveau, +40 % au niveau Élite)',
      'Recul réduit (−0,3 % par niveau, −15 % au niveau Élite)',
      'Ergonomie améliorée (+0,2 % par niveau, +10 % au niveau Élite)'
    ],
    elite: [
      'Visée stable pendant les 3 premières secondes, quelle que soit l’endurance',
      'Double le gain de maîtrise d’arme'
    ],
    raise: [
      'Toucher des ennemis et recharger avec des revolvers (et le fusil à pompe revolver MTs-255-12)'
    ],
    quests: ['Consolation Prize', 'Special Equipment', 'Trophies'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Revolvers'
  },
  {
    id: 'grenade-launchers',
    name: 'Lance-grenades',
    category: 'combat',
    summary: 'Maniement des lance-grenades.',
    effects: [
      'Recharge plus rapide (+0,4 % par niveau, +20 % au niveau Élite)',
      'Changement d’arme plus rapide (+0,8 % par niveau, +40 % au niveau Élite)',
      'Recul réduit (−0,3 % par niveau, −15 % au niveau Élite)',
      'Ergonomie améliorée (+0,2 % par niveau, +10 % au niveau Élite)'
    ],
    elite: [
      'Visée stable pendant les 3 premières secondes, quelle que soit l’endurance',
      'Double le gain de maîtrise d’arme'
    ],
    raise: ['Toucher des ennemis avec des lance-grenades sous le canon'],
    quests: ['Consolation Prize', 'The Art of Explosion', 'Escort'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Grenade_Launchers'
  },
  {
    id: 'shotguns',
    name: 'Fusils à pompe',
    category: 'combat',
    summary: 'Maniement et recul des fusils à pompe.',
    effects: [
      'Recharge plus rapide (+0,4 % par niveau, +20 % au niveau Élite)',
      'Changement d’arme plus rapide (+0,8 % par niveau, +40 % au niveau Élite)',
      'Recul réduit (−0,3 % par niveau, −15 % au niveau Élite)',
      'Ergonomie améliorée (+0,2 % par niveau, +10 % au niveau Élite)'
    ],
    elite: [
      'Visée stable pendant les 3 premières secondes, quelle que soit l’endurance',
      'Double le gain de maîtrise d’arme'
    ],
    raise: ['Toucher des ennemis, recharger et faire cycler l’arme avec des fusils à pompe'],
    quests: ['Consolation Prize', 'Silent Caliber'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Shotguns'
  },
  {
    id: 'smgs',
    name: 'Pistolets-mitrailleurs',
    category: 'combat',
    summary: 'Maniement des pistolets-mitrailleurs.',
    effects: [
      'Recharge plus rapide (+0,4 % par niveau, +20 % au niveau Élite)',
      'Changement d’arme plus rapide (+0,8 % par niveau, +40 % au niveau Élite)',
      'Recul réduit (−0,3 % par niveau, −15 % au niveau Élite)',
      'Ergonomie améliorée (+0,2 % par niveau, +10 % au niveau Élite)'
    ],
    elite: [
      'Visée stable pendant les 3 premières secondes, quelle que soit l’endurance',
      'Double le gain de maîtrise d’arme'
    ],
    raise: [
      'Toucher des ennemis, recharger et faire cycler l’arme avec des pistolets-mitrailleurs'
    ],
    quests: [
      'Insomnia',
      'Consolation Prize',
      'Intimidator',
      'Counteraction',
      'TerraGroup Employee'
    ],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Submachine_Guns'
  },
  {
    id: 'throwables',
    name: 'Armes de jet',
    category: 'combat',
    summary: 'Lancer les grenades plus loin et avec moins d’énergie.',
    effects: [
      'Lancer plus puissant (+0,5 % par niveau, +25 %)',
      'Énergie de lancer réduite (−1 % par niveau, −50 %)',
      'Lancer plus rapide'
    ],
    elite: [
      'Les armes de jet ne demandent plus d’énergie et la fatigue n’affecte plus leur précision'
    ],
    raise: ['Utiliser des armes de jet'],
    quests: ['Consolation Prize', 'The Huntsman Path - Control'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Throwables'
  },
  {
    id: 'troubleshooting',
    name: 'Dépannage',
    category: 'combat',
    summary: 'Résolution des incidents de tir.',
    effects: ['Résolution des incidents plus rapide (+0,5 % par niveau, +25 %)'],
    elite: [
      'Le type d’incident est identifié sans examiner l’arme',
      'Après avoir réparé un incident, 50 % de risque en moins d’en avoir un du même type (chargeur, durabilité de l’arme ou cartouche)'
    ],
    raise: ['Réparer des incidents de tir'],
    quests: [
      'Psycho Sniper',
      'Profitable Venture',
      'A Life Lesson',
      'Safety Guarantee',
      'Never Too Late To Learn',
      'Goals and Means',
      'Consolation Prize'
    ],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Troubleshooting'
  },
  {
    id: 'underbarrel',
    name: 'Lanceurs sous le canon',
    category: 'combat',
    summary: 'Maniement des lanceurs sous le canon.',
    effects: [
      'Recharge plus rapide (+0,4 % par niveau, +20 % au niveau Élite)',
      'Changement d’arme plus rapide (+0,8 % par niveau, +40 % au niveau Élite)',
      'Recul réduit (−0,3 % par niveau, −15 % au niveau Élite)',
      'Ergonomie améliorée (+0,2 % par niveau, +10 % au niveau Élite)'
    ],
    elite: [
      'Visée stable pendant les 3 premières secondes, quelle que soit l’endurance',
      'Double le gain de maîtrise d’arme'
    ],
    raise: [],
    quests: ['Consolation Prize', 'The Art of Explosion', 'Escort'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Underbarrel_Launchers'
  },
  {
    id: 'covert-movement',
    name: 'Déplacement furtif',
    category: 'practical',
    summary: 'Pas plus silencieux en se déplaçant lentement.',
    effects: [
      'Bruit des pas réduit sur les surfaces courantes (−1,2 % par niveau, −60 %)',
      'Bruit des pas réduit sur les surfaces peu courantes (−0,6 % par niveau, −30 %)',
      'Déplacement furtif plus rapide (+1 % par niveau, +50 %)',
      'Bruit des armes et de l’équipement réduit (−1,2 % par niveau, −60 %)'
    ],
    elite: ['Déplacement aussi silencieux sur toutes les surfaces (−60 % au total)'],
    raise: [
      'Avancer à moins de 25 % de la vitesse, l’icône de son sans aucune barre ; les points sont calculés quand tu t’arrêtes'
    ],
    quests: ['Connections Up North', 'The Huntsman Path - Sadist'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Covert_Movement'
  },
  {
    id: 'crafting',
    name: 'Fabrication',
    category: 'practical',
    summary: 'Moins de temps pour fabriquer, y compris les productions cycliques.',
    effects: [
      'Temps de fabrication réduit (−0,75 % par niveau, −37,5 %)',
      'Temps de production cyclique réduit, sauf la ferme de bitcoins (−0,75 % par niveau, −37,5 %)'
    ],
    elite: [
      'Possibilité de fabriquer jusqu’à deux objets différents en même temps dans une zone (Scav Case compris)'
    ],
    raise: [
      'Fabriquer dans la planque : 1,5 point par 8 heures de fabrication',
      '5 points par fabrication en alternant 2 recettes différentes dans le même module',
      'Répéter la même recette ne donne aucun point'
    ],
    quests: ['Get a Foothold', 'Never Too Late To Learn', 'Profit Retention', 'A Life Lesson'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Crafting'
  },
  {
    id: 'heavy-vests',
    name: 'Gilets lourds',
    category: 'practical',
    summary: 'Porter une armure lourde : moins de pénalité, dégâts contondants réduits.',
    effects: [
      'Pénalité de vitesse réduite avec une armure lourde (−0,5 % par niveau, −25 %)',
      'Dégâts contondants réduits sur les zones couvertes (−0,4 % par niveau, −20 %)',
      'Usure réduite avec les kits de réparation (−1 % par niveau, −50 %)'
    ],
    elite: [
      'Chance de dévier une balle avec une armure lourde',
      'Chance de ne pas user l’armure lors d’une réparation (50 %)'
    ],
    raise: [
      'Réparer des armures lourdes (acier, céramique, matériaux composites, titane) avec un kit de réparation d’armure : 0,4 point par 10 points réparés',
      'Recevoir des dégâts sur une armure lourde équipée : 0,01 point par point de durabilité'
    ],
    quests: ['Safety Guarantee', 'Profitable Venture'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Heavy_Vests'
  },
  {
    id: 'hideout-management',
    name: 'Gestion de la planque',
    category: 'practical',
    summary: 'Moins de carburant et de filtres consommés, bonus de la planque accrus.',
    effects: [
      'Bonus des zones de la planque accrus (+1 % par niveau, +50 %)',
      'Consommation de carburant, d’air et d’eau réduite (−0,5 % par niveau, −25 %)'
    ],
    elite: [
      '+2 emplacements pour les bidons de carburant, les filtres à eau et les filtres à air',
      '+2 à la limite de stockage de pièces de la ferme de bitcoins'
    ],
    raise: [
      'Améliorer des modules de la planque',
      'Consommer des ressources (carburant, etc.) de la planque',
      'Fabriquer dans la planque et utiliser la Scav Case'
    ],
    quests: ['The Choice', 'Profit Retention', 'A Life Lesson', 'Get a Foothold'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Hideout_Management'
  },
  {
    id: 'light-vests',
    name: 'Gilets légers',
    category: 'practical',
    summary: 'Porter une armure légère : moins de pénalité, dégâts de mêlée réduits.',
    effects: [
      'Pénalité de vitesse réduite avec une armure légère (−0,6 % par niveau, −30 %)',
      'Dégâts de mêlée réduits sur les zones couvertes (−0,6 % par niveau, −30 %)',
      'Usure réduite avec les kits de réparation (−0,8 % par niveau, −40 %)'
    ],
    elite: [
      'Les zones couvertes par une armure légère sont immunisées aux saignements',
      'Chance de ne pas user l’armure lors d’une réparation (50 %)'
    ],
    raise: [
      'Réparer des armures légères (aramide, aluminium, UHMWPE) avec un kit de réparation d’armure : 0,4 point par 10 points réparés',
      'Recevoir des dégâts sur une armure légère équipée : 0,02 point par point de durabilité'
    ],
    quests: ['Safety Guarantee', 'Profitable Venture'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Light_Vests'
  },
  {
    id: 'mag-drills',
    name: 'Exercices de chargeur',
    category: 'practical',
    summary: 'Charger, décharger et vérifier les chargeurs plus vite.',
    effects: [
      'Chargement des munitions plus rapide (+0,6 % par niveau, +30 %)',
      'Déchargement plus rapide (+0,6 % par niveau, +30 %)',
      'Vérification du chargeur par le menu contextuel plus rapide (+0,8 % par niveau, +40 %)',
      'Vérification du chargeur plus précise'
    ],
    elite: [
      'Le chargeur est vérifié instantanément quand il arrive dans l’inventaire',
      'Le chargement s’accélère à chaque cartouche chargée'
    ],
    raise: [
      'Vérifier des chargeurs en raid',
      'Charger et décharger des chargeurs en raid, y compris les tubes de fusils à pompe'
    ],
    quests: [
      'A Life Lesson',
      'Never Too Late To Learn',
      'Best Job in the World',
      'Escort',
      'Intimidator'
    ],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Mag_Drills'
  },
  {
    id: 'search',
    name: 'Fouille',
    category: 'practical',
    summary: 'Fouiller les corps et les conteneurs plus vite.',
    effects: ['Fouille plus rapide (+1 % par niveau, +50 %)'],
    elite: ['Fouille de deux conteneurs à la fois'],
    raise: ['Fouiller des conteneurs et des corps', 'Ramasser du butin au sol'],
    quests: ['Bullshit', 'Get a Foothold', 'Profit Retention', 'Night Sweep'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Search'
  },
  {
    id: 'surgery',
    name: 'Chirurgie',
    category: 'practical',
    summary: 'Chirurgie de terrain plus rapide et moins pénalisante.',
    effects: [
      'Chirurgie plus rapide (+0,4 % par niveau, +20 %)',
      'Pénalité de santé de la chirurgie réduite (−1 % par niveau, −50 %)'
    ],
    elite: [
      'Chirurgie plus rapide (+20 %, +40 % au total)',
      'Pénalité de santé réduite (−100 % au total : les membres reviennent avec toute leur santé)'
    ],
    raise: ['1,1 point par utilisation d’un kit chirurgical CMS ou Surv12 sur un membre détruit'],
    quests: ['Get a Foothold', 'Profit Retention', 'Beneath The Streets', 'Crisis'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Surgery'
  },
  {
    id: 'weapon-maintenance',
    name: 'Entretien des armes',
    category: 'practical',
    summary: 'Entretien et réparation des armes.',
    effects: [
      'Usure de l’arme réduite en tirant (−0,5 % par niveau, −25 %)',
      'Risque d’usure lors d’une réparation réduit (−1 % par niveau, −50 %)'
    ],
    elite: ['Risque d’usure réduit avec les kits de réparation (−50 %)'],
    raise: [
      'Réparer des armes dans la cachette avec un kit de réparation d’arme : 0,4 point par ~5 points de durabilité'
    ],
    quests: [
      'Safety Guarantee',
      'Consolation Prize',
      'Profitable Venture',
      'Goals and Means',
      'Calibration'
    ],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Weapon_Maintenance'
  },
  {
    id: 'attention',
    name: 'Attention',
    category: 'mental',
    summary: 'Fouille des conteneurs et examen d’objets plus rapides.',
    effects: [
      'Fouille de conteneurs plus rapide (+2 % par niveau, +100 %)',
      'Examen d’objets plus rapide (+2 % par niveau, +100 %)'
    ],
    elite: [
      'Double l’expérience gagnée en fouillant',
      'Chance de trouver instantanément un objet dans un conteneur (+50 %)'
    ],
    raise: [
      'Ramasser du butin au sol',
      'Découvrir du butin dans des conteneurs : 0,08 point par objet'
    ],
    quests: [
      'Get a Foothold',
      'Profit Retention',
      'Profitable Venture',
      'Safety Guarantee',
      'Silent Caliber',
      'Connections Up North'
    ],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Attention'
  },
  {
    id: 'charisma',
    name: 'Charisme',
    category: 'mental',
    summary: 'Réductions sur divers services.',
    effects: [
      'Remplacement d’une tâche opérationnelle moins cher (−0,1 % par niveau, −5 %)',
      'Soins après raid moins chers (−0,1 % par niveau, −5 %)',
      'Assurance moins chère (−0,1 % par niveau, −5 %)',
      'Extractions payantes moins chères (−0,1 % par niveau, −5 %)'
    ],
    elite: [
      'Réduction de 10 % sur la Scav Case',
      'Pénalité de réputation de Fence réduite de moitié (à partir de 6 de karma Scav)',
      'Une tâche opérationnelle quotidienne en plus'
    ],
    raise: [
      '10 % des points d’Intellect, 20 % des points d’Attention et de Perception sont aussi ajoutés au Charisme',
      'Utiliser la Scav Case : 0,4 point à chaque envoi',
      'Assurer son équipement : 0,4 point par tranche de 200 000 roubles dépensés'
    ],
    quests: [
      'Special Order',
      'A Life Lesson',
      'Antique Enthusiast',
      'Regulated Materials',
      'Never Too Late To Learn'
    ],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Charisma'
  },
  {
    id: 'intellect',
    name: 'Intellect',
    category: 'mental',
    summary: 'Examen d’objets, réparations plus efficaces.',
    effects: [
      'Examen d’objets plus rapide (+2 % par niveau, +100 %)',
      'Réparations plus efficaces (+2 % par niveau, +100 %)',
      'Durabilité du kit de réparation moins consommée (−0,5 % par niveau, −25 %)'
    ],
    elite: [
      'Compteur de munitions',
      'Deviner le contenu d’un conteneur sans le fouiller',
      'Plus besoin de manuel pour examiner un objet'
    ],
    raise: [
      'Fabriquer dans la planque',
      'Réparer une armure ou une arme avec un kit de réparation : 0,4 point par ~10 points de durabilité'
    ],
    quests: [
      'Shooter Born in Heaven',
      'A Life Lesson',
      'Setting Priorities',
      'Calibration',
      'Never Too Late To Learn'
    ],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Intellect'
  },
  {
    id: 'perception',
    name: 'Perception',
    category: 'mental',
    summary: 'Meilleure concentration de visée et détection du butin proche.',
    effects: ['Rayon de détection du butin accru (+2 % par niveau, +100 %)'],
    elite: ['Notification de proximité du butin'],
    raise: ['Ramasser tout type de butin'],
    quests: ['Profitable Venture', 'Safety Guarantee', 'Get a Foothold', 'Profit Retention'],
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Perception'
  }
]

/** Une arme (ou une famille d'armes de la même plateforme) et l'EXP à atteindre pour la maîtrise */
export interface MasteryWeapon {
  name: string
  /** EXP pour le niveau de maîtrise 2 */
  level2: number
  /** EXP pour le niveau de maîtrise 3 */
  level3: number
}

export interface MasteryCategory {
  id: string
  name: string
  /** Compétence de combat associée */
  skillId: string
  weapons: MasteryWeapon[]
}

/** Ce que donne la maîtrise d'une arme */
export const MASTERY_RULES = [
  'Plus tu utilises une arme, plus tu la maîtrises. 1 EXP par tir qui touche en raid en ligne ; une cartouche à plusieurs projectiles donne 1 EXP par projectile touchant.',
  'Les armes d’une même plateforme partagent leur maîtrise.',
  'Selon l’arme, le niveau 2 ou 3 donne une nouvelle animation de rechargement.',
  'Le niveau 3 permet de recharger en visant, pour toutes les armes de la catégorie.',
  'Au niveau Élite de la compétence de combat associée, le gain de maîtrise est doublé.'
]

/** Maîtrise d'armes : EXP à atteindre pour les niveaux 2 et 3, par arme (source : wiki Weapon mastery) */
export const MASTERY_CATEGORIES: MasteryCategory[] = [
  {
    id: 'assault-rifles',
    name: 'Fusils d’assaut',
    skillId: 'assault-rifles',
    weapons: [
      { name: 'ADAR 2-15', level2: 1600, level3: 2000 },
      { name: 'M4A1', level2: 1600, level3: 2000 },
      { name: 'HK 416', level2: 1600, level3: 2000 },
      { name: 'TX-15', level2: 1600, level3: 2000 },
      { name: 'AK-74', level2: 2000, level3: 2200 },
      { name: 'AK-100', level2: 2000, level3: 2200 },
      { name: 'RPK-16', level2: 2000, level3: 2200 },
      { name: 'RD-704', level2: 2000, level3: 2200 },
      { name: 'SAG AK', level2: 2000, level3: 2200 },
      { name: 'AKM', level2: 500, level3: 600 },
      { name: 'VPO', level2: 500, level3: 600 },
      { name: 'AKS-74U', level2: 275, level3: 350 },
      { name: 'AS VAL', level2: 275, level3: 500 },
      { name: 'ASh-12', level2: 175, level3: 400 },
      { name: 'AUG', level2: 350, level3: 500 },
      { name: 'MDR', level2: 450, level3: 600 },
      { name: 'HK G36', level2: 200, level3: 250 },
      { name: 'SA58', level2: 175, level3: 300 },
      { name: 'SCAR', level2: 350, level3: 500 },
      { name: 'MCX', level2: 150, level3: 200 },
      { name: 'MCX-SPEAR', level2: 350, level3: 500 },
      { name: 'NL545', level2: 600, level3: 1300 },
      { name: 'Mk47', level2: 600, level3: 1300 },
      { name: 'QBZ-191', level2: 200, level3: 250 },
      { name: 'Type 20', level2: 350, level3: 500 }
    ]
  },
  {
    id: 'assault-carbines',
    name: 'Carabines d’assaut',
    skillId: 'assault-rifles',
    weapons: [
      { name: 'AVT-40', level2: 200, level3: 250 },
      { name: 'SVT-40', level2: 200, level3: 250 },
      { name: 'RFB', level2: 250, level3: 400 },
      { name: 'SKS', level2: 200, level3: 300 },
      { name: 'SR-3M', level2: 275, level3: 500 },
      { name: 'VPO-101', level2: 75, level3: 150 },
      { name: 'VSK-94', level2: 275, level3: 500 },
      { name: '9A-91', level2: 275, level3: 500 }
    ]
  },
  {
    id: 'lmgs',
    name: 'Mitrailleuses légères',
    skillId: 'lmgs',
    weapons: [
      { name: 'M60', level2: 150, level3: 200 },
      { name: 'PKM', level2: 150, level3: 200 },
      { name: 'PKP', level2: 150, level3: 200 },
      { name: 'RPD', level2: 150, level3: 200 }
    ]
  },
  {
    id: 'smgs',
    name: 'Pistolets-mitrailleurs',
    skillId: 'smgs',
    weapons: [
      { name: 'KRISS Vector', level2: 300, level3: 450 },
      { name: 'MP5', level2: 200, level3: 250 },
      { name: 'MP7', level2: 550, level3: 800 },
      { name: 'MP9', level2: 150, level3: 175 },
      { name: 'MPX', level2: 150, level3: 200 },
      { name: 'P90', level2: 200, level3: 350 },
      { name: 'PP-19-01 Vityaz', level2: 175, level3: 350 },
      { name: 'Saiga-9', level2: 175, level3: 350 },
      { name: 'PP-91 Kedr', level2: 175, level3: 200 },
      { name: 'Klin', level2: 175, level3: 200 },
      { name: 'PPSh-41', level2: 175, level3: 200 },
      { name: 'SR-2M', level2: 200, level3: 350 },
      { name: 'STM-9', level2: 100, level3: 150 },
      { name: 'UMP 45', level2: 375, level3: 500 },
      { name: 'UZI', level2: 150, level3: 175 },
      { name: 'UZI PRO', level2: 150, level3: 175 }
    ]
  },
  {
    id: 'shotguns',
    name: 'Fusils à pompe',
    skillId: 'shotguns',
    weapons: [
      { name: 'AA-12', level2: 300, level3: 650 },
      { name: 'M3 Super 90', level2: 350, level3: 450 },
      { name: 'M590A1', level2: 100, level3: 200 },
      { name: 'M870', level2: 100, level3: 200 },
      { name: 'MP-133', level2: 150, level3: 200 },
      { name: 'MP-153', level2: 1500, level3: 2200 },
      { name: '155', level2: 1500, level3: 2200 },
      { name: 'MP-18', level2: 75, level3: 100 },
      { name: 'MP-43', level2: 150, level3: 250 },
      { name: 'MTs-255-12', level2: 75, level3: 150 },
      { name: 'Saiga-12K', level2: 300, level3: 650 },
      { name: 'TOZ-106', level2: 75, level3: 100 },
      { name: 'TOZ KS-23M', level2: 200, level3: 350 }
    ]
  },
  {
    id: 'dmrs',
    name: 'Fusils de précision semi-automatiques',
    skillId: 'dmrs',
    weapons: [
      { name: 'AK-50', level2: 200, level3: 300 },
      { name: 'HK G28', level2: 150, level3: 200 },
      { name: 'M1A', level2: 275, level3: 400 },
      { name: 'Mk-18', level2: 100, level3: 200 },
      { name: 'RSASS', level2: 175, level3: 300 },
      { name: 'SR-25', level2: 350, level3: 500 },
      { name: 'SVDS', level2: 250, level3: 300 },
      { name: 'VSS Vintorez', level2: 275, level3: 500 }
    ]
  },
  {
    id: 'bolt-action',
    name: 'Fusils à verrou',
    skillId: 'bolt-action',
    weapons: [
      { name: 'AXMC', level2: 150, level3: 200 },
      { name: 'DVL-10', level2: 100, level3: 175 },
      { name: 'M700', level2: 150, level3: 200 },
      { name: 'Mosin', level2: 200, level3: 250 },
      { name: 'MXLR', level2: 100, level3: 250 },
      { name: 'SV-98', level2: 100, level3: 175 },
      { name: 'T-5000M', level2: 75, level3: 125 },
      { name: 'TRG M10', level2: 150, level3: 200 },
      { name: 'VPO-215', level2: 125, level3: 250 }
    ]
  },
  {
    id: 'pistols',
    name: 'Pistolets',
    skillId: 'pistols',
    weapons: [
      { name: 'APS', level2: 75, level3: 100 },
      { name: 'APB', level2: 75, level3: 100 },
      { name: 'Desert Eagle', level2: 75, level3: 100 },
      { name: 'FN 5-7', level2: 125, level3: 225 },
      { name: 'Glock', level2: 100, level3: 125 },
      { name: 'M1911A1', level2: 75, level3: 100 },
      { name: 'M45A1', level2: 75, level3: 100 },
      { name: 'M9A3', level2: 75, level3: 100 },
      { name: 'MP-443 Grach', level2: 75, level3: 100 },
      { name: 'P226R', level2: 75, level3: 100 },
      { name: 'PB pistol', level2: 75, level3: 100 },
      { name: 'PL-15', level2: 75, level3: 100 },
      { name: 'PM pistol', level2: 75, level3: 100 },
      { name: 'SR-1MP Gyurza', level2: 75, level3: 125 },
      { name: 'TT pistol', level2: 75, level3: 100 },
      { name: 'USP .45', level2: 75, level3: 100 }
    ]
  },
  {
    id: 'revolvers',
    name: 'Revolvers',
    skillId: 'revolvers',
    weapons: [
      { name: 'Chiappa Rhino', level2: 75, level3: 100 },
      { name: 'RSh-12', level2: 100, level3: 125 }
    ]
  }
]

/** Règles de progression des compétences */
export const SKILL_RULES = [
  'Le niveau maximum est 51 (niveau Élite). Des stimulants et provisions peuvent le dépasser temporairement, jamais au-delà de 60.',
  'La plupart des compétences donnent un bonus unique au niveau Élite.',
  'Il faut 10 points pour le niveau 1, puis 10 de plus par niveau, plafonné à 100 points par niveau.',
  'Certaines quêtes donnent des niveaux de compétence : il peut être utile d’attendre le niveau 9 d’une compétence pour obtenir le maximum.'
]

/** Vitesse de progression selon les points déjà gagnés dans le raid pour une compétence */
export const LEVELING_SPEED: { after: string; percent: number }[] = [
  { after: 'Avant le premier point', percent: 129 },
  { after: 'Après le premier point', percent: 100 },
  { after: 'Après 4 points', percent: 45 },
  { after: 'Après 5 points', percent: 20 },
  { after: 'Après 6 points', percent: 9 },
  { after: 'Après 7 points', percent: 4 },
  { after: 'Après 8 points', percent: 1 }
]

/** Bonus et malus de progression des modules de la planque */
export const HIDEOUT_MODIFIERS = [
  'Champ de tir niveau 3 : +10 % sur les compétences de combat.',
  'Bibliothèque : +30 % sur les compétences pratiques.',
  'Unité de filtration d’air (avec un filtre FP-100) : +40 % sur les compétences physiques.',
  'Mur de la cachette défectueux, niveaux 2 à 5 : −3 % par niveau sur les compétences physiques (jusqu’à −12 %), supprimé au niveau 6.',
  'Panthéon : bonus sur les compétences de combat selon les plaques d’identité du camp adverse stockées.'
]
