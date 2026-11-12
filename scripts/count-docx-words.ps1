Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::OpenRead("D:\IDE\VScode\Dropshop\Pre_Projeto_TCC_Fase_2_Dropshop.docx")
$entry = $zip.GetEntry("word/document.xml")
$stream = $entry.Open()
$reader = [System.IO.StreamReader]::new($stream)
$xml = $reader.ReadToEnd()
$reader.Close()
$stream.Close()
$zip.Dispose()

$text = $xml -replace '<[^>]+>', ' '
$words = ($text -split '\s+' | Where-Object { $_ -match '\S' }).Count
Write-Host "Total Words in Word Document: $words"
Write-Host "Pages at 350 words/page (Times New Roman 12, 1.5 line spacing):" ([math]::Round($words / 350, 1))
