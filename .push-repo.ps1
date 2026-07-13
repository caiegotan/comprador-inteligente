$token = (Get-Content "C:\Users\mmsoo\Projects\comprador-inteligente\.gh-token" -Raw).Trim()
$remoteUrl = "https://${token}@github.com/caiegotan/comprador-inteligente.git"

Set-Location "C:\Users\mmsoo\Projects\comprador-inteligente"

$env:PATH = "C:\Program Files\Git\cmd;$env:PATH"

# Cleanup old git if exists
if (Test-Path ".git") { Remove-Item -Recurse -Force ".git" }

# Cleanup temp files
Remove-Item -Force ".gh-token" -ErrorAction SilentlyContinue
Remove-Item -Force ".create-repo.ps1" -ErrorAction SilentlyContinue

git init
git checkout -b main
git add .
git commit -m "feat: Comprador Inteligente - app web com IA para melhores precos

- Frontend React + Vite + Tailwind CSS mobile-first
- Backend Express com catalogo de produtos brasileiros
- Motor de IA local: scoring, previsao de preco, custo-beneficio
- 5 paginas: Home, Busca, Detalhes com IA, Ofertas IA, Favoritos
- Graficos de historico/previsao com Recharts
- Persistencia de favoritos com localStorage"

git remote add origin $remoteUrl
git push -u origin main --force
