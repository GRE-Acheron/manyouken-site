param([ValidateSet('smoke','trial')][string]$Store='trial')
$ErrorActionPreference='Stop'
Push-Location (Resolve-Path "$PSScriptRoot/../../..")
try {
  if($Store -eq 'trial'){node scripts/member-lab/cloud/stage.mjs --trial}
  else {node scripts/member-lab/cloud/stage.mjs}
  if($LASTEXITCODE){throw 'stage failed'}
  $entry=if($Store -eq 'smoke'){'qa-worker.mjs'}else{'worker.mjs'}
  $ErrorActionPreference="Stop";if(Test-Path V:\){throw 'drive busy'};subst V: "$PWD";if($LASTEXITCODE){throw "subst failed"};try{Set-Location V:\; $env:WRANGLER_SEND_METRICS='false';$c='scripts/member-lab/cloud'; & .\node_modules\.pnpm\@esbuild+win32-x64@0.28.2\node_modules\@esbuild\win32-x64\esbuild.exe "$c/$entry" --alias:dijkstrajs=./node_modules/.pnpm/qrcode@1.5.4/node_modules/dijkstrajs --bundle --preserve-symlinks --format=esm --platform=node --external:cloudflare:workers --outfile="$c/bundle.mjs";if($LASTEXITCODE){throw 'build'}; (Get-Content "$c/wrangler.jsonc" -Raw).Replace('worker.mjs','bundle.mjs')|Set-Content "$c/wrangler.jsonc"; & .\node_modules\.bin\wrangler.cmd deploy --config "$c/wrangler.jsonc" --no-bundle --dry-run}finally{Set-Location $PSScriptRoot;subst V: /D}
} finally {Pop-Location}
