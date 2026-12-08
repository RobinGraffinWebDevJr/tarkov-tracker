/**
 * Lieux de l'histoire placés sur les cartes, en coordonnées du jeu (x, z).
 *
 * Seulement des positions vérifiées :
 * - exact : porte à clé, extract ou transit des données tarkov.dev, ou objet de quête placé par le
 *   mod ManimalTerminal (MIT), recoupé avec la description du wiki ;
 * - secteur : lieu nommé de la carte interactive tarkov.dev (le repère montre la zone, pas l'objet).
 * - approx : estimation faute de coordonnée publiée (le texte de la quête situe le lieu par rapport à un
 *   repère connu) ; affichée comme « approximatif », jamais comme une donnée vérifiée.
 * Une étape sans lieu vérifié n'a pas de repère : elle reste dans la liste de la map, avec sa description.
 */

export type PlacePrecision = 'exact' | 'secteur' | 'approx'

/** Libellé affiché pour chaque niveau de précision (« exact » n'a pas de mention particulière) */
export const PRECISION_LABEL: Record<PlacePrecision, string> = {
  exact: 'position exacte',
  secteur: 'secteur',
  approx: 'approximatif'
}

export interface StoryPlace {
  map: string
  x: number
  z: number
  precision: PlacePrecision
  label: string
  source: string
}

const LOCK = 'Porte à clé (tarkov.dev)'
const EXTRACT = 'Extract / transit (tarkov.dev)'
const LABEL = 'Lieu nommé de la carte tarkov.dev'
const MOD = 'Objet de quête (mod ManimalTerminal, recoupé avec le wiki)'

const p = (
  map: string,
  x: number,
  z: number,
  precision: PlacePrecision,
  label: string,
  source: string
): StoryPlace => ({ map, x, z, precision, label, source })

export const PLACES = {
  // Douanes
  'customs:dorms': p('customs', 200, 150, 'secteur', 'Dortoirs', LABEL),
  'customs:dorm-110': p('customs', 231.1, 159.4, 'exact', 'Chambre 110 (dortoir 2 étages)', LOCK),
  'customs:dorm-314': p(
    'customs',
    180.7,
    183.7,
    'exact',
    'Chambre 314 marquée (dortoir 3 étages)',
    LOCK
  ),
  'customs:director': p('customs', 96, -58.4, 'exact', "Bureau du directeur d'entreprise", LOCK),
  'customs:reshala': p('customs', 86.6, -107.1, 'exact', 'Baraquement de Reshala', LOCK),

  // Bois
  'woods:ryabina': p(
    'woods',
    -6.2,
    -75.6,
    'approx',
    'Scierie (l’avant-poste Ryabina est au nord)',
    'Estimation : le wiki place Ryabina au nord de la scierie ; repère = cabane centrale (zone de quête tarkov.dev)'
  ),
  'woods:plane-recorder': p(
    'woods',
    -254.8,
    -33,
    'exact',
    'Avion écrasé : enregistreur de vol',
    MOD
  ),
  'woods:plane-case': p(
    'woods',
    -248.9,
    -23.9,
    'exact',
    'Avion écrasé : mallette blindée (cockpit)',
    MOD
  ),
  'woods:convoy': p('woods', 200, -606, 'secteur', 'Convoi', LABEL),
  'woods:cultist-village': p('woods', -80, -680, 'secteur', 'Village des cultistes', LABEL),
  'woods:zb-016': p('woods', -389.2, 11, 'exact', 'Extract ZB-016', EXTRACT),
  'woods:friendship-bridge': p('woods', 93.2, -844, 'exact', "Pont de l'amitié (Co-op)", EXTRACT),
  'woods:usec-camp': p('woods', 290, -475, 'secteur', 'Camp USEC', LABEL),

  // Littoral
  'shoreline:gwagon': p('shoreline', 336.6, 317.1, 'exact', 'SUV Classe G : clé USB', MOD),
  'shoreline:chairman': p(
    'shoreline',
    409.1,
    -39.7,
    'exact',
    "Maison du président : clé USB d'Elektronik",
    MOD
  ),
  'shoreline:tunnel': p('shoreline', 376.4, 319.2, 'exact', 'Extract Tunnel', EXTRACT),
  'shoreline:island': p('shoreline', 216, 424, 'secteur', 'Île', LABEL),
  'shoreline:resort': p('shoreline', -258, -71, 'secteur', 'Station thermale', LABEL),
  'shoreline:resort-east': p(
    'shoreline',
    -329,
    -83,
    'secteur',
    'Station thermale, aile est',
    LABEL
  ),
  'shoreline:knossos': p(
    'shoreline',
    -197,
    -80,
    'exact',
    'Porte Knossos LLC (sous-sol aile ouest)',
    LOCK
  ),
  'shoreline:labyrinth': p(
    'shoreline',
    -195.1,
    -82.9,
    'exact',
    'Transit vers le Labyrinthe',
    EXTRACT
  ),
  'shoreline:pier': p('shoreline', -339, 525, 'secteur', 'Jetée', LABEL),
  'shoreline:icebreaker': p(
    'shoreline',
    -315.7,
    525.7,
    'exact',
    'Transit vers le Brise-glace (aéroglisseur)',
    EXTRACT
  ),
  'shoreline:radio-tower': p('shoreline', -709, 94, 'secteur', 'Tour radio (Sordi)', LABEL),
  'shoreline:terminal': p(
    'shoreline',
    -965.6,
    373.8,
    'exact',
    'Accès au Terminal (interphone sur la tour de guet juste avant)',
    EXTRACT
  ),

  // Phare
  'lighthouse:lightkeeper': p(
    'lighthouse',
    382,
    496,
    'secteur',
    'Île de Lightkeeper (phare)',
    LABEL
  ),
  'lighthouse:island-stash': p(
    'lighthouse',
    328.6,
    487.2,
    'exact',
    "Planque de l'île (salle de Lightkeeper)",
    LOCK
  ),
  'lighthouse:train-yard': p('lighthouse', -30, -882, 'secteur', 'Gare de fret', LABEL),
  'lighthouse:icebreaker': p(
    'lighthouse',
    147.4,
    -182.6,
    'exact',
    'Transit vers le Brise-glace (aéroglisseur)',
    EXTRACT
  ),

  // Échangeur
  'interchange:idea': p(
    'interchange',
    -34,
    -235,
    'secteur',
    'IDEA (centre commercial ULTRA)',
    LABEL
  ),
  'interchange:power-station': p(
    'interchange',
    -186,
    -319,
    'secteur',
    'Centrale électrique',
    LABEL
  ),
  'interchange:kord': p(
    'interchange',
    -203.9,
    -355.4,
    'exact',
    "Station 14-4 KORD (porte du badge d'Arshavin)",
    LOCK
  ),

  'interchange:gnezdo': p(
    'interchange',
    -110,
    -277,
    'approx',
    'Avant-poste Gnezdo (entre IDEA et la centrale électrique)',
    'Estimation : le wiki le place à l’est d’ULTRA, un guide derrière IDEA et la centrale ; milieu des deux repères'
  ),

  // Rues de Tarkov
  'streets:post-office': p('streets-of-tarkov', 42, 97, 'secteur', 'Bureau de poste', LABEL),
  'streets:rus-post-car': p(
    'streets-of-tarkov',
    23.2,
    107.5,
    'exact',
    'Voiture de la Poste russe (coffre)',
    LOCK
  ),
  'streets:lexos': p('streets-of-tarkov', 66, 305, 'secteur', 'Concession LexOs', LABEL),
  'streets:cardinal': p(
    'streets-of-tarkov',
    99,
    -71,
    'secteur',
    "Complexe d'appartements Cardinal",
    LABEL
  ),
  'streets:ap-apartment': p(
    'streets-of-tarkov',
    132,
    -24.7,
    'exact',
    "Appartement d'A.P. (Cardinal)",
    LOCK
  ),
  'streets:ap-hidden': p(
    'streets-of-tarkov',
    145.2,
    -36.1,
    'exact',
    "Pièce cachée d'A.P. (badge vert)",
    LOCK
  ),
  'streets:cult-victim': p(
    'streets-of-tarkov',
    -57.5,
    -145.7,
    'exact',
    'Appartement de la victime des cultistes',
    LOCK
  ),
  'streets:zmeisky-3': p(
    'streets-of-tarkov',
    101.2,
    129.4,
    'exact',
    'Zmeisky 3, appartement 7',
    LOCK
  ),
  'streets:chekannaya': p(
    'streets-of-tarkov',
    111,
    251,
    'secteur',
    'Rue Chekannaya (immeuble 13)',
    LABEL
  ),
  'streets:mysterious-room': p(
    'streets-of-tarkov',
    186.2,
    227.4,
    'exact',
    'Pièce mystérieuse marquée',
    LOCK
  ),
  'streets:abandoned-factory': p(
    'streets-of-tarkov',
    -133.5,
    272.9,
    'exact',
    'Usine abandonnée, pièce marquée',
    LOCK
  ),
  'streets:elektronik': p(
    'streets-of-tarkov',
    226.7,
    68,
    'exact',
    "Appartement d'Elektronik",
    LOCK
  ),
  'streets:lab-transit': p(
    'streets-of-tarkov',
    209.5,
    82.4,
    'exact',
    'Transit vers le Labo',
    EXTRACT
  ),

  // Base militaire
  'reserve:white-king': p('reserve', -50, 16, 'secteur', 'Roi blanc', LABEL),
  'reserve:black-bishop': p('reserve', -140, -14, 'secteur', 'Fou noir', LABEL),
  'reserve:rb-bk': p('reserve', -157.9, 72.9, 'exact', 'Pièce marquée RB-BK', LOCK),
  'reserve:rb-vo': p('reserve', 189.7, -224.8, 'exact', 'Pièce marquée RB-VO', LOCK),
  'reserve:rb-pkpm': p(
    'reserve',
    -120.2,
    27.7,
    'exact',
    'Pièce marquée RB-PKPM (souterrain)',
    LOCK
  ),
  'reserve:rb-pkpts': p('reserve', -99.6, 16.6, 'exact', 'Pièce RB-PKPTS (souterrain)', LOCK),
  'reserve:scav-lands': p('reserve', -127.9, -142.6, 'exact', 'Territoires scavs (Co-op)', EXTRACT),
  'reserve:woods-transit': p('reserve', 216, -202.4, 'exact', 'Transit vers les Bois', EXTRACT),

  // Usine
  'factory:storage': p(
    'factory',
    -20.4,
    44.1,
    'exact',
    'Salle de stockage TerraGroup (badge)',
    LOCK
  ),
  'factory:lab-transit': p('factory', -27, -42.8, 'exact', 'Transit vers le Labo', EXTRACT),

  // Point zéro
  'ground-zero:terragroup': p('ground-zero', -50, 0, 'secteur', 'Siège TerraGroup', LABEL),
  'ground-zero:science-office': p(
    'ground-zero',
    -18,
    58.5,
    'exact',
    'Bureau scientifique TerraGroup',
    LOCK
  ),
  'ground-zero:skyside': p('ground-zero', 150, 1, 'secteur', "Centre d'affaires Skyside", LABEL),

  // Terminal
  'terminal:bd-door': p(
    'terminal',
    69,
    -156.3,
    'exact',
    'Passage de service (badge Black Division)',
    LOCK
  ),
  'terminal:pier-door': p('terminal', -258.8, 340.9, 'exact', 'Porte de la jetée', LOCK),
  // Labyrinthe (portes à clé tarkov.dev : la salle porte le nom de sa clé)
  'labyrinth:torture': p('the-labyrinth', 18, 7, 'exact', 'Salle de torture', LOCK),
  'labyrinth:observation': p('the-labyrinth', 9, 8, 'exact', "Salle d'observation", LOCK),
  // Brise-glace : portes à badge (calage de la carte à quelques mètres près)
  'icebreaker:engine-door': p(
    'icebreaker',
    10,
    26,
    'exact',
    'Porte de la salle des machines (badge)',
    LOCK
  ),
  'icebreaker:c1-door': p('icebreaker', -5, 28, 'exact', 'Porte du compartiment C-1 (badge)', LOCK),
  'icebreaker:c1-room': p('icebreaker', -5, 28, 'secteur', 'Compartiment C-1', LOCK),
  'icebreaker:c3-door': p('icebreaker', 11, 42, 'secteur', 'Compartiment C-3 (badge)', LOCK),
  // Centre des 9 portes à badge des quartiers de l'équipage
  'icebreaker:crew-quarters': p('icebreaker', 0, 33, 'secteur', "Quartiers de l'équipage", LOCK),
  // Labo : porte à clé du bureau de la direction
  'lab:manager-office': p(
    'the-lab',
    -165,
    -343.5,
    'secteur',
    'Bureau du manager des laboratoires',
    LOCK
  )
} satisfies Record<string, StoryPlace>

export type PlaceId = keyof typeof PLACES

export const placeOf = (id: string | undefined): StoryPlace | null =>
  id && Object.hasOwn(PLACES, id) ? PLACES[id as PlaceId] : null
