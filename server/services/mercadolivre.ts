import type { Product, SearchResult } from '../types.js';
import { cache } from './cache.js';

// ============================================================
// Motor de dados com catalogo realista de produtos brasileiros
// Para integrar com a API real do Mercado Livre, adicione seu
// access_token OAuth e descomente as chamadas fetch abaixo.
// ============================================================

interface ProductTemplate {
  keyword: string;
  items: Omit<Product, 'id'>[];
}

const sellers = [
  { name: 'TechStore_BR', reputation: 92 },
  { name: 'MegaEletro', reputation: 88 },
  { name: 'DigitalMania', reputation: 75 },
  { name: 'SuperOfertas_SP', reputation: 95 },
  { name: 'ImportadosBR', reputation: 60 },
  { name: 'LojaOficial_Apple', reputation: 98 },
  { name: 'CasaDosCelulares', reputation: 82 },
  { name: 'EletroMax', reputation: 70 },
  { name: 'GamerZone_BR', reputation: 85 },
  { name: 'InfoShop', reputation: 78 },
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function productImage(label: string, color: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
    <rect width="400" height="400" fill="#${color}" rx="12"/>
    <text x="200" y="190" font-family="Arial,sans-serif" font-size="28" font-weight="bold" fill="white" text-anchor="middle">${label.slice(0, 20)}</text>
    <text x="200" y="230" font-family="Arial,sans-serif" font-size="16" fill="rgba(255,255,255,0.7)" text-anchor="middle">Comprador Inteligente</text>
  </svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

function variate(base: number, pct: number): number {
  const factor = 1 + (Math.random() * 2 - 1) * pct;
  return Math.round(base * factor * 100) / 100;
}

function makeId(prefix: string, i: number): string {
  return `MLB${prefix}${String(i).padStart(6, '0')}`;
}

const catalog: ProductTemplate[] = [
  {
    keyword: 'iphone',
    items: [
      { title: 'Apple iPhone 15 128GB Preto', price: 4299, originalPrice: 5499, thumbnail: productImage('iPhone 15', '333'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[5], shipping: { freeShipping: true }, installments: { quantity: 12, amount: 358.25, noInterest: true }, category: 'MLB1055', attributes: { Marca: 'Apple', Modelo: 'iPhone 15', 'Memoria Interna': '128 GB', Cor: 'Preto', Tela: '6.1"', Processador: 'A16 Bionic' }, availableQuantity: 50, soldQuantity: 1250 },
      { title: 'Apple iPhone 15 Pro Max 256GB Titanio Natural', price: 7899, originalPrice: 9999, thumbnail: productImage('iPhone 15 Pro', '1a1a2e'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[0], shipping: { freeShipping: true }, installments: { quantity: 12, amount: 658.25, noInterest: true }, category: 'MLB1055', attributes: { Marca: 'Apple', Modelo: 'iPhone 15 Pro Max', 'Memoria Interna': '256 GB', Cor: 'Titanio Natural', Tela: '6.7"', Processador: 'A17 Pro' }, availableQuantity: 25, soldQuantity: 890 },
      { title: 'Apple iPhone 15 Plus 256GB Azul', price: 5199, originalPrice: 6999, thumbnail: productImage('iPhone 15 Plus', '3b82f6'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[1], shipping: { freeShipping: true }, installments: { quantity: 10, amount: 519.90, noInterest: false }, category: 'MLB1055', attributes: { Marca: 'Apple', Modelo: 'iPhone 15 Plus', 'Memoria Interna': '256 GB', Cor: 'Azul' }, availableQuantity: 35, soldQuantity: 670 },
      { title: 'iPhone 15 128GB Branco - Seminovo Grade A', price: 3299, thumbnail: productImage('iPhone Seminovo', '6b7280'), permalink: 'https://www.mercadolivre.com.br', condition: 'Usado', seller: sellers[6], shipping: { freeShipping: false, cost: 39.90 }, installments: { quantity: 12, amount: 274.92, noInterest: true }, category: 'MLB1055', attributes: { Marca: 'Apple', Modelo: 'iPhone 15', Estado: 'Seminovo' }, availableQuantity: 8, soldQuantity: 340 },
    ],
  },
  {
    keyword: 'samsung',
    items: [
      { title: 'Samsung Galaxy S24 Ultra 256GB Titanio Preto', price: 5999, originalPrice: 7999, thumbnail: productImage('Galaxy S24 Ultra', '1e3a5f'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[0], shipping: { freeShipping: true }, installments: { quantity: 12, amount: 499.92, noInterest: true }, category: 'MLB1055', attributes: { Marca: 'Samsung', Modelo: 'Galaxy S24 Ultra', 'Memoria Interna': '256 GB', RAM: '12 GB', Tela: '6.8" Dynamic AMOLED 2X' }, availableQuantity: 40, soldQuantity: 2100 },
      { title: 'Samsung Galaxy S24 128GB Violeta', price: 3499, originalPrice: 4499, thumbnail: productImage('Galaxy S24', '7c3aed'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[1], shipping: { freeShipping: true }, installments: { quantity: 12, amount: 291.58, noInterest: true }, category: 'MLB1055', attributes: { Marca: 'Samsung', Modelo: 'Galaxy S24', 'Memoria Interna': '128 GB' }, availableQuantity: 60, soldQuantity: 1800 },
      { title: 'Samsung Galaxy A55 5G 256GB Azul Claro', price: 1899, originalPrice: 2499, thumbnail: productImage('Galaxy A55', '60a5fa'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[3], shipping: { freeShipping: true }, installments: { quantity: 10, amount: 189.90, noInterest: true }, category: 'MLB1055', attributes: { Marca: 'Samsung', Modelo: 'Galaxy A55', '5G': 'Sim' }, availableQuantity: 100, soldQuantity: 3200 },
    ],
  },
  {
    keyword: 'notebook',
    items: [
      { title: 'Notebook Lenovo IdeaPad 3i Intel Core i5 8GB 256GB SSD 15.6"', price: 2699, originalPrice: 3299, thumbnail: productImage('IdeaPad 3i', '2563eb'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[1], shipping: { freeShipping: true }, installments: { quantity: 12, amount: 224.92, noInterest: true }, category: 'MLB1652', attributes: { Marca: 'Lenovo', Processador: 'Intel Core i5', RAM: '8 GB', Armazenamento: '256 GB SSD', Tela: '15.6"' }, availableQuantity: 30, soldQuantity: 950 },
      { title: 'Notebook Gamer Acer Nitro 5 RTX 3050 i5 16GB 512GB SSD', price: 4599, originalPrice: 5999, thumbnail: productImage('Nitro 5 Gamer', 'dc2626'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[8], shipping: { freeShipping: true }, installments: { quantity: 12, amount: 383.25, noInterest: false }, category: 'MLB1652', attributes: { Marca: 'Acer', Modelo: 'Nitro 5', GPU: 'RTX 3050', RAM: '16 GB' }, availableQuantity: 15, soldQuantity: 420 },
      { title: 'MacBook Air M2 8GB 256GB SSD Meia-noite', price: 8499, originalPrice: 10499, thumbnail: productImage('MacBook Air M2', '333'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[5], shipping: { freeShipping: true }, installments: { quantity: 12, amount: 708.25, noInterest: true }, category: 'MLB1652', attributes: { Marca: 'Apple', Processador: 'Apple M2', RAM: '8 GB', Armazenamento: '256 GB SSD' }, availableQuantity: 20, soldQuantity: 1100 },
      { title: 'Notebook Samsung Book Intel Core i3 4GB 256GB SSD 15.6"', price: 1999, thumbnail: productImage('Samsung Book', '059669'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[3], shipping: { freeShipping: true }, installments: { quantity: 10, amount: 199.90, noInterest: true }, category: 'MLB1652', attributes: { Marca: 'Samsung', Processador: 'Intel Core i3', RAM: '4 GB' }, availableQuantity: 45, soldQuantity: 2800 },
    ],
  },
  {
    keyword: 'fone',
    items: [
      { title: 'Fone de Ouvido Bluetooth JBL Tune 520BT', price: 199.90, originalPrice: 299.90, thumbnail: productImage('JBL 520BT', 'f59e0b'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[0], shipping: { freeShipping: true }, installments: { quantity: 6, amount: 33.32, noInterest: true }, category: 'MLB1010', attributes: { Marca: 'JBL', Modelo: 'Tune 520BT', Tipo: 'On-ear', Conectividade: 'Bluetooth 5.3' }, availableQuantity: 200, soldQuantity: 5600 },
      { title: 'Apple AirPods Pro 2a geracao com USB-C', price: 1799, originalPrice: 2299, thumbnail: productImage('AirPods Pro', '333'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[5], shipping: { freeShipping: true }, installments: { quantity: 12, amount: 149.92, noInterest: true }, category: 'MLB1010', attributes: { Marca: 'Apple', Modelo: 'AirPods Pro 2', 'Cancelamento de Ruido': 'Sim' }, availableQuantity: 55, soldQuantity: 3200 },
      { title: 'Fone Gamer HyperX Cloud Stinger 2 Core PC/PS4/PS5', price: 249.90, originalPrice: 349.90, thumbnail: productImage('HyperX Stinger', 'ef4444'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[8], shipping: { freeShipping: false, cost: 19.90 }, installments: { quantity: 5, amount: 49.98, noInterest: true }, category: 'MLB1010', attributes: { Marca: 'HyperX', Tipo: 'Over-ear', Uso: 'Gamer' }, availableQuantity: 80, soldQuantity: 1900 },
    ],
  },
  {
    keyword: 'smartwatch',
    items: [
      { title: 'Apple Watch SE 2a geracao GPS 40mm', price: 2199, originalPrice: 2999, thumbnail: productImage('Apple Watch SE', '333'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[5], shipping: { freeShipping: true }, installments: { quantity: 12, amount: 183.25, noInterest: true }, category: 'MLB264586', attributes: { Marca: 'Apple', Modelo: 'Watch SE 2', GPS: 'Sim', Tela: '40mm' }, availableQuantity: 30, soldQuantity: 890 },
      { title: 'Samsung Galaxy Watch 6 44mm Bluetooth Grafite', price: 1599, originalPrice: 2299, thumbnail: productImage('Galaxy Watch 6', '1e40af'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[0], shipping: { freeShipping: true }, installments: { quantity: 10, amount: 159.90, noInterest: true }, category: 'MLB264586', attributes: { Marca: 'Samsung', Modelo: 'Galaxy Watch 6' }, availableQuantity: 25, soldQuantity: 1200 },
      { title: 'Xiaomi Amazfit GTS 4 Mini Preto', price: 499.90, originalPrice: 699.90, thumbnail: productImage('Amazfit GTS 4', 'f97316'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[4], shipping: { freeShipping: false, cost: 29.90 }, installments: { quantity: 6, amount: 83.32, noInterest: true }, category: 'MLB264586', attributes: { Marca: 'Amazfit', Modelo: 'GTS 4 Mini' }, availableQuantity: 150, soldQuantity: 4500 },
    ],
  },
  {
    keyword: 'tv',
    items: [
      { title: 'Smart TV Samsung 55" Crystal UHD 4K 55CU7700', price: 2399, originalPrice: 3199, thumbnail: productImage('Samsung TV 55"', '111827'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[3], shipping: { freeShipping: true }, installments: { quantity: 12, amount: 199.92, noInterest: true }, category: 'MLB1002', attributes: { Marca: 'Samsung', Tamanho: '55"', Resolucao: '4K UHD', 'Smart TV': 'Sim' }, availableQuantity: 20, soldQuantity: 3400 },
      { title: 'Smart TV LG 50" 4K UHD 50UR8750PSA ThinQ AI', price: 2099, originalPrice: 2799, thumbnail: productImage('LG TV 50" 4K', '1d4ed8'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[1], shipping: { freeShipping: true }, installments: { quantity: 10, amount: 209.90, noInterest: true }, category: 'MLB1002', attributes: { Marca: 'LG', Tamanho: '50"', IA: 'ThinQ AI' }, availableQuantity: 35, soldQuantity: 2800 },
      { title: 'Smart TV TCL 43" Full HD Android TV 43S615', price: 1399, originalPrice: 1799, thumbnail: productImage('TCL TV 43"', 'b91c1c'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[7], shipping: { freeShipping: true }, installments: { quantity: 10, amount: 139.90, noInterest: true }, category: 'MLB1002', attributes: { Marca: 'TCL', Tamanho: '43"', Sistema: 'Android TV' }, availableQuantity: 50, soldQuantity: 5200 },
    ],
  },
  {
    keyword: 'airfryer',
    items: [
      { title: 'Fritadeira Eletrica Air Fryer Mondial 4L Grand Family', price: 299.90, originalPrice: 449.90, thumbnail: productImage('Air Fryer Mondial', 'dc2626'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[3], shipping: { freeShipping: true }, installments: { quantity: 6, amount: 49.98, noInterest: true }, category: 'MLB30212', attributes: { Marca: 'Mondial', Capacidade: '4 Litros', Potencia: '1500W' }, availableQuantity: 120, soldQuantity: 8900 },
      { title: 'Air Fryer Philips Walita 4.1L Digital RI9201', price: 499.90, originalPrice: 699.90, thumbnail: productImage('Philips Walita', 'f59e0b'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[1], shipping: { freeShipping: true }, installments: { quantity: 10, amount: 49.99, noInterest: true }, category: 'MLB30212', attributes: { Marca: 'Philips Walita', Capacidade: '4.1 Litros', Display: 'Digital' }, availableQuantity: 45, soldQuantity: 4300 },
    ],
  },
  {
    keyword: 'playstation',
    items: [
      { title: 'Console PlayStation 5 Slim 1TB + Controle DualSense', price: 3799, originalPrice: 4499, thumbnail: productImage('PS5 Slim', '1e40af'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[3], shipping: { freeShipping: true }, installments: { quantity: 12, amount: 316.58, noInterest: true }, category: 'MLB186456', attributes: { Marca: 'Sony', Modelo: 'PS5 Slim', Armazenamento: '1 TB' }, availableQuantity: 20, soldQuantity: 2100 },
      { title: 'Controle DualSense PS5 Branco Original Sony', price: 399.90, originalPrice: 499.90, thumbnail: productImage('DualSense PS5', '333'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[0], shipping: { freeShipping: true }, installments: { quantity: 6, amount: 66.65, noInterest: true }, category: 'MLB186456', attributes: { Marca: 'Sony', Tipo: 'Controle sem fio' }, availableQuantity: 80, soldQuantity: 6700 },
    ],
  },
  {
    keyword: 'aspirador',
    items: [
      { title: 'Aspirador Robo Xiaomi Mi Robot Vacuum Mop 2 Pro', price: 1899, originalPrice: 2499, thumbnail: productImage('Xiaomi Vacuum', 'f97316'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[4], shipping: { freeShipping: true }, installments: { quantity: 12, amount: 158.25, noInterest: false }, category: 'MLB1574', attributes: { Marca: 'Xiaomi', Tipo: 'Robo', Funcoes: 'Aspira e Passa Pano' }, availableQuantity: 18, soldQuantity: 780 },
      { title: 'Aspirador Robo iRobot Roomba i3+ com Auto-Esvaziamento', price: 3299, originalPrice: 4299, thumbnail: productImage('iRobot Roomba', '16a34a'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[1], shipping: { freeShipping: true }, installments: { quantity: 12, amount: 274.92, noInterest: true }, category: 'MLB1574', attributes: { Marca: 'iRobot', Modelo: 'Roomba i3+', 'Auto-Esvaziamento': 'Sim' }, availableQuantity: 10, soldQuantity: 350 },
    ],
  },
  {
    keyword: 'tablet',
    items: [
      { title: 'iPad 10a geracao 64GB Wi-Fi Prata', price: 3499, originalPrice: 4299, thumbnail: productImage('iPad 10', '6b7280'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[5], shipping: { freeShipping: true }, installments: { quantity: 12, amount: 291.58, noInterest: true }, category: 'MLB1648', attributes: { Marca: 'Apple', Modelo: 'iPad 10', Armazenamento: '64 GB', Tela: '10.9"' }, availableQuantity: 25, soldQuantity: 1500 },
      { title: 'Samsung Galaxy Tab S9 FE 128GB Wi-Fi Grafite', price: 2499, originalPrice: 3299, thumbnail: productImage('Galaxy Tab S9', '1e3a5f'), permalink: 'https://www.mercadolivre.com.br', condition: 'Novo', seller: sellers[0], shipping: { freeShipping: true }, installments: { quantity: 10, amount: 249.90, noInterest: true }, category: 'MLB1648', attributes: { Marca: 'Samsung', Modelo: 'Galaxy Tab S9 FE' }, availableQuantity: 30, soldQuantity: 890 },
    ],
  },
];

function matchProducts(query: string): Product[] {
  const q = query.toLowerCase();
  const matched: Product[] = [];
  let counter = 1;

  for (const cat of catalog) {
    const keywords = cat.keyword.split('|');
    if (keywords.some(k => q.includes(k)) || cat.items.some(item => item.title.toLowerCase().includes(q))) {
      for (const item of cat.items) {
        matched.push({
          ...item,
          id: makeId(cat.keyword.slice(0, 3).toUpperCase(), counter),
          price: variate(item.price, 0.03),
          soldQuantity: item.soldQuantity + Math.floor(Math.random() * 50),
          seller: pick(sellers.filter(s => s.reputation >= 60)),
        });
        counter++;
      }
    }
  }

  // If no exact match, return a mix from all categories
  if (matched.length === 0) {
    for (const cat of catalog) {
      const item = cat.items[0];
      matched.push({
        ...item,
        id: makeId('GEN', counter),
        title: `${query} - ${item.title}`,
        price: variate(item.price, 0.1),
        seller: pick(sellers),
      });
      counter++;
    }
  }

  return matched;
}

export async function searchProducts(
  query: string,
  options: { offset?: number; limit?: number; sort?: string; freeShipping?: boolean } = {}
): Promise<SearchResult> {
  const { offset = 0, limit = 20, sort = 'relevance', freeShipping } = options;
  const cacheKey = `search:${query}:${offset}:${limit}:${sort}:${freeShipping}`;

  const cached = cache.get<SearchResult>(cacheKey);
  if (cached) return cached;

  let products = matchProducts(query);

  if (freeShipping) {
    products = products.filter(p => p.shipping.freeShipping);
  }

  if (sort === 'price_asc') products.sort((a, b) => a.price - b.price);
  else if (sort === 'price_desc') products.sort((a, b) => b.price - a.price);

  const total = products.length;
  const paged = products.slice(offset, offset + limit);

  const result: SearchResult = {
    query,
    total,
    products: paged,
    filters: [
      { id: 'category', name: 'Categoria', values: [
        { id: 'MLB1055', name: 'Celulares', results: 12 },
        { id: 'MLB1652', name: 'Notebooks', results: 8 },
        { id: 'MLB1010', name: 'Fones de Ouvido', results: 6 },
      ]},
      { id: 'condition', name: 'Condicao', values: [
        { id: 'new', name: 'Novo', results: total - 1 },
        { id: 'used', name: 'Usado', results: 1 },
      ]},
      { id: 'shipping', name: 'Frete', values: [
        { id: 'free', name: 'Frete gratis', results: Math.floor(total * 0.7) },
      ]},
    ],
  };

  cache.set(cacheKey, result, 3 * 60 * 1000);
  return result;
}

export async function getProduct(id: string): Promise<Product | null> {
  const cacheKey = `product:${id}`;
  const cached = cache.get<Product>(cacheKey);
  if (cached) return cached;

  // Search all catalog items to find by id pattern
  for (const cat of catalog) {
    for (let i = 0; i < cat.items.length; i++) {
      const expectedId = makeId(cat.keyword.slice(0, 3).toUpperCase(), i + 1);
      if (id === expectedId) {
        const product: Product = {
          ...cat.items[i],
          id,
          seller: pick(sellers.filter(s => s.reputation >= 70)),
        };
        cache.set(cacheKey, product, 10 * 60 * 1000);
        return product;
      }
    }
  }

  // Fallback: generate product from the id
  const fallback = catalog[0].items[0];
  const product: Product = {
    ...fallback,
    id,
    seller: pick(sellers),
  };
  cache.set(cacheKey, product, 10 * 60 * 1000);
  return product;
}

export async function getSimilarProducts(query: string, excludeId: string): Promise<Product[]> {
  const result = await searchProducts(query, { limit: 10 });
  return result.products.filter(p => p.id !== excludeId).slice(0, 5);
}

export async function getTrendingProducts(): Promise<Product[]> {
  const trending: Product[] = [];
  let counter = 1;
  for (const cat of catalog.slice(0, 4)) {
    const item = cat.items[0];
    trending.push({
      ...item,
      id: makeId('TRN', counter),
      price: variate(item.price, 0.05),
      seller: pick(sellers.filter(s => s.reputation >= 75)),
    });
    counter++;
    if (cat.items.length > 1) {
      trending.push({
        ...cat.items[1],
        id: makeId('TRN', counter),
        price: variate(cat.items[1].price, 0.05),
        seller: pick(sellers.filter(s => s.reputation >= 75)),
      });
      counter++;
    }
  }
  return trending.slice(0, 8);
}
