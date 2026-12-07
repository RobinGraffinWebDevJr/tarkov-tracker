/**
 * Script PowerShell qui remplace l'exe portable APRÈS la fermeture de l'appli.
 *
 * Windows refuse de renommer l'exe portable tant que l'appli tourne (EBUSY, issue #5) : le
 * lanceur d'electron-builder garde le fichier ouvert. L'appli télécharge donc la nouvelle version
 * à côté (« .new », empreinte SHA-256 vérifiée), lance ce script détaché puis se ferme. Le script :
 * 1. attend que l'exe soit libre (ouverture exclusive possible), au plus WaitSeconds ;
 * 2. déplace l'exe vers « .old », puis « .new » vers l'exe, avec réessais (antivirus) ;
 * 3. remet « .old » en place si le second déplacement échoue (retour arrière), et si même ça
 *    échoue, dit au joueur quel fichier renommer (il n'y a alors plus d'exe à relancer) ;
 * 4. relance l'exe ; le script se supprime dans tous les cas. L'appli relancée efface « .old ».
 * En cas d'échec, le message est écrit dans Log : l'appli l'affiche au lancement suivant.
 *
 * Compatible Windows PowerShell 5.1 (présent sur tout Windows 10/11). Les chemins arrivent en
 * paramètres (-LiteralPath partout) : espaces, accents et crochets ne posent pas de problème.
 * Testé sur un vrai Windows par .github/workflows/updater-script.yml.
 */
export const UPDATE_SCRIPT = String.raw`param(
  [Parameter(Mandatory = $true)][string]$Target,
  [Parameter(Mandatory = $true)][string]$Staged,
  [Parameter(Mandatory = $true)][string]$Log,
  [int]$WaitSeconds = 60,
  [int]$Retries = 20,
  [switch]$NoRelaunch
)
$ErrorActionPreference = 'Stop'
$Old = "$Target.old"

function Write-Failure([string]$Message) {
  Set-Content -LiteralPath $Log -Value $Message -Encoding UTF8
}

function Test-Free([string]$Path) {
  try {
    $s = [System.IO.File]::Open($Path, 'Open', 'ReadWrite', 'None')
    $s.Close()
    return $true
  } catch {
    return $false
  }
}

function Invoke-Retry([scriptblock]$Action) {
  for ($i = 0; $i -lt $Retries; $i++) {
    try {
      & $Action
      return $true
    } catch {
      Start-Sleep -Seconds 1
    }
  }
  return $false
}

function Start-App {
  if ($NoRelaunch) { return }
  try {
    Start-Process -FilePath $Target
  } catch {
    Write-Failure "nouvelle version installée mais relance impossible : lance-la à la main"
  }
}

$code = 1
try {
  # 1. L'appli se ferme : on attend que l'exe soit libre
  $deadline = (Get-Date).AddSeconds($WaitSeconds)
  while (-not (Test-Free $Target)) {
    if ((Get-Date) -gt $deadline) {
      Remove-Item -LiteralPath $Staged -Force -ErrorAction SilentlyContinue
      Write-Failure "l'appli ne s'est pas fermée à temps, mise à jour annulée"
      exit 1
    }
    Start-Sleep -Milliseconds 500
  }

  # 2. Ancien exe mis de côté
  $moved = Invoke-Retry {
    if (Test-Path -LiteralPath $Old) { Remove-Item -LiteralPath $Old -Force }
    Move-Item -LiteralPath $Target -Destination $Old -Force
  }
  if (-not $moved) {
    Remove-Item -LiteralPath $Staged -Force -ErrorAction SilentlyContinue
    Write-Failure "impossible de déplacer l'exe en cours (fichier verrouillé), mise à jour annulée"
    Start-App
    exit 1
  }

  # 3. Nouvel exe à sa place, sinon retour arrière
  $placed = Invoke-Retry { Move-Item -LiteralPath $Staged -Destination $Target -Force }
  if (-not $placed) {
    Remove-Item -LiteralPath $Staged -Force -ErrorAction SilentlyContinue
    $restored = Invoke-Retry { Move-Item -LiteralPath $Old -Destination $Target -Force }
    if ($restored) {
      Write-Failure "impossible de mettre le nouvel exe en place, ancienne version remise"
      Start-App
    } else {
      # Plus aucun exe à lancer : on dit exactement quoi faire
      $name = Split-Path -Leaf $Target
      Write-Failure "mise à jour interrompue : renomme « $name.old » en « $name » dans le dossier de l'appli"
    }
    exit 1
  }

  # 4. Relance
  Start-App
  $code = 0
} finally {
  # Le script se supprime dans tous les cas (exit compris)
  Remove-Item -LiteralPath $PSCommandPath -Force -ErrorAction SilentlyContinue
}
exit $code
`

/** Arguments de powershell.exe pour lancer le script, sans fenêtre ni profil utilisateur */
export function updateScriptArgs(
  script: string,
  target: string,
  staged: string,
  log: string
): string[] {
  return [
    '-NoProfile',
    '-NonInteractive',
    '-ExecutionPolicy',
    'Bypass',
    '-WindowStyle',
    'Hidden',
    '-File',
    script,
    '-Target',
    target,
    '-Staged',
    staged,
    '-Log',
    log
  ]
}
