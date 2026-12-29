# Print sticker helper (PH). Takes sticker PDFs that the BigSeller print plugin exported on this PC (its printer "Batch Export") and prints them.
# Every printer has its own line, so 3 printers can work at the same time. One list = one Windows print job, title sticker last.
# Only listens on this PC (localhost) and only answers pages of bigseller.com. Needs Windows 10 or 11, nothing to install.
param([int]$Port = 21420, [string]$Root = '', [string]$Flag = '', [int]$Idle = 900)
$ErrorActionPreference = 'Stop'
$VERSION = '1.5'
$ORIGINS = @('https://www.bigseller.com', 'https://bigseller.com')

$CS = @'
using System; using System.Drawing; using System.Drawing.Imaging; using System.Runtime.InteropServices;
public static class PhBits {
  // Thermal printers only know black and white. Decide it here, or the driver turns grey edges into dots and barcodes get hard to scan.
  public static Bitmap BlackWhite(Bitmap src) {
    int w = src.Width, h = src.Height; Rectangle r = new Rectangle(0, 0, w, h);
    Bitmap dst = new Bitmap(w, h, PixelFormat.Format1bppIndexed);
    BitmapData a = src.LockBits(r, ImageLockMode.ReadOnly, PixelFormat.Format24bppRgb), b = dst.LockBits(r, ImageLockMode.WriteOnly, PixelFormat.Format1bppIndexed);
    byte[] s = new byte[a.Stride * h], d = new byte[b.Stride * h]; Marshal.Copy(a.Scan0, s, 0, s.Length);
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { int i = y * a.Stride + x * 3; if (s[i] * 11 + s[i + 1] * 59 + s[i + 2] * 30 > 15000) d[y * b.Stride + (x >> 3)] |= (byte)(128 >> (x & 7)); }
    Marshal.Copy(d, 0, b.Scan0, d.Length); src.UnlockBits(a); dst.UnlockBits(b); return dst;
  }
  // Is this part of a black and white picture empty? Outside the picture counts as empty.
  public static bool Empty(Bitmap img, int x, int y, int w, int h) {
    Rectangle r = Rectangle.Intersect(new Rectangle(x, y, w, h), new Rectangle(0, 0, img.Width, img.Height)); if (r.Width <= 0 || r.Height <= 0) return true;
    BitmapData a = img.LockBits(new Rectangle(0, 0, img.Width, img.Height), ImageLockMode.ReadOnly, PixelFormat.Format1bppIndexed);
    byte[] s = new byte[a.Stride * img.Height]; Marshal.Copy(a.Scan0, s, 0, s.Length); img.UnlockBits(a);
    for (int j = r.Top; j < r.Bottom; j++) for (int i = r.Left; i < r.Right; i++) if ((s[j * a.Stride + (i >> 3)] & (128 >> (i & 7))) == 0) return false;
    return true;
  }
}
'@

# After every export the plugin asks where to save a copy. Nobody needs it here, and the boxes would pile up: press Cancel on that box only.
$BOX = @'
using System; using System.Text; using System.Diagnostics; using System.Threading; using System.Runtime.InteropServices;
public static class PhBox {
  delegate bool Each(IntPtr h, IntPtr p);
  [DllImport("user32.dll")] static extern bool EnumWindows(Each f, IntPtr p);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  public static DateTime Until = DateTime.MinValue;      // only for a short time after a list of ours
  static bool Look(IntPtr h, IntPtr p) {
    StringBuilder t = new StringBuilder(200), c = new StringBuilder(50); GetWindowText(h, t, 200); GetClassName(h, c, 50);
    if (IsWindowVisible(h) && c.ToString() == "#32770" && t.ToString().StartsWith("Select an export location")) PostMessage(h, 0x0111, (IntPtr)2, IntPtr.Zero);
    return true;
  }
  public static void Start() { Thread t = new Thread(delegate() { while (true) { Thread.Sleep(500); if (DateTime.Now < Until) EnumWindows(new Each(Look), IntPtr.Zero); } }); t.IsBackground = true; t.Start(); }
}
'@

# Runs once per printer, in its own thread.
$WORK = {
  param($queue, $jobs, $printer, $cs)
  $ErrorActionPreference = 'Stop'
  Add-Type -AssemblyName System.Drawing, System.Runtime.WindowsRuntime
  if (-not ('PhBits' -as [type])) { Add-Type -TypeDefinition $cs -ReferencedAssemblies System.Drawing }
  [void][Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
  [void][Windows.Data.Pdf.PdfDocument, Windows.Data.Pdf, ContentType = WindowsRuntime]
  [void][Windows.Storage.Streams.InMemoryRandomAccessStream, Windows.Storage.Streams, ContentType = WindowsRuntime]
  $ext = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 }
  $asOp = ($ext | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
  $asAct = ($ext | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction' })[0]
  function WaitOp($op, $type) { $t = $asOp.MakeGenericMethod($type).Invoke($null, @($op)); [void]$t.Wait(30000); $t.Result }
  function WaitAct($op) { $t = $asAct.Invoke($null, @($op)); if (-not $t.Wait(30000)) { throw 'Reading a sticker took too long' } }

  function OpenPdf($path) {
    $f = WaitOp ([Windows.Storage.StorageFile]::GetFileFromPathAsync($path)) ([Windows.Storage.StorageFile])
    WaitOp ([Windows.Data.Pdf.PdfDocument]::LoadFromFileAsync($f)) ([Windows.Data.Pdf.PdfDocument])
  }
  function OpenBytes($bytes) {      # a PDF that the page sent: stays in memory, never on the disk
    $m = New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
    $s = [System.IO.WindowsRuntimeStreamExtensions]::AsStream($m); $s.Write($bytes, 0, $bytes.Length); $s.Flush(); $m.Seek(0)
    WaitOp ([Windows.Data.Pdf.PdfDocument]::LoadFromStreamAsync($m)) ([Windows.Data.Pdf.PdfDocument])
  }
  # pdfs = one entry per order, in print order: which PDF and which of its pages (from 1). Every page that was sent must be used exactly once, or nothing is printed.
  function FromPdfs($list, $data, $cuts) {
    $docs = @{}; $used = @{}; $k = -1
    foreach ($id in @($data.Keys)) { try { $docs[$id] = OpenBytes $data[$id] } catch { throw 'Cannot read the sticker PDF' }; if (-not $docs[$id]) { throw 'Cannot read the sticker PDF' } }
    foreach ($e in $list) {
      $k++; $d = $docs[[string]$e.id]; $want = @($e.pages | Where-Object { $null -ne $_ }); if (-not $want.Count) { $want = @(1..$d.PageCount) }
      for ($i = 0; $i -lt $want.Count; $i++) {
        $no = [int]$want[$i]; $key = [string]$e.id + '/' + $no
        if ($no -lt 1 -or $no -gt $d.PageCount) { throw ('Sticker ' + ($k + 1) + ': the PDF has no page ' + $no) }
        if ($used[$key]) { throw ('Sticker ' + ($k + 1) + ': page ' + $no + ' is used twice') }
        $used[$key] = $true; , @($d, ($no - 1), (($i -eq $want.Count - 1) -and ($cuts -contains $k)), ('' + ($k + 1) + '-' + ($i + 1) + '/' + $want.Count))
      }
    }
    $all = 0; foreach ($d in $docs.Values) { $all += $d.PageCount }
    if ($all -ne $used.Count) { throw "The PDF has $all pages, the list uses $($used.Count)" }
  }
  # The plugin's own temp files are password protected; the copies in its export folder are not. One folder per export: N-<order code>.pdf, and a .zip next to it when it is finished.
  # Take the newest finished export that holds exactly the orders of this list, in the order the page asked for. Anything missing or extra: print nothing.
  function FindExport($orders, $root, $from) {
    $end = (Get-Date).AddSeconds(60); $why = 'no new export folder'
    while ($true) {
      foreach ($dir in @(Get-ChildItem -LiteralPath $root -Directory | Where-Object { $_.CreationTime -ge $from } | Sort-Object CreationTime -Descending)) {
        $byOrder = @{}; $total = 0
        foreach ($pdf in @(Get-ChildItem -LiteralPath $dir.FullName -Filter *.pdf -File | Where-Object { $_.Name -match '^\d+-' } | Sort-Object { [int]($_.Name -split '-', 2)[0] })) {
          $code = ($pdf.BaseName -split '-', 2)[1]; if (-not $byOrder[$code]) { $byOrder[$code] = New-Object System.Collections.Queue }; $byOrder[$code].Enqueue($pdf.FullName); $total++
        }
        if (-not @($orders | Where-Object { $byOrder[[string]$_] }).Count) { continue }
        if (-not (Test-Path -LiteralPath ($dir.FullName + '.zip'))) { $why = 'the export is not finished'; continue }
        $found = @(); $lost = @()
        foreach ($code in $orders) { $have = $byOrder[[string]$code]; if ($have -and $have.Count) { $found += $have.Dequeue() } else { $lost += [string]$code } }
        if ($lost.Count) { $why = 'not in the export: ' + ($lost -join ', '); continue }
        if ($total -ne $found.Count) { $why = "the export has $total stickers, the list has $($found.Count)"; continue }
        return $found
      }
      if ((Get-Date) -gt $end) { throw "Stickers not ready: $why" }
      Start-Sleep -Milliseconds 300
    }
  }
  function DrawPdf($page, $w, $h) {
    $o = New-Object Windows.Data.Pdf.PdfPageRenderOptions; $o.DestinationWidth = [uint32]$w; $o.DestinationHeight = [uint32]$h
    $m = New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
    WaitAct ($page.RenderToStreamAsync($m, $o))
    $s = [System.IO.WindowsRuntimeStreamExtensions]::AsStream($m); $raw = New-Object System.Drawing.Bitmap($s)
    try { [PhBits]::BlackWhite($raw) } finally { $raw.Dispose(); $s.Dispose() }
  }
  # The small number that the plugin prints under every sticker: place in the list - page / pages of this order. Same spot and size, above the cut line.
  # Never over the label: when the spot is taken, try the left and the right corner, else leave it out.
  function DrawNumber($g, $img, $text, $W, $H, $left, $top) {
    $px = $H * 0.01754; $fmt = [System.Drawing.StringFormat]::GenericTypographic
    $f = New-Object System.Drawing.Font('Arial', [single]$px, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $wd = $g.MeasureString($text, $f, 100000, $fmt).Width; $y = $H * 0.9795 - $px * 0.905      # 0.905: from the top of an Arial line to its base
    foreach ($at in 0.4475, 0.04, 0.85) {
      $x = $W * $at
      if ([PhBits]::Empty($img, [int]($x - $left - $px * 0.3), [int]($y - $top), [int]($wd + $px * 0.6), [int]($px * 1.1))) { $g.DrawString($text, $f, [System.Drawing.Brushes]::Black, [single]$x, [single]$y, $fmt); break }
    }
    $f.Dispose()
  }
  function DrawTitle($g, $t, $W, $H) {
    $pad = [int]($W * 0.05); $in = $W - 2 * $pad; $y = $pad; $B = [System.Drawing.Brushes]::Black
    $fmt = [System.Drawing.StringFormat]::GenericTypographic
    $line = {
      param($text, $max, $bold)
      $style = [System.Drawing.FontStyle]::Regular; if ($bold) { $style = [System.Drawing.FontStyle]::Bold }
      $px = [double]$max * $H
      $f = New-Object System.Drawing.Font('Arial', [single]$px, $style, [System.Drawing.GraphicsUnit]::Pixel); $wd = $g.MeasureString($text, $f, 100000, $fmt).Width
      if ($wd -gt $in) { $px = $px * $in / $wd * 0.98; $f.Dispose(); $f = New-Object System.Drawing.Font('Arial', [single]$px, $style, [System.Drawing.GraphicsUnit]::Pixel) }
      $g.DrawString($text, $f, $B, [single]$pad, [single]$script:ty, $fmt); $script:ty += $px * 1.12; $f.Dispose()
    }
    $script:ty = $y
    foreach ($row in $t.big) { & $line ([string]$row[0]) $row[1] $true }      # not $b: PowerShell would overwrite the brush $B
    $g.FillRectangle($B, [single]$pad, [single]$script:ty, [single]$in, [single]($H * 0.006)); $script:ty += $H * 0.02
    $qr = @($t.qr); $m = [Math]::Max(1, [Math]::Floor($H * 0.185 / $qr.Count)); $side = $m * $qr.Count; $x0 = $pad; $y0 = [int]($H - $pad - $side)
    $need = 0; foreach ($r in $t.rows) { $need += 0.064; if ($r[0]) { $need += 0.02912 } }      # rows shrink when needed, never over the QR code
    $fit = [Math]::Min(1.0, ($y0 - 4 * $m - $script:ty) / ($need * $H))                         # 1.0, not 1: with 1 PowerShell rounds to a whole number
    foreach ($r in $t.rows) { if ($r[0]) { & $line ([string]$r[0]) (0.026 * $fit) $false }; & $line ([string]$r[1]) (0.05 * $fit) $true; $script:ty += $H * 0.008 * $fit }
    for ($r = 0; $r -lt $qr.Count; $r++) { $s = [string]$qr[$r]; for ($c = 0; $c -lt $s.Length; $c++) { if ($s[$c] -eq '1') { $g.FillRectangle($B, [int]($x0 + $c * $m), [int]($y0 + $r * $m), [int]$m, [int]$m) } } }
    $left = [int]($x0 + $side + $W * 0.06); $px = $H * 0.035; $f = New-Object System.Drawing.Font('Arial', [single]$px, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $wd = $g.MeasureString($t.code, $f, 100000, $fmt).Width; $room = $W - $pad - $left
    if ($wd -gt $room) { $px = $px * $room / $wd * 0.98; $f.Dispose(); $f = New-Object System.Drawing.Font('Arial', [single]$px, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel) }
    $g.DrawString($t.code, $f, $B, [single]$left, [single]($y0 + $side / 2 - $px / 2), $fmt); $f.Dispose()
  }

  foreach ($job in $queue.GetConsumingEnumerable()) {
    $st = $jobs[$job.id]; $doc = $null
    try {
      $st.state = 'printing'
      if ($job.orders.Count) { $job.files = @(FindExport $job.orders $job.exportRoot $job.from) }
      # Open every file first: a missing or broken sticker stops the list before anything is on paper.
      $pages = New-Object System.Collections.ArrayList
      $k = -1; foreach ($p in $job.files) { $k++; try { $d = OpenPdf $p } catch { $ex = $_.Exception; while ($ex.InnerException) { $ex = $ex.InnerException }; throw ('Cannot read sticker ' + ($k + 1) + ' (' + [IO.Path]::GetFileName($p) + '): ' + ('0x{0:X8}' -f $ex.HResult)) }; for ($i = 0; $i -lt $d.PageCount; $i++) { [void]$pages.Add(@($d, $i, (($i -eq $d.PageCount - 1) -and ($job.cuts -contains $k)))) } }
      if ($job.pdfs.Count) { foreach ($p in @(FromPdfs $job.pdfs $job.data $job.cuts)) { [void]$pages.Add($p) } }
      $st.pages = $pages.Count + [int][bool]$job.title
      # Some orders have a 2-page sticker: the title must say how many stickers really come out.
      if ($job.title -and $pages.Count) { foreach ($r in $job.title.rows) { $r[1] = [string]$r[1] -replace '^\d+ stickers', ('' + $pages.Count + ' stickers') } }
      $doc = New-Object System.Drawing.Printing.PrintDocument
      $doc.DocumentName = $job.name; $doc.PrinterSettings.PrinterName = $printer
      if (-not $doc.PrinterSettings.IsValid) { throw "Printer not found: $printer" }
      $doc.PrintController = New-Object System.Drawing.Printing.StandardPrintController
      $ps = $doc.DefaultPageSettings.PaperSize
      if ($ps.Width -lt 350 -or $ps.Width -gt 450 -or $ps.Height -lt 550 -or $ps.Height -gt 650) { $doc.DefaultPageSettings.PaperSize = New-Object System.Drawing.Printing.PaperSize('4x6', 400, 600) }
      $doc.DefaultPageSettings.Landscape = $false
      $doc.DefaultPageSettings.Margins = New-Object System.Drawing.Printing.Margins(0, 0, 0, 0)
      $script:n = 0; $script:bad = $null
      $doc.add_PrintPage({
        param($sender, $e)
        try {
          $g = $e.Graphics; $g.PageUnit = [System.Drawing.GraphicsUnit]::Pixel; $dx = $g.DpiX; $dy = $g.DpiY
          $W = [int]($e.PageBounds.Width / 100 * $dx); $H = [int]($e.PageBounds.Height / 100 * $dy)
          $g.TranslateTransform([single](-$e.PageSettings.HardMarginX / 100 * $dx), [single](-$e.PageSettings.HardMarginY / 100 * $dy))
          if ($script:n -lt $pages.Count) {
            $page = $pages[$script:n][0].GetPage([uint32]$pages[$script:n][1])
            try {
              $s = $page.Size; $k = [Math]::Min($W / $s.Width, $H / $s.Height); $pw = [int]($s.Width * $k); $ph = [int]($s.Height * $k)
              $b = DrawPdf $page $pw $ph
              $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor; $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
              $g.DrawImage($b, (New-Object System.Drawing.Rectangle([int](($W - $pw) / 2), [int](($H - $ph) / 2), $pw, $ph)))
              if ($pages[$script:n][3]) { DrawNumber $g $b $pages[$script:n][3] $W $H ([int](($W - $pw) / 2)) ([int](($H - $ph) / 2)) }      # PDFs from the page only, the plugin's files have it
              $b.Dispose()
              # End of a product group: thick line on the bottom edge = tear here.
              if ($pages[$script:n][2]) { $bar = [Math]::Max(8, [int]($H * 0.012)); $g.FillRectangle([System.Drawing.Brushes]::Black, 0, ($H - $bar), $W, $bar) }
            } finally { $page.Dispose() }
          } else { DrawTitle $g $job.title $W $H }
          $script:n++; $st.done = $script:n; $e.HasMorePages = $script:n -lt $st.pages
        } catch { $script:bad = $_.Exception.Message; $e.Cancel = $true; $e.HasMorePages = $false }
      })
      $doc.Print()
      if ($script:bad) { throw $script:bad }
      $st.state = 'done'
    } catch { $st.error = $_.Exception.Message; $st.state = 'error' } finally { if ($doc) { $doc.Dispose() }; if ($job.data) { $job.data.Clear() }; $pages = $null }
  }
}

$jobs = [hashtable]::Synchronized(@{}); $lines = @{}; $order = New-Object System.Collections.Queue
function Line($printer) {
  if (-not $lines[$printer]) {
    $q = New-Object 'System.Collections.Concurrent.BlockingCollection[object]'
    $rs = [runspacefactory]::CreateRunspace(); $rs.ApartmentState = 'MTA'; $rs.Open()
    $p = [powershell]::Create(); $p.Runspace = $rs
    [void]$p.AddScript($WORK).AddArgument($q).AddArgument($jobs).AddArgument($printer).AddArgument($CS); [void]$p.BeginInvoke()
    $lines[$printer] = @{ q = $q; p = $p }
  }
  , $lines[$printer].q                                                      # the comma keeps an empty queue from turning into nothing
}
$seen = @{ at = [DateTime]::MinValue; list = @() }
function Printers {      # asking Windows takes 1-2 seconds, so keep the answer for a short time
  if (((Get-Date) - $seen.at).TotalSeconds -gt 15) { $seen.list = @(Get-CimInstance Win32_Printer | ForEach-Object { @{ name = $_.Name; offline = [bool]$_.WorkOffline } }); $seen.at = Get-Date }
  $seen.list
}
function ExportRoot($near) {      # near = any temp file of the plugin, so it is found wherever it is installed
  if ($Root) { return $Root }
  if (([string]$near).Replace('/', '\') -match '^([A-Za-z]:\\(?:[^\\]+\\)*?temp)\\') { $d = $Matches[1] + '\batch_export'; if (Test-Path -LiteralPath $d) { return $d } }
  $all = Get-PSDrive -PSProvider FileSystem | ForEach-Object { foreach ($d in '', 'Program Files\', 'Program Files (x86)\') { $_.Root + $d + 'BigSeller Print Plugin\temp\batch_export' } }
  @($all | Where-Object { Test-Path -LiteralPath $_ })[0]
}
# Start with Windows: one line in the Run list of this Windows user, only when a manager ticks the box on the page.
$RUN = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'; $RUNNAME = 'PH sticker helper'; $STARTER = Join-Path $PSScriptRoot 'start-helper.cmd'; $RUNLINE = 'cmd.exe /c ""' + $STARTER + '""'
function AutoStart { [bool]((Get-ItemProperty -Path $RUN -Name $RUNNAME -ErrorAction SilentlyContinue).$RUNNAME -eq $RUNLINE) }
function SetAutoStart($on) {
  if (-not $on) { Remove-ItemProperty -Path $RUN -Name $RUNNAME -ErrorAction SilentlyContinue; return }
  if (-not (Test-Path -LiteralPath $STARTER)) { throw 'start-helper is not in the same folder.' }
  if ($RUNLINE.Length -gt 259) { throw 'The folder name is too long. Move the folder to the Desktop and try again.' }
  if (-not (Test-Path $RUN)) { [void](New-Item -Path $RUN -Force) }
  Set-ItemProperty -Path $RUN -Name $RUNNAME -Value $RUNLINE
}
# PDFs that the page sent and that no list uses yet: id -> bytes and time.
$pdfs = @{}; $MAXPDF = 100MB; $MAXALL = 400MB
function DropOld { foreach ($k in @($pdfs.Keys)) { if (((Get-Date) - $pdfs[$k].at).TotalMinutes -gt 30) { $pdfs.Remove($k) } } }
function KeepPdf([byte[]]$b) {
  DropOld
  if ($b.Length -lt 100 -or [Text.Encoding]::ASCII.GetString($b, 0, 5) -ne '%PDF-') { return @{ ok = $false; error = 'not a PDF' } }
  $sum = $b.Length; foreach ($p in $pdfs.Values) { $sum += $p.bytes.Length }; if ($sum -gt $MAXALL) { return @{ ok = $false; error = 'too many PDFs are waiting' } }
  $id = [guid]::NewGuid().ToString('N'); $pdfs[$id] = @{ bytes = $b; at = Get-Date }
  @{ ok = $true; id = $id }
}
function Handle($rq, $body) {
  $path = $rq.Url.AbsolutePath
  if ($path -eq '/ping') { return @{ ok = $true; version = $VERSION; printers = @(Printers); autostart = (AutoStart); pdf = $true; held = $pdfs.Count } }
  if ($path -eq '/pdf' -and $rq.HttpMethod -eq 'POST') { return KeepPdf $body }
  if ($path -eq '/autostart' -and $rq.HttpMethod -eq 'POST') { SetAutoStart ([bool]($body | ConvertFrom-Json).on); return @{ ok = $true; autostart = (AutoStart) } }
  if ($path -eq '/job') {
    $s = $jobs[[string]$rq.QueryString['id']]; if (-not $s) { return @{ ok = $false; error = 'unknown job' } }
    return @{ ok = $true; state = $s.state; done = $s.done; pages = $s.pages; error = $s.error }
  }
  if ($path -eq '/print' -and $rq.HttpMethod -eq 'POST') {
    $j = $body | ConvertFrom-Json; $id = [string]$j.id
    if (-not $id -or -not $j.printer -or (-not $j.orders -and -not $j.pdfs -and -not $j.title)) { return @{ ok = $false; error = 'bad request' } }
    if ($jobs[$id]) { return @{ ok = $true; again = $true } }                 # asked twice: never print twice
    if (-not (Printers | Where-Object { $_.name -eq $j.printer })) { return @{ ok = $false; error = "Printer not found: $($j.printer)" } }
    $orders = @($j.orders | Where-Object { $_ } | ForEach-Object { [string]$_ }); $exportRoot = ''
    $list = @($j.pdfs | Where-Object { $_ }); $data = @{}; $many = $orders.Count
    if ($list.Count) {      # PDFs from the page: the export folder is not needed
      if ($many -and $many -ne $list.Count) { return @{ ok = $false; error = "The list has $many orders, but $($list.Count) stickers were sent" } }
      foreach ($e in $list) { $p = $pdfs[[string]$e.id]; if (-not $p) { return @{ ok = $false; error = 'A sticker PDF is missing. Send it again.' } }; $data[[string]$e.id] = $p.bytes }
      $many = $list.Count; $orders = @()
    }
    if ($orders.Count) { $exportRoot = ExportRoot $j.near; if (-not $exportRoot) { return @{ ok = $false; error = 'BigSeller plugin export folder not found' } } }
    $q = Line ([string]$j.printer)                                            # before the id is saved, so a failure can be sent again
    $jobs[$id] = [hashtable]::Synchronized(@{ state = 'waiting'; done = 0; pages = 0; error = '' })
    $order.Enqueue($id); while ($order.Count -gt 500) { $jobs.Remove($order.Dequeue()) }
    foreach ($k in @($data.Keys)) { $pdfs.Remove($k) }                        # each PDF is used by one list only
    if ($orders.Count) { [PhBox]::Until = (Get-Date).AddSeconds(20) }
    $q.Add(@{ id = $id; name = [string]$j.name; files = @(); orders = $orders; exportRoot = $exportRoot; from = (Get-Date).AddMinutes(-10); cuts = @($j.cuts); title = $j.title; pdfs = $list; data = $data })
    Write-Host ((Get-Date -Format 'HH:mm:ss') + "  $($j.name)  $many stickers  ->  $($j.printer)")
    return @{ ok = $true }
  }
  @{ ok = $false; error = 'not found' }
}

$l = New-Object System.Net.HttpListener; $l.Prefixes.Add("http://localhost:$Port/")
try { $l.Start() } catch { Write-Host 'The sticker helper is already running. You can close this window.'; Start-Sleep 5; exit }
Add-Type -TypeDefinition $BOX; [PhBox]::Start()
$Host.UI.RawUI.WindowTitle = 'Sticker helper - keep this window open'
Write-Host "Sticker helper $VERSION is ready. Keep this window open."
$last = [DateTime]::MinValue      # no request yet = nobody is using it
while ($l.IsListening) {
  $wait = $l.GetContextAsync()
  while (-not $wait.Wait(1000)) {      # launcher.ps1 has a new version ready: stop only when no list is waiting or printing and no page asked anything for 15 minutes
    if ($Flag -and ((Get-Date) - $last).TotalSeconds -gt $Idle -and (Test-Path -LiteralPath $Flag) -and -not @($jobs.Values | Where-Object { $_.state -eq 'waiting' -or $_.state -eq 'printing' }).Count) { $l.Stop(); [Environment]::Exit(75) }
  }
  $last = Get-Date; $c = $wait.Result; $rq = $c.Request; $rs = $c.Response
  try {
    $o = [string]$rq.Headers['Origin']
    if ($ORIGINS -notcontains $o) { $rs.StatusCode = 403; continue }
    $rs.Headers['Access-Control-Allow-Origin'] = $o; $rs.Headers['Vary'] = 'Origin'
    if ($rq.HttpMethod -eq 'OPTIONS') { $rs.Headers['Access-Control-Allow-Private-Network'] = 'true'; $rs.Headers['Access-Control-Allow-Headers'] = 'Content-Type'; $rs.Headers['Access-Control-Allow-Methods'] = 'GET, POST'; $rs.StatusCode = 204; continue }
    $body = ''
    if ($rq.Url.AbsolutePath -eq '/pdf') {      # raw bytes, not text
      if ($rq.ContentLength64 -gt $MAXPDF) { $rs.StatusCode = 413; continue }
      $mem = New-Object IO.MemoryStream; $rq.InputStream.CopyTo($mem); $body = $mem.ToArray(); $mem.Dispose()
    } elseif ($rq.HasEntityBody) { $body = (New-Object IO.StreamReader($rq.InputStream, [Text.Encoding]::UTF8)).ReadToEnd() }
    try { $out = Handle $rq $body } catch { $out = @{ ok = $false; error = $_.Exception.Message } }
    $by = [Text.Encoding]::UTF8.GetBytes(($out | ConvertTo-Json -Depth 5 -Compress)); $rs.ContentType = 'application/json; charset=utf-8'; $rs.OutputStream.Write($by, 0, $by.Length)
  } catch { Write-Host $_.Exception.Message } finally { try { $rs.Close() } catch {} }
}
