# Comprador Inteligente — Plano Base de Arquitetura e Implementação

## Objetivo

Definir a implementação completa do app **Comprador Inteligente** como uma plataforma **Web + Mobile (iOS/Android)** para comparação de preços com IA, cobrindo arquitetura, stack, integrações por loja, camadas de IA, roadmap evolutivo e estrutura de pastas.

---

## 1. Arquitetura do sistema

### Visão geral

A solução deve ser organizada como um **monorepo** com aplicações clientes, backend modular e serviços especializados para ingestão de preços, processamento assíncrono e IA.

```mermaid
flowchart TB
    subgraph Clients[Clientes]
        WEB[Web App]
        MOB[Mobile App]
    end

    subgraph Edge[Entrega e borda]
        CDN[CDN / Edge Cache]
        WAF[WAF / Rate Limiting]
    end

    subgraph Backend[Backend principal]
        API[API Gateway / BFF]
        AUTH[Auth]
        SEARCH[Search Service]
        PRICE[Price Aggregation Service]
        ALERT[Alert Service]
        AI[AI Orchestration Service]
        USER[User/Profile Service]
    end

    subgraph Async[Processamento assíncrono]
        QUEUE[Filas / Jobs]
        WORKERS[Workers de ingestão]
        PRED[Workers de previsão]
        NOTIF[Workers de notificação]
    end

    subgraph Data[Dados]
        PG[(PostgreSQL)]
        REDIS[(Redis)]
        TS[(Time-series / particionamento em PostgreSQL)]
        OS[(Object Storage)]
        VDB[(Vector Index opcional)]
    end

    subgraph External[Fontes externas]
        AMZ[Amazon]
        ML[Mercado Livre]
        MGL[Magazine Luiza]
        SHP[Shopee]
        ALI[AliExpress]
        SHEIN[Shein]
        TEMU[Temu]
        AME[Americanas]
        CBA[Casas Bahia]
        PUSH[Push / Email / SMS]
        LLM[LLM APIs]
    end

    WEB --> CDN --> API
    MOB --> CDN --> API
    API --> AUTH
    API --> SEARCH
    API --> PRICE
    API --> ALERT
    API --> AI
    API --> USER

    PRICE --> PG
    PRICE --> REDIS
    PRICE --> TS
    SEARCH --> PG
    SEARCH --> REDIS
    AI --> PG
    AI --> VDB
    AI --> LLM
    ALERT --> PG
    ALERT --> REDIS

    API --> QUEUE
    QUEUE --> WORKERS
    QUEUE --> PRED
    QUEUE --> NOTIF

    WORKERS --> AMZ
    WORKERS --> ML
    WORKERS --> MGL
    WORKERS --> SHP
    WORKERS --> ALI
    WORKERS --> SHEIN
    WORKERS --> TEMU
    WORKERS --> AME
    WORKERS --> CBA
    NOTIF --> PUSH
```

### Componentes principais

#### Frontend Web
- Aplicação web pública para busca, comparação e visualização de histórico.
- Área autenticada para alertas, favoritos e preferências.
- SSR/ISR para páginas indexáveis de produtos e categorias.

#### App Mobile
- Mesmo núcleo funcional da web, com foco em:
  - push notifications;
  - deep links;
  - compartilhamento de links de produtos;
  - experiência otimizada de monitoramento.

#### Backend / BFF
- Expor APIs para:
  - busca inteligente;
  - agregação e comparação de preços;
  - histórico e gráficos;
  - recomendações por IA;
  - alertas e gestão de usuários.
- Atuar como **BFF** para reduzir acoplamento dos clientes com serviços internos.

#### Serviço de integração / ingestão
- Adaptadores por loja, cada um com:
  - normalização de produto;
  - captura de preço, frete, prazo e seller;
  - reconciliação de SKU e variações;
  - política de retries e observabilidade.
- Separar claramente integrações por **API oficial** e por **coleta automatizada** quando permitido.

#### Camada assíncrona
- Jobs agendados e event-driven para:
  - atualização de preços;
  - reindexação de busca;
  - cálculo de tendências e previsões;
  - disparo de alertas;
  - enriquecimento por IA.

#### Banco de dados e armazenamento
- **PostgreSQL** como banco principal transacional.
- Tabelas ou partições dedicadas para séries históricas de preços.
- **Redis** para cache quente, sessões, deduplicação e rate limiting.
- Object storage para snapshots, payloads brutos, exportações e ativos.
- Vetor semântico opcional para busca e recomendação híbrida.

#### Busca
- Busca híbrida combinando:
  - texto estruturado;
  - filtros por preço, marca, loja e categoria;
  - embeddings semânticos para linguagem natural.

#### Alertas e notificações
- Critérios configuráveis:
  - preço alvo;
  - percentual de queda;
  - menor preço histórico;
  - disponibilidade e estoque.
- Canais:
  - push mobile;
  - e-mail;
  - opcionalmente WhatsApp ou SMS em etapa posterior.

### Requisitos não funcionais
- Escalabilidade horizontal em API, workers e cache.
- Observabilidade ponta a ponta com logs, métricas e traces.
- Resiliência por loja: falha de uma integração não derruba a plataforma.
- Conformidade legal e operacional para coleta de dados, respeitando ToS e robots quando aplicável.
- Feature flags para rollout controlado.

---

## 2. Tech stack recomendada com justificativa

### Monorepo
**Turborepo + pnpm workspaces**
- Compartilhamento de tipos, SDKs e design system.
- Build, lint e testes incrementais.
- Excelente para múltiplos apps Node e TypeScript.

### Linguagem principal
**TypeScript**
- Reuso entre frontend, backend e contratos.
- Melhor produtividade e consistência de domínio.

### Frontend Web
**Next.js (App Router) + React + Tailwind CSS + shadcn/ui**
- SSR e SEO importantes para páginas públicas de produto.
- Boa ergonomia para rotas, server components e caching.
- Tailwind acelera design system consistente.

### Mobile
**React Native com Expo**
- Entrega iOS e Android com alta reutilização de lógica e componentes.
- Push notifications, deep linking e OTA facilitados.
- Time-to-market mais rápido que nativo separado.

### Backend
**NestJS**
- Modular, opinionado e adequado para domínio com múltiplos serviços.
- Integra bem com filas, cron jobs, validação, DI e testes.
- Bom equilíbrio entre produtividade e arquitetura empresarial.

### APIs internas
**REST para consumo principal + eventos assíncronos por filas**
- REST simplifica integração com web e mobile.
- Eventos desacoplam ingestão, alertas e IA.

### Banco de dados
**PostgreSQL**
- Forte consistência para catálogo, usuários e alertas.
- Bom suporte a JSONB, índices avançados e particionamento.
- Reduz complexidade operacional frente a múltiplos bancos iniciais.

### Cache / fila
**Redis + BullMQ**
- Cache rápido para resultados de busca e preços recentes.
- BullMQ simplifica jobs de atualização, alertas e previsão.

### Busca textual e semântica
**PostgreSQL full-text + pgvector no início; OpenSearch/Elasticsearch se escalar**
- Fase inicial: menos componentes, custo menor.
- Evolução natural para engine dedicada quando volume e latência exigirem.

### Scraping / automação
**Playwright + fetch/HTML parsers em workers dedicados**
- Playwright cobre páginas dinâmicas e anti-bot moderado.
- Parsers leves usados quando endpoints ou documentos forem estáveis.
- Workers isolados evitam impactar a API principal.

### ML / IA
- **Embeddings**: OpenAI `text-embedding-3-large` ou alternativa open-source como `bge-m3` e `e5-large`.
- **LLM de raciocínio e extração**: GPT-4.1 ou GPT-4o-mini para classificação, expansão de consulta e explicações.
- **Forecasting**: XGBoost ou LightGBM com features temporais.
- **Recomendação**: híbrido regras + similaridade vetorial + ranking supervisionado.

### Observabilidade
**OpenTelemetry + Grafana/Prometheus + Sentry**
- Telemetria distribuída, dashboards e erros de cliente e servidor.

### Infraestrutura
**Docker + Kubernetes** como principal, com **ECS/Fargate** como alternativa gerenciada.
- Serviços independentes e escaláveis.
- Bom encaixe para API, workers e scraping.
- Se quiser reduzir operação no início: Railway, Render ou Fly para web/api e serviços gerenciados para DB/Redis.

### Autenticação
**Clerk, Auth0 ou Supabase Auth**
- Acelera login social, sessões e segurança.
- Se a necessidade for controle total desde o início, NestJS Auth + JWT, porém com mais custo de manutenção.

---

## 3. Estratégia de integração com cada loja

### Princípios gerais
1. Priorizar **API oficial** quando houver cobertura adequada, estabilidade e permissão de uso.
2. Usar **scraping/controladores dedicados** apenas quando não houver API suficiente e após validação legal e técnica.
3. Cada conector deve produzir um formato canônico:
   - `store`
   - `external_product_id`
   - `title`
   - `brand`
   - `category`
   - `variant`
   - `price`
   - `original_price`
   - `shipping_cost`
   - `availability`
   - `seller`
   - `rating`
   - `url`
   - `captured_at`

### Loja por loja

#### Amazon
- **Estratégia preferencial**: Product Advertising API ou programas de afiliados, se disponível ao negócio.
- **Fallback**: scraping extremamente limitado e monitorado, somente se permitido e sustentável.
- **Risco**: páginas dinâmicas, variações e sellers complexos.
- **Ação inicial**: iniciar com pesquisa por ASIN/URLs mapeadas; priorizar ofertas principais antes de marketplace completo.

#### Mercado Livre
- **Estratégia preferencial**: API oficial do Mercado Livre.
- **Cobertura**: busca, item details, preço, seller, variações e disponibilidade.
- **Prioridade**: alta, por maturidade da API e relevância regional.

#### Magazine Luiza
- **Estratégia mista**: avaliar APIs e parcerias oficiais; caso insuficiente, scraping controlado.
- **Risco**: estrutura de página e ofertas podem variar.
- **Abordagem**: coletar preço principal, prazo, disponibilidade e seller quando existir.

#### Shopee
- **Estratégia mista**: verificar APIs e parcerias; frequentemente scraping controlado será necessário.
- **Risco**: anti-bot e forte dinamismo de front.
- **Mitigação**: jobs com menor frequência, cache agressivo e priorização por produtos monitorados.

#### AliExpress
- **Estratégia mista**: APIs e parcerias quando possíveis; scraping para detalhes faltantes.
- **Desafio**: preço variando por variação, cupom, país e frete.
- **Ação**: normalizar oferta base e sinalizar variáveis promocionais separadamente.

#### Shein
- **Estratégia provável**: scraping controlado.
- **Risco**: dinâmica promocional intensa e estrutura de produto por variação.
- **Ação**: foco inicial em preço principal e disponibilidade.

#### Temu
- **Estratégia provável**: scraping controlado.
- **Risco**: promoções contextuais, bundles e anti-automação.
- **Ação**: cobertura inicial apenas para itens explicitamente monitorados por URL.

#### Americanas
- **Estratégia mista**: API/parcerias se houver acesso; senão scraping controlado.
- **Observação**: marketplace exige atenção à oferta principal vs sellers terceiros.

#### Casas Bahia
- **Estratégia mista**: API/parcerias se disponíveis; senão scraping controlado.
- **Ação**: priorizar preço à vista, parcelado e disponibilidade.

### Estratégia operacional por tipo de integração

#### API oficial
- Vantagens:
  - estabilidade;
  - menor risco legal;
  - dados estruturados;
  - melhor observabilidade.
- Implementação:
  - adaptadores REST/GraphQL por loja;
  - credenciais por ambiente;
  - limites de rate limit por tenant e chave.

#### Scraping
- Uso condicionado a:
  - revisão jurídica e compliance;
  - limitação de frequência;
  - mecanismos de backoff;
  - observabilidade e isolamento.
- Implementação:
  - Playwright para páginas dinâmicas;
  - parsers versionados por seletor;
  - snapshots HTML para depuração;
  - health score por conector.

### Política de atualização de preços
- Catálogo quente e trending: atualização frequente.
- Produtos monitorados por usuários: prioridade máxima.
- Itens de baixo tráfego: atualização sob demanda ou batch menos frequente.
- Recoleta imediata quando houver suspeita de queda abrupta ou inconsistência.

---

## 4. Modelo de IA: o que usar e para quê

### 4.1 Busca inteligente (NLP)

#### Objetivo
Entender consultas naturais como:
- “celular bom até 1500 com câmera boa”
- “tênis parecido com nike, mas mais barato”
- “melhor notebook pra estudar e jogar leve”

#### Abordagem recomendada
**Pipeline híbrido**:
1. normalização lexical;
2. extração de intenção e entidades via LLM/NER;
3. expansão de consulta com sinônimos e atributos;
4. retrieval híbrido (BM25/full-text + embeddings);
5. ranking final por relevância + preço + popularidade + disponibilidade.

#### Modelos sugeridos
- Embeddings multilíngues para português.
- LLM leve para parsing semântico e reformulação de query.
- Re-ranker opcional para melhorar top-N resultados.

#### Saída esperada
- filtros inferidos;
- intenção;
- categorias candidatas;
- produtos mais relevantes.

### 4.2 Previsão de preços / melhor momento para comprar

#### Objetivo
Responder perguntas como:
- “vale esperar?”
- “esse preço está bom?”
- “a chance de cair nos próximos dias ou semanas é alta?”

#### Abordagem recomendada
**Forecasting supervisionado** por produto e categoria usando:
- histórico de preço;
- sazonalidade;
- frequência de promoção;
- eventos comerciais;
- estoque e disponibilidade;
- comportamento por loja.

#### Modelos sugeridos
- Baseline: médias móveis, regressão temporal, Prophet.
- Produção recomendada: LightGBM ou XGBoost com features temporais.
- Evolução: modelos hierárquicos por categoria e store.

#### Features relevantes
- min/max/média em janelas móveis;
- volatilidade;
- dia da semana/mês/período promocional;
- preço relativo ao histórico;
- loja e seller;
- categoria e marca.

#### Saídas do modelo
- score de “bom preço”;
- probabilidade de queda;
- faixa esperada de preço futuro;
- explicação simples para o usuário.

### 4.3 Recomendações de produtos similares mais baratos

#### Objetivo
Sugerir alternativas com boa equivalência de atributos e menor preço.

#### Abordagem recomendada
**Sistema híbrido**:
- regras determinísticas por categoria;
- similaridade vetorial entre títulos, specs e descrições;
- ranking final com preço, reputação da loja/seller e avaliações.

#### Modelos sugeridos
- Embeddings de produto.
- Ranker supervisionado com feedback de clique e conversão.

### 4.4 Recomendações personalizadas

#### Objetivo
Melhorar retenção com recomendações baseadas em interesse do usuário.

#### Sinais
- buscas realizadas;
- categorias visitadas;
- alertas criados;
- produtos salvos;
- cliques em lojas.

#### Abordagem
- Fase inicial: regras + popularidade segmentada.
- Depois: collaborative filtering e learning-to-rank.

### 4.5 Guardrails e qualidade
- Respostas explicáveis e curtas.
- Nunca prometer economia futura com certeza absoluta.
- Exibir confiança e intervalo quando houver previsão.
- Logs de decisões de ranking e feedback loops.

### 4.6 Busca visual e por contexto

#### Objetivo
Permitir que o usuário tire uma foto de um produto em vitrine física, embalagem ou propaganda e receba instantaneamente os produtos identificados com comparação de preços entre lojas.

#### Fluxo principal

```mermaid
flowchart LR
    CAM[Câmera Mobile / Upload Web] --> PRE[Pré-processamento da imagem]
    PRE --> OCR[OCR — extração de texto e marca]
    PRE --> VIS[Visual Embedding — CLIP / multimodal]
    OCR --> MERGE[Fusão de sinais]
    VIS --> MERGE
    MERGE --> MATCH[Matching vetorial contra catálogo]
    MATCH --> RANK[Ranking de candidatos]
    RANK --> PRICE[Comparação de preços]
    PRICE --> RES[Resposta instantânea ao usuário]
```

#### Abordagem técnica

**Modelo de visual embeddings**
- Modelo principal recomendado: **CLIP** (OpenAI) ou alternativas open-source como **OpenCLIP**, **SigLIP** e **JinaCLIP**.
- Justificativa: CLIP produz embeddings de imagem e texto no mesmo espaço vetorial, viabilizando busca cruzada imagem→produto sem treino supervisionado por categoria.
- Alternativa multimodal para casos que exijam raciocínio: **GPT-4o Vision** ou **Gemini Vision** para extração de atributos detalhados quando o matching vetorial for insuficiente.

**OCR — extração de texto e marca**
- Ferramenta recomendada: **Tesseract** (open-source, adequado para textos de embalagem) ou **Google Cloud Vision OCR** / **AWS Textract** para maior precisão.
- Extração de:
  - nome do produto e modelo;
  - marca e fabricante;
  - código de barras e QR Code (quando visíveis);
  - especificações visíveis na embalagem.

**Matching visual contra catálogo**
- Embeddings de imagem dos produtos do catálogo pré-computados e armazenados no vetor index.
- ANN search com **pgvector** (fase inicial) ou **Qdrant/Weaviate** se escalar.
- Fusão do score visual com score textual (OCR → busca híbrida) para ranking final.
- Threshold de confiança configurável; abaixo do threshold, apresentar candidatos com indicação de incerteza.

**Pipeline de enriquecimento do catálogo**
- Worker de indexação de imagens de produtos existentes no catálogo.
- Geração de embeddings visuais em batch.
- Atualização incremental ao ingestionar novos produtos.

#### Integração com câmera no mobile

- Componente nativo via **Expo Camera** (`expo-camera`) com acesso direto ao sensor.
- Suporte a:
  - captura de foto única;
  - galeria de fotos existentes;
  - leitura de código de barras e QR Code via `expo-barcode-scanner` / `expo-camera` com `BarcodeScanner`.
- UX:
  - enquadramento guiado por overlay;
  - feedback imediato de processamento;
  - resultado inline na tela de busca.

#### Integração com upload na web

- Input `<input type="file" accept="image/*">` + drag-and-drop.
- Preview da imagem antes de enviar.
- Mesma API de backend consumida pelo mobile.
- Fallback: campo de texto exibido automaticamente se a identificação visual retornar baixa confiança.

#### Endpoint de API

```
POST /api/v1/search/visual
Content-Type: multipart/form-data

Fields:
  image: arquivo de imagem (JPEG/PNG/WEBP, max 10 MB)
  context: (opcional) texto adicional fornecido pelo usuário

Response:
  {
    "matches": [
      {
        "product_id": "...",
        "title": "...",
        "confidence": 0.92,
        "match_sources": ["visual", "ocr"],
        "best_price": { "store": "...", "price": 0.00, "url": "..." },
        "all_offers": [...]
      }
    ],
    "ocr_text": "...",
    "processing_ms": 420
  }
```

#### Artefatos em `packages/ai/`

```text
packages/ai/
  visual/
    clip-embedder.ts        — geração de embeddings com CLIP/OpenCLIP
    ocr-extractor.ts        — extração de texto via OCR
    visual-matcher.ts       — ANN search e fusão de scores
    image-preprocessor.ts   — resize, normalização e validação
    index.ts
```

#### Artefatos em `apps/mobile/`

```text
apps/mobile/src/
  features/
    visual-search/
      CameraCapture.tsx       — tela de câmera com overlay de enquadramento
      ImagePicker.tsx         — seleção de galeria
      BarcodeScanner.tsx      — leitura de código de barras e QR
      VisualSearchResult.tsx  — exibição dos produtos identificados
      useVisualSearch.ts      — hook de orquestração do fluxo
      visual-search.service.ts — chamada ao endpoint /search/visual
```

#### Modelos e bibliotecas recomendadas

| Componente | Opção principal | Alternativa open-source |
|---|---|---|
| Visual embedding | CLIP via OpenAI API | OpenCLIP, SigLIP, JinaCLIP |
| Multimodal reasoning | GPT-4o Vision | Gemini 1.5 Flash Vision |
| OCR | Google Cloud Vision | Tesseract.js |
| ANN search | pgvector | Qdrant, Weaviate |
| Câmera mobile | expo-camera | react-native-vision-camera |
| Código de barras | expo-barcode-scanner | zxing (via bridge) |

#### Latência e SLA recomendados
- OCR + embedding + matching: alvo de resposta abaixo de 2 segundos para 90% das requisições.
- Pré-computação de embeddings do catálogo em workers assíncronos, não no hot path.
- Cache de resultados por hash da imagem para consultas repetidas.

#### Guardrails específicos
- Exibir score de confiança para o usuário quando abaixo de 80%.
- Nunca apresentar resultado único sem alternativa de refinamento textual.
- Não armazenar imagens dos usuários além do tempo de processamento, salvo consentimento explícito (LGPD).
- Logs de imagens com falha de identificação para melhoria contínua do modelo.

---

## 5. Domínio de dados recomendado

### Entidades centrais
- `users`
- `stores`
- `products`
- `product_variants`
- `store_offers`
- `price_snapshots`
- `alerts`
- `search_queries`
- `recommendations`
- `product_embeddings`
- `categories`
- `brands`
- `product_aliases`

### Relacionamentos-chave
- Um produto canônico pode ter múltiplas ofertas por loja e seller.
- Uma oferta gera múltiplos snapshots históricos.
- Alertas podem apontar para produto canônico ou oferta específica.
- Embeddings podem existir por produto, título e descrição consolidada.

### Estratégia de canonização
- Resolver produtos equivalentes via:
  - GTIN/EAN quando existir;
  - ASIN e IDs externos;
  - matching por marca + modelo + atributos;
  - revisão assistida para casos ambíguos.

---

## 6. Roadmap de implementação em fases

### Fase 0 — Fundação técnica

#### Objetivo
Criar a base do monorepo, design system, backend modular, observabilidade e infraestrutura mínima.

#### Entregas
- Monorepo com apps `web`, `mobile`, `api`, `workers`.
- Autenticação básica.
- PostgreSQL + Redis.
- Modelo inicial de catálogo, ofertas e snapshots.
- Pipeline de deploy e ambientes.
- Observabilidade básica.

#### Critério de saída
- Estrutura pronta para adicionar lojas e features sem retrabalho arquitetural.

### Fase 1 — MVP

#### Objetivo
Lançar comparação funcional com um conjunto inicial de lojas e histórico básico.

#### Escopo sugerido
- Lojas iniciais: Mercado Livre, Amazon, Magazine Luiza.
- Busca textual básica.
- Página de produto comparando preços entre lojas.
- Histórico simples com gráfico.
- Alertas por preço alvo.
- Web funcional + mobile com leitura e monitoramento principal.
- **Identificação de Falsas Promoções e Selo Oferta Real** (seção 14):
  - cálculo de média móvel 90 dias por produto × loja;
  - selo "Oferta Real" quando preço atual está abaixo da média 90d;
  - badge de alerta para preços inflados antes do desconto;
  - detecção de anomalia: subida ≥ X% nos últimos 7–14 dias seguida de queda anunciada como desconto;
  - módulo `price-integrity` na API.

- **Monetização por Afiliados** (seção 16, pilar 1):
  - links de redirecionamento rastreados para todas as lojas do MVP;
  - integração com Amazon Associates, Mercado Livre e Magalu;
  - tracking de cliques e modelo de atribuição de conversão;
  - módulo `monetization/` na API.

#### Fora do MVP
- IA avançada de previsão.
- Recomendações personalizadas robustas.
- Cobertura total das 9 lojas.
- Assinatura Premium e Insights B2B.

#### Critério de saída
- Usuário consegue buscar produto, comparar preços, ver histórico, criar alerta e identificar se um desconto é genuíno. App gera receita inicial via afiliados.

### Fase 2 — v1

#### Objetivo
Expandir cobertura de lojas e introduzir busca inteligente e recomendações iniciais.

#### Entregas
- Inclusão de Shopee, AliExpress, Americanas, Casas Bahia.
- Pipeline de normalização mais robusto.
- Busca semântica híbrida.
- Recomendações de similares mais baratos.
- Push notifications no mobile.
- Painel de confiabilidade por integração.
- **Busca visual e por contexto** (seção 4.6):
  - câmera nativa no mobile com captura guiada por overlay;
  - upload de imagem na web com drag-and-drop;
  - pipeline CLIP/OCR → matching vetorial → comparação de preços instantânea;
  - worker de indexação de imagens do catálogo;
  - endpoint `POST /api/v1/search/visual`;
  - suporte a leitura de código de barras e QR Code.
- **Carrinho Otimizado** (seção 13):
  - lista de compras multi-item;
  - algoritmo guloso + ILP para alocação de itens por loja minimizando custo total + frete;
  - regras de frete grátis por limiar de valor;
  - comparação otimizado vs compra individual com economia estimada;
  - módulo `cart-optimizer` na API e lógica em `packages/ai/cart-optimizer/`.
- **Assinatura Premium — Freemium** (seção 16, pilar 2):
  - tiers Free vs Premium mensal/anual;
  - gate de features: previsão de preços, alertas ilimitados, busca visual ilimitada e carrinho otimizado completo disponíveis apenas no Premium;
  - middleware de controle de acesso por tier integrado à API.

#### Critério de saída
- Experiência multi-loja madura, busca significativamente melhor, identificação de produtos por foto funcional e modelo de assinatura operacional.

### Fase 3 — v2

#### Objetivo
Adicionar inteligência preditiva e escalar personalização.

#### Entregas
- Shein e Temu com estratégia controlada.
- Modelo de previsão de preços.
- Melhor momento para comprar.
- Ranking personalizado.
- Explicações de IA por produto.
- Segmentação e campanhas de reengajamento.
- **Monitoramento por Chatbot Ativo** (seção 15):
  - interface de chat conversacional para descrição de necessidades em linguagem natural;
  - NLP para extração de critérios objetivos e subjetivos;
  - análise de sentiment em reviews para mapear atributos subjetivos (ex.: "silenciosa", "compacta");
  - job de monitoramento contínuo com scoring de match;
  - push notification inteligente com explicação do motivo do match;
  - refinamento iterativo de critérios via conversa;
  - módulo `smart-monitor` na API e lógica em `packages/ai/intent-parser/`.
- **Insights B2B para Varejistas** (seção 16, pilar 3):
  - pipeline de agregação anonimizada de dados de busca e comportamento;
  - dashboard B2B com tendências de produtos, sensibilidade a preço e categorias em alta;
  - exportações periódicas para varejistas parceiros;
  - módulo `analytics-b2b/` na API; conformidade LGPD garantida (somente dados agregados).

#### Critério de saída
- Plataforma passa de comparação reativa para assistência ativa de compra, incluindo monitoramento por intenção em linguagem natural e receita recorrente via Premium e B2B.

### Fase 4 — Otimização contínua

#### Entregas
- A/B tests de ranking.
- antifraude e anomalia de preço;
- deduplicação avançada;
- expansão de categorias;
- monetização por afiliados e parcerias.

---

## 7. Estrutura de pastas do projeto

```text
comprador-inteligente/
  apps/
    web/
      src/
        app/
        components/
        features/
          visual-search/        — upload de imagem e resultado visual
        lib/
        services/
        hooks/
        styles/
      public/
    mobile/
      src/
        app/
        components/
        features/
          visual-search/
            CameraCapture.tsx         — tela de câmera com overlay de enquadramento
            ImagePicker.tsx           — seleção de galeria
            BarcodeScanner.tsx        — leitura de código de barras e QR
            VisualSearchResult.tsx    — exibição dos produtos identificados
            useVisualSearch.ts        — hook de orquestração do fluxo
            visual-search.service.ts  — chamada ao endpoint /search/visual
        services/
        hooks/
        store/
        theme/
      assets/
    api/
      src/
        modules/
          auth/
          users/
          catalog/
          offers/
          pricing/
          history/
          search/
            visual/             — controller e service de busca visual
          alerts/
          recommendations/
          ai/
          cart-optimizer/       — controller, service e DTOs do carrinho otimizado
          price-integrity/      — cálculo de selos Oferta Real e detecção de falsas promoções
          smart-monitor/        — chatbot de monitoramento por intenção e notificação inteligente
          monetization/         — afiliados, tracking de cliques, gate de features e assinatura Premium
          analytics-b2b/        — pipeline de agregação e dashboard de insights para varejistas
          stores/
          health/
        common/
        config/
      test/
    workers/
      src/
        jobs/
          price-refresh/
          alert-evaluation/
          embeddings/
          forecasting/
          reindex/
          image-indexing/       — geração de embeddings visuais do catálogo em batch
          price-integrity/      — recálculo periódico de médias 90d e badges de integridade
          smart-monitor/        — avaliação periódica de monitores ativos contra catálogo
        connectors/
          amazon/
          mercadolivre/
          magazineluiza/
          shopee/
          aliexpress/
          shein/
          temu/
          americanas/
          casasbahia/
        pipelines/
        common/
  packages/
    ui/
    types/
    config/
    eslint-config/
    tsconfig/
    sdk/
    utils/
    ai/
      cart-optimizer/
        greedy-optimizer.ts        — heurística gulosa + swap refinement
        ilp-optimizer.ts           — solver ILP via HiGHS para N≤20
        exhaustive-optimizer.ts    — enumeração exaustiva para N≤5
        optimizer-router.ts        — seleciona algoritmo por tamanho da lista
        shipping-calculator.ts     — regras de frete grátis por loja e limiar
        cost-model.ts              — função objetivo e delta de custo
        types.ts                   — CartItem, StoreOffer, Allocation, OptimizationResult
        index.ts
      intent-parser/
        intent-extractor.ts        — parsing de intenção via LLM (categoria, preço, atributos)
        criteria-normalizer.ts     — normalização de critérios objetivos e subjetivos
        subjective-scorer.ts       — scoring de atributos subjetivos via análise de reviews
        review-analyzer.ts         — extração de sentimento e menções de atributos em reviews
        match-scorer.ts            — score de match produto × critérios do monitor
        intent-types.ts            — MonitorIntent, Criterion, SubjectiveCriterion, MatchResult
        index.ts
      price-integrity/
        moving-average.ts          — cálculo de média móvel e mediana 90d
        anomaly-detector.ts        — detecção de inflação artificial (spike + queda)
        badge-classifier.ts        — classificação: Oferta Real / Preço Normal / Falsa Promoção
        integrity-types.ts         — PriceIntegrityResult, Badge, AnomalySignal
        index.ts
      visual/
        clip-embedder.ts        — geração de embeddings com CLIP/OpenCLIP
        ocr-extractor.ts        — extração de texto via OCR
        visual-matcher.ts       — ANN search e fusão de scores visuais + textuais
        image-preprocessor.ts   — resize, normalização e validação de imagem
        index.ts
      prompts/
      embeddings/
      ranking/
      utils/
      index.ts
    search/
  infra/
    docker/
    kubernetes/
    terraform/
    monitoring/
  docs/
    arquitetura/
    produto/
    apis/
    runbooks/
    comprador-inteligente-plano.md
  scripts/
  .github/
    workflows/
```

### Convenções de organização
- `apps/api`: somente contratos HTTP e orquestração de domínio.
- `apps/workers`: ingestão e jobs pesados, incluindo `image-indexing` para embeddings visuais em batch e `smart-monitor` para avaliação periódica de monitores ativos.
- `packages/sdk`: cliente tipado para consumo interno.
- `packages/ai`: prompts, embeddings textuais, ranking e utilidades de inferência; subpasta `visual/` para CLIP/OCR/matching visual; subpasta `cart-optimizer/` para lógica de otimização combinatória; subpasta `price-integrity/` para estatísticas de preço e detecção de anomalias; subpasta `intent-parser/` para parsing de intenção, análise de reviews e scoring subjetivo.
- `packages/search`: indexação, parsing de consulta e ranking híbrido.
- `apps/mobile/src/features/visual-search/`: toda a UI e lógica de câmera, galeria e resultado visual no app.
- `apps/web/src/features/visual-search/`: upload de imagem e exibição de resultado na web.

---

## 8. Estratégia de implementação por módulo

### Módulo de catálogo
- Consolidar produtos equivalentes.
- Gerenciar atributos por categoria.
- Manter aliases e deduplicação.

### Módulo de ofertas/preços
- Receber payload normalizado dos conectores.
- Resolver oferta principal por loja.
- Persistir snapshots históricos.

### Módulo de histórico e gráficos
- Endpoint otimizado por granularidade temporal.
- Agregações por hora, dia e semana.
- Downsampling para renderização eficiente.

### Módulo de alertas
- Regras configuráveis por usuário.
- Avaliação em worker.
- Debounce para evitar spam.

### Módulo de IA
- Serviço de parsing de consulta.
- Geração de explicações de preço.
- Recomendador de similares.
- Forecasting offline + serving online.

### Módulo de busca
- Ingestão incremental no índice.
- Ranking híbrido.
- Filtros facetados.

### Módulo de Carrinho Otimizado
- Receber lista de itens do usuário.
- Coletar preços em paralelo para todos os itens × lojas.
- Rotear para algoritmo correto (exaustivo, ILP ou heurística gulosa) por tamanho da lista.
- Aplicar regras de frete grátis por limiar de valor por loja.
- Persistir sessão, alocação e economia estimada.
- Expor comparação otimizado vs compra individual via API.

### Módulo de Integridade de Preço (price-integrity)
- Calcular média móvel e mediana dos últimos 90 dias por produto × loja a partir de `price_snapshots`.
- Classificar oferta como "Oferta Real", "Preço Normal" ou "Falsa Promoção".
- Detectar anomalias de inflação artificial (subida ≥ threshold% em 7–14 dias antes do desconto).
- Gerar e atualizar badges em cache (Redis) para consumo em tempo real pelos endpoints de busca e produto.
- Expor endpoint para consulta de integridade por oferta.

### Módulo de Monitoramento Inteligente (smart-monitor)
- Receber descrição em linguagem natural e persistir intenção do monitor.
- Coordenar parsing de intenção (critérios objetivos e subjetivos) via `packages/ai/intent-parser/`.
- Gerenciar histórico de conversa e refinamentos do usuário.
- Disparar job de avaliação recorrente de cada monitor ativo.
- Calcular score de match produto × critérios e acionar notificação quando threshold atingido.
- Expor endpoints de chat, listagem de monitores e histórico de matches.

### Módulo de Monetização (monetization)
- Gerenciar links de afiliados rastreados por loja e produto (geração, resolução e expiração).
- Registrar eventos de clique e atribuição de conversão para cálculo de receita por afiliado.
- Controlar tiers de assinatura (Free, Premium mensal, Premium anual) e estado de cada usuário.
- Expor middleware de gate de features consumido pelos demais módulos da API.
- Integrar com provedores de pagamento para gestão de assinaturas.

### Módulo de Analytics B2B (analytics-b2b)
- Executar pipeline de agregação periódica sobre dados de busca, cliques e alertas.
- Garantir anonimização e agregação antes de qualquer exposição externa (conformidade LGPD).
- Servir endpoints autenticados para varejistas parceiros com filtros por categoria, período e região.
- Gerar exportações periódicas (CSV/JSON) de relatórios de tendências.

---

## 9. Segurança, conformidade e riscos

### Segurança
- Secrets em cofre gerenciado.
- Rate limiting por IP e usuário.
- RBAC para administração interna.
- Criptografia em trânsito e em repouso.

### Conformidade
- LGPD: consentimento, política de retenção e exportação/exclusão de dados.
- Respeito a termos de uso das plataformas e parceiros.
- Revisão jurídica antes de scraping em escala.

### Riscos principais
- Instabilidade de scraping.
- Deduplicação incorreta de produtos.
- Preço enganoso por variação, frete ou cupom.
- Previsões de IA com baixa confiança.

### Mitigações
- Health score por conector.
- Modelos canônicos com confiança de matching.
- Exibir preço total e metadados de oferta.
- Confidence score nas saídas de IA.

---

## 10. Observabilidade e métricas de sucesso

### Técnicas
- latência de busca;
- tempo de atualização de preços;
- taxa de sucesso por conector;
- filas pendentes;
- falhas por loja;
- cobertura de catálogo.

### Produto
- CTR em ofertas;
- conversão em alertas criados;
- retenção de usuários;
- precisão percebida da busca;
- adoção das recomendações de IA.

---

## 11. Validação e Definition of Done

### Validação técnica
- Arquitetura descrita com serviços, dados e fluxos.
- Stack recomendada com justificativas claras.
- Estratégia individual para as 9 lojas.
- IA segmentada por caso de uso: busca, previsão e recomendação.
- Fases MVP → v1 → v2 definidas.
- Estrutura de pastas pronta para implementação.

### Definition of Done do documento
- Markdown completo em `docs/comprador-inteligente-plano.md`.
- Seções navegáveis e consistentes.
- Decisões com trade-offs explícitos.
- Roadmap coerente com dependências técnicas.

---

## 12. Traceabilidade: etapa → alvos → verificação

| Etapa | Alvos | Verificação |
|---|---|---|
| Definir arquitetura | `docs/comprador-inteligente-plano.md` seção de arquitetura | Fluxo cobre clientes, backend, workers, dados e integrações |
| Escolher stack | Seção de stack | Cada tecnologia tem justificativa e papel definido |
| Planejar integrações | Seção por loja | Todas as 9 lojas possuem estratégia explícita |
| Planejar IA | Seção de IA | Busca, previsão e recomendação estão cobertas |
| Definir roadmap | Seção de fases | MVP, v1 e v2 possuem escopo e critério de saída |
| Organizar estrutura do repo | Seção de pastas | Monorepo acomoda web, mobile, api, workers e packages |

---

## 13. Carrinho Otimizado

### Conceito

O usuário monta uma lista de compras com múltiplos itens. A IA calcula a melhor combinação de lojas para minimizar o **custo total incluindo frete**, evitando que o desconto obtido em um produto seja anulado pelo custo de envio de outra loja. O resultado é apresentado como sugestão otimizada em contraste com a opção de compra individual por menor preço unitário.

### 13.1 Modelagem do problema como otimização combinatória

#### Definição formal

Dado:
- **N itens** na lista de compras: `i ∈ {1 … N}`
- **M lojas** disponíveis: `s ∈ {1 … M}`
- `price(i, s)` — preço do item `i` na loja `s` (ou `∞` se não disponível)
- `shipping(s, basket_s)` — custo de frete da loja `s` para o conjunto de itens `basket_s` alocados nela
- `free_shipping_threshold(s)` — valor mínimo do pedido na loja `s` para frete grátis

O problema consiste em encontrar a alocação `x(i, s) ∈ {0, 1}` que minimiza:

```
Minimizar:
  Σ_s [ shipping(s, basket_s) + Σ_i x(i,s) · price(i,s) ]

Sujeito a:
  Σ_s x(i,s) = 1   ∀ i          (cada item alocado em exatamente uma loja)
  x(i,s) ∈ {0, 1}  ∀ i, s
```

#### Complexidade

O problema é equivalente a uma variação do **Bin Packing / Set Cover**, que é NP-difícil no caso geral. Para listas curtas (até ~20 itens e ~9 lojas), a enumeração exaustiva ou ILP é viável. Para listas maiores, heurísticas são necessárias.

#### Modelagem do frete

O frete não é linear: ele depende do subtotal da loja após a alocação:

```
shipping(s, basket_s) =
  0                        se subtotal(basket_s) ≥ free_shipping_threshold(s)
  flat_rate(s)             se frete fixo (independente do peso)
  f(weight, distance, s)   se frete calculado por peso/região
```

Na fase inicial, modelar como **frete fixo por loja** (valor padrão + limiar de frete grátis) é suficiente e pode ser refinado com dados reais de frete por CEP.

### 13.2 Regras de frete grátis por valor mínimo

- Cada loja expõe (quando disponível) seu limiar de frete grátis, ex: R$ 79 no Mercado Livre, R$ 99 na Amazon, etc.
- O otimizador deve considerar se vale a pena **acrescentar um item de menor prioridade** a uma loja para atingir o limiar e eliminar o frete.
- Modelagem recomendada:
  - Pré-computar `savings_from_free_shipping(s)` = frete padrão da loja `s` se o threshold não for atingido.
  - Incluir essa variável como benefício na função objetivo ao avaliar redistribuições.
- Dados necessários por loja:
  - `free_shipping_threshold`: valor mínimo (R$) para frete grátis.
  - `default_shipping_cost`: custo padrão se threshold não for atingido.
  - `free_shipping_eligible`: flag por item (alguns sellers excluem frete grátis).

### 13.3 Algoritmo: programação linear + heurística gulosa com refinamento

#### Abordagem recomendada por tamanho da lista

| Tamanho da lista | Abordagem |
|---|---|
| Até 5 itens | Enumeração exaustiva (M^N avaliações, trivial para M=9, N=5) |
| 6–20 itens | ILP (Integer Linear Programming) via `glpk.js` ou `HiGHS` |
| 21+ itens | Heurística gulosa + busca local (2-opt/swap) |

#### Heurística gulosa com refinamento (algoritmo principal de produção)

**Fase 1 — Alocação inicial gulosa:**
1. Para cada item, escolher a loja com menor `price(i, s)` (ignorando frete).
2. Calcular subtotal por loja e aplicar regras de frete.
3. Resultado inicial: custo total com fretes.

**Fase 2 — Refinamento por swap:**
Para cada par `(item i, loja alternativa s')`:
1. Calcular delta de custo se `i` for movido de `s` para `s'`.
2. Incluir impacto nos fretes das duas lojas afetadas (frete pode ser eliminado ou adicionado).
3. Aceitar movimento se `delta_cost < 0` (melhora o total).
4. Repetir até convergência ou número máximo de iterações.

**Fase 3 — Consolidação de lojas:**
- Se uma loja ficou com apenas 1 item e o custo de redistribuir esse item para outra loja é menor que o frete da loja atual, redistribuir.
- Objetivo: minimizar número de lojas distintas no carrinho (melhor UX).

**Pseudocódigo simplificado:**

```
function optimize_cart(items, stores, offers, shipping_rules):
  allocation = greedy_initial(items, stores, offers)
  improved = true
  while improved:
    improved = false
    for each item i:
      for each store s' != allocation[i]:
        delta = cost_delta(i, s', allocation, shipping_rules)
        if delta < -EPSILON:
          allocation[i] = s'
          improved = true
  allocation = consolidate_stores(allocation, shipping_rules)
  return allocation
```

#### Programação linear (ILP) para listas médias

Usar biblioteca `HiGHS` (via WebAssembly ou servidor Python/Node) para resolver o ILP exato quando `N ≤ 20`:
- Variáveis binárias `x[i][s]`.
- Variáveis auxiliares para modelar frete condicional (frete grátis = big-M constraint).
- Solver retorna solução ótima garantida.

#### Comparação de abordagens

| Critério | Enumeração | ILP (HiGHS) | Heurística gulosa |
|---|---|---|---|
| Otimalidade | Exata | Exata | Aproximada (>95% em testes) |
| Velocidade | Lenta para N>10 | Rápida para N≤20 | Muito rápida |
| Implementação | Simples | Moderada | Simples |
| Uso recomendado | N≤5 | 6≤N≤20 | N>20 ou fallback rápido |

### 13.4 UX: fluxo do usuário

#### Tela de carrinho

```
[Lista de Compras]
  + Notebook Dell Inspiron 15        [buscar]
  + Mouse sem fio Logitech M170      [buscar]
  + Cabo USB-C 2m                    [buscar]
  + Fone de ouvido JBL Tune 510BT    [buscar]

  [Otimizar Carrinho]
```

#### Resultado otimizado vs compra individual

```
╔══════════════════════════════════════════════════════════╗
║  Sugestão Otimizada         Compra Individual (menor preço)
╠══════════════════════════════════════════════════════════╣
║  Amazon (3 itens)           Amazon: Notebook    R$ 2.899
║    Notebook     R$ 2.899    ML: Mouse           R$    49
║    Mouse        R$    45    Shopee: Cabo USB-C  R$    12
║    Fone JBL     R$   189    ML: Fone JBL        R$   175
║    Frete: grátis            Frete Amazon:       R$    0
║                             Frete ML:           R$   15
║  Shopee (1 item)            Frete Shopee:       R$    8
║    Cabo USB-C   R$    11
║    Frete: grátis
║                             Total individual:  R$ 3.158
║  Total otimizado: R$ 3.144  Você economiza:    R$    14
╚══════════════════════════════════════════════════════════╝
  [Comprar sugestão otimizada]   [Ver detalhes]   [Ajustar]
```

#### Elementos de UX obrigatórios
- **Comparação lado a lado** entre sugestão otimizada e compra individual por menor preço unitário.
- **Economia estimada** destacada (valor absoluto e percentual).
- **Quebra por loja** com itens, subtotal e frete de cada uma.
- **Botão de ajuste manual**: usuário pode fixar um item em uma loja preferida e re-otimizar o restante.
- **Aviso de disponibilidade**: se um item não estiver disponível em nenhuma loja, destacar para o usuário.
- **Validade da sugestão**: exibir timestamp da última atualização de preços; alertar se algum preço for antigo.

#### Estados da interface
- Carregando preços (skeleton + indicador por item).
- Otimizando (spinner com "Calculando melhor combinação...").
- Resultado pronto (cards comparativos).
- Preço desatualizado (badge de aviso por item).
- Item não encontrado em lojas suficientes (fallback com busca manual).

### 13.5 Modelo de dados

Entidades adicionais necessárias:

```
cart_sessions
  id, user_id, created_at, updated_at, status

cart_items
  id, cart_session_id, query, product_id (nullable), quantity, locked_store_id (nullable)

cart_optimizations
  id, cart_session_id, computed_at, algorithm_used,
  total_optimized, total_individual, savings_absolute, savings_pct,
  result_json (alocação completa serializada)

cart_allocation_items
  id, cart_optimization_id, cart_item_id, store_id,
  offer_id, price, shipping_contribution
```

### 13.6 Estrutura de módulo e lógica

#### Módulo na API: `apps/api/src/modules/cart-optimizer/`

```text
apps/api/src/modules/cart-optimizer/
  cart-optimizer.controller.ts   — POST /cart, GET /cart/:id/optimize
  cart-optimizer.service.ts      — orquestração: coleta preços → chama optimizer → persiste
  cart.repository.ts             — acesso ao banco (cart_sessions, cart_items)
  optimization.repository.ts     — acesso a cart_optimizations e allocations
  dto/
    create-cart.dto.ts
    add-item.dto.ts
    optimize-response.dto.ts
  cart-optimizer.module.ts
```

#### Lógica de otimização em `packages/ai/`

```text
packages/ai/
  cart-optimizer/
    greedy-optimizer.ts          — heurística gulosa + swap refinement
    ilp-optimizer.ts             — solver ILP via HiGHS para listas médias
    exhaustive-optimizer.ts      — enumeração exaustiva para N≤5
    optimizer-router.ts          — seleciona algoritmo por tamanho da lista
    shipping-calculator.ts       — regras de frete grátis por loja e limiar
    cost-model.ts                — função objetivo e delta de custo
    types.ts                     — CartItem, StoreOffer, Allocation, OptimizationResult
    index.ts
  visual/
    ...
```

### 13.7 Endpoints de API

```
POST   /api/v1/cart
  → cria ou atualiza sessão de carrinho

POST   /api/v1/cart/:id/items
  → adiciona item à lista

DELETE /api/v1/cart/:id/items/:itemId
  → remove item

POST   /api/v1/cart/:id/optimize
  body: { locked_items?: { item_id, store_id }[] }
  → executa otimização e retorna comparação

GET    /api/v1/cart/:id/optimization/latest
  → retorna última otimização calculada
```

### 13.8 Considerações de performance

- A busca de preços para todos os itens é feita em **paralelo** (Promise.all por item × loja).
- O algoritmo de otimização roda em <100ms para listas de até 20 itens.
- Cache de preços por `(product_id, store_id)` com TTL curto para evitar múltiplas consultas na mesma sessão.
- Para listas grandes, resultado pode ser computado de forma assíncrona com polling ou WebSocket.

### 13.9 Métricas de sucesso do Carrinho Otimizado

- Taxa de adoção (usuários que clicam em "Otimizar Carrinho").
- Economia média por sessão de carrinho.
- Taxa de conversão após sugestão otimizada vs compra individual.
- Precisão da economia estimada vs economia real do usuário.
- Tempo médio de computação da otimização.

---

## 14. Identificação de Falsas Promoções e Selo Oferta Real

### Conceito

O app detecta automaticamente o padrão "metade do dobro" — quando uma loja aumenta o preço de um produto antes de anunciar um desconto, criando a ilusão de promoção. Cada oferta recebe um **Selo Oferta Real** ou um **badge de alerta de Falsa Promoção** com base no histórico de preços armazenado em `price_snapshots`.

### 14.1 Pipeline de cálculo

```mermaid
flowchart LR
    SNAP[(price_snapshots)] --> WIN[Janela 90 dias por produto × loja]
    WIN --> STATS[Média móvel + Mediana 90d]
    STATS --> CMP[Comparar preço atual vs estatísticas]
    CMP --> ANO[Detector de anomalia: spike 7–14d]
    CMP --> BADGE[Classificador de badge]
    ANO --> BADGE
    BADGE --> CACHE[(Redis — badges em cache)]
    CACHE --> API[Endpoints de busca e produto]
```

**Frequência de execução:** worker periódico (ex.: a cada hora para produtos com alertas ativos; a cada 6h para catálogo geral).

### 14.2 Cálculo de média móvel e estatísticas de referência

Para cada par `(product_id, store_id)`:

```
Janela de referência: últimos 90 dias de price_snapshots

Estatísticas calculadas:
  avg_90d   = média aritmética dos preços no período
  median_90d = mediana dos preços no período
  p10_90d   = percentil 10 (piso histórico)
  p90_90d   = percentil 90 (teto histórico)
  std_90d   = desvio padrão (volatilidade)
  min_90d   = menor preço no período
```

**Regra de suficiência de dados:** exigir pelo menos **14 snapshots distintos** nos últimos 90 dias para emitir selo. Abaixo disso, exibir "Dados insuficientes para avaliar" sem selo.

### 14.3 Classificação do badge

| Condição | Badge | Descrição exibida ao usuário |
|---|---|---|
| `preco_atual < avg_90d × 0.95` | Oferta Real | Preço abaixo da média dos últimos 90 dias |
| `preco_atual >= avg_90d × 0.95` e `preco_atual <= avg_90d × 1.05` | Preço Normal | Preço dentro da faixa habitual |
| `preco_atual > avg_90d × 1.05` | Preço Elevado | Preço acima do habitual no período |
| Anomalia detectada (ver 14.4) | Falsa Promoção | Preço foi inflado recentemente antes do desconto |
| Dados < 14 snapshots | Sem Selo | Histórico insuficiente |

Os limiares (0.95, 1.05) devem ser configuráveis por categoria, pois produtos de alta volatilidade (ex.: eletrônicos em promoções relâmpago) podem exigir janelas mais largas.

### 14.4 Detecção de anomalia — inflação artificial

#### Definição do padrão suspeito

Um preço é classificado como **suspeito de inflação artificial** quando:

1. O preço subiu **≥ SPIKE_THRESHOLD%** em uma janela de **7 a 14 dias** anteriores ao preço atual.
2. O preço atual é apresentado com desconto em relação ao pico recente.
3. O preço atual ainda está **acima ou igual** à `avg_90d` (o "desconto" não é desconto histórico real).

```
Parâmetros configuráveis:
  SPIKE_THRESHOLD   = 15%   (subida mínima para considerar spike)
  SPIKE_WINDOW_DAYS = 14    (janela de observação do spike)
  MIN_SNAPSHOTS     = 14    (mínimo de snapshots para ativar detecção)
```

#### Algoritmo de detecção

```
function detect_artificial_inflation(snapshots, current_price, avg_90d):
  window = snapshots últimos 14 dias
  if len(window) < 3: return NO_SIGNAL

  price_before_window = median(snapshots[15..30 dias atrás])
  peak_in_window      = max(price in window)
  spike_pct           = (peak_in_window - price_before_window) / price_before_window

  if spike_pct >= SPIKE_THRESHOLD
     AND current_price < peak_in_window   (há "desconto" sobre o pico)
     AND current_price >= avg_90d * 0.98  (preço não está abaixo da média histórica):
       return SUSPICIOUS_INFLATION_SIGNAL

  return NO_SIGNAL
```

#### Exemplos práticos

| Situação | Resultado |
|---|---|
| TV custava R$2.000 por 80 dias, subiu para R$3.200 na semana passada e está "em promoção" por R$2.800 | **Falsa Promoção** |
| Notebook custava R$4.500, caiu para R$3.800 hoje (abaixo da média de R$4.300) | **Oferta Real** |
| Celular oscilou entre R$1.800 e R$2.100 nos últimos 90 dias, hoje está R$1.950 | **Preço Normal** |
| Produto novo, apenas 5 snapshots disponíveis | **Sem Selo** |

### 14.5 UX — Selos e badges

#### Selo Oferta Real (verde)
- Ícone de verificação verde com texto "Oferta Real".
- Tooltip: "Preço X% abaixo da média dos últimos 90 dias".
- Exibido em: cards de resultado de busca, página de produto, comparação de preços.

#### Badge Falsa Promoção (vermelho/laranja)
- Ícone de alerta com texto "Atenção: possível inflação de preço".
- Tooltip com gráfico mini do histórico mostrando o spike.
- Exibido em: página de produto (destaque), card de resultado (ícone discreto).
- Texto explicativo expandível: "O preço deste produto subiu [X%] nos últimos [N] dias antes deste desconto. O preço atual ainda está acima ou próximo da média histórica de R$[avg_90d]."

#### Badge Preço Elevado (amarelo)
- Ícone de seta para cima com texto "Preço acima do habitual".
- Exibido somente na página de produto.

#### Wireframe de card de resultado

```
┌──────────────────────────────────────────────┐
│  [Imagem]  Samsung Galaxy A55                │
│            R$ 1.799  ~~R$ 2.199~~            │
│            [✓ Oferta Real]  Amazon           │
│                                              │
│  [Imagem]  Samsung Galaxy A55                │
│            R$ 1.850  ~~R$ 2.500~~            │
│            [⚠ Falsa Promoção]  Magazine Luiza│
└──────────────────────────────────────────────┘
```

#### Gráfico de histórico com anotação
- No histórico de preços, marcar o período de spike com área sombreada em vermelho.
- Linha de referência horizontal tracejada indicando `avg_90d`.
- Annotation no ponto de spike: "Preço inflado antes do desconto".

### 14.6 Modelo de dados adicional

```sql
-- Resultado de integridade por oferta (calculado pelo worker e cacheado)
price_integrity_results
  id                    UUID PRIMARY KEY
  store_offer_id        UUID REFERENCES store_offers(id)
  computed_at           TIMESTAMPTZ
  avg_90d               NUMERIC(12,2)
  median_90d            NUMERIC(12,2)
  p10_90d               NUMERIC(12,2)
  p90_90d               NUMERIC(12,2)
  std_90d               NUMERIC(12,2)
  min_90d               NUMERIC(12,2)
  snapshot_count        INTEGER
  badge                 TEXT  -- 'REAL_DEAL' | 'NORMAL' | 'ELEVATED' | 'FAKE_PROMO' | 'INSUFFICIENT_DATA'
  spike_pct             NUMERIC(6,2)   -- percentual de inflação detectado (nullable)
  spike_window_days     INTEGER        -- nullable
  confidence            NUMERIC(4,3)   -- 0.0–1.0

-- Índice para busca rápida pelo serviço de produto/busca
CREATE INDEX ON price_integrity_results (store_offer_id, computed_at DESC);
```

**Cache Redis:** chave `integrity:{store_offer_id}` → JSON do resultado, TTL 2h. Invalidado imediatamente ao reprocessar.

### 14.7 Estrutura do módulo na API

```text
apps/api/src/modules/price-integrity/
  price-integrity.controller.ts    — GET /offers/:id/integrity
  price-integrity.service.ts       — orquestra cálculo ou leitura de cache
  price-integrity.repository.ts    — leitura de price_integrity_results e price_snapshots
  price-integrity.module.ts
  dto/
    integrity-response.dto.ts      — badge, avg_90d, spike_pct, confidence, computed_at
```

### 14.8 Endpoint de API

```
GET /api/v1/offers/:offer_id/integrity

Response:
  {
    "offer_id": "...",
    "badge": "FAKE_PROMO",
    "badge_label": "Falsa Promoção",
    "avg_90d": 2000.00,
    "current_price": 2200.00,
    "current_vs_avg_pct": +10.0,
    "spike_pct": 25.0,
    "spike_window_days": 10,
    "confidence": 0.87,
    "snapshot_count": 42,
    "computed_at": "2026-05-11T10:00:00Z"
  }
```

**Integração nos endpoints existentes:** os endpoints de busca (`GET /search`) e de produto (`GET /products/:id`) devem incluir o campo `integrity` inline, lido do cache Redis, para evitar N+1 queries.

### 14.9 Considerações de implementação e limitações

- **Dependência de histórico:** a feature depende de `price_snapshots` acumulados; nos primeiros dias após o lançamento do MVP, produtos novos terão selo "Sem Dados".
- **Lojas com poucos snapshots:** lojas integradas via scraping com baixa frequência podem ter histórico esparso; mitigar com frequência de coleta mínima para produtos monitorados.
- **Variações de produto:** calcular integridade por `(product_id, store_id, variant_id)` para evitar que variação barata contamine a média de variação cara.
- **Sazonalidade legítima:** Black Friday e Dia das Mães geram picos naturais; considerar janela de exclusão configurável para datas promocionais conhecidas.
- **Transparência ao usuário:** sempre exibir a janela de dados usada e permitir que o usuário veja o gráfico histórico completo a um clique.

### 14.10 Métricas de sucesso

- Taxa de badges emitidos por categoria (Oferta Real vs Falsa Promoção vs Normal).
- Precisão dos badges: taxa de acerto verificada por amostra manual.
- CTR diferencial: usuários clicam mais em produtos com "Oferta Real"?
- Engajamento com explicação de "Falsa Promoção".
- Redução de reclamações sobre preços enganosos (métrica de qualidade percebida).

---

## 15. Monitoramento por Chatbot Ativo

### Conceito

O usuário descreve em linguagem natural o que precisa — incluindo critérios subjetivos que não existem como filtro estruturado em nenhuma loja. A IA interpreta a intenção, extrai critérios objetivos e subjetivos, monitora o catálogo continuamente e notifica quando encontra um produto que atende, explicando o motivo do match.

**Exemplo:**
> "Preciso de uma airfryer de até 400 reais que seja silenciosa."

O app identifica: categoria = airfryer, preço ≤ R$400, atributo subjetivo = silenciosa. Em vez de ignorar "silenciosa", analisa reviews de produtos candidatos e filtra aqueles em que usuários mencionam positivamente o nível de ruído.

### 15.1 Arquitetura do pipeline

```mermaid
flowchart TB
    subgraph Chat[Interface de Chat]
        MSG[Mensagem do usuário]
        HIST[Histórico de conversa]
        REFI[Refinamento de critérios]
    end

    subgraph Parser[Parsing de Intenção]
        LLM_P[LLM — extração de critérios]
        NORM[Normalizador de critérios]
        CRIT[Critérios estruturados]
    end

    subgraph Subjective[Análise Subjetiva]
        REV[Review Fetcher por produto]
        SENT[Análise de sentimento + menções]
        SCORE_S[Score subjetivo por atributo]
    end

    subgraph Monitor[Monitor Ativo]
        JOB[Job recorrente — BullMQ]
        SEARCH_M[Busca de candidatos no catálogo]
        SCORE_M[Match Scorer — objetivo + subjetivo]
        THRESH[Avaliação de threshold]
    end

    subgraph Notify[Notificação]
        NOTIF_GEN[Geração de explicação — LLM]
        PUSH_OUT[Push / Email]
    end

    MSG --> LLM_P
    HIST --> LLM_P
    LLM_P --> NORM --> CRIT
    CRIT --> JOB

    JOB --> SEARCH_M
    SEARCH_M --> REV
    REV --> SENT --> SCORE_S
    SEARCH_M --> SCORE_M
    SCORE_S --> SCORE_M
    SCORE_M --> THRESH

    THRESH -- match --> NOTIF_GEN --> PUSH_OUT
    THRESH -- sem match --> JOB

    REFI --> LLM_P
```

### 15.2 NLP — Parsing de intenção e extração de critérios

#### Objetivo
Converter mensagem em linguagem natural em estrutura de critérios avaliável pelo monitor.

#### Abordagem
**LLM com prompt estruturado** (GPT-4o-mini ou similar, com JSON mode):

```
Entrada: "Preciso de uma airfryer de até 400 reais que seja silenciosa"

Saída estruturada:
{
  "category": "airfryer",
  "price_max": 400,
  "price_min": null,
  "brands_preferred": [],
  "brands_excluded": [],
  "objective_criteria": [
    { "attribute": "capacity_liters", "operator": ">=", "value": null, "inferred": true }
  ],
  "subjective_criteria": [
    { "attribute": "noise_level", "sentiment": "low", "keywords": ["silencio", "barulho", "ruído", "quieta"] }
  ],
  "intent": "MONITOR_AND_NOTIFY",
  "urgency": "low"
}
```

#### Critérios suportados

| Tipo | Exemplos | Extração |
|---|---|---|
| Categoria | airfryer, notebook, celular | LLM → mapeamento de catálogo |
| Faixa de preço | "até 400", "entre 200 e 500" | LLM → `price_min`, `price_max` |
| Marca preferida | "Samsung ou LG" | LLM → `brands_preferred` |
| Atributos objetivos | "pelo menos 4L", "com Wi-Fi" | LLM → `objective_criteria` com operador |
| Atributos subjetivos | "silenciosa", "bonita", "resistente" | LLM → `subjective_criteria` com keywords |
| Urgência | "preciso urgente", "pode demorar" | LLM → `urgency` |

#### Refinamento iterativo
- Cada turno de conversa é reprocessado pelo LLM com o histórico completo.
- Usuário pode dizer "prefiro Samsung" ou "pode ser um pouco mais caro" e os critérios são atualizados.
- Versões anteriores dos critérios são preservadas para auditoria (`criteria_versions`).

### 15.3 Análise de critérios subjetivos via reviews

#### Objetivo
Mapear atributos subjetivos como "silenciosa", "compacta", "bonita" para uma pontuação por produto, usando análise de reviews reais de compradores.

#### Pipeline de análise de reviews

```mermaid
flowchart LR
    PROD[Produto candidato] --> FETCH[Buscar reviews da loja]
    FETCH --> CHUNK[Chunking por review]
    CHUNK --> EMBED[Embeddings de review]
    EMBED --> FILTER[Filtrar reviews relevantes ao atributo]
    FILTER --> SENT_A[Análise de sentimento por LLM/modelo leve]
    SENT_A --> AGG[Agregação: % positivo, % negativo, contagem]
    AGG --> SCORE_OUT[Score subjetivo: 0.0–1.0 + evidências]
```

#### Mapeamento de atributos subjetivos para keywords

```typescript
const SUBJECTIVE_ATTRIBUTE_MAP = {
  silenciosa: {
    positive_keywords: ['silencioso', 'quieto', 'não faz barulho', 'bem quietinho', 'quase não ouve'],
    negative_keywords: ['barulhento', 'muito barulho', 'alto demais', 'insuportável', 'ruído alto'],
  },
  compacta: {
    positive_keywords: ['pequena', 'compacta', 'não ocupa espaço', 'cabe bem', 'tamanho ideal'],
    negative_keywords: ['grande demais', 'enorme', 'ocupa muito espaço'],
  },
  bonita: {
    positive_keywords: ['bonita', 'elegante', 'design lindo', 'visual moderno', 'esteticamente agradável'],
    negative_keywords: ['feia', 'design feio', 'parece barato'],
  },
  resistente: {
    positive_keywords: ['resistente', 'durável', 'robusto', 'bem construído', 'não quebrou'],
    negative_keywords: ['frágil', 'quebrou fácil', 'plástico fino', 'barato demais'],
  },
}
```

#### Score subjetivo por atributo

```
score_subjetivo(produto, atributo) =
  (contagem_reviews_positivos / total_reviews_relevantes)
  com confiança proporcional a total_reviews_relevantes

Threshold de relevância mínima: 5 reviews com menção do atributo.
Abaixo do threshold: score = null (critério não avaliável).
```

#### Estratégia de obtenção de reviews
- Fase inicial: reviews disponíveis via APIs oficiais (Mercado Livre expõe avaliações).
- Lojas sem API: scraping controlado de reviews na página do produto.
- Cache de análise por `(product_id, store_id)` com TTL de 24h, reavaliado quando novos reviews forem detectados.

### 15.4 Monitoramento ativo — job recorrente

#### Ciclo do job

```
Para cada monitor ativo:
  1. Buscar produtos candidatos no catálogo
     (categoria + faixa de preço + critérios objetivos → top-N candidatos)
  2. Para cada candidato:
     a. Calcular score objetivo (preço, atributos estruturados, disponibilidade)
     b. Calcular score subjetivo (via cache de análise de reviews; solicitar se inexistente)
     c. Calcular score_total = w_obj × score_obj + w_subj × score_subj
  3. Se score_total >= MATCH_THRESHOLD e produto ainda não notificado:
     a. Gerar explicação via LLM
     b. Persistir match
     c. Enfileirar notificação
  4. Atualizar last_evaluated_at do monitor
```

#### Parâmetros configuráveis
- `MATCH_THRESHOLD` = 0.75 (padrão, ajustável por categoria)
- `w_obj` = 0.6, `w_subj` = 0.4 (pesos padrão, ajustáveis)
- Frequência de execução: a cada 6h para monitores recentes; a cada 24h para monitores antigos sem atividade.
- Máximo de notificações por monitor por dia: 3 (anti-spam).

### 15.5 Notificação inteligente com explicação

#### Geração da explicação via LLM

Prompt template:
```
Produto encontrado: {nome}, R${preco} na {loja}
Critérios do usuário: {criteria_json}
Evidências de match:
  - Preço: dentro da faixa solicitada (R${preco} ≤ R${preco_max})
  - Atributo "silenciosa": 87% dos reviews mencionam positivamente o nível de ruído
    Exemplos: "muito silenciosa", "não faz barulho nenhum"

Gere uma notificação curta (máx. 2 frases) explicando por que este produto atende.
```

#### Exemplo de notificação gerada
> "Achei esta **Philips Airfryer HD9252 por R$379** na Amazon — 87% dos reviews dizem que ela é silenciosa. Está dentro do seu orçamento de R$400."

#### Canais de entrega
- Push notification no mobile (título + corpo curto).
- E-mail com detalhes do produto, breakdown de critérios e link.
- In-app notification com card expandível mostrando evidências de reviews.

### 15.6 Interface de chat — UX

#### Fluxo inicial

```
Usuário:  Preciso de uma airfryer de até 400 reais que seja silenciosa.

App:      Entendi! Vou monitorar airfryers até R$400 com boas avaliações
          sobre nível de ruído. Quer que eu considere alguma marca específica
          ou capacidade mínima?

Usuário:  Pode ser qualquer marca. Prefiro pelo menos 4 litros.

App:      Perfeito. Monitor criado:
          • Categoria: Airfryer
          • Preço: até R$400
          • Capacidade: ≥ 4L
          • Critério subjetivo: silenciosa (analisando reviews)
          Você será notificado assim que encontrar um match.
```

#### Refinamento em andamento

```
Usuário:  Encontrou alguma coisa?

App:      Ainda não encontrei nada que atenda todos os critérios.
          Os produtos disponíveis estão entre R$420–R$480.
          Quer ampliar o orçamento ou relaxar algum critério?

Usuário:  Pode ir até 450.

App:      Atualizado! Agora monitoro até R$450. Já encontrei
          2 candidatos — vou analisar os reviews deles.
```

#### Elementos de UX
- Interface de chat com histórico visível.
- Card de "Monitor Ativo" mostrando critérios estruturados atuais.
- Lista de monitores com status (ativo, pausado, notificado).
- Botão de pausa e exclusão de monitor.
- Visualização de evidências de match (trecho de reviews com destaque).

### 15.7 Modelo de dados

```sql
smart_monitors
  id                  UUID PRIMARY KEY
  user_id             UUID REFERENCES users(id)
  status              TEXT  -- 'active' | 'paused' | 'completed'
  created_at          TIMESTAMPTZ
  last_evaluated_at   TIMESTAMPTZ
  notification_count  INTEGER DEFAULT 0

smart_monitor_criteria_versions
  id                  UUID PRIMARY KEY
  monitor_id          UUID REFERENCES smart_monitors(id)
  version             INTEGER
  criteria_json       JSONB   -- MonitorIntent completo
  raw_message         TEXT    -- mensagem original do usuário
  created_at          TIMESTAMPTZ

chat_messages
  id                  UUID PRIMARY KEY
  monitor_id          UUID REFERENCES smart_monitors(id)
  role                TEXT  -- 'user' | 'assistant'
  content             TEXT
  created_at          TIMESTAMPTZ

smart_monitor_matches
  id                  UUID PRIMARY KEY
  monitor_id          UUID REFERENCES smart_monitors(id)
  product_id          UUID REFERENCES products(id)
  store_offer_id      UUID REFERENCES store_offers(id)
  score_total         NUMERIC(4,3)
  score_objective     NUMERIC(4,3)
  score_subjective    NUMERIC(4,3)
  explanation         TEXT    -- gerado pelo LLM
  evidence_json       JSONB   -- trechos de reviews usados
  notified_at         TIMESTAMPTZ
  created_at          TIMESTAMPTZ

review_analysis_cache
  id                  UUID PRIMARY KEY
  product_id          UUID REFERENCES products(id)
  store_id            UUID REFERENCES stores(id)
  attribute           TEXT    -- 'noise_level', 'size', etc.
  score               NUMERIC(4,3)
  positive_count      INTEGER
  negative_count      INTEGER
  total_analyzed      INTEGER
  sample_evidence     JSONB   -- trechos de reviews
  computed_at         TIMESTAMPTZ
```

### 15.8 Estrutura do módulo na API

```text
apps/api/src/modules/smart-monitor/
  smart-monitor.controller.ts     — POST /monitors, GET /monitors, POST /monitors/:id/chat
  smart-monitor.service.ts        — orquestração de chat, parsing, avaliação e notificação
  smart-monitor.repository.ts     — acesso a smart_monitors, criteria_versions, chat_messages
  match.repository.ts             — acesso a smart_monitor_matches
  smart-monitor.module.ts
  dto/
    create-monitor.dto.ts         — { message: string }
    chat-message.dto.ts           — { content: string }
    monitor-response.dto.ts       — monitor + criteria atuais + último match
    match-response.dto.ts         — score, explanation, evidence
```

### 15.9 Lógica em `packages/ai/intent-parser/`

```text
packages/ai/intent-parser/
  intent-extractor.ts        — LLM call com JSON mode para extração de critérios
  criteria-normalizer.ts     — normalização: categoria → ID catálogo, atributos → schema
  subjective-scorer.ts       — orquestração de score subjetivo por atributo
  review-analyzer.ts         — embedding + sentiment de reviews para scoring de atributo
  match-scorer.ts            — score_total = w_obj × score_obj + w_subj × score_subj
  intent-types.ts            — MonitorIntent, ObjectiveCriterion, SubjectiveCriterion,
                               MatchResult, ReviewEvidence
  index.ts
```

### 15.10 Endpoints de API

```
POST   /api/v1/monitors
  body: { message: string }
  → cria monitor a partir de mensagem em linguagem natural; retorna critérios estruturados

POST   /api/v1/monitors/:id/chat
  body: { content: string }
  → continua conversa e refina critérios; retorna resposta do assistente

GET    /api/v1/monitors
  → lista todos os monitores do usuário com status e última avaliação

GET    /api/v1/monitors/:id
  → detalhe do monitor: critérios atuais + histórico de chat + matches

GET    /api/v1/monitors/:id/matches
  → lista de matches com score, explicação e evidências

PATCH  /api/v1/monitors/:id
  body: { status: 'active' | 'paused' }
  → pausar ou reativar monitor

DELETE /api/v1/monitors/:id
  → remover monitor
```

### 15.11 Considerações técnicas e limitações

- **Disponibilidade de reviews:** qualidade da análise subjetiva depende de volume de reviews. Produtos com poucos reviews terão `score_subjetivo = null`; nesses casos, o match é decidido apenas pelos critérios objetivos com flag de "avaliação subjetiva indisponível".
- **Latência da análise de reviews:** análise de reviews não ocorre no hot path — é assíncrona, armazenada em `review_analysis_cache` e reutilizada entre monitores.
- **Custo de LLM:** cada criação de monitor e cada refinamento geram uma chamada LLM. Usar modelo leve (GPT-4o-mini) para parsing; modelo mais capaz apenas para geração de explicação de notificação.
- **Fidelidade da extração:** o LLM pode errar na extração de critérios ambíguos. Sempre mostrar ao usuário os critérios estruturados resultantes e permitir correção.
- **Spam de notificações:** debounce configurável por monitor (mínimo 6h entre notificações do mesmo produto; máximo 3 notificações distintas por dia).
- **Privacidade:** histórico de chat e critérios são dados pessoais; sujeitos a exportação e exclusão conforme LGPD.

### 15.12 Métricas de sucesso

- Taxa de criação de monitores por usuário ativo.
- Tempo médio até o primeiro match notificado.
- Taxa de aceitação do match (usuário clicou na oferta sugerida).
- Precisão subjetiva percebida (feedback explícito: "esse match foi bom?").
- Taxa de refinamento de critérios (usuários que ajustaram o monitor após criação).
- Custo médio de LLM por monitor ativo por dia.

---

## 16. Modelo de Monetização

### Conceito geral

A plataforma opera com três pilares de monetização complementares, ativados progressivamente ao longo das fases do produto: afiliados como receita inicial no MVP, assinatura Premium na Fase 2 e Insights B2B na Fase 3.

```
Pilar 1 — Afiliados        (Fase 1 MVP)
Pilar 2 — Premium Freemium (Fase 2 v1)
Pilar 3 — Insights B2B     (Fase 3 v2)
```

---

### 16.1 Pilar 1 — Programa de Afiliados

#### Conceito

Toda vez que um usuário clica em um link de produto e realiza uma compra, o app recebe uma comissão da loja. O usuário não paga nada a mais — a comissão é paga pela loja sobre a venda gerada.

#### Programas por loja

| Loja | Programa | Comissão típica | Janela de atribuição |
|---|---|---|---|
| Amazon | Amazon Associates | 1–10% por categoria | 24h |
| Mercado Livre | Programa de Afiliados ML | 5–12% | 30 dias |
| Magazine Luiza | Afiliados Magalu | 2–8% | 30 dias |
| Shopee | Shopee Affiliates | 5–10% | 7 dias |
| AliExpress | AliExpress Portals | 3–9% | 30 dias |
| Americanas | Afiliados B2W | 2–7% | 30 dias |
| Casas Bahia | Afiliados Via Varejo | 2–6% | 30 dias |
| Shein | Shein Affiliate Program | 10–20% | 30 dias |
| Temu | Temu Affiliates | 5–20% | 30 dias |

#### Fluxo de tracking

```mermaid
flowchart LR
    USER[Usuário clica em oferta] --> REDIR[Redirect Service]
    REDIR --> LOG[Registro do evento de clique]
    LOG --> AFF_URL[Geração de URL com parâmetro de afiliado]
    AFF_URL --> STORE[Loja destino]
    STORE -- postback/webhook --> CONV[Registro de conversão]
    CONV --> REV[Cálculo de receita]
```

#### Modelo de dados — tracking de afiliados

```sql
affiliate_clicks
  id                UUID PRIMARY KEY
  user_id           UUID REFERENCES users(id)  -- nullable para usuários anônimos
  session_id        TEXT                        -- identificador de sessão anônima
  store_offer_id    UUID REFERENCES store_offers(id)
  store_id          UUID REFERENCES stores(id)
  affiliate_tag     TEXT                        -- tag/parâmetro do programa da loja
  redirect_url      TEXT
  user_agent        TEXT
  ip_hash           TEXT                        -- hash para privacidade
  clicked_at        TIMESTAMPTZ
  device_type       TEXT  -- 'mobile' | 'desktop' | 'tablet'
  source            TEXT  -- 'search' | 'product_page' | 'alert' | 'cart_optimizer'

affiliate_conversions
  id                UUID PRIMARY KEY
  click_id          UUID REFERENCES affiliate_clicks(id)
  store_id          UUID REFERENCES stores(id)
  external_order_id TEXT                        -- ID do pedido na loja (via postback)
  commission_pct    NUMERIC(5,2)
  order_value       NUMERIC(12,2)
  commission_value  NUMERIC(12,2)
  status            TEXT  -- 'pending' | 'confirmed' | 'cancelled'
  converted_at      TIMESTAMPTZ
  confirmed_at      TIMESTAMPTZ                 -- após janela de devolução
  created_at        TIMESTAMPTZ

affiliate_programs
  id                UUID PRIMARY KEY
  store_id          UUID REFERENCES stores(id)
  program_name      TEXT
  affiliate_tag     TEXT
  base_url_template TEXT  -- template com placeholder para {tag} e {url}
  commission_min    NUMERIC(5,2)
  commission_max    NUMERIC(5,2)
  attribution_window_days INTEGER
  active            BOOLEAN DEFAULT TRUE
```

#### Implementação do redirect service

- Endpoint: `GET /api/v1/go/:offer_id`
- Fluxo:
  1. Registrar clique (async, não bloquear redirect).
  2. Resolver URL de afiliado da loja via `affiliate_programs`.
  3. Redirecionar com `HTTP 302` para a URL com tag de afiliado.
- Cache de URL de afiliado por `(offer_id, store_id)` em Redis — TTL 1h.
- Para usuários Premium, o redirect é direto; para usuários Free, pode incluir uma tela intermediária de 2s com CTA de upgrade (opcional).

#### Atribuição de conversão

- Modelo de atribuição: **last-click** (padrão do setor de afiliados).
- Postback de conversão recebido via webhook por loja.
- Janela configurável por programa (ver tabela acima).
- Conversões confirmadas após expiração da janela de devolução da loja.

---

### 16.2 Pilar 2 — Assinatura Premium (Freemium)

#### Tiers

| Feature | Free | Premium Mensal | Premium Anual |
|---|---|---|---|
| Comparação de preços | Sim | Sim | Sim |
| Histórico de preços (30 dias) | Sim | Sim | Sim |
| Histórico de preços (90 dias+) | Não | Sim | Sim |
| Alertas de preço | Até 3 | Ilimitado | Ilimitado |
| Previsão de preço (IA) | Não | Sim | Sim |
| Melhor momento para comprar | Não | Sim | Sim |
| Busca visual | 5/mês | Ilimitada | Ilimitada |
| Carrinho Otimizado | 1 item fixo por carrinho | Ilimitado | Ilimitado |
| Monitoramento por Chatbot | Não | Até 5 monitores | Ilimitado |
| Selo Oferta Real | Sim | Sim | Sim |
| Sem anúncios | Não | Sim | Sim |
| Cashback exclusivo | Não | Sim | Sim |
| Preço | Grátis | R$ 9,90/mês | R$ 79,90/ano (~30% off) |

#### Gate de features — middleware

O controle de acesso por tier é implementado como um **middleware NestJS** reutilizável:

```typescript
// Uso nos controllers:
@UseGuards(FeatureGateGuard)
@RequireFeature('price_forecast')
@Get('forecast')
async getPriceForecast() { ... }

// Decorator de configuração:
@RequireFeature('visual_search', { free_limit: 5, period: 'month' })
@Post('visual')
async visualSearch() { ... }
```

Configuração de features por tier em tabela no banco:

```sql
feature_gates
  id             UUID PRIMARY KEY
  feature_key    TEXT  -- 'price_forecast', 'visual_search', 'unlimited_alerts', etc.
  tier_required  TEXT  -- 'free' | 'premium'
  limit_value    INTEGER  -- null = ilimitado; >0 = limite por período
  limit_period   TEXT  -- 'day' | 'month' | null
  active         BOOLEAN DEFAULT TRUE
```

#### Modelo de dados — assinaturas

```sql
user_subscriptions
  id                    UUID PRIMARY KEY
  user_id               UUID REFERENCES users(id)
  tier                  TEXT  -- 'free' | 'premium_monthly' | 'premium_annual'
  status                TEXT  -- 'active' | 'cancelled' | 'past_due' | 'trialing'
  current_period_start  TIMESTAMPTZ
  current_period_end    TIMESTAMPTZ
  payment_provider      TEXT  -- 'stripe' | 'mercadopago'
  external_sub_id       TEXT  -- ID da assinatura no provedor
  cancelled_at          TIMESTAMPTZ
  created_at            TIMESTAMPTZ

feature_usage
  id             UUID PRIMARY KEY
  user_id        UUID REFERENCES users(id)
  feature_key    TEXT
  period_start   TIMESTAMPTZ  -- início do período de contagem (mês, dia)
  usage_count    INTEGER DEFAULT 0
  updated_at     TIMESTAMPTZ

  UNIQUE (user_id, feature_key, period_start)
```

#### Provedor de pagamento recomendado
- **Stripe** (internacional, melhor DX) como principal para cartão e PIX via Stripe Payments Brazil.
- **Mercado Pago** como alternativa nacional (melhor conversão para usuários BR sem cartão internacional).
- Ambos suportam webhooks para confirmação de pagamento e renovação de assinatura.

#### Fluxo de upgrade
1. Usuário tenta usar feature gated → banner/modal de upgrade.
2. Seleção de plano (mensal/anual).
3. Checkout via Stripe Checkout ou Mercado Pago Checkout Pro.
4. Webhook confirma pagamento → `user_subscriptions.status = 'active'`.
5. Feature liberada imediatamente.

---

### 16.3 Pilar 3 — Insights para Varejistas (B2B)

#### Conceito

Dados agregados e anonimizados de comportamento dos usuários representam valor para varejistas que querem entender demanda, tendências e sensibilidade a preço. O app vende acesso a um dashboard B2B e exportações de relatórios.

**Importante:** nenhum dado individual ou identificável é exposto. Apenas agregações com granularidade mínima (ex.: mínimo de 100 eventos por célula) são disponibilizadas.

#### Tipos de insights disponíveis

| Insight | Descrição | Granularidade |
|---|---|---|
| Produtos mais buscados | Top produtos por buscas na semana/mês | Categoria, período |
| Tendência de busca | Variação no volume de busca por produto | Produto, semana |
| Sensibilidade a preço | Elasticidade implícita por faixa de preço | Categoria, faixa |
| Comparação de lojas | Frequência com que cada loja "ganha" a comparação | Categoria, loja |
| Alertas criados | Volume de alertas por produto/categoria | Categoria, produto |
| Pico de interesse | Horários e dias de maior busca | Categoria, dia da semana |

#### Pipeline de agregação

```mermaid
flowchart LR
    RAW[(Eventos brutos: search_queries, clicks, alerts)] --> ANON[Anonimização e remoção de PII]
    ANON --> AGG[Agregação por janela temporal]
    AGG --> FILTER[Filtro de granularidade mínima ≥ 100 eventos]
    FILTER --> STORE_B2B[(b2b_insights table)]
    STORE_B2B --> API_B2B[API B2B autenticada]
    API_B2B --> DASH[Dashboard varejista]
    API_B2B --> EXPORT[Exportação CSV/JSON]
```

#### Modelo de dados — insights agregados

```sql
b2b_insights
  id               UUID PRIMARY KEY
  insight_type     TEXT  -- 'top_searches', 'price_sensitivity', 'store_win_rate', etc.
  category_id      UUID REFERENCES categories(id)   -- nullable
  store_id         UUID REFERENCES stores(id)        -- nullable
  period_start     TIMESTAMPTZ
  period_end       TIMESTAMPTZ
  granularity      TEXT  -- 'daily' | 'weekly' | 'monthly'
  data_json        JSONB  -- estrutura específica por insight_type
  event_count      INTEGER  -- total de eventos base (para validar granularidade mínima)
  computed_at      TIMESTAMPTZ

b2b_clients
  id               UUID PRIMARY KEY
  company_name     TEXT
  contact_email    TEXT
  api_key_hash     TEXT
  tier             TEXT  -- 'basic' | 'standard' | 'enterprise'
  allowed_insights TEXT[]  -- lista de insight_types contratados
  rate_limit_rpm   INTEGER
  active           BOOLEAN DEFAULT TRUE
  created_at       TIMESTAMPTZ
```

#### Conformidade LGPD

- **Dado bruto nunca exposto:** todos os pipelines agregam antes de persistir em `b2b_insights`.
- **Granularidade mínima:** células com menos de 100 eventos são suprimidas (k-anonimidade mínima).
- **Auditoria:** toda consulta B2B é logada em `b2b_access_logs` com `client_id`, `insight_type`, `filters` e `timestamp`.
- **Base legal:** interesse legítimo (art. 7º, IX, LGPD) para dados de tendência agregados; não requer consentimento individual pois não há dado pessoal.
- **DPA (Data Processing Agreement):** contrato obrigatório com cada cliente B2B.

#### Modelo de precificação B2B (referência)

| Tier | Acesso | Preço |
|---|---|---|
| Basic | Top buscas + tendências (leitura semanal) | R$ 499/mês |
| Standard | Todos os insights + exportações mensais | R$ 1.499/mês |
| Enterprise | Acesso completo + exportações diárias + suporte dedicado | Sob consulta |

---

### 16.4 Tradeoffs e riscos de monetização

| Risco | Mitigação |
|---|---|
| Afiliados: baixa conversão inicial sem histórico | Focar em lojas com maiores comissões (Shein, Temu, Shopee) nas primeiras campanhas |
| Premium: churn alto se valor percebido for baixo | Oferecer trial de 30 dias; focar previsão de preços como killer feature |
| B2B: ciclo de venda longo para varejistas | Criar versão demo pública de tendências de categoria para atrair interesse |
| Conflito de interesses afiliados × recomendação honesta | Ranking de produtos nunca influenciado por comissão; badge de "link de afiliado" sempre visível |
| LGPD B2B: risco de reidentificação | Revisão por DPO antes de lançar; granularidade mínima de 100 eventos como linha de defesa primária |

---

### 16.5 Endpoints de monetização

```
-- Afiliados
GET    /api/v1/go/:offer_id
  → redirect rastreado para a loja com tag de afiliado

POST   /api/v1/webhooks/affiliates/:store_id
  → receber postback de conversão da loja

GET    /api/v1/admin/affiliates/summary
  → relatório interno de cliques e conversões por loja

-- Premium
GET    /api/v1/subscriptions/me
  → status atual da assinatura do usuário logado

POST   /api/v1/subscriptions/checkout
  body: { plan: 'monthly' | 'annual', provider: 'stripe' | 'mercadopago' }
  → cria sessão de checkout e retorna URL

POST   /api/v1/webhooks/payments/:provider
  → receber eventos de pagamento (confirmação, cancelamento, renovação)

-- B2B
GET    /api/v1/b2b/insights
  headers: X-API-Key
  query: { insight_type, category_id?, store_id?, period, granularity }
  → retorna insights agregados conforme contrato

GET    /api/v1/b2b/insights/export
  → gera exportação CSV/JSON dos dados do período
```

---

### 16.6 Métricas de sucesso por pilar

#### Afiliados
- Revenue por clique (EPC — Earnings Per Click).
- Taxa de conversão por loja e categoria.
- Receita mensal de afiliados.
- Lojas com maior EPC (priorizar na exibição).

#### Premium
- MRR (Monthly Recurring Revenue) e ARR.
- Churn mensal e anual.
- Taxa de conversão Free → Premium.
- NPS de usuários Premium vs Free.
- Features mais usadas por Premium (informa roadmap).

#### B2B
- Número de clientes ativos.
- Receita B2B mensal.
- Retenção de clientes B2B após 6 meses.
- Qualidade percebida dos insights (NPS B2B).

---

## Observações finais

- Recomenda-se iniciar com **3 lojas de maior viabilidade técnica/comercial** e expandir progressivamente.
- Recomenda-se tratar **integração oficial** como caminho preferencial e **scraping** como contingência controlada.
- Recomenda-se priorizar desde o início o modelo de dados de ofertas/snapshots, pois ele sustenta comparação, histórico, alertas e IA.