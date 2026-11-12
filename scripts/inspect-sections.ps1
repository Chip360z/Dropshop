Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::OpenRead("D:\IDE\VScode\Dropshop\Pre_Projeto_TCC_Fase_2_Dropshop.docx")
$entry = $zip.GetEntry("word/document.xml")
$reader = [System.IO.StreamReader]::new($entry.Open())
[xml]$doc = $reader.ReadToEnd()
$reader.Close()
$zip.Dispose()

$paragraphs = $doc.document.body.p
Write-Host "Total paragraphs:" $paragraphs.Count
$currentSection = "Header"
$sectionWords = @{}
foreach ($p in $paragraphs) {
    $txt = $p.InnerText
    if ($txt -match '^\d\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ]+' -or $txt -match '^REFERÊNCIAS' -or $txt -match '^SUMÁRIO') {
        $currentSection = $txt.Trim()
    }
    $w = ($txt -split '\s+' | Where-Object { $_ -match '\S' }).Count
    if (-not $sectionWords.ContainsKey($currentSection)) {
        $sectionWords[$currentSection] = 0
    }
    $sectionWords[$currentSection] += $w
}

foreach ($k in $sectionWords.Keys) {
    Write-Host "$k : $($sectionWords[$k]) words"
}
