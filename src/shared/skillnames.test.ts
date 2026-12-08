import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SKILL_FR } from './skillnames.ts'

// Identifiants de compétences vus dans les récompenses de quêtes et les prérequis de la planque
// (tarkov.dev) ; main/tarkovdata.test.ts vérifie la liste complète sur les données réelles.
const SEEN = [
  'AimDrills',
  'Assault',
  'AttachedLauncher',
  'Attention',
  'Charisma',
  'CovertMovement',
  'Crafting',
  'DMR',
  'Endurance',
  'HMG',
  'Health',
  'HeavyVests',
  'HideoutManagement',
  'Immunity',
  'Intellect',
  'LMG',
  'Launcher',
  'LightVests',
  'MagDrills',
  'Melee',
  'Metabolism',
  'Perception',
  'Pistol',
  'Revolver',
  'SMG',
  'Search',
  'Shotgun',
  'Sniper',
  'Strength',
  'StressResistance',
  'Surgery',
  'Throwing',
  'TroubleShooting',
  'Vitality',
  'WeaponTreatment'
]

test('SKILL_FR : toutes les compétences connues ont un nom français', () => {
  for (const id of SEEN) assert.ok(SKILL_FR[id], `nom français manquant pour ${id}`)
})

test('SKILL_FR : noms français non vides', () => {
  for (const [id, name] of Object.entries(SKILL_FR)) assert.ok(name.trim().length > 0, id)
})
