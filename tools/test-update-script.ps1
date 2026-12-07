# Teste le script de mise à jour (src/shared/updatescript.ts) sur Windows PowerShell 5.1 :
# exe verrouillé puis libéré, appli qui ne se ferme pas, échec avec retour arrière.
# Les chemins contiennent espaces, accents et crochets, comme chez un vrai joueur.
param([Parameter(Mandatory = $true)][string]$Script)
$ErrorActionPreference = 'Stop'
$failures = 0

function Check([bool]$Ok, [string]$What) {
  if ($Ok) { Write-Host "OK   $What" } else { Write-Host "FAIL $What"; $script:failures++ }
}

function New-Case([string]$Name) {
  $dir = Join-Path $env:RUNNER_TEMP "maj $Name é [x]"
  New-Item -ItemType Directory -Path $dir -Force | Out-Null
  $target = Join-Path $dir 'tarkov-tracker-windows-x64.exe'
  Copy-Item -LiteralPath "$env:WINDIR\System32\hostname.exe" -Destination $target
  Copy-Item -LiteralPath "$env:WINDIR\System32\whoami.exe" -Destination "$target.new"
  $copy = Join-Path $dir 'update.ps1'
  Copy-Item -LiteralPath $Script -Destination $copy
  return @{ Dir = $dir; Target = $target; Staged = "$target.new"; Log = (Join-Path $dir 'update-error.txt'); Script = $copy }
}

function Test-Locked([string]$Path) {
  try { $s = [IO.File]::Open($Path, 'Open', 'ReadWrite', 'None'); $s.Close(); return $false } catch { return $true }
}

# Un autre processus garde l'exe ouvert, comme le lanceur portable pendant que l'appli tourne.
# Commande encodée : Start-Process ne protège pas les guillemets d'une commande en clair.
function Lock([string]$Path, [int]$Seconds) {
  $env:LOCK_PATH = $Path
  $cmd = '$f = [IO.File]::Open($env:LOCK_PATH, ''Open'', ''ReadWrite'', ''None''); Start-Sleep -Seconds ' + $Seconds + '; $f.Close()'
  $enc = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($cmd))
  $p = Start-Process powershell -PassThru -WindowStyle Hidden -ArgumentList '-NoProfile', '-EncodedCommand', $enc
  for ($i = 0; $i -lt 20 -and -not (Test-Locked $Path); $i++) { Start-Sleep -Milliseconds 250 }
  Check (Test-Locked $Path) "verrou posé sur $(Split-Path -Leaf (Split-Path -Parent $Path))"
  return $p
}

function Run($c, [string[]]$Extra, [switch]$Relaunch) {
  if ($Relaunch) {
    & powershell -NoProfile -NonInteractive -ExecutionPolicy Bypass -File $c.Script -Target $c.Target -Staged $c.Staged -Log $c.Log @Extra
  } else {
    & powershell -NoProfile -NonInteractive -ExecutionPolicy Bypass -File $c.Script -Target $c.Target -Staged $c.Staged -Log $c.Log -NoRelaunch @Extra
  }
  return $LASTEXITCODE
}

$newHash = (Get-FileHash "$env:WINDIR\System32\whoami.exe").Hash
$oldHash = (Get-FileHash "$env:WINDIR\System32\hostname.exe").Hash

# 1. L'exe est verrouillé 5 s (l'appli se ferme), puis remplacé
$c = New-Case 'ok'
$lock = Lock $c.Target 5
$code = Run $c @('-WaitSeconds', '30')
$lock.WaitForExit()
Check ($code -eq 0) "cas 1 : code de sortie 0 (reçu $code)"
Check ((Get-FileHash -LiteralPath $c.Target).Hash -eq $newHash) 'cas 1 : le nouvel exe est en place'
Check (-not (Test-Path -LiteralPath $c.Staged)) 'cas 1 : plus de .new'
Check ((Get-FileHash -LiteralPath "$($c.Target).old").Hash -eq $oldHash) 'cas 1 : ancien exe en .old (effacé par l''appli relancée)'
Check (-not (Test-Path -LiteralPath $c.Log)) 'cas 1 : aucun message d''échec'
Check (-not (Test-Path -LiteralPath $c.Script)) 'cas 1 : le script s''est supprimé'

# 2. L'appli ne se ferme pas : abandon sans toucher à l'exe
$c = New-Case 'timeout'
$lock = Lock $c.Target 25
$code = Run $c @('-WaitSeconds', '3')
Check ($code -eq 1) "cas 2 : code de sortie 1 (reçu $code)"
if (-not $lock.HasExited) { $lock.Kill(); $lock.WaitForExit() }
Check ((Get-FileHash -LiteralPath $c.Target).Hash -eq $oldHash) 'cas 2 : exe inchangé'
Check (-not (Test-Path -LiteralPath $c.Staged)) 'cas 2 : .new supprimé'
Check ((Test-Path -LiteralPath $c.Log) -and ((Get-Content -LiteralPath $c.Log -Raw) -match 'pas fermée')) 'cas 2 : message d''échec écrit'
Check (-not (Test-Path -LiteralPath $c.Script)) 'cas 2 : le script s''est supprimé malgré l''échec'

# 3. Le nouvel exe ne peut pas être mis en place : retour arrière
$c = New-Case 'rollback'
Remove-Item -LiteralPath $c.Staged
$code = Run $c @('-Retries', '2')
Check ($code -eq 1) "cas 3 : code de sortie 1 (reçu $code)"
Check ((Get-FileHash -LiteralPath $c.Target).Hash -eq $oldHash) 'cas 3 : ancien exe remis en place'
Check (-not (Test-Path -LiteralPath "$($c.Target).old")) 'cas 3 : plus de .old'
Check ((Get-Content -LiteralPath $c.Log -Raw -Encoding UTF8) -match 'ancienne version remise') 'cas 3 : message d''échec en français lisible'

# 4. Même le retour arrière échoue (l'ancien exe reste verrouillé) : message précis, rien relancé
$c = New-Case 'retour impossible'
Remove-Item -LiteralPath $c.Staged
$env:WATCH_PATH = "$($c.Target).old"
$cmd = 'while (-not (Test-Path -LiteralPath $env:WATCH_PATH)) { Start-Sleep -Milliseconds 20 }; $f = [IO.File]::Open($env:WATCH_PATH, ''Open'', ''Read'', ''None''); Start-Sleep -Seconds 15; $f.Close()'
$enc = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($cmd))
$watch = Start-Process powershell -PassThru -WindowStyle Hidden -ArgumentList '-NoProfile', '-EncodedCommand', $enc
Start-Sleep -Seconds 2
$code = Run $c @('-Retries', '3')
if (-not $watch.HasExited) { $watch.Kill(); $watch.WaitForExit() }
Check ($code -eq 1) "cas 4 : code de sortie 1 (reçu $code)"
Check (-not (Test-Path -LiteralPath $c.Target)) 'cas 4 : plus d''exe (il est en .old)'
Check ((Get-FileHash -LiteralPath "$($c.Target).old").Hash -eq $oldHash) 'cas 4 : l''ancien exe est intact en .old'
Check ((Get-Content -LiteralPath $c.Log -Raw -Encoding UTF8) -match 'renomme') 'cas 4 : le message dit quel fichier renommer'
Check (-not (Test-Path -LiteralPath $c.Script)) 'cas 4 : le script s''est supprimé'

# 5. Relance réelle de l'appli après remplacement
$c = New-Case 'relance'
$code = Run $c @() -Relaunch
Check ($code -eq 0) "cas 5 : code de sortie 0 avec relance (reçu $code)"
Check ((Get-FileHash -LiteralPath $c.Target).Hash -eq $newHash) 'cas 5 : le nouvel exe est en place'
Check (-not (Test-Path -LiteralPath $c.Log)) 'cas 5 : relance sans erreur'

if ($failures -gt 0) { Write-Host "$failures échec(s)"; exit 1 }
Write-Host 'Tous les cas passent'
