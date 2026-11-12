Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::OpenRead("D:\IDE\VScode\Dropshop\Pre_Projeto_TCC_Fase_2_Dropshop.docx")
$entry = $zip.GetEntry("word/document.xml")
$reader = [System.IO.StreamReader]::new($entry.Open())
[xml]$doc = $reader.ReadToEnd()
$reader.Close()
$zip.Dispose()

$paragraphs = $doc.document.body.p
$inBody = $false
$bodyWords = 0
$bodyParas = 0
foreach ($p in $paragraphs) {
    $t = $p.InnerText.Trim()
    if ($t -eq "1. INTRODUÇÃO") { $inBody = $true }
    if ($inBody) {
        $bodyParas++
        $w = ($t -split '\s+' | Where-Object { $_ -match '\S' }).Count
        $bodyWords += $w
    }
}
Write-Host "Body paragraphs (1. INTRODUÇÃO to end): $bodyParas"
Write-Host "Body words: $bodyWords"
Write-Host "Estimated pages at 320 words/page (Times New Roman 12, 1.5 line spacing):" ([math]::Round($bodyWords / 320, 1))
