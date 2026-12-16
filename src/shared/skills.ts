/**
 * Compétences du jeu : liste (id, nom officiel français, catégorie, lien vers la page du wiki) et
 * valeurs numériques utilisées par les calculs. Aucun texte du wiki n'est recopié : les effets et
 * la façon de monter chaque compétence se lisent sur le wiki, via le lien.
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
  /** Page du wiki */
  wiki: string
}

export const SKILLS: Skill[] = [
  {
    id: 'endurance',
    name: 'Endurance',
    category: 'physical',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Endurance'
  },
  {
    id: 'health',
    name: 'Santé',
    category: 'physical',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Health'
  },
  {
    id: 'immunity',
    name: 'Immunité',
    category: 'physical',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Immunity'
  },
  {
    id: 'metabolism',
    name: 'Métabolisme',
    category: 'physical',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Metabolism'
  },
  {
    id: 'strength',
    name: 'Force',
    category: 'physical',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Strength'
  },
  {
    id: 'stress-resistance',
    name: 'Résistance au stress',
    category: 'physical',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Stress_Resistance'
  },
  {
    id: 'vitality',
    name: 'Vitalité',
    category: 'physical',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Vitality'
  },
  {
    id: 'aim-drills',
    name: 'Exercices de visée',
    category: 'combat',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Aim_Drills'
  },
  {
    id: 'assault-rifles',
    name: 'Fusils d’assaut',
    category: 'combat',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Assault_Rifles'
  },
  {
    id: 'bolt-action',
    name: 'Fusils à verrou',
    category: 'combat',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Bolt-action_Rifles'
  },
  {
    id: 'dmrs',
    name: 'Fusils de précision semi-automatiques',
    category: 'combat',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/DMRs'
  },
  {
    id: 'hmgs',
    name: 'Mitrailleuses lourdes',
    category: 'combat',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Heavy_Machine_Guns'
  },
  {
    id: 'lmgs',
    name: 'Mitrailleuses légères',
    category: 'combat',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Light_Machine_Guns'
  },
  {
    id: 'melee',
    name: 'Mêlée',
    category: 'combat',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Melee'
  },
  {
    id: 'pistols',
    name: 'Pistolets',
    category: 'combat',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Pistols'
  },
  {
    id: 'revolvers',
    name: 'Revolvers',
    category: 'combat',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Revolvers'
  },
  {
    id: 'grenade-launchers',
    name: 'Lance-grenades',
    category: 'combat',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Grenade_Launchers'
  },
  {
    id: 'shotguns',
    name: 'Fusils à pompe',
    category: 'combat',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Shotguns'
  },
  {
    id: 'smgs',
    name: 'Pistolets-mitrailleurs',
    category: 'combat',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Submachine_Guns'
  },
  {
    id: 'throwables',
    name: 'Armes de jet',
    category: 'combat',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Throwables'
  },
  {
    id: 'troubleshooting',
    name: 'Dépannage',
    category: 'combat',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Troubleshooting'
  },
  {
    id: 'underbarrel',
    name: 'Lanceurs sous le canon',
    category: 'combat',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Underbarrel_Launchers'
  },
  {
    id: 'covert-movement',
    name: 'Déplacement furtif',
    category: 'practical',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Covert_Movement'
  },
  {
    id: 'crafting',
    name: 'Fabrication',
    category: 'practical',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Crafting'
  },
  {
    id: 'heavy-vests',
    name: 'Gilets lourds',
    category: 'practical',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Heavy_Vests'
  },
  {
    id: 'hideout-management',
    name: 'Gestion de la planque',
    category: 'practical',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Hideout_Management'
  },
  {
    id: 'light-vests',
    name: 'Gilets légers',
    category: 'practical',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Light_Vests'
  },
  {
    id: 'mag-drills',
    name: 'Exercices de chargeur',
    category: 'practical',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Mag_Drills'
  },
  {
    id: 'search',
    name: 'Fouille',
    category: 'practical',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Search'
  },
  {
    id: 'surgery',
    name: 'Chirurgie',
    category: 'practical',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Surgery'
  },
  {
    id: 'weapon-maintenance',
    name: 'Entretien des armes',
    category: 'practical',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Weapon_Maintenance'
  },
  {
    id: 'attention',
    name: 'Attention',
    category: 'mental',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Attention'
  },
  {
    id: 'charisma',
    name: 'Charisme',
    category: 'mental',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Charisma'
  },
  {
    id: 'intellect',
    name: 'Intellect',
    category: 'mental',
    wiki: 'https://escapefromtarkov.fandom.com/wiki/Intellect'
  },
  {
    id: 'perception',
    name: 'Perception',
    category: 'mental',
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

/** Maîtrise d'armes : EXP à atteindre pour les niveaux 2 et 3, par arme  */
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
