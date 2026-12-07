/**
 * Écrit le script de mise à jour (avec BOM, comme l'appli) dans le fichier donné.
 * Utilisé par .github/workflows/updater-script.yml pour le tester sur un vrai Windows.
 */
import { writeFileSync } from 'node:fs'
import { UPDATE_SCRIPT } from '../src/shared/updatescript.ts'

const out = process.argv[2]
if (!out) throw new Error('usage : node tools/write-update-script.ts <fichier.ps1>')
writeFileSync(out, `\uFEFF${UPDATE_SCRIPT}`, 'utf8')
