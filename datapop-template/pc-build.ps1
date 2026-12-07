# PC(윈도)용: 템플릿 폴더에서 실행. node는 C:\GPT관리용\tools\node-v24.22.0-win-x64 를 이 창에서만 PATH 앞에 둔다.
param([string]$Script = "script.coffee.json", [string]$Out = "coffee-full")
$ErrorActionPreference = "Stop"
$env:PATH = "C:\GPT관리용\tools\node-v24.22.0-win-x64;" + $env:PATH
node tools/build-timing.mjs $Script public/audio/narr.mp3 episode.json
node render.mjs episode.json "$Out-raw.mp4"
ffmpeg -y -i "$Out-raw.mp4" -c:v copy -af "loudnorm=I=-14:TP=-1.5:LRA=11" -ar 48000 -c:a aac -b:a 192k "$Out.mp4"
ffmpeg -hide_banner -i "$Out.mp4" -af ebur128 -f null - 2>&1 | Select-String "I:" | Select-Object -Last 1
