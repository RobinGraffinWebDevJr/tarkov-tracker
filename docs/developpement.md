# Développement

## Prérequis

- Node.js récent et npm.
- Windows, macOS ou Linux pour développer ; le build Windows se fait depuis Windows ou la CI.

## Commandes

```
npm install
npm run dev          # lance l'appli en développement
npm test             # tests de la logique partagée (node --test)
npm run typecheck    # TypeScript, parties main/preload et renderer
npm run lint
npm run format
npm run build        # typecheck puis build
npm run build:win    # exécutable portable Windows
```

Pile : Electron, electron-vite, React 19, TypeScript. OCR : tesseract.js.

## Organisation du code

| Dossier            | Rôle                                                                                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/main`         | Processus principal Electron : téléchargement et cache des données (`quests`, `maps`, `prices`), progression, suivi des logs, raccourci prix, scan, mises à jour.  |
| `src/preload`      | Pont sécurisé (`window.api`) entre le processus principal et l'interface.                                                                                          |
| `src/renderer/src` | Interface React : une page par onglet dans `pages/`, composants partagés dans `components/`.                                                                       |
| `src/shared`       | Logique **pure**, sans Electron, testée avec `node --test` : calculs de planque, statut des quêtes, liste à garder, classes d'objets, analyse des logs, prérequis. |
| `src/shared/story` | Données et logique de l'histoire : un fichier par chapitre dans `chapters/`, positions dans `places.ts`.                                                           |
| `resources`        | Icône et données de langue de l'OCR.                                                                                                                               |

Règle : toute logique testable va dans `src/shared`, avec son fichier `.test.ts` à côté.

## Ajouter ou corriger un chapitre d'histoire

Les chapitres sont des données dans `src/shared/story/chapters/`. Chaque étape a un `id` stable :
**ne le change jamais**, il sert de clé dans la progression sauvegardée. Pour placer une étape sur
une carte, ajoute un lieu dans `places.ts` (précision `exact` ou `secteur`) et référence-le avec
`place:`. Cite le wiki en source et vérifie les coordonnées sur la carte.

## Ajouter des images de lieux pour une quête

Les images se déclarent dans `src/shared/questmedia.ts` (identifiant de la quête, dossier, légendes).
Ne commite **pas** d'images du wiki : elles sont protégées. L'appli lit celles que l'utilisateur
enregistre dans `Documents/Tarkov Tracker/images-quetes`.

## Tests

`npm test` lance tous les `*.test.ts` de `src/shared`. Ajoute un test pour toute nouvelle logique
partagée.

## Publication

L'exécutable Windows est un portable publié dans les Releases GitHub avec son empreinte SHA-256
(`tarkov-tracker-windows-x64.exe`). La version vient de `package.json`.
