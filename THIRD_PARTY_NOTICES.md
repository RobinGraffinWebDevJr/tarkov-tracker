# Contenus tiers

La licence MIT du dépôt ([LICENSE](LICENSE)) couvre **le code de ce dépôt uniquement**. Les éléments
ci-dessous ont leurs propres licences.

## Cartes SVG des maps (non livrées)

- Source : [the-hideout/tarkov-dev-svg-maps](https://github.com/the-hideout/tarkov-dev-svg-maps),
  distribuées via `assets.tarkov.dev`.
- Licence : **CC BY-NC-SA 4.0** (attribution, usage non commercial, partage dans les mêmes
  conditions), avec interdiction de les utiliser dans des logiciels de triche.
- Usage : l'appli les **télécharge à l'exécution** et les garde en cache sur l'ordinateur de
  l'utilisateur. Elles ne sont ni dans le dépôt ni dans l'installateur. L'appli est gratuite et
  non commerciale. Auteurs : the-hideout et contributeurs, voir le dépôt source.

## Données et images du jeu (non livrées)

Noms, quêtes, prix, icônes et portraits proviennent de [tarkov.dev](https://tarkov.dev) et sont
téléchargés à l'exécution. Le contenu du jeu appartient à Battlestate Games. Ce projet n'est ni
affilié ni approuvé par Battlestate Games.

## Wiki Escape from Tarkov

Aucun texte ni image du wiki (CC BY-NC-SA) n'est inclus : l'appli ne contient que des liens vers ses
pages.

## Polices (livrées)

Paquets `@fontsource/*` (Courier Prime, Inter, Oswald, Rajdhani, Saira Condensed, Share Tech Mono,
Special Elite) : licence **SIL Open Font License 1.1**.

## Reconnaissance de texte (livrée)

- [tesseract.js](https://github.com/naptha/tesseract.js) : licence **Apache 2.0**.
- Modèle de langue française de Tesseract (`resources/`) : licence **Apache 2.0**.

Les autres dépendances npm gardent leur propre licence (voir `package.json` et `node_modules`).
