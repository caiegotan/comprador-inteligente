import { Router, type Request, type Response } from 'express';
import { searchProducts, getTrendingProducts } from '../services/mercadolivre.js';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  try {
    const { q, offset, limit, sort, freeShipping } = req.query;

    if (!q || typeof q !== 'string') {
      res.status(400).json({ error: 'Query parameter "q" is required' });
      return;
    }

    const result = await searchProducts(q, {
      offset: Number(offset) || 0,
      limit: Math.min(Number(limit) || 20, 50),
      sort: String(sort || 'relevance'),
      freeShipping: freeShipping === 'true',
    });

    res.json(result);
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Erro ao buscar produtos' });
  }
});

router.get('/trending', async (_req: Request, res: Response) => {
  try {
    const products = await getTrendingProducts();
    res.json({ products });
  } catch (error) {
    console.error('Trending error:', error);
    res.status(500).json({ error: 'Erro ao buscar tendencias' });
  }
});

export default router;
