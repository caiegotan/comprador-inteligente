# Guia de Deploy — Comprador Inteligente

Guia passo a passo para deployar o Comprador Inteligente em produção usando **Railway** (API + Workers + PostgreSQL), **Upstash** (Redis) e **Vercel** (Web).

Repositório: [github.com/caiegotan/comprador-inteligente](https://github.com/caiegotan/comprador-inteligente)

**Stack:**
- `apps/api` — NestJS (porta padrão 3001)
- `apps/web` — Next.js
- `apps/workers` — BullMQ workers (conectores + jobs agendados)
- PostgreSQL 16 + Redis (BullMQ)

---

## Visão geral da arquitetura de deploy

```mermaid
flowchart LR
    subgraph Vercel
        WEB["apps/web (Next.js)"]
    end
    subgraph Railway
        API["apps/api (NestJS)"]
        WORKERS["apps/workers (BullMQ)"]
        PG[("PostgreSQL plugin")]
    end
    subgraph Upstash
        REDIS[("Redis")]
    end

    WEB -- "NEXT_PUBLIC_API_URL" --> API
    API -- "DATABASE_URL" --> PG
    WORKERS -- "DATABASE_URL" --> PG
    API -- "REDIS_URL" --> REDIS
    WORKERS -- "REDIS_URL" --> REDIS
```

Ordem recomendada de execução: **1) Railway (Postgres + API) → 2) Upstash (Redis) → 3) Railway (Workers + Redis URL) → 4) Vercel (Web) → 5) Migrations → 6) Validação**.

---

## Pré-requisitos

- Conta no [Railway](https://railway.app) (com o repo GitHub autorizado)
- Conta no [Upstash](https://upstash.com)
- Conta na [Vercel](https://vercel.com)
- Repositório já com os arquivos `apps/api/railway.toml`, `apps/workers/railway.toml` e `apps/web/vercel.json` (já presentes neste repo)
- Node.js 20+ e `pnpm` 9+ instalados localmente (apenas se for rodar migrations via CLI local)

---

## 1) RAILWAY — PostgreSQL + API + Workers

### 1.1 Criar o projeto no Railway

1. Acesse [railway.app/new](https://railway.app/new)
2. Clique em **"Deploy from GitHub repo"**
3. Autorize o Railway a acessar `caiegotan/comprador-inteligente` (se ainda não autorizado)
4. Selecione o repositório `comprador-inteligente`
5. O Railway vai tentar detectar um serviço automaticamente — **cancele/ignore por enquanto**, pois vamos configurar os serviços manualmente (API, Workers e Postgres são serviços separados dentro do mesmo projeto)

Nomeie o projeto, por exemplo: `comprador-inteligente-prod`

### 1.2 Adicionar o PostgreSQL (plugin)

1. Dentro do projeto Railway, clique em **"+ New"** → **"Database"** → **"Add PostgreSQL"**
2. O Railway provisiona o banco automaticamente e cria a variável `DATABASE_URL` dentro do serviço do Postgres
3. Clique no serviço **Postgres** → aba **"Variables"** → copie o valor de `DATABASE_URL` (formato: `postgresql://postgres:xxxx@xxxx.railway.internal:5432/railway` ou similar com host público, dependendo do plano)

> Nota: para os serviços de **API** e **Workers** referenciarem o Postgres automaticamente, você pode usar a sintaxe de referência de variável do Railway: `${{Postgres.DATABASE_URL}}` em vez de copiar o valor manualmente. Isso é o recomendado (ver seção 1.4).

### 1.3 Deploy do serviço API

1. No projeto Railway, clique em **"+ New"** → **"GitHub Repo"** → selecione `comprador-inteligente` novamente (um novo serviço dentro do mesmo projeto)
2. Nas configurações do serviço criado:
   - **Settings → Service Name**: `api`
   - **Settings → Root Directory**: `apps/api`
   - **Settings → Build**: o Railway vai ler automaticamente `apps/api/railway.toml`, que já define:
     ```toml
     [build]
     builder = "NIXPACKS"
     buildCommand = "cd ../.. && pnpm install --frozen-lockfile && pnpm --filter @comprador-inteligente/api build"

     [deploy]
     startCommand = "node dist/main.js"
     restartPolicyType = "ON_FAILURE"
     restartPolicyMaxRetries = 10
     healthcheckPath = "/health"
     healthcheckTimeout = 30
     ```
   - Confirme que o **Healthcheck Path** ficou `/health` (usado pelo Railway para saber se o deploy subiu com sucesso)

### 1.4 Env vars do serviço API

Vá em **api → Variables** e adicione:

| Variável | Valor | Observação |
|---|---|---|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` | referência automática ao plugin Postgres do passo 1.2 |
| `JWT_SECRET` | *(gerar - ver comando abaixo)* | segredo usado para assinar tokens JWT |
| `NODE_ENV` | `production` | |
| `PORT` | `3001` | a API lê `process.env.PORT`, padrão 3001 se ausente |
| `CORS_ORIGIN` | `https://SEU-PROJETO.vercel.app` | domínio do Vercel (passo 3). Pode ter múltiplos, separados por vírgula |
| `REDIS_URL` | *(preencher depois do passo 2 - Upstash)* | usado para cache e rate-limit distribuído |
| `OPENAI_API_KEY` | `sk-...` | **obrigatório** — usado pela busca visual (`/api/v1/search/visual`); sem essa variável o serviço lança erro ao instanciar `VisualSearchService` |

Variáveis opcionais (a API funciona sem elas, com fallback/degradação graciosa):

| Variável | Efeito se ausente |
|---|---|
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | notificações por e-mail ficam desabilitadas (retorna erro silencioso "SMTP nao configurado") |
| `NOTIFICATIONS_FROM_EMAIL` | usa `SMTP_USER` como remetente |
| `ML_AFFILIATE_TAG` / `AMAZON_AFFILIATE_TAG` / `MAGALU_AFFILIATE_TAG` | usa tags padrão hardcoded no serviço de monetização |

**Gerar um `JWT_SECRET` seguro** (rode localmente e cole o resultado no Railway):

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Ou, no PowerShell (Windows), sem depender de Node:

```powershell
-join ((48..57)+(97..102) | Get-Random -Count 64 | ForEach-Object {[char]$_})
```

### 1.5 Deploy do serviço Workers

1. No mesmo projeto Railway, clique em **"+ New"** → **"GitHub Repo"** → selecione `comprador-inteligente` de novo
2. Configurações do serviço:
   - **Settings → Service Name**: `workers`
   - **Settings → Root Directory**: `apps/workers`
   - Build/Deploy vêm de `apps/workers/railway.toml`:
     ```toml
     [build]
     builder = "NIXPACKS"
     buildCommand = "cd ../.. && pnpm install --frozen-lockfile && pnpm --filter @comprador-inteligente/workers build"

     [deploy]
     startCommand = "node dist/apps/workers/src/index.js"
     restartPolicyType = "ON_FAILURE"
     restartPolicyMaxRetries = 10
     ```
   - Este serviço **não expõe porta HTTP** (é um worker em background) — não precisa de domínio público

### 1.6 Env vars do serviço Workers

Vá em **workers → Variables**:

| Variável | Valor | Observação |
|---|---|---|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` | mesma referência do Postgres |
| `REDIS_URL` | *(preencher depois do passo 2 - Upstash)* | **obrigatório** — o processo falha no boot (`requireEnv`) se ausente |
| `NODE_ENV` | `production` | |

> Importante: os conectores `aliexpress`, `magazineluiza`, `shopee`, `shein` e `temu` usam Playwright (`chromium.launch`). O builder Nixpacks do Railway não instala os browsers do Playwright por padrão. Se esses conectores falharem em produção com erro tipo `Executable doesn't exist`, adicione ao `apps/workers/package.json` um script de postinstall `"postinstall": "playwright install --with-deps chromium"` ou trate isso separadamente — ver seção de Troubleshooting.

### 1.7 Aplicar as 13 migrations no banco de produção

As migrations estão em `apps/api/src/database/migrations/`, em ordem:

```
001_initial_schema.sql
002_phase1_mvp.sql
003_premium_subscriptions.sql
004_smart_monitors.sql
005_b2b.sql
006_notifications.sql
007_social.sql
008_gamification.sql
009_coupons.sql
010_shipping.sql
011_ab_testing.sql
011_antifraud_deduplication.sql
012_admin.sql
013_auth_passwords.sql
```

> Nota: existem dois arquivos com prefixo `011_` (`011_ab_testing.sql` e `011_antifraud_deduplication.sql`). Ambos devem ser aplicados; a ordem entre os dois não é crítica pois não há dependência cruzada entre eles, mas aplique `011_ab_testing.sql` antes de `011_antifraud_deduplication.sql` para manter a ordem alfabética/numérica do diretório.

#### Opção A — Railway CLI (recomendado)

```bash
# instalar a CLI (uma vez)
npm i -g @railway/cli

# autenticar
railway login

# linkar a pasta local do projeto ao projeto Railway criado
cd C:\Users\mmsoo\Projects\comprador-inteligente
railway link

# abrir um túnel/shell conectado às variáveis do serviço "api" (usa o DATABASE_URL de lá)
railway run --service api psql $DATABASE_URL -f apps/api/src/database/migrations/001_initial_schema.sql
railway run --service api psql $DATABASE_URL -f apps/api/src/database/migrations/002_phase1_mvp.sql
railway run --service api psql $DATABASE_URL -f apps/api/src/database/migrations/003_premium_subscriptions.sql
railway run --service api psql $DATABASE_URL -f apps/api/src/database/migrations/004_smart_monitors.sql
railway run --service api psql $DATABASE_URL -f apps/api/src/database/migrations/005_b2b.sql
railway run --service api psql $DATABASE_URL -f apps/api/src/database/migrations/006_notifications.sql
railway run --service api psql $DATABASE_URL -f apps/api/src/database/migrations/007_social.sql
railway run --service api psql $DATABASE_URL -f apps/api/src/database/migrations/008_gamification.sql
railway run --service api psql $DATABASE_URL -f apps/api/src/database/migrations/009_coupons.sql
railway run --service api psql $DATABASE_URL -f apps/api/src/database/migrations/010_shipping.sql
railway run --service api psql $DATABASE_URL -f apps/api/src/database/migrations/011_ab_testing.sql
railway run --service api psql $DATABASE_URL -f apps/api/src/database/migrations/011_antifraud_deduplication.sql
railway run --service api psql $DATABASE_URL -f apps/api/src/database/migrations/012_admin.sql
railway run --service api psql $DATABASE_URL -f apps/api/src/database/migrations/013_auth_passwords.sql
```

> Se `psql` não estiver instalado localmente/no ambiente do `railway run`, instale o **PostgreSQL client tools** (Windows: [postgresql.org/download/windows](https://www.postgresql.org/download/windows/), marque apenas "Command Line Tools" no instalador) ou use a Opção B abaixo.

#### Opção B — Conexão direta com `psql` usando a URL pública do Postgres

1. No serviço **Postgres** do Railway → aba **"Connect"**, copie a **Public Network** connection string (algo como `postgresql://postgres:senha@viaduct.proxy.rlwy.net:12345/railway`)
2. Rode localmente (Windows PowerShell), a partir da raiz do repo:

```powershell
$env:PGPASSWORD = "SUA_SENHA_AQUI"
$conn = "postgresql://postgres:SUA_SENHA_AQUI@HOST_PUBLICO:PORTA/railway"

psql $conn -f apps/api/src/database/migrations/001_initial_schema.sql
psql $conn -f apps/api/src/database/migrations/002_phase1_mvp.sql
psql $conn -f apps/api/src/database/migrations/003_premium_subscriptions.sql
psql $conn -f apps/api/src/database/migrations/004_smart_monitors.sql
psql $conn -f apps/api/src/database/migrations/005_b2b.sql
psql $conn -f apps/api/src/database/migrations/006_notifications.sql
psql $conn -f apps/api/src/database/migrations/007_social.sql
psql $conn -f apps/api/src/database/migrations/008_gamification.sql
psql $conn -f apps/api/src/database/migrations/009_coupons.sql
psql $conn -f apps/api/src/database/migrations/010_shipping.sql
psql $conn -f apps/api/src/database/migrations/011_ab_testing.sql
psql $conn -f apps/api/src/database/migrations/011_antifraud_deduplication.sql
psql $conn -f apps/api/src/database/migrations/012_admin.sql
psql $conn -f apps/api/src/database/migrations/013_auth_passwords.sql
```

#### Opção C — Script único (concatenar tudo em uma transação)

Se preferir rodar tudo de uma vez (Windows PowerShell):

```powershell
$conn = "postgresql://postgres:SUA_SENHA_AQUI@HOST_PUBLICO:PORTA/railway"
$migDir = "apps/api/src/database/migrations"
$files = @(
  "001_initial_schema.sql","002_phase1_mvp.sql","003_premium_subscriptions.sql",
  "004_smart_monitors.sql","005_b2b.sql","006_notifications.sql","007_social.sql",
  "008_gamification.sql","009_coupons.sql","010_shipping.sql","011_ab_testing.sql",
  "011_antifraud_deduplication.sql","012_admin.sql","013_auth_passwords.sql"
)
foreach ($f in $files) {
  Write-Host "Aplicando $f..."
  psql $conn -f "$migDir/$f"
  if ($LASTEXITCODE -ne 0) { Write-Host "ERRO em $f — abortando"; break }
}
```

#### Verificar se as tabelas foram criadas

```powershell
psql $conn -c "\dt"
```

Você deve ver, entre outras: `users`, `stores`, `products`, `product_variants`, `store_offers`, `price_snapshots`, `alerts`, `categories`, `brands`, `coupons`, `smart_monitors`, `wishlists`, `notification_log`, `ab_experiments`, `admin_audit_log`.

---

## 2) UPSTASH — Redis

### 2.1 Criar o database Redis

1. Acesse [console.upstash.com](https://console.upstash.com)
2. Clique em **"Create Database"**
3. Preencha:
   - **Name**: `comprador-inteligente-redis`
   - **Type**: Regional (mais barato) ou Global (menor latência multi-região)
   - **Region**: escolha a mais próxima da região do seu serviço Railway (ex: `us-east-1` se o Railway estiver em US East)
   - **Plan**: **Free** (suficiente para começar — 10.000 comandos/dia)
4. Clique em **"Create"**

### 2.2 Copiar a REDIS_URL

1. Na página do database criado, vá até a seção **"REST API"** ou **"Connect"**
2. Procure pelo campo **"Redis Connect"** / **"ioredis"** — a Upstash fornece uma URL no formato:
   ```
   redis://default:xxxxxxxxxxxxxxxxxxxxxxxx@xxxxx-xxxxx-12345.upstash.io:6379
   ```
   (ou `rediss://` com TLS — se disponível, prefira a versão TLS `rediss://` para produção)
3. Copie essa URL completa

### 2.3 Adicionar a REDIS_URL no Railway

Volte ao Railway e adicione `REDIS_URL` com o valor copiado em **ambos** os serviços:

- **api → Variables → `REDIS_URL`** = `redis://default:xxxx@xxxx.upstash.io:6379`
- **workers → Variables → `REDIS_URL`** = `redis://default:xxxx@xxxx.upstash.io:6379`

Após salvar, o Railway vai re-deployar automaticamente ambos os serviços.

---

## 3) VERCEL — Web (Next.js)

### 3.1 Importar o repositório

1. Acesse [vercel.com/new](https://vercel.com/new)
2. Clique em **"Import Git Repository"** e selecione `caiegotan/comprador-inteligente`
3. Na tela de configuração do projeto:
   - **Project Name**: `comprador-inteligente` (ou de sua preferência)
   - **Framework Preset**: `Next.js` (deve ser detectado automaticamente)
   - **Root Directory**: clique em **"Edit"** e selecione `apps/web`

### 3.2 Build e Install Command

Como o Root Directory é `apps/web`, o Vercel vai ler `apps/web/vercel.json`, que já define:

```json
{
  "framework": "nextjs",
  "installCommand": "cd ../.. && pnpm install --frozen-lockfile",
  "buildCommand": "cd ../.. && pnpm turbo run build --filter=@comprador-inteligente/web",
  "outputDirectory": ".next"
}
```

Isso volta duas pastas (para a raiz do monorepo) para instalar todas as dependências do workspace pnpm e então builda apenas o pacote `web` via Turborepo. **Não é necessário alterar nada manualmente** nesses campos — se o Vercel mostrar os campos de Build/Install em branco ou com valores default do Next.js, confirme que "Override" está habilitado e cole os comandos acima manualmente.

### 3.3 Env vars do Web

Antes de clicar em **Deploy**, expanda **"Environment Variables"** e adicione:

| Variável | Valor | Ambiente |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `https://SEU-SERVICO-API.up.railway.app` | Production, Preview, Development |
| `NEXT_PUBLIC_SITE_URL` | `https://SEU-PROJETO.vercel.app` | Production (opcional — usada para SEO; se ausente usa fallback hardcoded) |

> Para obter a URL pública da API: no Railway, abra o serviço **api → Settings → Networking → Generate Domain** (se ainda não tiver um domínio público gerado). Copie a URL gerada (ex: `comprador-inteligente-api-production.up.railway.app`).

### 3.4 Deploy

1. Clique em **"Deploy"**
2. Aguarde o build finalizar
3. Copie a URL de produção gerada (ex: `https://comprador-inteligente.vercel.app`)

### 3.5 Fechar o loop do CORS

Volte ao Railway → serviço **api → Variables → `CORS_ORIGIN`** e atualize com a URL real do Vercel copiada acima (ex: `https://comprador-inteligente.vercel.app`). Salve — o Railway vai re-deployar a API automaticamente.

---

## 4) VALIDAÇÃO

Substitua `[api]` pela URL pública do Railway (ex: `comprador-inteligente-api-production.up.railway.app`) e `[web]` pela URL do Vercel.

### 4.1 Health check da API

```bash
curl https://[api]/health
```

Resposta esperada:

```json
{ "status": "ok", "database": "up" }
```

Se `database` vier `"down"`, o `DATABASE_URL` está incorreto ou as migrations não populam corretamente o schema esperado — revise a seção 1.7 e as env vars.

### 4.2 Registro de usuário

```bash
curl -X POST https://[api]/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"teste@example.com","password":"SenhaForte123"}'
```

> Nota: o endpoint de auth **não** usa o prefixo global sem versão — o `main.ts` define `app.setGlobalPrefix("api/v1", { exclude: ["health"] })`, então todas as rotas exceto `/health` ficam sob `/api/v1/...`.

Resposta esperada (HTTP 201):

```json
{
  "accessToken": "eyJhbGciOi...",
  "tokenType": "Bearer",
  "user": { "id": "...", "email": "teste@example.com", "name": null, "role": "user" }
}
```

### 4.3 Busca

```bash
curl "https://[api]/api/v1/search?q=teste"
```

Resposta esperada (HTTP 200): um JSON com resultados de busca (pode vir vazio `{"items":[],...}` se ainda não houver produtos ingeridos pelos workers — isso é esperado no primeiro deploy, antes do primeiro ciclo do worker `price-refresh`).

### 4.4 Web no Vercel

Acesse `https://[web]` no navegador e confirme que:
- A home carrega sem erro 500
- O DevTools (aba Network) mostra chamadas para `https://[api]/api/v1/...` retornando 200/201 (não erro de CORS)
- É possível criar uma conta pela UI (usa o mesmo endpoint `/auth/register` validado acima)

### 4.5 Logs dos Workers

No Railway, abra o serviço **workers → Deployments → View Logs** e confirme que aparece:

```
[workers] Redis X.X OK - compatible with BullMQ.
[workers] All jobs scheduled
[workers] Workers started and listening for jobs
```

Se aparecer `Queue processing is DISABLED`, o `REDIS_URL` não está acessível — revise a seção 2.

---

## 5) Resumo de env vars por serviço

### Railway — serviço `api`

```
DATABASE_URL=${{Postgres.DATABASE_URL}}
JWT_SECRET=<gerado com crypto.randomBytes>
NODE_ENV=production
PORT=3001
CORS_ORIGIN=https://SEU-PROJETO.vercel.app
REDIS_URL=redis://default:xxxx@xxxx.upstash.io:6379
OPENAI_API_KEY=sk-...
# opcionais
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
NOTIFICATIONS_FROM_EMAIL=
ML_AFFILIATE_TAG=
AMAZON_AFFILIATE_TAG=
MAGALU_AFFILIATE_TAG=
```

### Railway — serviço `workers`

```
DATABASE_URL=${{Postgres.DATABASE_URL}}
REDIS_URL=redis://default:xxxx@xxxx.upstash.io:6379
NODE_ENV=production
```

### Vercel — projeto `web`

```
NEXT_PUBLIC_API_URL=https://SEU-SERVICO-API.up.railway.app
NEXT_PUBLIC_SITE_URL=https://SEU-PROJETO.vercel.app
```

### Upstash

Não há "env vars" no Upstash em si — apenas copie a `REDIS_URL`/`REDIS_TLS_URL` gerada e cole nas variáveis do Railway acima.

---

## 6) Troubleshooting

### `database: "down"` no /health
- Confirme que `DATABASE_URL` no serviço `api` aponta para o Postgres correto (`${{Postgres.DATABASE_URL}}`)
- Confirme que as migrations foram aplicadas (seção 1.7) — sem as tabelas, `SELECT 1` ainda funciona (retorna `up`), mas endpoints que usam TypeORM entidades vão falhar com erro `relation "X" does not exist`
- Veja os logs do serviço `api` no Railway (Deployments → View Logs) para o erro completo de conexão

### Erro de CORS no navegador ao acessar a Web
- Verifique se `CORS_ORIGIN` no Railway está com a URL exata do Vercel, **sem barra final** (ex: `https://comprador-inteligente.vercel.app`, não `.../`)
- Se usar domínio customizado + domínio `.vercel.app` simultaneamente, separe múltiplas origens por vírgula: `CORS_ORIGIN=https://meudominio.com,https://comprador-inteligente.vercel.app`
- Após alterar, force um redeploy do serviço `api`

### `Missing required environment variable: NEXT_PUBLIC_API_URL` no build/runtime do Web
- Variáveis `NEXT_PUBLIC_*` no Next.js são embutidas em build-time. Se você adicionar/alterar `NEXT_PUBLIC_API_URL` depois do primeiro deploy, é necessário **fazer um novo deploy** (Redeploy) na Vercel — apenas salvar a variável não é suficiente

### `[workers] Missing required environment variable: REDIS_URL` (crash loop)
- Confirme que `REDIS_URL` foi adicionada no serviço `workers` (não só no `api`)
- Confirme que a URL da Upstash não expirou/foi regenerada

### `[workers] Cannot connect to Redis` / `Queue processing is DISABLED`
- Teste a URL manualmente: `redis-cli -u "redis://default:xxxx@xxxx.upstash.io:6379" ping` deve responder `PONG`
- Se a Upstash exigir TLS, use o prefixo `rediss://` (com dois "s") em vez de `redis://`

### Erro `OPENAI_API_KEY is not defined` / API não sobe
- A API lança exceção no boot da rota de busca visual se `OPENAI_API_KEY` estiver ausente (`getOrThrow`). Adicione a variável no serviço `api` mesmo que a busca visual não seja usada imediatamente

### Conectores Playwright falhando nos Workers (`aliexpress`, `magazineluiza`, `shopee`, `shein`, `temu`)
- Erro típico: `browserType.launch: Executable doesn't exist at .../chromium...`
- O Nixpacks do Railway não instala os browsers do Playwright automaticamente. Soluções:
  1. Adicionar `"postinstall": "playwright install --with-deps chromium"` ao `apps/workers/package.json` (aumenta tempo de build e tamanho da imagem)
  2. Ou aceitar que esses conectores específicos fiquem indisponíveis em produção até que a instalação dos browsers seja configurada — os demais conectores (`mercadolivre`, `amazon`, `americanas`, `casasbahia`) não dependem de Playwright e continuam funcionando

### `psql: command not found` ao rodar migrations
- Instale o cliente PostgreSQL: [postgresql.org/download/windows](https://www.postgresql.org/download/windows/) (selecione apenas "Command Line Tools" no instalador para não subir um servidor local)
- Alternativa: use `railway run --service api -- node -e "..."` com um script Node que usa o pacote `pg` (já é dependência da API) para rodar os arquivos SQL sem precisar do `psql`

### Build falha na Vercel com erro de workspace/pnpm
- Confirme que **Root Directory** está exatamente `apps/web` (não `apps/web/`) e que "Include source files outside of the Root Directory" está habilitado (necessário para o monorepo acessar `packages/*`) — a Vercel geralmente habilita isso automaticamente ao detectar `vercel.json` com `cd ../..`

### Timeout no healthcheck do Railway (`healthcheckPath = "/health"`)
- Confirme que a API está de fato escutando na porta definida por `PORT` (padrão 3001) — se você setar `PORT` para um valor diferente do que o Railway espera expor, o healthcheck falha
- Veja os logs de deploy para confirmar que `Nest application successfully started` aparece antes do timeout de 30s

### 429 / Rate limit ao testar endpoints repetidamente
- A API tem `ThrottlerModule` configurado com `limit: 100` requisições a cada `60000ms` (60s) por IP — é esperado em testes de carga manual; aguarde a janela resetar
