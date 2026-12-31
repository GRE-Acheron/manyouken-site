$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$node=Join-Path $env:ProgramFiles 'nodejs/node.exe'
& $node 'cloud/vault-check.mjs' --fresh *> '../mirror-last.log'
if($LASTEXITCODE){exit 1}
exit 0
