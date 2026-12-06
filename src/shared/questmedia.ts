/**
 * Images de lieux de quête : où déposer ou récupérer un objet, avec légende.
 * Les captures viennent du wiki ; elles ne sont pas livrées avec l'appli (droits). Le joueur les
 * enregistre dans le dossier de la quête, sous le nom de fichier indiqué.
 */

export interface QuestImage {
  /** Nom du fichier attendu dans le dossier de la quête (sans extension) */
  file: string
  caption: string
}

export interface QuestMediaSet {
  /** Dossier dans « Documents/Tarkov Tracker/images-quetes » */
  folder: string
  /** Page du wiki où se trouvent les images */
  wikiUrl: string
  images: QuestImage[]
}

/** Par identifiant de quête tarkov.dev */
export const QUEST_MEDIA: Record<string, QuestMediaSet> = {
  // Rupture de contrat (Ragman) : cacher 4 objets sur les échafaudages de l'usine des Douanes
  '675c085d59b0575973005f52': {
    folder: 'rupture-de-contrat',
    wikiUrl: 'https://escapefromtarkov.fandom.com/wiki/Break_the_Deal',
    images: [
      { file: 'carte', caption: 'Emplacement indiqué sur la carte' },
      { file: 'echafaudages', caption: "Les échafaudages de l'usine industrielle" },
      {
        file: 'lunette',
        caption: 'Lunette SpecterDR : 1er étage, près des caisses dans le coin éloigné'
      },
      { file: 'chargeur', caption: 'Chargeur DVL-10 : 2e étage, dans la caisse cassée' },
      {
        file: 'munitions',
        caption: 'Boîte de munitions : 3e étage, près de la caisse à côté des escaliers'
      },
      { file: 'fusil', caption: 'DVL-10 : 3e étage, près des caisses dans le coin éloigné' }
    ]
  }
}
