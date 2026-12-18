param(
    [int]$Port = 8080
)

$ErrorActionPreference = 'Stop'

$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PublicDir = Join-Path $RootDir 'public'
$DataDir = Join-Path $RootDir 'data'
$StateFile = Join-Path $DataDir 'state.json'

if (-not (Test-Path $DataDir)) {
    New-Item -ItemType Directory -Force -Path $DataDir | Out-Null
}

$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function U {
    param([string]$s)
    return [System.Text.RegularExpressions.Regex]::Unescape($s)
}

function Get-CryptoRandomInt {
    param([int]$MaxExclusive)
    if ($MaxExclusive -le 1) { return 0 }
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $bytes = New-Object byte[] 4
        $limit = [uint32]([math]::Floor([uint32]::MaxValue / $MaxExclusive) * $MaxExclusive)
        while ($true) {
            $rng.GetBytes($bytes)
            $val = [BitConverter]::ToUInt32($bytes, 0)
            if ($val -lt $limit) {
                return [int]($val % [uint32]$MaxExclusive)
            }
        }
    } finally {
        $rng.Dispose()
    }
}

function New-DerangementAssignments {
    param([array]$Participants)
    $n = $Participants.Count
    if ($n -lt 2) {
        throw "Can it nhat 2 nguoi tham gia."
    }

    # Sattolo's algorithm: produces a uniformly random single cycle (derangement with no 2-cycles for n >= 3)
    $indices = New-Object int[] $n
    for ($i = 0; $i -lt $n; $i++) { $indices[$i] = $i }

    for ($i = $n - 1; $i -gt 0; $i--) {
        $j = Get-CryptoRandomInt -MaxExclusive $i
        $tmp = $indices[$i]
        $indices[$i] = $indices[$j]
        $indices[$j] = $tmp
    }

    # Verification: bijection and zero self-assignments
    $seen = @{}
    for ($i = 0; $i -lt $n; $i++) {
        $targetIdx = $indices[$i]
        if ($targetIdx -eq $i) {
            throw "Derangement verification failed: self-assignment detected."
        }
        if ($seen.ContainsKey($targetIdx)) {
            throw "Derangement verification failed: duplicate recipient detected."
        }
        $seen[$targetIdx] = $true
        $Participants[$i].targetId = $Participants[$targetIdx].id
        $Participants[$i].drawn = $false
        $Participants[$i].drawnAt = $null
    }
}

function New-DefaultState {
    $names = @(
        (U "Ph\u1ea1m Th\u1ecb Lan"),
        (U "Nguy\u1ec5n V\u0103n Hi\u1ebfu"),
        (U "Nguy\u1ec5n Th\u1ecb H\u1ed3ng Th\u1ee7y"),
        (U "Ph\u1ea1m Qu\u1ed1c Huy"),
        (U "V\u00f5 Minh Tr\u01b0\u1eddng"),
        (U "Tr\u01b0\u01a1ng \u0110\u00ecnh Ph\u00fac"),
        (U "B\u00e1 \u0110\u00ecnh Hu\u1ef3nh"),
        (U "Nguy\u1ec5n Ng\u1ecdc H\u1ea3i H\u00e0"),
        (U "V\u00f5 Th\u1ecb Minh Huy\u1ec1n"),
        (U "L\u00ea Qu\u1ed1c \u0110\u1ecbnh"),
        (U "Tr\u01b0\u01a1ng Thanh Hi\u1ec1n")
    )
    $participants = @()
    for ($i = 0; $i -lt $names.Count; $i++) {
        $participants += [PSCustomObject]@{
            id       = "p$($i + 1)"
            name     = $names[$i]
            targetId = ""
            drawn    = $false
            drawnAt  = $null
        }
    }
    New-DerangementAssignments -Participants $participants

    return [PSCustomObject]@{
        eventTitle = "DXP Secret Santa"
        subtitle   = (U "B\u1ed1c Th\u0103m Trao Qu\u00e0 Gi\u00e1ng Sinh")
        adminPin   = "2026"
        version    = 1
        updatedAt  = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
        participants = $participants
    }
}

function Save-State {
    param($StateObj)
    $StateObj.updatedAt = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
    $json = $StateObj | ConvertTo-Json -Depth 10
    $tmpFile = "$StateFile.tmp"
    [System.IO.File]::WriteAllText($tmpFile, $json, $Utf8NoBom)
    Move-Item -Path $tmpFile -Destination $StateFile -Force
}

function Load-State {
    if (Test-Path $StateFile) {
        try {
            $raw = [System.IO.File]::ReadAllText($StateFile, [System.Text.Encoding]::UTF8)
            $loaded = $raw | ConvertFrom-Json
            if ($null -ne $loaded -and $null -ne $loaded.participants -and $loaded.participants.Count -ge 2) {
                return $loaded
            }
        } catch {
            Write-Warning "Failed to load existing state.json, recreating default state: $_"
        }
    }
    $state = New-DefaultState
    Save-State -StateObj $state
    return $state
}

function Get-PublicStatePayload {
    param($StateObj)
    $publicList = New-Object System.Collections.ArrayList
    $drawnCount = 0
    foreach ($p in $StateObj.participants) {
        if ($p.drawn) { $drawnCount++ }
        [void]$publicList.Add([PSCustomObject]@{
            id      = $p.id
            name    = $p.name
            drawn   = [bool]$p.drawn
            drawnAt = $p.drawnAt
        })
    }
    return [PSCustomObject]@{
        eventTitle   = $StateObj.eventTitle
        subtitle     = $StateObj.subtitle
        total        = $StateObj.participants.Count
        drawnCount   = $drawnCount
        version      = $StateObj.version
        updatedAt    = $StateObj.updatedAt
        participants = @($publicList)
    }
}

function Get-MimeType {
    param([string]$FilePath)
    switch ([System.IO.Path]::GetExtension($FilePath).ToLowerInvariant()) {
        '.html' { return 'text/html; charset=utf-8' }
        '.css'  { return 'text/css; charset=utf-8' }
        '.js'   { return 'application/javascript; charset=utf-8' }
        '.json' { return 'application/json; charset=utf-8' }
        '.jpg'  { return 'image/jpeg' }
        '.jpeg' { return 'image/jpeg' }
        '.png'  { return 'image/png' }
        '.svg'  { return 'image/svg+xml' }
        '.ico'  { return 'image/x-icon' }
        '.webp' { return 'image/webp' }
        default { return 'application/octet-stream' }
    }
}

function Send-HttpResponse {
    param(
        [System.Net.Sockets.NetworkStream]$Stream,
        [int]$StatusCode,
        [string]$StatusText,
        [string]$ContentType,
        [byte[]]$BodyBytes,
        [string]$CacheControl = "no-store, no-cache, must-revalidate"
    )
    if ($null -eq $BodyBytes) { $BodyBytes = [byte[]]@() }
    $headerText = "HTTP/1.1 $StatusCode $StatusText`r`n" +
                  "Content-Type: $ContentType`r`n" +
                  "Content-Length: $($BodyBytes.Length)`r`n" +
                  "Cache-Control: $CacheControl`r`n" +
                  "Access-Control-Allow-Origin: *`r`n" +
                  "Access-Control-Allow-Methods: GET, POST, OPTIONS`r`n" +
                  "Access-Control-Allow-Headers: Content-Type`r`n" +
                  "Connection: close`r`n`r`n"
    $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($headerText)
    $Stream.Write($headerBytes, 0, $headerBytes.Length)
    if ($BodyBytes.Length -gt 0) {
        $Stream.Write($BodyBytes, 0, $BodyBytes.Length)
    }
    $Stream.Flush()
}

function Send-JsonResponse {
    param(
        [System.Net.Sockets.NetworkStream]$Stream,
        [int]$StatusCode,
        [string]$StatusText,
        $Data
    )
    $json = $Data | ConvertTo-Json -Depth 10 -Compress
    $bytes = $Utf8NoBom.GetBytes($json)
    Send-HttpResponse -Stream $Stream -StatusCode $StatusCode -StatusText $StatusText -ContentType 'application/json; charset=utf-8' -BodyBytes $bytes
}

function Read-HttpRequest {
    param([System.Net.Sockets.NetworkStream]$Stream)

    $buffer = New-Object byte[] 4096
    $mem = New-Object System.IO.MemoryStream
    $headerEndIndex = -1

    while ($headerEndIndex -lt 0) {
        $read = $Stream.Read($buffer, 0, $buffer.Length)
        if ($read -le 0) { break }
        $mem.Write($buffer, 0, $read)
        if ($mem.Length -gt 65536) { return $null }

        $arr = $mem.ToArray()
        for ($i = 0; $i -le $arr.Length - 4; $i++) {
            if ($arr[$i] -eq 13 -and $arr[$i+1] -eq 10 -and $arr[$i+2] -eq 13 -and $arr[$i+3] -eq 10) {
                $headerEndIndex = $i + 4
                break
            }
        }
    }

    if ($headerEndIndex -lt 0) { return $null }

    $allBytes = $mem.ToArray()
    $headerStr = [System.Text.Encoding]::ASCII.GetString($allBytes, 0, $headerEndIndex)
    $lines = $headerStr -split "`r`n"
    if ($lines.Count -lt 1) { return $null }

    $reqParts = $lines[0] -split ' '
    if ($reqParts.Count -lt 2) { return $null }

    $method = $reqParts[0].ToUpperInvariant()
    $rawTarget = $reqParts[1]
    $pathOnly = ($rawTarget -split '\?')[0]

    $headers = @{}
    for ($i = 1; $i -lt $lines.Count; $i++) {
        $line = $lines[$i]
        $colon = $line.IndexOf(':')
        if ($colon -gt 0) {
            $k = $line.Substring(0, $colon).Trim().ToLowerInvariant()
            $v = $line.Substring($colon + 1).Trim()
            $headers[$k] = $v
        }
    }

    $contentLength = 0
    if ($headers.ContainsKey('content-length')) {
        [void][int]::TryParse($headers['content-length'], [ref]$contentLength)
    }

    $bodyStream = New-Object System.IO.MemoryStream
    $alreadyBodyLen = $allBytes.Length - $headerEndIndex
    if ($alreadyBodyLen -gt 0) {
        $bodyStream.Write($allBytes, $headerEndIndex, $alreadyBodyLen)
    }

    while ($bodyStream.Length -lt $contentLength) {
        $remaining = $contentLength - $bodyStream.Length
        $toRead = [math]::Min($buffer.Length, $remaining)
        $read = $Stream.Read($buffer, 0, $toRead)
        if ($read -le 0) { break }
        $bodyStream.Write($buffer, 0, $read)
    }

    $bodyText = ""
    if ($bodyStream.Length -gt 0) {
        $bodyText = [System.Text.Encoding]::UTF8.GetString($bodyStream.ToArray())
    }

    return [PSCustomObject]@{
        Method  = $method
        Path    = $pathOnly
        Headers = $headers
        Body    = $bodyText
    }
}

$script:State = Load-State

$listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Any, $Port)
$listener.Start()

$lanIps = @()
try {
    $lanIps = [System.Net.Dns]::GetHostAddresses([System.Net.Dns]::GetHostName()) |
        Where-Object { $_.AddressFamily -eq [System.Net.Sockets.AddressFamily]::InterNetwork -and -not $_.ToString().StartsWith('127.') } |
        ForEach-Object { $_.ToString() }
} catch {}

Write-Host ""
Write-Host "=====================================================" -ForegroundColor Green
Write-Host "  DXP SECRET SANTA SERVER IS RUNNING!" -ForegroundColor Yellow
Write-Host "=====================================================" -ForegroundColor Green
Write-Host "  Local URL : http://localhost:$Port" -ForegroundColor Cyan
foreach ($ip in $lanIps) {
    Write-Host "  LAN URL   : http://${ip}:$Port  (Cung mang Wi-Fi / Cong ty)" -ForegroundColor Cyan
}
Write-Host "  Admin PIN : $($script:State.adminPin)" -ForegroundColor White
Write-Host "  Press Ctrl+C to stop server." -ForegroundColor DarkGray
Write-Host "=====================================================" -ForegroundColor Green
Write-Host ""

try {
    while ($true) {
        $client = $listener.AcceptTcpClient()
        try {
            $client.ReceiveTimeout = 4000
            $client.SendTimeout = 4000
            $stream = $client.GetStream()
            $req = Read-HttpRequest -Stream $stream
            if ($null -eq $req) { continue }

            $method = $req.Method
            $path = $req.Path

            if ($method -eq 'OPTIONS') {
                Send-HttpResponse -Stream $stream -StatusCode 204 -StatusText 'No Content' -ContentType 'text/plain' -BodyBytes ([byte[]]@())
                continue
            }

            # --- API ROUTES ---
            if ($method -eq 'GET' -and $path -eq '/api/state') {
                $payload = Get-PublicStatePayload -StateObj $script:State
                Send-JsonResponse -Stream $stream -StatusCode 200 -StatusText 'OK' -Data $payload
                continue
            }

            if ($method -eq 'POST' -and $path -eq '/api/draw') {
                $body = $null
                try { $body = $req.Body | ConvertFrom-Json } catch {}
                if ($null -eq $body -or [string]::IsNullOrWhiteSpace($body.id)) {
                    Send-JsonResponse -Stream $stream -StatusCode 400 -StatusText 'Bad Request' -Data @{ error = (U "Thi\u1ebfu m\u00e3 ng\u01b0\u1eddi tham gia.") }
                    continue
                }

                $person = $script:State.participants | Where-Object { $_.id -eq $body.id } | Select-Object -First 1
                if ($null -eq $person) {
                    Send-JsonResponse -Stream $stream -StatusCode 404 -StatusText 'Not Found' -Data @{ error = (U "Kh\u00f4ng t\u00ecm th\u1ea5y ng\u01b0\u1eddi tham gia n\u00e0y.") }
                    continue
                }

                if ($person.drawn) {
                    Send-JsonResponse -Stream $stream -StatusCode 409 -StatusText 'Conflict' -Data @{
                        error = (U "T\u00ean '$($person.name)' \u0111\u00e3 b\u1ed1c th\u0103m r\u1ed3i v\u00e0 \u0111\u00e3 b\u1ecb kh\u00f3a \u0111\u1ec3 gi\u1eef b\u00ed m\u1eadt!")
                        alreadyDrawn = $true
                    }
                    continue
                }

                $target = $script:State.participants | Where-Object { $_.id -eq $person.targetId } | Select-Object -First 1
                if ($null -eq $target) {
                    Send-JsonResponse -Stream $stream -StatusCode 500 -StatusText 'Internal Server Error' -Data @{ error = (U "L\u1ed7i d\u1eef li\u1ec7u gh\u00e9p c\u1eb7p. Vui l\u00f2ng b\u00e1o Host reset.") }
                    continue
                }

                $person.drawn = $true
                $person.drawnAt = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
                $script:State.version = [int]$script:State.version + 1
                Save-State -StateObj $script:State

                Write-Host "[$(Get-Date -Format 'HH:mm:ss')] DRAW LOCKED: '$($person.name)' completed their draw." -ForegroundColor Yellow

                Send-JsonResponse -Stream $stream -StatusCode 200 -StatusText 'OK' -Data @{
                    ok         = $true
                    giverId    = $person.id
                    giverName  = $person.name
                    targetName = $target.name
                    drawnAt    = $person.drawnAt
                }
                continue
            }

            if ($method -eq 'POST' -and $path -eq '/api/admin/auth') {
                $body = $null
                try { $body = $req.Body | ConvertFrom-Json } catch {}
                if ($null -eq $body -or "$($body.pin)" -ne "$($script:State.adminPin)") {
                    Send-JsonResponse -Stream $stream -StatusCode 401 -StatusText 'Unauthorized' -Data @{ error = (U "M\u00e3 PIN qu\u1ea3n tr\u1ecb kh\u00f4ng \u0111\u00fang!") }
                    continue
                }
                Send-JsonResponse -Stream $stream -StatusCode 200 -StatusText 'OK' -Data @{
                    ok = $true
                    state = (Get-PublicStatePayload -StateObj $script:State)
                }
                continue
            }

            if ($method -eq 'POST' -and $path -eq '/api/admin/update') {
                $body = $null
                try { $body = $req.Body | ConvertFrom-Json } catch {}
                if ($null -eq $body -or "$($body.pin)" -ne "$($script:State.adminPin)") {
                    Send-JsonResponse -Stream $stream -StatusCode 401 -StatusText 'Unauthorized' -Data @{ error = (U "M\u00e3 PIN qu\u1ea3n tr\u1ecb kh\u00f4ng \u0111\u00fang!") }
                    continue
                }

                $cleanNames = New-Object System.Collections.ArrayList
                $seenLower = @{}
                foreach ($rawName in $body.names) {
                    $trimmed = "$rawName".Trim()
                    if ([string]::IsNullOrWhiteSpace($trimmed)) { continue }
                    $key = $trimmed.ToLowerInvariant()
                    if ($seenLower.ContainsKey($key)) {
                        Send-JsonResponse -Stream $stream -StatusCode 400 -StatusText 'Bad Request' -Data @{ error = (U "T\u00ean b\u1ecb tr\u00f9ng l\u1eb7p: '$trimmed'. Vui l\u00f2ng \u0111\u1eb7t t\u00ean ph\u00e2n bi\u1ec7t!") }
                        $cleanNames = $null
                        break
                    }
                    $seenLower[$key] = $true
                    [void]$cleanNames.Add($trimmed)
                }
                if ($null -eq $cleanNames) { continue }

                if ($cleanNames.Count -lt 3) {
                    Send-JsonResponse -Stream $stream -StatusCode 400 -StatusText 'Bad Request' -Data @{ error = (U "C\u1ea7n \u00edt nh\u1ea5t 3 ng\u01b0\u1eddi tham gia \u0111\u1ec3 ch\u01a1i Secret Santa!") }
                    continue
                }

                $newParticipants = @()
                for ($i = 0; $i -lt $cleanNames.Count; $i++) {
                    $newParticipants += [PSCustomObject]@{
                        id       = "p$($i + 1)"
                        name     = $cleanNames[$i]
                        targetId = ""
                        drawn    = $false
                        drawnAt  = $null
                    }
                }
                New-DerangementAssignments -Participants $newParticipants

                if (-not [string]::IsNullOrWhiteSpace($body.eventTitle)) {
                    $script:State.eventTitle = "$($body.eventTitle)".Trim()
                }
                if (-not [string]::IsNullOrWhiteSpace($body.newPin)) {
                    $script:State.adminPin = "$($body.newPin)".Trim()
                }
                $script:State.participants = $newParticipants
                $script:State.version = [int]$script:State.version + 1
                Save-State -StateObj $script:State

                Write-Host "[$(Get-Date -Format 'HH:mm:ss')] ADMIN UPDATE: $($newParticipants.Count) participants reshuffled." -ForegroundColor Magenta
                Send-JsonResponse -Stream $stream -StatusCode 200 -StatusText 'OK' -Data @{
                    ok = $true
                    state = (Get-PublicStatePayload -StateObj $script:State)
                }
                continue
            }

            if ($method -eq 'POST' -and $path -eq '/api/admin/reset') {
                $body = $null
                try { $body = $req.Body | ConvertFrom-Json } catch {}
                if ($null -eq $body -or "$($body.pin)" -ne "$($script:State.adminPin)") {
                    Send-JsonResponse -Stream $stream -StatusCode 401 -StatusText 'Unauthorized' -Data @{ error = (U "M\u00e3 PIN qu\u1ea3n tr\u1ecb kh\u00f4ng \u0111\u00fang!") }
                    continue
                }

                New-DerangementAssignments -Participants $script:State.participants
                $script:State.version = [int]$script:State.version + 1
                Save-State -StateObj $script:State

                Write-Host "[$(Get-Date -Format 'HH:mm:ss')] ADMIN RESET: Fresh Secret Santa draw created." -ForegroundColor Magenta
                Send-JsonResponse -Stream $stream -StatusCode 200 -StatusText 'OK' -Data @{
                    ok = $true
                    state = (Get-PublicStatePayload -StateObj $script:State)
                }
                continue
            }

            if ($method -eq 'POST' -and $path -eq '/api/admin/unlock') {
                $body = $null
                try { $body = $req.Body | ConvertFrom-Json } catch {}
                if ($null -eq $body -or "$($body.pin)" -ne "$($script:State.adminPin)") {
                    Send-JsonResponse -Stream $stream -StatusCode 401 -StatusText 'Unauthorized' -Data @{ error = (U "M\u00e3 PIN qu\u1ea3n tr\u1ecb kh\u00f4ng \u0111\u00fang!") }
                    continue
                }

                $person = $script:State.participants | Where-Object { $_.id -eq $body.id } | Select-Object -First 1
                if ($null -eq $person) {
                    Send-JsonResponse -Stream $stream -StatusCode 404 -StatusText 'Not Found' -Data @{ error = (U "Kh\u00f4ng t\u00ecm th\u1ea5y ng\u01b0\u1eddi tham gia.") }
                    continue
                }

                $person.drawn = $false
                $person.drawnAt = $null
                $script:State.version = [int]$script:State.version + 1
                Save-State -StateObj $script:State

                Write-Host "[$(Get-Date -Format 'HH:mm:ss')] ADMIN UNLOCK: '$($person.name)' unlocked (same target preserved)." -ForegroundColor Cyan
                Send-JsonResponse -Stream $stream -StatusCode 200 -StatusText 'OK' -Data @{
                    ok = $true
                    state = (Get-PublicStatePayload -StateObj $script:State)
                }
                continue
            }

            if ($method -eq 'POST' -and $path -eq '/api/admin/reveal') {
                $body = $null
                try { $body = $req.Body | ConvertFrom-Json } catch {}
                if ($null -eq $body -or "$($body.pin)" -ne "$($script:State.adminPin)") {
                    Send-JsonResponse -Stream $stream -StatusCode 401 -StatusText 'Unauthorized' -Data @{ error = (U "M\u00e3 PIN qu\u1ea3n tr\u1ecb kh\u00f4ng \u0111\u00fang!") }
                    continue
                }

                $byId = @{}
                foreach ($p in $script:State.participants) { $byId[$p.id] = $p.name }
                $pairs = @()
                foreach ($p in $script:State.participants) {
                    $pairs += [PSCustomObject]@{
                        giverName  = $p.name
                        targetName = $byId[$p.targetId]
                        drawn      = [bool]$p.drawn
                        drawnAt    = $p.drawnAt
                    }
                }
                Send-JsonResponse -Stream $stream -StatusCode 200 -StatusText 'OK' -Data @{
                    ok = $true
                    pairs = @($pairs)
                }
                continue
            }

            # --- STATIC FILE SERVING ---
            if ($method -eq 'GET') {
                $relPath = if ($path -eq '/' -or [string]::IsNullOrWhiteSpace($path)) { 'index.html' } else { $path.TrimStart('/') }
                $relPath = [System.Uri]::UnescapeDataString($relPath)
                if ($relPath.Contains('..') -or $relPath.Contains(':')) {
                    Send-HttpResponse -Stream $stream -StatusCode 403 -StatusText 'Forbidden' -ContentType 'text/plain' -BodyBytes ($Utf8NoBom.GetBytes('Forbidden'))
                    continue
                }

                $fullPath = Join-Path $PublicDir ($relPath -replace '/', '\')
                $resolvedPublic = (Resolve-Path $PublicDir).Path
                if ((Test-Path $fullPath -PathType Leaf) -and ((Resolve-Path $fullPath).Path.StartsWith($resolvedPublic))) {
                    $fileBytes = [System.IO.File]::ReadAllBytes($fullPath)
                    $mime = Get-MimeType -FilePath $fullPath
                    $cache = if ($relPath -like 'assets/*') { 'public, max-age=86400' } else { 'no-cache' }
                    Send-HttpResponse -Stream $stream -StatusCode 200 -StatusText 'OK' -ContentType $mime -BodyBytes $fileBytes -CacheControl $cache
                } else {
                    Send-HttpResponse -Stream $stream -StatusCode 404 -StatusText 'Not Found' -ContentType 'text/plain; charset=utf-8' -BodyBytes ($Utf8NoBom.GetBytes('404 Not Found'))
                }
                continue
            }

            Send-HttpResponse -Stream $stream -StatusCode 405 -StatusText 'Method Not Allowed' -ContentType 'text/plain' -BodyBytes ($Utf8NoBom.GetBytes('Method Not Allowed'))
        } catch {
            # Ignore client disconnects cleanly
        } finally {
            $client.Close()
        }
    }
} finally {
    $listener.Stop()
}
