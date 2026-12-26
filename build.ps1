# Сборка APK без Gradle: powershell -ExecutionPolicy Bypass -File build.ps1
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot; $app = "$root\app"; $tmp = "$root\build"; $out = "$root\Шахматы.apk"
$jdk = "$root\sdk\jdk\bin"; $bt = "$root\sdk\build-tools"; $android = "$root\sdk\android.jar"
$key = "$root\keystore\chess.keystore"; $pass = "$root\keystore\pass.txt" # пароль лежит рядом с ключом, оба файла никуда не передаём
if (!(Test-Path $pass)) { throw "Нет файла с паролем ключа: $pass" }

function Step($name, $exe, $list) {
    Write-Host "- $name"
    $ErrorActionPreference = 'Continue'
    & $exe @list
    if ($LASTEXITCODE) { throw "Ошибка на шаге: $name" }
}

if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
$null = mkdir "$tmp\gen", "$tmp\classes", "$tmp\dex"
Step 'ресурсы' "$bt\aapt2.exe" @('compile', '--dir', "$app\res", '-o', "$tmp\res.zip")
Step 'манифест' "$bt\aapt2.exe" @('link', '-o', "$tmp\app.apk", '-I', $android, '--manifest', "$app\AndroidManifest.xml", '--java', "$tmp\gen",
    '--min-sdk-version', '26', '--target-sdk-version', '34', "$tmp\res.zip")
$src = (Get-ChildItem "$app\java", "$tmp\gen" -Recurse -Filter *.java).FullName
Step 'java' "$jdk\javac.exe" (@('-encoding', 'UTF-8', '-source', '8', '-target', '8', '-Xlint:-options', '-bootclasspath', $android,
    '-classpath', "$bt\core-lambda-stubs.jar", '-d', "$tmp\classes") + $src)
Step 'классы' "$jdk\jar.exe" @('cf', "$tmp\classes.jar", '-C', "$tmp\classes", '.')
Step 'dex' "$jdk\java.exe" @('-cp', "$bt\lib\d8.jar", 'com.android.tools.r8.D8', '--release', '--min-api', '26', '--lib', $android, '--output', "$tmp\dex", "$tmp\classes.jar")
# jar, а не aapt2: на Windows aapt2 пишет пути с обратной косой чертой, Android их не откроет
Step 'содержимое' "$jdk\jar.exe" @('uMf', "$tmp\app.apk", '-C', "$tmp\dex", 'classes.dex', '-C', $app, 'assets')
Step 'выравнивание' "$bt\zipalign.exe" @('-p', '-f', '4', "$tmp\app.apk", "$tmp\aligned.apk")
# Приложение обновляется, только если подпись та же. С другим ключом его пришлось бы удалить вместе с прогрессом
if (-not (Test-Path $key)) { throw "Нет ключа подписи: $key. Верните его из копии. Новый ключ не подойдёт: обновление не встанет поверх старой версии." }
$print = 'f0a9f0cf6e4b043d39afa3aa37998ea0c9dd941cd36854d077a8f60c0aa3940f'
Step 'подпись' "$jdk\java.exe" @('-jar', "$bt\lib\apksigner.jar", 'sign', '--ks', $key, '--ks-pass', "file:$pass", '--out', "$tmp\signed.apk", "$tmp\aligned.apk")
Step 'проверка подписи' "$jdk\java.exe" @('-jar', "$bt\lib\apksigner.jar", 'verify', '--min-sdk-version', '26', "$tmp\signed.apk")
$signs = & "$jdk\java.exe" -jar "$bt\lib\apksigner.jar" verify --min-sdk-version 26 --print-certs "$tmp\signed.apk"
if (-not ($signs -match $print)) { throw 'APK подписан другим ключом. Готовый Шахматы.apk не тронут.' }
Copy-Item "$tmp\signed.apk" $out -Force
Write-Host ("Готово: {0}, {1:N1} МБ" -f $out, ((Get-Item $out).Length / 1MB))
