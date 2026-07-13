import { Router, type Request, type Response } from 'express';
import { getProduct, getSimilarProducts } from '../services/mercadolivre.js';

const router = Router();

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const product = await getProduct(req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Produto nao encontrado' });
      return;
    }

    // Get similar products based on title keywords
    const titleWords = product.title.split(' ').slice(0, 3).join(' ');
    const similar = await getSimilarProducts(titleWords, product.id);

    res.json({ product, similar });
  } catch (error) {
    console.error('Product error:', error);
    res.status(500).json({ error: 'Erro ao buscar produto' });
  }
});

export default router;
