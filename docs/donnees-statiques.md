# Données écrites à la main et campagnes de mise à jour

Une partie du tracker ne vient pas de tarkov.dev : elle est écrite dans le code, à partir du wiki
ou de relevés, et **vieillit à chaque patch**. Cette page dit ce qui est concerné, comment le
contrôler et quoi faire quand une donnée est en retard.

## Contrôler : `npm run check-data`

Le script `tools/check-data.ts` :

1. sonde chaque source distante (joignable, bloquée par un pare-feu, forme attendue) ;
2. lit la date de dernière modification des pages du wiki dont dépend chaque donnée ;
3. lit le dernier build du jeu dans le changelog du wiki ;
4. liste les données écrites à la main qui sont **à revérifier** et pourquoi.

Options : `--strict` (échoue aussi s'il y a des données à revérifier), `--json` (sortie lisible
par une machine). Il s'annonce par un User-Agent honnête : un faux navigateur est refusé (403) par
tarkov.dev et le wiki. Si une source répond « BLOQUÉ », ce n'est ni une panne ni une donnée
absente : réessayer plus tard, ne jamais contourner le pare-feu.

Ce qu'un script **peut** vérifier : joignabilité et forme de tarkov.dev, date de modification des
pages du wiki, build du jeu. Ce qu'il **ne peut pas** vérifier : le contenu (chiffres des
compétences, noms des chapitres, positions, images). Pour cela, il faut une campagne.

## Le registre

`src/shared/datasources.ts` (`STATIC_DATA`) : une fiche par donnée avec sa source, sa méthode
(`auto` ou `manual`), la **date de vérification**, le **build** du jeu relevé, la **cadence** en
jours et la campagne à suivre. Une donnée est « à revérifier » quand :

- la cadence est dépassée ;
- une page du wiki a été modifiée **après** la date de vérification ;
- le build du jeu a changé depuis le build noté (si un build est noté).

**À la fin d'une campagne**, mettre à jour `verifiedAt` (et `gameBuild`, le dernier build affiché
par `npm run check-data`) dans la fiche, puis relancer le script.

## Dans l'appli

Les pages Compétences et Histoire affichent un bandeau quand leur donnée écrite à la main est à
revérifier : un build du jeu plus récent que celui noté dans le registre (build lu dans le changelog
du wiki, onglet « Nouveautés du jeu »), ou la cadence dépassée. Les révisions des pages du wiki ne
sont lues que par le script. Rien n'est affiché tant que tout est à jour.

## Campagnes

Déclenchement commun : le script signale la donnée, ou un nouveau build majeur est annoncé dans
le changelog (page « Nouveautés » du tracker). Chaque campagne se termine par la mise à jour de la
fiche du registre et `npm test`.

### `competences` — compétences et maîtrise d'armes (`skills.ts`, `skillnames.ts`)

1. Ouvrir « Character skills » et « Weapon mastery » sur le wiki ; relever les pages modifiées depuis `verifiedAt`.
2. `npm run check-data` compare déjà la liste des compétences et les seuils de maîtrise d'armes à l'API tarkov.dev (endpoint items) : corriger les écarts, et classer toute compétence nouvelle (à afficher, ou à ajouter à `SKILLS_NOT_LISTED` de `shared/skillcheck.ts`). Le reste (liens vers les pages du wiki, armes de maîtrise) se vérifie à la main.
3. Corriger `skills.ts` (noms français, catégories, seuils ; aucun texte du wiki, seulement des liens), ajouter les nouvelles compétences à `skillnames.ts` (clé = identifiant tarkov.dev).
4. `npm test` (`skillnames.test.ts`, `skills.test.ts`).

### `histoire` — chapitres (`story/model.ts`, `story/chapters.ts`)

1. Vérifier que les 10 chapitres, leurs noms français officiels (tarkov.dev), leur ordre, leurs maps et leurs liens wiki sont à jour ; signaler un chapitre ajouté par BSG.
2. Ne recopier aucun texte du wiki (CC BY-NC-SA) : seulement des liens.
3. `npm run check-data` signale toute section nouvelle de l'API tarkov.dev (« HISTOIRE PUBLIÉE ? » si le nom évoque l'histoire) : dans ce cas, comparer les noms avec l'API et préférer l'API.
4. `npm test` (`story.test.ts`).

### `positions` — lieux d'histoire (`story/places.ts`)

1. Pour les lieux « secteur » ou « approximatif », chercher une coordonnée publiée (porte à clé, extract, carte interactive).
2. Ne jamais marquer « exact » sans source ; conserver le champ `source`.
3. `npm test` (`places.test.ts`).

### `traductions` — dictionnaire FR (`fr/dictionary.ts`, `questfr.ts`)

1. `npm run check-data -- --verbose` liste les textes de quêtes encore en anglais chez tarkov.dev et non traduits par le tracker.
2. Retirer les entrées que tarkov.dev traduit maintenant ; ajouter les nouvelles.
3. `npm test` (`questfr.test.ts`).

### `cartes` — bounds et rotation (`main/maps.ts`)

1. `npm run check-data` compare la pose (rotation, bounds, calque) à la carte interactive tarkov.dev ; reporter les écarts dans `src/shared/mapviews.ts`. Les écarts voulus (Brise-glace) sont dans `KNOWN_DEVIATIONS`.
2. Vérifier visuellement un repère connu (extract) sur chaque carte modifiée.
3. `npm test` (`mapview.test.ts`).

### `objets` — classes d'armure, filtre des boss (`itemtier.ts`, `bossicons.ts`)

1. Relire les seuils (classes 1 à 6, paliers de pénétration) dans le wiki.
2. Contrôler que le filtre des boss garde bien les portraits attendus (aucun garde ni infecté).
3. `npm test` (`itemtier.test.ts`, `bossicons.test.ts`).

### `images-quetes` — légendes (`questmedia.ts`)

1. Vérifier que les quêtes citées existent toujours et que le lieu décrit n'a pas changé.
2. Les images du wiki ne sont pas livrées : seules les légendes et noms de fichiers sont à jour.
3. `npm test`.
