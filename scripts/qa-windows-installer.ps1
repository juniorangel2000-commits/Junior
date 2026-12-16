# Instala a preview.53 e atualiza para o pacote novo em um runner descartável.
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true' -or -not $env:RUNNER_TEMP) {
  throw 'Este teste só pode ser executado em um runner descartável do GitHub Actions.'
}
$previous = Join-Path $env:RUNNER_TEMP 'after-rain-previous'
$target = Join-Path $env:RUNNER_TEMP 'after-rain-installed'
$env:QA_OUT = Join-Path $env:RUNNER_TEMP 'after-rain-installer-qa'
$env:QA_INSTALLED_EXE = Join-Path $target 'After Rain.exe'
New-Item -ItemType Directory -Force $previous, $env:QA_OUT | Out-Null

function Install-AfterRain([string]$Installer) {
  $setup = Start-Process -FilePath $Installer -ArgumentList @('/S', "/D=$target") -PassThru
  if (-not $setup.WaitForExit(180000)) { $setup.Kill(); throw 'Tempo esgotado ao instalar o After Rain.' }
  if ($setup.ExitCode -ne 0) { throw "O instalador terminou com código $($setup.ExitCode)." }
  if (-not (Test-Path $env:QA_INSTALLED_EXE)) { throw 'Executável instalado não encontrado.' }
}

gh release download v0.10.0-preview.53 --repo $env:GITHUB_REPOSITORY --dir $previous --pattern '*Setup-Windows-x64.exe' --pattern 'SHA256SUMS.txt'
if ($LASTEXITCODE -ne 0) { throw 'Falha ao obter o instalador anterior.' }
$old = Get-ChildItem $previous -Filter '*Setup-Windows-x64.exe' | Select-Object -First 1
$expected = Get-Content (Join-Path $previous 'SHA256SUMS.txt') | Where-Object { $_.EndsWith("  $($old.Name)") }
$hash = (Get-FileHash -Algorithm SHA256 $old.FullName).Hash.ToLowerInvariant()
if ($expected -ne "$hash  $($old.Name)") { throw 'Integridade do instalador anterior inválida.' }

npm install --no-save --package-lock=false playwright
if ($LASTEXITCODE -ne 0) { throw 'Falha ao preparar o controle do aplicativo de teste.' }
& node_modules/.bin/vite-node scripts/qa-installer-save.ts -- (Join-Path $env:QA_OUT 'save-anterior.json')
if ($LASTEXITCODE -ne 0) { throw 'Falha ao preparar o save anterior.' }
Install-AfterRain $old.FullName
node scripts/qa-installed-launcher.cjs before
if ($LASTEXITCODE -ne 0) { throw 'Falha no teste da instalação anterior.' }

$new = Get-ChildItem release -Filter '*Setup-Windows-x64.exe' | Select-Object -First 1
Install-AfterRain $new.FullName
node scripts/qa-installed-launcher.cjs after
if ($LASTEXITCODE -ne 0) { throw 'Falha no teste do launcher instalado.' }
