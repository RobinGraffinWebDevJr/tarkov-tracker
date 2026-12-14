import { useState } from 'react'
import Modal from './Modal'
import ProfileBar from './ProfileBar'
import TrackerImport from './TrackerImport'
import DataImport from './DataImport'

/** Étape à retrouver après le rechargement qui suit un import de fichier */
const RESUME = 'onboardingStep'

const TOUR: { title: string; text: string; example: string }[] = [
  {
    title: 'Tes quêtes',
    text: 'Dans « Quêtes », passe en « en cours » celles que tu as en jeu. Terminer une quête coche aussi tout ce qu’il fallait faire avant.',
    example:
      'Exemple : marque ta quête du moment « en cours », puis clique sur « Voir sur la carte ».'
  },
  {
    title: 'Avant le raid',
    text: '« Maps » montre extracts, transits, boss et quêtes. « Parcours » regroupe tes quêtes en raids.',
    example:
      'Exemple : sur Douanes, coche « Tracé du raid » et « Mon spawn », puis clique où tu apparais.'
  },
  {
    title: 'Au retour',
    text: '« Planque » et « À garder » disent quels objets conserver ; « Marché » donne les prix.',
    example: 'Exemple : avant de vendre, cherche l’objet dans « À garder ».'
  },
  {
    title: 'En jeu',
    text: 'En fenêtré sans bordure, le raccourci de l’onglet « Prix » affiche le prix de l’objet survolé.',
    example: 'Exemple : active le raccourci, survole un objet dans ton stash, appuie sur la touche.'
  },
  {
    title: 'Besoin d’aide',
    text: 'Les « ? » en surbrillance expliquent chaque fonction ; l’onglet « Aide » suit ce qu’il te reste à découvrir. En bas du menu : sauvegarder tes données et signaler un bug.',
    example: 'Tu peux revoir ce tuto depuis l’onglet « Aide ».'
  }
]

/** Premier lancement : les réglages du joueur, sa progression, puis le tour de l'appli */
export default function Onboarding({
  tourOnly,
  onClose
}: {
  tourOnly: boolean
  onClose: () => void
}): React.JSX.Element {
  const setup = tourOnly ? 0 : 2
  const [step, setStep] = useState(() =>
    tourOnly ? 0 : Number(sessionStorage.getItem(RESUME)) || 0
  )
  const total = setup + TOUR.length
  const slide = TOUR[step - setup]
  const title = slide
    ? slide.title
    : step === 0
      ? 'Bienvenue : ton personnage'
      : 'Reprendre ta progression'
  return (
    <Modal title={title} onClose={onClose}>
      <p className="muted small">
        Étape {step + 1} sur {total}
      </p>
      {!slide && step === 0 && (
        <>
          <p>Choisis ton mode de jeu (les progressions sont séparées), ton niveau et ta faction.</p>
          <ProfileBar />
        </>
      )}
      {!slide && step === 1 && (
        <>
          <p>
            Tu suivais déjà ta progression ailleurs ? Reprends-la ici. Sinon, passe à la suite : tu
            cocheras tes quêtes et ta planque au fil de l’eau.
          </p>
          <TrackerImport />
          <DataImport onApplied={() => sessionStorage.setItem(RESUME, '2')} />
        </>
      )}
      {slide && (
        <>
          <p>{slide.text}</p>
          <p className="example">{slide.example}</p>
        </>
      )}
      <div className="modal-actions">
        <button className="link" onClick={onClose}>
          Passer
        </button>
        <span className="spacer" />
        {step > 0 && <button onClick={() => setStep(step - 1)}>Précédent</button>}
        <button
          className="update"
          onClick={() => (step + 1 < total ? setStep(step + 1) : onClose())}
        >
          {step + 1 < total ? 'Suivant' : 'C’est parti'}
        </button>
      </div>
    </Modal>
  )
}
