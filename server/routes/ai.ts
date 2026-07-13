import { Router, type Request, type Response } from 'express';
import { getProduct, getSimilarProducts, searchProducts } from '../services/mercadolivre.js';
import { analyzeProduct, findSmartDeals } from '../services/ai-engine.js';

const router = Router();

// AI analysis for a single product
router.get('/analyze/:id', async (req: Request, res: Response) => {
  try {
    const product = await getProduct(req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Produto nao encontrado' });
      return;
    }

    const titleWords = product.title.split(' ').slice(0, 3).join(' ');
    const similar = await getSimilarProducts(titleWords, product.id);

    const analysis = analyzeProduct(product, similar);
    res.json(analysis);
  } catch (error) {
    console.error('AI analysis error:', error);
    res.status(500).json({ error: 'Erro na analise de IA' });
  }
});

// Smart deals for a search query
router.get('/deals', async (req: Request, res: Response) => {
  try {
    const { q } = req.query;
    if (!q || typeof q !== 'string') {
      res.status(400).json({ error: 'Query parameter "q" is required' });
      return;
    }

    const result = await searchProducts(q, { limit: 30 });
    const deals = findSmartDeals(result.products);

    res.json({ query: q, deals });
  } catch (error) {
    console.error('Smart deals error:', error);
    res.status(500).json({ error: 'Erro ao buscar ofertas inteligentes' });
  }
});

// Quick score for multiple products (used in search results)
router.get('/scores', async (req: Request, res: Response) => {
  try {
    const { ids } = req.query;
    if (!ids || typeof ids !== 'string') {
      res.status(400).json({ error: 'Query parameter "ids" is required' });
      return;
    }

    const productIds = ids.split(',').slice(0, 20);
    const products = await Promise.all(
      productIds.map(id => getProduct(id))
    );

    const validProducts = products.filter((p): p is NonNullable<typeof p> => p !== null);

    if (validProducts.length === 0) {
      res.json({ scores: {} });
      return;
    }

    const avgPrice = validProducts.reduce((sum, p) => sum + p.price, 0) / validProducts.length;

    const scores: Record<string, { score: number; badge: string }> = {};
    for (const product of validProducts) {
      const pricePosition = avgPrice > 0 ? (avgPrice - product.price) / avgPrice : 0;
      const score = Math.max(0, Math.min(100, Math.round(
        50 + pricePosition * 30 +
        (product.seller.reputation / 100) * 15 +
        (product.shipping.freeShipping ? 5 : 0)
      )));

      let badge: string;
      if (score >= 80) badge = 'Melhor Preco';
      else if (score >= 65) badge = 'Bom Negocio';
      else if (score >= 50) badge = 'Preco Justo';
      else badge = '';

      scores[product.id] = { score, badge };
    }

    res.json({ scores });
  } catch (error) {
    console.error('Scores error:', error);
    res.status(500).json({ error: 'Erro ao calcular scores' });
  }
});

export default router;
