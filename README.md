# Comprador Inteligente

App web mobile-first com IA local para encontrar os melhores precos, comparar produtos e receber recomendacoes inteligentes de compra.

## Desenvolvimento local

```bash
npm install
npm run dev
```

Acesse http://localhost:5173

## Deploy

### Opcao 1 - Railway (mais facil, gratis para comecar)

1. Crie uma conta em [railway.app](https://railway.app)
2. Clique em **New Project > Deploy from GitHub repo**
3. Conecte seu repositorio
4. Railway detecta automaticamente. Configure:
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start`
5. Pronto! O app estara online em ~2 minutos

### Opcao 2 - Render (gratis)

1. Crie uma conta em [render.com](https://render.com)
2. **New > Web Service** > conecte o repositorio
3. Configure:
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
4. Deploy!

### Opcao 3 - VPS (DigitalOcean, AWS, etc.)

```bash
git clone <seu-repo>
cd comprador-inteligente
npm install
npm run build
npm start
```

Use PM2 para manter rodando:
```bash
npm install -g pm2
pm2 start "npm start" --name comprador-inteligente
```

## Stack

- Frontend: React 18 + TypeScript + Vite + Tailwind CSS
- Backend: Express + TypeScript
- IA: Algoritmos locais (scoring, previsao, custo-beneficio)
- Graficos: Recharts
