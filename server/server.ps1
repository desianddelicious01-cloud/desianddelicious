<#
  Desi & Delicious – Production Backend, Static Server & Admin CMS API
  Customer Endpoints:
    - GET  /api/health
    - GET  /api/menu
    - POST /api/orders
    - GET  /api/orders?id=
    - POST /api/inquiries
  Admin Auth & CMS Endpoints (Token/Cookie Protected):
    - POST /api/admin/login
    - POST /api/admin/logout
    - GET  /api/admin/session
    - POST /api/admin/change-password
    - GET  /api/admin/overview
    - POST/PUT/DELETE /api/admin/menu/item
    - POST/DELETE     /api/admin/menu/category
    - PUT  /api/admin/config
    - PUT  /api/admin/hero
    - PUT  /api/admin/specials
    - PUT  /api/admin/gallery
    - GET  /api/admin/images
    - POST /api/admin/upload-image
    - PUT  /api/admin/orders
    - DELETE /api/admin/inquiries
#>

param(
  [int]$Port = 5500
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$DataDir = Join-Path $ProjectRoot "data"
$ImagesDir = Join-Path $ProjectRoot "assets\images"
$MenuFile = Join-Path $DataDir "menu.json"
$OrdersFile = Join-Path $DataDir "orders.json"
$InquiriesFile = Join-Path $DataDir "inquiries.json"
$AdminConfigFile = Join-Path $PSScriptRoot "admin-config.json"

if (-not (Test-Path $DataDir)) { New-Item -ItemType Directory -Force -Path $DataDir | Out-Null }
if (-not (Test-Path $ImagesDir)) { New-Item -ItemType Directory -Force -Path $ImagesDir | Out-Null }
if (-not (Test-Path $OrdersFile)) { "[]" | Set-Content -Path $OrdersFile -Encoding UTF8 }
if (-not (Test-Path $InquiriesFile)) { "[]" | Set-Content -Path $InquiriesFile -Encoding UTF8 }
if (-not (Test-Path $AdminConfigFile)) {
  $initSaltBytes = New-Object byte[] 16
  $initRng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  $initRng.GetBytes($initSaltBytes); $initRng.Dispose()
  $initSalt = [Convert]::ToBase64String($initSaltBytes)
  $initSha = [System.Security.Cryptography.SHA256]::Create()
  $initHash = [Convert]::ToBase64String($initSha.ComputeHash([System.Text.Encoding]::UTF8.GetBytes("$initSalt`:DDAdmin@2026")))
  $initSha.Dispose()
  (@{ salt = $initSalt; passwordHash = $initHash; updatedAt = (Get-Date).ToString("o") } | ConvertTo-Json) | Set-Content -Path $AdminConfigFile -Encoding UTF8
}

# Shared thread-safe state across all 16 runspaces
$SharedState = [hashtable]::Synchronized(@{
  MenuRaw  = (Get-Content -Path $MenuFile -Raw -Encoding UTF8)
  Sessions = [hashtable]::Synchronized(@{})
})

$DataMutex = New-Object System.Threading.Mutex($false, "Global\DesiDeliciousDataMutex")

$listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $Port)
$listener.Start()
Write-Host "Desi & Delicious Full-Stack Backend + Admin CMS running at http://localhost:$Port/"
Write-Host "Customer Site: http://localhost:$Port/ | Admin Panel: http://localhost:$Port/admin"

$pool = [RunspaceFactory]::CreateRunspacePool(1, 16)
$pool.Open()

$workerScript = {
  param($client, $ProjectRoot, $ImagesDir, $MenuFile, $OrdersFile, $InquiriesFile, $AdminConfigFile, $SharedState)

  Add-Type -AssemblyName System.Drawing

  $mimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".jpg"  = "image/jpeg"
    ".jpeg" = "image/jpeg"
    ".png"  = "image/png"
    ".webp" = "image/webp"
    ".svg"  = "image/svg+xml"
    ".ico"  = "image/x-icon"
  }

  function Send-Response($stream, $statusCode, $statusText, $contentType, [byte[]]$bodyBytes, $cacheHeader, $extraHeaders) {
    if (-not $cacheHeader) { $cacheHeader = "no-cache" }
    $sb = New-Object System.Text.StringBuilder
    [void]$sb.Append("HTTP/1.1 $statusCode $statusText`r`n")
    [void]$sb.Append("Content-Type: $contentType`r`n")
    [void]$sb.Append("Content-Length: $($bodyBytes.Length)`r`n")
    [void]$sb.Append("Cache-Control: $cacheHeader`r`n")
    [void]$sb.Append("Access-Control-Allow-Origin: *`r`n")
    if ($extraHeaders) {
      foreach ($h in $extraHeaders) {
        [void]$sb.Append("$h`r`n")
      }
    }
    [void]$sb.Append("Connection: close`r`n`r`n")
    $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($sb.ToString())
    $stream.Write($headerBytes, 0, $headerBytes.Length)
    if ($bodyBytes.Length -gt 0) {
      $stream.Write($bodyBytes, 0, $bodyBytes.Length)
    }
    $stream.Flush()
  }

  function Send-Json($stream, $statusCode, $statusText, $obj, $extraHeaders) {
    $json = $obj | ConvertTo-Json -Depth 10 -Compress
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
    Send-Response $stream $statusCode $statusText "application/json; charset=utf-8" $bytes "no-store" $extraHeaders
  }

  function Parse-QueryString($qs) {
    $dict = @{}
    if ([string]::IsNullOrWhiteSpace($qs)) { return $dict }
    foreach ($pair in $qs.Split('&')) {
      $kv = $pair.Split('=', 2)
      if ($kv.Length -ge 1 -and -not [string]::IsNullOrEmpty($kv[0])) {
        $k = [System.Uri]::UnescapeDataString($kv[0])
        $v = if ($kv.Length -eq 2) { [System.Uri]::UnescapeDataString(($kv[1] -replace '\+', ' ')) } else { "" }
        $dict[$k] = $v
      }
    }
    return $dict
  }

  function Get-MenuObject() {
    return ($SharedState.MenuRaw | ConvertFrom-Json)
  }

  function Save-MenuObject($menuObj) {
    $json = $menuObj | ConvertTo-Json -Depth 10
    $mutex = [System.Threading.Mutex]::OpenExisting("Global\DesiDeliciousDataMutex")
    [void]$mutex.WaitOne()
    try {
      [System.IO.File]::WriteAllText($MenuFile, $json, [System.Text.Encoding]::UTF8)
      $SharedState.MenuRaw = $json
    } finally {
      $mutex.ReleaseMutex()
    }
  }

  function Compute-SaltedHash($salt, $password) {
    $sha = [System.Security.Cryptography.SHA256]::Create()
    try {
      $bytes = $sha.ComputeHash([System.Text.Encoding]::UTF8.GetBytes("$salt`:$password"))
      return [Convert]::ToBase64String($bytes)
    } finally {
      $sha.Dispose()
    }
  }

  function Test-AdminAuth($headers) {
    $token = $headers["x-admin-token"]
    if (-not $token -and $headers["cookie"]) {
      foreach ($part in ($headers["cookie"] -split ';')) {
        $kv = $part.Trim().Split('=', 2)
        if ($kv.Length -eq 2 -and $kv[0] -eq "dd_admin_token") {
          $token = [System.Uri]::UnescapeDataString($kv[1])
          break
        }
      }
    }
    if ([string]::IsNullOrWhiteSpace($token)) { return $null }
    $sess = $SharedState.Sessions[$token]
    if (-not $sess) { return $null }
    if ((Get-Date) -gt $sess.ExpiresAt) {
      $SharedState.Sessions.Remove($token)
      return $null
    }
    return $token
  }

  try {
    $client.NoDelay = $true
    $client.ReceiveTimeout = 15000
    $client.SendTimeout = 20000
    $stream = $client.GetStream()
    $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::UTF8, $false, 8192, $true)

    $requestLine = $reader.ReadLine()
    if (-not $requestLine) { return }

    $headers = @{}
    $contentLength = 0
    while ($true) {
      $line = $reader.ReadLine()
      if ([string]::IsNullOrEmpty($line)) { break }
      $idx = $line.IndexOf(':')
      if ($idx -gt 0) {
        $hName = $line.Substring(0, $idx).Trim().ToLowerInvariant()
        $hVal = $line.Substring($idx + 1).Trim()
        $headers[$hName] = $hVal
        if ($hName -eq "content-length") {
          $contentLength = [int]$hVal
        }
      }
    }

    $bodyText = ""
    if ($contentLength -gt 0 -and $contentLength -le 6291456) {
      $buf = New-Object char[] $contentLength
      $readTotal = 0
      while ($readTotal -lt $contentLength) {
        $r = $reader.Read($buf, $readTotal, $contentLength - $readTotal)
        if ($r -le 0) { break }
        $readTotal += $r
      }
      $bodyText = -join $buf[0..($readTotal - 1)]
    } elseif ($contentLength -gt 6291456) {
      Send-Json $stream 413 "Payload Too Large" @{ error = "Payload exceeds 6 MB limit." } $null
      return
    }

    $parts = $requestLine.Split(' ')
    $method = if ($parts.Length -ge 1) { $parts[0].ToUpperInvariant() } else { "GET" }
    $rawTarget = if ($parts.Length -ge 2) { $parts[1] } else { "/" }
    $targetParts = $rawTarget.Split('?', 2)
    $path = $targetParts[0]
    $queryStr = if ($targetParts.Length -eq 2) { $targetParts[1] } else { "" }
    $queryParams = Parse-QueryString $queryStr

    if ($method -eq "OPTIONS") {
      $header = "HTTP/1.1 204 No Content`r`nAccess-Control-Allow-Origin: *`r`nAccess-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS`r`nAccess-Control-Allow-Headers: Content-Type, X-Admin-Token`r`nConnection: close`r`n`r`n"
      $hb = [System.Text.Encoding]::ASCII.GetBytes($header)
      $stream.Write($hb, 0, $hb.Length)
      $stream.Flush()
      return
    }

    # --- PUBLIC API ROUTES ---
    if ($path -eq "/api/health" -and $method -eq "GET") {
      $menuObj = Get-MenuObject
      Send-Json $stream 200 "OK" @{
        status = "ok"
        service = "Desi & Delicious Restaurant API"
        categoriesCount = $menuObj.categories.Count
        menuCount = $menuObj.items.Count
        freeDeliveryThreshold = $menuObj.config.freeDeliveryThreshold
        timestamp = (Get-Date).ToString("o")
      } $null
      return
    }

    if ($path -eq "/api/menu" -and $method -eq "GET") {
      $catFilter = $queryParams["category"]
      $qFilter = $queryParams["q"]
      if ([string]::IsNullOrWhiteSpace($catFilter) -and [string]::IsNullOrWhiteSpace($qFilter)) {
        $bytes = [System.Text.Encoding]::UTF8.GetBytes($SharedState.MenuRaw)
        Send-Response $stream 200 "OK" "application/json; charset=utf-8" $bytes "no-cache" $null
      } else {
        $menuObj = Get-MenuObject
        $filtered = @($menuObj.items | Where-Object {
          $okCat = ([string]::IsNullOrWhiteSpace($catFilter) -or $catFilter -eq "all" -or $_.categoryId -eq $catFilter)
          $okQ = ([string]::IsNullOrWhiteSpace($qFilter) -or $_.name -like "*$qFilter*" -or ($_.description -and $_.description -like "*$qFilter*"))
          $okCat -and $okQ
        })
        Send-Json $stream 200 "OK" @{
          categories = $menuObj.categories
          items = $filtered
          count = $filtered.Count
        } $null
      }
      return
    }

    if ($path -eq "/api/orders" -and $method -eq "GET") {
      $orderId = $queryParams["id"]
      $mutex = [System.Threading.Mutex]::OpenExisting("Global\DesiDeliciousDataMutex")
      [void]$mutex.WaitOne()
      try {
        $orders = @(Get-Content -Path $OrdersFile -Raw -Encoding UTF8 | ConvertFrom-Json)
      } finally {
        $mutex.ReleaseMutex()
      }
      if ($orderId) {
        $found = $orders | Where-Object { $_.orderId -eq $orderId } | Select-Object -First 1
        if ($found) { Send-Json $stream 200 "OK" $found $null }
        else { Send-Json $stream 404 "Not Found" @{ error = "Order reference not found." } $null }
      } else {
        Send-Json $stream 200 "OK" @{ count = $orders.Count } $null
      }
      return
    }

    if ($path -eq "/api/orders" -and $method -eq "POST") {
      try { $payload = $bodyText | ConvertFrom-Json } catch {
        Send-Json $stream 400 "Bad Request" @{ error = "Invalid JSON payload." } $null; return
      }
      $custName = if ($payload.customerName) { $payload.customerName.Trim() } else { "" }
      $custPhone = if ($payload.customerPhone) { ($payload.customerPhone -replace '[^0-9]', '') } else { "" }
      $custAddress = if ($payload.deliveryAddress) { $payload.deliveryAddress.Trim() } else { "" }
      $notes = if ($payload.notes) { $payload.notes.Trim() } else { "" }

      if ($custName.Length -lt 2) { Send-Json $stream 400 "Bad Request" @{ error = "Please enter your full name." } $null; return }
      if ($custPhone.Length -lt 10 -or $custPhone.Length -gt 12) { Send-Json $stream 400 "Bad Request" @{ error = "Please enter a valid 10-digit mobile number." } $null; return }
      if (-not $payload.items -or $payload.items.Count -eq 0) { Send-Json $stream 400 "Bad Request" @{ error = "Your order basket is empty." } $null; return }

      $menuObj = Get-MenuObject
      $lookup = @{}
      foreach ($it in $menuObj.items) { $lookup[$it.id] = $it }

      $verifiedItems = @()
      $subtotal = 0
      foreach ($reqItem in $payload.items) {
        $id = [string]$reqItem.itemId
        if (-not $lookup.ContainsKey($id)) { Send-Json $stream 400 "Bad Request" @{ error = "Unknown menu item: $id" } $null; return }
        $menuItem = $lookup[$id]
        $qty = [int]$reqItem.qty
        if ($qty -lt 1 -or $qty -gt 50) { Send-Json $stream 400 "Bad Request" @{ error = "Invalid quantity for $($menuItem.name)." } $null; return }

        $size = $null
        $unitPrice = 0
        if ($menuItem.sizes) {
          $reqSize = if ($reqItem.size) { ([string]$reqItem.size).ToUpperInvariant() } else { "M" }
          if ($reqSize -ne "M" -and $reqSize -ne "L") { Send-Json $stream 400 "Bad Request" @{ error = "Invalid pizza size." } $null; return }
          $size = $reqSize
          $unitPrice = [int]$menuItem.sizes.$size
        } else {
          $unitPrice = [int]$menuItem.price
        }
        $lineTotal = $unitPrice * $qty
        $subtotal += $lineTotal
        $verifiedItems += [PSCustomObject]@{
          itemId = $menuItem.id; name = $menuItem.name; size = $size; qty = $qty; unitPrice = $unitPrice; lineTotal = $lineTotal
        }
      }

      $threshold = [int]$menuObj.config.freeDeliveryThreshold
      $orderRecord = [PSCustomObject]@{
        orderId = "DD-" + (Get-Date -Format "yyyyMMdd") + "-" + (Get-Random -Minimum 1000 -Maximum 9999)
        status = "Pending Kitchen Confirmation"
        customerName = $custName
        customerPhone = $custPhone
        deliveryAddress = $custAddress
        notes = $notes
        items = $verifiedItems
        subtotal = $subtotal
        freeDelivery = ($subtotal -gt $threshold)
        createdAt = (Get-Date).ToString("o")
      }

      $mutex = [System.Threading.Mutex]::OpenExisting("Global\DesiDeliciousDataMutex")
      [void]$mutex.WaitOne()
      try {
        $existingRaw = Get-Content -Path $OrdersFile -Raw -Encoding UTF8
        $existing = if ([string]::IsNullOrWhiteSpace($existingRaw)) { @() } else { @($existingRaw | ConvertFrom-Json) }
        $existing += $orderRecord
        ($existing | ConvertTo-Json -Depth 8) | Set-Content -Path $OrdersFile -Encoding UTF8
      } finally {
        $mutex.ReleaseMutex()
      }

      Send-Json $stream 201 "Created" $orderRecord $null
      return
    }

    if ($path -eq "/api/inquiries" -and $method -eq "POST") {
      try { $payload = $bodyText | ConvertFrom-Json } catch {
        Send-Json $stream 400 "Bad Request" @{ error = "Invalid JSON payload." } $null; return
      }
      $name = if ($payload.name) { $payload.name.Trim() } else { "" }
      $phone = if ($payload.phone) { ($payload.phone -replace '[^0-9]', '') } else { "" }
      $message = if ($payload.message) { $payload.message.Trim() } else { "" }
      if ($name.Length -lt 2 -or $phone.Length -lt 10 -or $message.Length -lt 3) {
        Send-Json $stream 400 "Bad Request" @{ error = "Please provide name, 10-digit phone, and message." } $null; return
      }
      $inqRecord = [PSCustomObject]@{
        inquiryId = "INQ-" + (Get-Date -Format "yyyyMMddHHmmss")
        name = $name; phone = $phone; message = $message; createdAt = (Get-Date).ToString("o")
      }
      $mutex = [System.Threading.Mutex]::OpenExisting("Global\DesiDeliciousDataMutex")
      [void]$mutex.WaitOne()
      try {
        $existingRaw = Get-Content -Path $InquiriesFile -Raw -Encoding UTF8
        $existing = if ([string]::IsNullOrWhiteSpace($existingRaw)) { @() } else { @($existingRaw | ConvertFrom-Json) }
        $existing += $inqRecord
        ($existing | ConvertTo-Json -Depth 6) | Set-Content -Path $InquiriesFile -Encoding UTF8
      } finally {
        $mutex.ReleaseMutex()
      }
      Send-Json $stream 201 "Created" $inqRecord $null
      return
    }

    # --- ADMIN AUTH ROUTES ---
    if ($path -eq "/api/admin/login" -and $method -eq "POST") {
      try { $payload = $bodyText | ConvertFrom-Json } catch {
        Send-Json $stream 400 "Bad Request" @{ error = "Invalid JSON." } $null; return
      }
      $password = [string]$payload.password
      if ([string]::IsNullOrEmpty($password)) {
        Send-Json $stream 400 "Bad Request" @{ error = "Password is required." } $null; return
      }
      $admCfg = Get-Content -Path $AdminConfigFile -Raw -Encoding UTF8 | ConvertFrom-Json
      $computed = Compute-SaltedHash $admCfg.salt $password
      if ($computed -ceq $admCfg.passwordHash) {
        $tokenBytes = New-Object byte[] 32
        $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
        $rng.GetBytes($tokenBytes)
        $rng.Dispose()
        $token = ([Convert]::ToBase64String($tokenBytes) -replace '\+', '-' -replace '/', '_' -replace '=', '')
        $SharedState.Sessions[$token] = @{ CreatedAt = (Get-Date); ExpiresAt = (Get-Date).AddHours(8) }
        $cookie = "Set-Cookie: dd_admin_token=$token; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800"
        Send-Json $stream 200 "OK" @{ authenticated = $true; token = $token } @($cookie)
      } else {
        Start-Sleep -Milliseconds 450
        Send-Json $stream 401 "Unauthorized" @{ error = "Incorrect private password." } $null
      }
      return
    }

    if ($path -eq "/api/admin/logout" -and $method -eq "POST") {
      $token = Test-AdminAuth $headers
      if ($token) { $SharedState.Sessions.Remove($token) }
      $cookie = "Set-Cookie: dd_admin_token=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0"
      Send-Json $stream 200 "OK" @{ authenticated = $false } @($cookie)
      return
    }

    if ($path -eq "/api/admin/session" -and $method -eq "GET") {
      $token = Test-AdminAuth $headers
      Send-Json $stream 200 "OK" @{ authenticated = [bool]$token } $null
      return
    }

    # --- PROTECTED ADMIN ROUTES ---
    if ($path -like "/api/admin/*") {
      $token = Test-AdminAuth $headers
      if (-not $token) {
        Send-Json $stream 401 "Unauthorized" @{ error = "Admin authentication required." } $null
        return
      }

      if ($path -eq "/api/admin/change-password" -and $method -eq "POST") {
        $payload = $bodyText | ConvertFrom-Json
        $current = [string]$payload.currentPassword
        $next = [string]$payload.newPassword
        if ($next.Length -lt 6) {
          Send-Json $stream 400 "Bad Request" @{ error = "New password must be at least 6 characters." } $null; return
        }
        $admCfg = Get-Content -Path $AdminConfigFile -Raw -Encoding UTF8 | ConvertFrom-Json
        if ((Compute-SaltedHash $admCfg.salt $current) -cne $admCfg.passwordHash) {
          Send-Json $stream 403 "Forbidden" @{ error = "Current password is incorrect." } $null; return
        }
        $saltBytes = New-Object byte[] 16
        $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
        $rng.GetBytes($saltBytes); $rng.Dispose()
        $newSalt = [Convert]::ToBase64String($saltBytes)
        $newHash = Compute-SaltedHash $newSalt $next
        $newCfg = @{ salt = $newSalt; passwordHash = $newHash; updatedAt = (Get-Date).ToString("o") } | ConvertTo-Json
        [System.IO.File]::WriteAllText($AdminConfigFile, $newCfg, [System.Text.Encoding]::UTF8)
        Send-Json $stream 200 "OK" @{ ok = $true; message = "Private admin password updated." } $null
        return
      }

      if ($path -eq "/api/admin/overview" -and $method -eq "GET") {
        $menuObj = Get-MenuObject
        $mutex = [System.Threading.Mutex]::OpenExisting("Global\DesiDeliciousDataMutex")
        [void]$mutex.WaitOne()
        try {
          $orders = @(Get-Content -Path $OrdersFile -Raw -Encoding UTF8 | ConvertFrom-Json)
          $inquiries = @(Get-Content -Path $InquiriesFile -Raw -Encoding UTF8 | ConvertFrom-Json)
        } finally {
          $mutex.ReleaseMutex()
        }
        $imgCount = (Get-ChildItem -Path $ImagesDir -File).Count
        Send-Json $stream 200 "OK" @{
          menu = $menuObj
          orders = $orders
          inquiries = $inquiries
          imageCount = $imgCount
        } $null
        return
      }

      if ($path -eq "/api/admin/images" -and $method -eq "GET") {
        $list = @(Get-ChildItem -Path $ImagesDir -File | Sort-Object Name | ForEach-Object {
          $w = 0; $h = 0
          try {
            $img = [System.Drawing.Image]::FromFile($_.FullName)
            $w = $img.Width; $h = $img.Height; $img.Dispose()
          } catch {}
          @{
            name = $_.Name
            path = "assets/images/$($_.Name)"
            sizeKB = [Math]::Round($_.Length / 1024, 1)
            width = $w
            height = $h
          }
        })
        Send-Json $stream 200 "OK" @{ images = $list } $null
        return
      }

      if ($path -eq "/api/admin/upload-image" -and $method -eq "POST") {
        $payload = $bodyText | ConvertFrom-Json
        $rawName = [string]$payload.filename
        $dataUrl = [string]$payload.dataUrl
        if ([string]::IsNullOrWhiteSpace($rawName) -or -not ($dataUrl -match '^data:image/(jpeg|jpg|png|webp);base64,(.+)$')) {
          Send-Json $stream 400 "Bad Request" @{ error = "Valid JPG, PNG, or WEBP image data is required." } $null; return
        }
        $ext = "." + $Matches[1].Replace("jpeg", "jpg")
        $base64 = $Matches[2]
        $rawBytes = [Convert]::FromBase64String($base64)
        if ($rawBytes.Length -lt 100 -or $rawBytes.Length -gt 4194304) {
          Send-Json $stream 400 "Bad Request" @{ error = "Image must be under 4 MB." } $null; return
        }
        $stem = [System.IO.Path]::GetFileNameWithoutExtension($rawName) -replace '[^a-zA-Z0-9_-]', '-'
        $stem = $stem.Trim('-').ToLowerInvariant()
        if ([string]::IsNullOrEmpty($stem)) { $stem = "dish-photo" }
        $safeName = "$stem-$(Get-Date -Format 'HHmmss')$ext"
        $destFile = Join-Path $ImagesDir $safeName
        [System.IO.File]::WriteAllBytes($destFile, $rawBytes)
        Send-Json $stream 201 "Created" @{
          name = $safeName
          path = "assets/images/$safeName"
          sizeKB = [Math]::Round($rawBytes.Length / 1024, 1)
        } $null
        return
      }

      if ($path -eq "/api/admin/menu/item" -and ($method -eq "POST" -or $method -eq "PUT")) {
        $payload = $bodyText | ConvertFrom-Json
        $menuObj = Get-MenuObject
        $name = ([string]$payload.name).Trim()
        $categoryId = ([string]$payload.categoryId).Trim()
        $image = ([string]$payload.image).Trim()
        $desc = if ($payload.description) { ([string]$payload.description).Trim() } else { $null }

        if ($name.Length -lt 2 -or [string]::IsNullOrEmpty($categoryId) -or [string]::IsNullOrEmpty($image)) {
          Send-Json $stream 400 "Bad Request" @{ error = "Dish name, category, and image are required." } $null; return
        }

        $isPizzaMode = [bool]($payload.sizes -and ($payload.sizes.M -or $payload.sizes.L))
        $newItem = [ordered]@{
          id = if ($payload.id) { [string]$payload.id } else { "dish-" + (Get-Date -Format "yyyyMMddHHmmss") }
          categoryId = $categoryId
          name = $name
        }
        if ($desc) { $newItem["description"] = $desc }
        if ($isPizzaMode) {
          $newItem["sizes"] = @{ M = [int]$payload.sizes.M; L = [int]$payload.sizes.L }
        } else {
          $p = [int]$payload.price
          if ($p -le 0) { Send-Json $stream 400 "Bad Request" @{ error = "Price must be greater than 0." } $null; return }
          $newItem["price"] = $p
        }
        $newItem["image"] = $image

        $itemsList = New-Object System.Collections.ArrayList
        $updated = $false
        foreach ($it in $menuObj.items) {
          if ($it.id -eq $newItem.id) {
            [void]$itemsList.Add([PSCustomObject]$newItem)
            $updated = $true
          } else {
            [void]$itemsList.Add($it)
          }
        }
        if (-not $updated) {
          [void]$itemsList.Add([PSCustomObject]$newItem)
        }
        $menuObj.items = @($itemsList)
        Save-MenuObject $menuObj
        Send-Json $stream 200 "OK" @{ ok = $true; item = $newItem; updated = $updated } $null
        return
      }

      if ($path -eq "/api/admin/menu/item" -and $method -eq "DELETE") {
        $id = $queryParams["id"]
        if ([string]::IsNullOrEmpty($id)) { Send-Json $stream 400 "Bad Request" @{ error = "Missing item id." } $null; return }
        $menuObj = Get-MenuObject
        $menuObj.items = @($menuObj.items | Where-Object { $_.id -ne $id })
        $menuObj.specialDishIds = @($menuObj.specialDishIds | Where-Object { $_ -ne $id })
        Save-MenuObject $menuObj
        Send-Json $stream 200 "OK" @{ ok = $true; deletedId = $id } $null
        return
      }

      if ($path -eq "/api/admin/menu/category" -and $method -eq "POST") {
        $payload = $bodyText | ConvertFrom-Json
        $catName = ([string]$payload.name).Trim()
        if ($catName.Length -lt 2) { Send-Json $stream 400 "Bad Request" @{ error = "Category name required." } $null; return }
        $catId = if ($payload.id) { ([string]$payload.id).Trim() } else { ($catName.ToLowerInvariant() -replace '[^a-z0-9]+', '-').Trim('-') }
        $catDesc = if ($payload.shortDesc) { ([string]$payload.shortDesc).Trim() } else { "Fresh 100% pure vegetarian selections" }
        $catImg = if ($payload.image) { ([string]$payload.image).Trim() } else { "assets/images/hero-feast.jpg" }

        $menuObj = Get-MenuObject
        $cats = New-Object System.Collections.ArrayList
        $found = $false
        foreach ($c in $menuObj.categories) {
          if ($c.id -eq $catId) {
            [void]$cats.Add([PSCustomObject]@{ id = $catId; name = $catName; shortDesc = $catDesc; image = $catImg })
            $found = $true
          } else {
            [void]$cats.Add($c)
          }
        }
        if (-not $found) {
          [void]$cats.Add([PSCustomObject]@{ id = $catId; name = $catName; shortDesc = $catDesc; image = $catImg })
        }
        $menuObj.categories = @($cats)
        Save-MenuObject $menuObj
        Send-Json $stream 200 "OK" @{ ok = $true; categoryId = $catId } $null
        return
      }

      if ($path -eq "/api/admin/menu/category" -and $method -eq "DELETE") {
        $catId = $queryParams["id"]
        $menuObj = Get-MenuObject
        if (@($menuObj.items | Where-Object { $_.categoryId -eq $catId }).Count -gt 0) {
          Send-Json $stream 400 "Bad Request" @{ error = "Move or delete dishes in this category before deleting it." } $null; return
        }
        $menuObj.categories = @($menuObj.categories | Where-Object { $_.id -ne $catId })
        Save-MenuObject $menuObj
        Send-Json $stream 200 "OK" @{ ok = $true } $null
        return
      }

      if ($path -eq "/api/admin/config" -and $method -eq "PUT") {
        $payload = $bodyText | ConvertFrom-Json
        $menuObj = Get-MenuObject
        if ($payload.brandName) { $menuObj.config.brandName = [string]$payload.brandName }
        if ($payload.tagline) { $menuObj.config.tagline = [string]$payload.tagline }
        if ($payload.hours) { $menuObj.config.hours = [string]$payload.hours }
        if ($payload.freeDeliveryThreshold) { $menuObj.config.freeDeliveryThreshold = [int]$payload.freeDeliveryThreshold }
        if ($payload.address) { $menuObj.config.location.fullAddress = [string]$payload.address }
        if ($payload.phone1) {
          $raw1 = ($payload.phone1 -replace '[^0-9]', '')
          $menuObj.config.phones[0] = [PSCustomObject]@{ display = [string]$payload.phone1; raw = $raw1; whatsapp = "91$raw1" }
        }
        if ($payload.phone2) {
          $raw2 = ($payload.phone2 -replace '[^0-9]', '')
          $menuObj.config.phones[1] = [PSCustomObject]@{ display = [string]$payload.phone2; raw = $raw2; whatsapp = "91$raw2" }
        }
        if ($payload.instagramHandle) {
          $h = [string]$payload.instagramHandle
          $cleanH = $h.TrimStart('@')
          $menuObj.config.instagram = [PSCustomObject]@{ handle = "@$cleanH"; url = "https://www.instagram.com/$cleanH/" }
        }
        Save-MenuObject $menuObj
        Send-Json $stream 200 "OK" @{ ok = $true; config = $menuObj.config } $null
        return
      }

      if ($path -eq "/api/admin/hero" -and $method -eq "PUT") {
        $payload = $bodyText | ConvertFrom-Json
        $menuObj = Get-MenuObject
        $menuObj.heroSlides = @($payload.heroSlides)
        Save-MenuObject $menuObj
        Send-Json $stream 200 "OK" @{ ok = $true } $null
        return
      }

      if ($path -eq "/api/admin/specials" -and $method -eq "PUT") {
        $payload = $bodyText | ConvertFrom-Json
        $menuObj = Get-MenuObject
        $menuObj.specialDishIds = @($payload.specialDishIds)
        Save-MenuObject $menuObj
        Send-Json $stream 200 "OK" @{ ok = $true } $null
        return
      }

      if ($path -eq "/api/admin/gallery" -and $method -eq "PUT") {
        $payload = $bodyText | ConvertFrom-Json
        $menuObj = Get-MenuObject
        $menuObj.gallery = @($payload.gallery)
        Save-MenuObject $menuObj
        Send-Json $stream 200 "OK" @{ ok = $true } $null
        return
      }

      if ($path -eq "/api/admin/orders" -and $method -eq "PUT") {
        $payload = $bodyText | ConvertFrom-Json
        $oid = [string]$payload.orderId
        $newStatus = [string]$payload.status
        $mutex = [System.Threading.Mutex]::OpenExisting("Global\DesiDeliciousDataMutex")
        [void]$mutex.WaitOne()
        try {
          $orders = @(Get-Content -Path $OrdersFile -Raw -Encoding UTF8 | ConvertFrom-Json)
          foreach ($o in $orders) {
            if ($o.orderId -eq $oid) { $o.status = $newStatus }
          }
          ($orders | ConvertTo-Json -Depth 8) | Set-Content -Path $OrdersFile -Encoding UTF8
        } finally {
          $mutex.ReleaseMutex()
        }
        Send-Json $stream 200 "OK" @{ ok = $true; orderId = $oid; status = $newStatus } $null
        return
      }

      if ($path -eq "/api/admin/inquiries" -and $method -eq "DELETE") {
        $iid = $queryParams["id"]
        $mutex = [System.Threading.Mutex]::OpenExisting("Global\DesiDeliciousDataMutex")
        [void]$mutex.WaitOne()
        try {
          $inqs = @(Get-Content -Path $InquiriesFile -Raw -Encoding UTF8 | ConvertFrom-Json | Where-Object { $_.inquiryId -ne $iid })
          ($inqs | ConvertTo-Json -Depth 6) | Set-Content -Path $InquiriesFile -Encoding UTF8
        } finally {
          $mutex.ReleaseMutex()
        }
        Send-Json $stream 200 "OK" @{ ok = $true } $null
        return
      }

      Send-Json $stream 404 "Not Found" @{ error = "Admin endpoint not found." } $null
      return
    }

    # --- STATIC FILE SERVING ---
    if ($path -eq "/admin" -or $path -eq "/admin/") { $path = "/admin.html" }
    $cleanPath = ($path.TrimStart('/') -replace '/', '\')
    $cleanPath = [System.Uri]::UnescapeDataString($cleanPath)
    if ([string]::IsNullOrEmpty($cleanPath)) { $cleanPath = "index.html" }

    $fullPath = [System.IO.Path]::GetFullPath((Join-Path $ProjectRoot $cleanPath))
    if ($fullPath.StartsWith($ProjectRoot, [System.StringComparison]::OrdinalIgnoreCase) -and (Test-Path $fullPath -PathType Leaf)) {
      if ($cleanPath -like "server\*" -or $cleanPath -eq "data\orders.json" -or $cleanPath -eq "data\inquiries.json" -or $cleanPath -eq "start-server.bat") {
        $forbidden = [System.Text.Encoding]::UTF8.GetBytes("403 Forbidden")
        Send-Response $stream 403 "Forbidden" "text/plain" $forbidden "no-store" $null
        return
      }
      $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
      $ctype = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
      $bytes = [System.IO.File]::ReadAllBytes($fullPath)
      $cache = if ($ext -eq ".html" -or $ext -eq ".js" -or $ext -eq ".css") { "no-cache" } else { "public, max-age=3600" }
      Send-Response $stream 200 "OK" $ctype $bytes $cache $null
    } else {
      $notFound = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
      Send-Response $stream 404 "Not Found" "text/plain" $notFound "no-store" $null
    }
  } catch {
  } finally {
    try { $client.Client.Shutdown([System.Net.Sockets.SocketShutdown]::Send) } catch {}
    try { $client.Close() } catch {}
  }
}

$active = New-Object System.Collections.ArrayList
try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    $ps = [PowerShell]::Create()
    $ps.RunspacePool = $pool
    [void]$ps.AddScript($workerScript).AddArgument($client).AddArgument($ProjectRoot).AddArgument($ImagesDir).AddArgument($MenuFile).AddArgument($OrdersFile).AddArgument($InquiriesFile).AddArgument($AdminConfigFile).AddArgument($SharedState)
    $handle = $ps.BeginInvoke()
    [void]$active.Add(@{ Ps = $ps; Handle = $handle })

    for ($i = $active.Count - 1; $i -ge 0; $i--) {
      if ($active[$i].Handle.IsCompleted) {
        $active[$i].Ps.EndInvoke($active[$i].Handle)
        $active[$i].Ps.Dispose()
        $active.RemoveAt($i)
      }
    }
  }
} finally {
  $listener.Stop()
  $pool.Close()
  $pool.Dispose()
  $DataMutex.Dispose()
}
