<#
 DropLink expiry demo (capstone evidence).
 Run:  powershell -ExecutionPolicy Bypass -File scripts\demo-expiry.ps1
 Sets FILE_TTL_MINUTES for the server container, proves expiry / restart survival / delete / access control,
 saves a transcript to reports\, then restores the 60-minute setting.
 TTL defaults to 2 minutes so the restart step cannot accidentally outlive the file.
#>
param([string]$Base = "http://localhost:8088", [int]$TtlMinutes = 2)

$root = if ($PSScriptRoot) { Split-Path $PSScriptRoot -Parent } else { (Get-Location).Path }
Set-Location $root
$compose = "docker/docker-compose.yml"
New-Item -ItemType Directory -Force -Path reports | Out-Null
Start-Transcript -Path "reports/expiry-demo-$(Get-Date -Format 'yyyyMMdd-HHmmss').txt" | Out-Null

$results = @()
function Check($name, $expected, $actual) {
  $ok = "$expected" -eq "$actual"
  $label = if ($ok) { "PASS" } else { "FAIL" }
  $script:results += [pscustomobject]@{ Check = $name; Expected = $expected; Actual = $actual; Result = $label }
  Write-Host ("[{0}] {1} (expected {2}, got {3})" -f $label, $name, $expected, $actual)
}
function Http([string[]]$CurlArgs) {
  $raw = (& curl.exe -s -w "`n%{http_code}" @CurlArgs) -join "`n"
  $parts = $raw -split "`n"
  [pscustomobject]@{ Code = [int]$parts[-1]; Body = ($parts[0..($parts.Count - 2)] -join "`n") }
}
function DownloadCode($url) { [int](& curl.exe -s -o NUL -w "%{http_code}" $url) }
function NewShare {
  for ($i = 0; $i -lt 30; $i++) {
    $r = Http @("-X", "POST", "$Base/api/shares")
    if ($r.Code -eq 201) { return ($r.Body | ConvertFrom-Json) }
    Write-Host "  waiting for API ($($r.Code))..."
    Start-Sleep -Seconds 2
  }
  throw "Server did not become ready at $Base"
}
function Upload($share, $path) {
  $r = Http @("-X", "POST", "$Base/api/shares/$($share.shareId)/files", "-H", "x-owner-token: $($share.ownerToken)", "-F", "file=@$path")
  if ($r.Code -ne 201) { throw "Upload failed: HTTP $($r.Code) $($r.Body)" }
  $r.Body | ConvertFrom-Json
}
function OnVolume($fileId) {
  $names = @(docker compose -f $compose exec -T server ls /data/files) | ForEach-Object { "$_".Trim() }
  return ($names -contains "$fileId.bin")
}

$env:FILE_TTL_MINUTES = "$TtlMinutes"
try {
  Write-Host "`n== Starting stack with FILE_TTL_MINUTES=$TtlMinutes (working dir: $root)"
  docker compose -f $compose up -d --wait | Out-Null
  $rootCode = (& curl.exe -s -o NUL -w "%{http_code}" "$Base/")
  if ($rootCode -ne "200") { throw "Cannot reach $Base (HTTP $rootCode). Is port 8080 mapped? Check: docker compose -f $compose ps" }

  $tmp = Join-Path $env:TEMP "droplink-demo.jpg"
  $bytes = New-Object byte[] 20000
  (New-Object Random).NextBytes($bytes)
  [IO.File]::WriteAllBytes($tmp, $bytes)

  $s = NewShare
  $sw = [Diagnostics.Stopwatch]::StartNew()
  $a = Upload $s $tmp
  $url = "$Base/api/shares/$($s.shareId)/files/$($a.fileId)"
  $ttlSec = ([datetime]$a.expiresAt - [datetime]$a.uploadedAt).TotalSeconds

  Write-Host "`n== Upload and immediate download"
  Check "expiresAt minus uploadedAt (seconds)" ($TtlMinutes * 60) ([math]::Round($ttlSec))
  Check "download before expiry" 200 (DownloadCode "$url/download")
  Check "physical file exists in volume" $true (OnVolume $a.fileId)

  Write-Host "`n== Access control"
  Check "delete without token" 403 ((Http @("-X", "DELETE", $url)).Code)
  Check "delete with wrong token" 403 ((Http @("-X", "DELETE", $url, "-H", "x-owner-token: wrong")).Code)
  Check "download with wrong share id" 404 (DownloadCode "$Base/api/shares/AAAAAAAAAAAAAAAAAAAAAA/files/$($a.fileId)/download")

  Write-Host "`n== Owner manual delete (second file)"
  $b = Upload $s $tmp
  $urlB = "$Base/api/shares/$($s.shareId)/files/$($b.fileId)"
  Check "owner delete" 204 ((Http @("-X", "DELETE", $urlB, "-H", "x-owner-token: $($s.ownerToken)")).Code)
  Check "download after owner delete" 410 (DownloadCode "$urlB/download")
  Check "deleted file removed from volume" $false (OnVolume $b.fileId)

  Write-Host "`n== Restarting server container"
  docker compose -f $compose restart server | Out-Null
  $null = NewShare
  Check "download after server restart (still within TTL)" 200 (DownloadCode "$url/download")

  $wait = $TtlMinutes * 60 + 3 - $sw.Elapsed.TotalSeconds
  if ($wait -gt 0) { Write-Host "`n== Waiting $([math]::Ceiling($wait))s for expiry"; Start-Sleep -Seconds ([math]::Ceiling($wait)) }

  Write-Host "`n== After expiry"
  Check "download after expiry" 410 (DownloadCode "$url/download")
  Check "expired file removed from volume" $false (OnVolume $a.fileId)
  $info = (Http @("$Base/api/shares/$($s.shareId)")).Body | ConvertFrom-Json
  Check "share info status" "expired" (($info.files | Where-Object fileId -eq $a.fileId).status)
}
finally {
  Remove-Item Env:FILE_TTL_MINUTES -ErrorAction SilentlyContinue
  Write-Host "`n== Restoring default TTL (60 min)"
  docker compose -f $compose up -d --wait | Out-Null
  Write-Host "`n== Summary"
  $results | Format-Table -AutoSize | Out-String | Write-Host
  Stop-Transcript | Out-Null
}
if ($results.Result -contains "FAIL") { exit 1 }
