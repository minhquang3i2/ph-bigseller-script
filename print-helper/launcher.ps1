# Starts the sticker helper and keeps it up to date. This file and start-helper.cmd do not update themselves, so keep them small.
# A new version is downloaded and tried on another port first. It takes over only after 15 quiet minutes, never during a print.
# When anything fails, the version that worked stays.
param([int]$Port = 21420, [int]$Every = 1800, [int]$Idle = 900, [string]$Source = 'https://raw.githubusercontent.com/minhquang3i2/ph-bigseller-script/main/print-helper/print-helper.ps1')
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
$main = Join-Path $PSScriptRoot 'print-helper.ps1'; $new = Join-Path $PSScriptRoot 'print-helper.new.ps1'; $old = Join-Path $PSScriptRoot 'print-helper.old.ps1'; $flag = Join-Path $PSScriptRoot 'update-ready.txt'
$exe = (Get-Process -Id $PID).Path; $bad = @{}
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

function VersionOf($file) { if ([IO.File]::ReadAllText($file) -match "(?m)^\`$VERSION = '(\d+\.\d+)'") { [version]$Matches[1] } else { throw 'no version number' } }
function Run($file, $port, $more) { Start-Process $exe -ArgumentList ("-NoProfile -ExecutionPolicy Bypass -File `"$file`" -Port $port $more") -NoNewWindow -PassThru }
function Ping($port) { try { $r = Invoke-WebRequest "http://localhost:$port/ping" -UseBasicParsing -TimeoutSec 10 -Headers @{ Origin = 'https://www.bigseller.com' }; $j = $r.Content | ConvertFrom-Json; if ($j.ok) { [string]$j.version } } catch { } }
function Answers($p, $port, $version) {      # did it start, and is it really this version?
  $end = (Get-Date).AddSeconds(40)
  while ((Get-Date) -lt $end -and -not $p.HasExited) { if ((Ping $port) -eq $version) { return $true }; Start-Sleep -Milliseconds 500 }
  $false
}
function Stop1($p) { if ($p -and -not $p.HasExited) { try { $p.Kill(); [void]$p.WaitForExit(5000) } catch { } } }
function GetNew {      # -> $true when a newer version is downloaded and works on this PC
  $p = $null; $v = $null
  try {
    $text = (Invoke-WebRequest $Source -UseBasicParsing -TimeoutSec 15).Content
    if ($text -isnot [string]) { $text = [Text.Encoding]::UTF8.GetString($text) }
    [IO.File]::WriteAllText($new, $text); $v = VersionOf $new
    if ($v -le (VersionOf $main) -or $bad["$v"]) { return $false }
    $err = $null; [void][Management.Automation.Language.Parser]::ParseFile($new, [ref]$null, [ref]$err); if ($err.Count) { throw 'the file is broken' }
    $p = Run $new ($Port + 1) ''
    if (-not (Answers $p ($Port + 1) "$v")) { throw 'it does not start' }
    return $true
  } catch { if ($v) { $bad["$v"] = $true; Write-Host "Update $v is not used: $($_.Exception.Message)" } return $false } finally { Stop1 $p }
}
function Swap { $script:from = VersionOf $main; Copy-Item -LiteralPath $main $old -Force; Copy-Item -LiteralPath $new $main -Force }

$on = Ping $Port
if ($on -and [version]$on -lt (VersionOf $main)) { Write-Host "An OLD sticker helper ($on) is running. Close its black window, then open start-helper again."; Start-Sleep 60; exit }
if ($on) { Write-Host 'The sticker helper is already running. You can close this window.'; Start-Sleep 5; exit }
$updated = $false; $falls = 0
if (GetNew) { try { Swap; $updated = $true } catch { Write-Host "Cannot save the update: $($_.Exception.Message)" } }
while ($true) {
  Remove-Item -LiteralPath $flag -Force -ErrorAction SilentlyContinue
  $p = Run $main $Port "-Flag `"$flag`" -Idle $Idle"; [void]$p.Handle      # Handle: without it the exit code gets lost
  if ($updated) {
    $v = VersionOf $main; $updated = $false
    if (-not (Answers $p $Port "$v")) { Stop1 $p; $bad["$v"] = $true; Copy-Item -LiteralPath $old $main -Force; Write-Host "Update $v did not start. Going back to $from."; continue }
    Write-Host "Updated to $v."
  }
  $next = (Get-Date).AddSeconds($Every)
  while (-not $p.WaitForExit(2000)) {
    if ((Get-Date) -gt $next -and -not (Test-Path -LiteralPath $flag)) { if (GetNew) { try { [IO.File]::WriteAllText($flag, 'ready') } catch { } }; $next = (Get-Date).AddSeconds($Every) }
  }
  if ($p.ExitCode -eq 75) { try { Swap; $updated = $true } catch { Write-Host "Cannot save the update: $($_.Exception.Message)" }; continue }
  if ($p.ExitCode -eq 0) { exit }
  if (++$falls -gt 5) { Write-Host 'The sticker helper stops again and again. Send a photo of this window.'; Start-Sleep 600; exit }
  Write-Host 'The sticker helper stopped. Starting it again.'; Start-Sleep 3
}
