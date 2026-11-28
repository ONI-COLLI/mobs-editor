# Копирует оригинальные текстуры мобов из установленного клиента Minecraft в public/vanilla.
# Текстуры принадлежат Mojang: используйте их локально и не распространяйте вместе с редактором.
# Запуск: powershell -File tools/extract-vanilla.ps1 [-Jar путь\к\client.jar]
param([string]$Jar)

Add-Type -AssemblyName System.IO.Compression.FileSystem
if (-not $Jar) {
  $roots = @("$env:APPDATA\.minecraft\versions", "$env:APPDATA\PrismLauncher\libraries\com\mojang\minecraft", "$env:APPDATA\.tlauncher\legacy\Minecraft\game\versions")
  # раскладка текстур совпадает с моделями редактора до 1.21.4 включительно
  $Jar = $roots | Where-Object { Test-Path $_ } | ForEach-Object { Get-ChildItem $_ -Recurse -Filter *.jar } |
    Where-Object { $_.Name -match '1\.(1[6-9]|20|21)(\.[0-4])?(-client)?\.jar$' } | Sort-Object Name -Descending | Select-Object -First 1 -ExpandProperty FullName
}
if (-not $Jar -or -not (Test-Path $Jar)) { Write-Error 'Minecraft client.jar (1.16-1.21.4) not found. Pass the path with -Jar.'; exit 1 }

$map = @{
  zombie = 'zombie/zombie.png'; skeleton = 'skeleton/skeleton.png'; creeper = 'creeper/creeper.png'; pig = 'pig/pig.png'
  cow = 'cow/cow.png'; chicken = 'chicken.png'; spider = 'spider/spider.png'; enderman = 'enderman/enderman.png'
  piglin = 'piglin/piglin.png'; piglin_brute = 'piglin/piglin_brute.png'; ravager = 'illager/ravager.png'; vex = 'illager/vex.png'
}
$out = Join-Path (Split-Path $PSScriptRoot -Parent) 'public\vanilla'
New-Item -ItemType Directory -Force $out | Out-Null
$zip = [System.IO.Compression.ZipFile]::OpenRead($Jar)
try {
  foreach ($id in $map.Keys) {
    $entry = $zip.GetEntry("assets/minecraft/textures/entity/$($map[$id])")
    if ($entry) { [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, (Join-Path $out "$id.png"), $true); "ok   $id" } else { "miss $id" }
  }
} finally { $zip.Dispose() }
"Source: $Jar"
