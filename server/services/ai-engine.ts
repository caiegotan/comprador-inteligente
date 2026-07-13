import type { Product, AIAnalysis, PricePoint, PricePrediction, CostBenefitAnalysis, SmartDeal } from '../types.js';

function generatePriceHistory(currentPrice: number, days: number = 90): PricePoint[] {
  const points: PricePoint[] = [];
  const now = Date.now();
  const baseVariation = currentPrice * 0.15;

  let price = currentPrice * (1 + (Math.random() * 0.2 - 0.05));

  for (let i = days; i >= 0; i--) {
    const date = new Date(now - i * 24 * 60 * 60 * 1000);
    const dayOfWeek = date.getDay();
    const dayOfMonth = date.getDate();

    // Simulate realistic price patterns
    let variation = (Math.random() - 0.5) * baseVariation * 0.1;

    // Weekend promotions
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      variation -= baseVariation * 0.03;
    }

    // Beginning of month (payday effect)
    if (dayOfMonth <= 5) {
      variation += baseVariation * 0.02;
    }

    // Gradual trend towards current price
    const trendForce = (currentPrice - price) * 0.05;
    price = Math.max(currentPrice * 0.7, price + variation + trendForce);

    if (i % 3 === 0 || i <= 7) {
      points.push({
        date: date.toISOString().split('T')[0],
        price: Math.round(price * 100) / 100,
      });
    }
  }

  // Ensure last point is the current price
  points[points.length - 1] = {
    date: new Date().toISOString().split('T')[0],
    price: currentPrice,
  };

  return points;
}

function predictPrice(history: PricePoint[], currentPrice: number): PricePrediction {
  const recentPrices = history.slice(-10).map(p => p.price);
  const avgRecent = recentPrices.reduce((a, b) => a + b, 0) / recentPrices.length;
  const olderPrices = history.slice(0, 10).map(p => p.price);
  const avgOlder = olderPrices.reduce((a, b) => a + b, 0) / olderPrices.length;

  const trendPercent = ((avgRecent - avgOlder) / avgOlder) * 100;

  let trend: PricePrediction['trend'];
  let trendText: string;

  if (trendPercent > 3) {
    trend = 'rising';
    trendText = 'O preco esta em tendencia de alta. Considere comprar agora antes que suba mais.';
  } else if (trendPercent < -3) {
    trend = 'falling';
    trendText = 'O preco esta caindo! Pode valer a pena esperar um pouco mais para um preco ainda melhor.';
  } else {
    trend = 'stable';
    trendText = 'O preco esta estavel. E um bom momento para comprar se precisar do produto.';
  }

  const variance = recentPrices.reduce((sum, p) => sum + Math.pow(p - avgRecent, 2), 0) / recentPrices.length;
  const stability = 1 - Math.min(Math.sqrt(variance) / avgRecent, 0.3) / 0.3;

  const trendFactor7d = trendPercent * 0.3;
  const trendFactor30d = trendPercent * 0.8;

  return {
    trend,
    trendText,
    predictedPrice7d: Math.round(currentPrice * (1 + trendFactor7d / 100) * 100) / 100,
    predictedPrice30d: Math.round(currentPrice * (1 + trendFactor30d / 100) * 100) / 100,
    confidence: Math.round(stability * 85 + 10),
  };
}

function analyzeCostBenefit(product: Product, avgPrice: number): CostBenefitAnalysis {
  // Price score: how much cheaper than average
  const priceRatio = product.price / avgPrice;
  const priceScore = Math.max(0, Math.min(100, Math.round((2 - priceRatio) * 50)));

  // Reputation score
  const reputationScore = product.seller.reputation;

  // Shipping score
  const shippingScore = product.shipping.freeShipping ? 100 : 40;

  // Popularity score (based on sold quantity)
  const popularityScore = Math.min(100, Math.round(Math.log2(product.soldQuantity + 1) * 10));

  const breakdown = [
    { label: 'Preco', score: priceScore, weight: 0.4 },
    { label: 'Reputacao do Vendedor', score: reputationScore, weight: 0.25 },
    { label: 'Frete', score: shippingScore, weight: 0.2 },
    { label: 'Popularidade', score: popularityScore, weight: 0.15 },
  ];

  const totalScore = Math.round(
    breakdown.reduce((sum, item) => sum + item.score * item.weight, 0)
  );

  return {
    score: totalScore,
    priceScore,
    reputationScore,
    shippingScore,
    popularityScore,
    breakdown,
  };
}

export function analyzeProduct(product: Product, similarProducts: Product[]): AIAnalysis {
  const prices = [product.price, ...similarProducts.map(p => p.price)];
  const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);

  const priceHistory = generatePriceHistory(product.price);
  const prediction = predictPrice(priceHistory, product.price);
  const costBenefit = analyzeCostBenefit(product, avgPrice);

  // Deal score (0-100)
  const pricePosition = maxPrice === minPrice ? 0.5 : (maxPrice - product.price) / (maxPrice - minPrice);
  const dealScore = Math.round(
    costBenefit.score * 0.5 +
    pricePosition * 30 +
    (product.shipping.freeShipping ? 10 : 0) +
    (prediction.trend === 'rising' ? 10 : prediction.trend === 'falling' ? -5 : 5)
  );

  const clampedScore = Math.max(0, Math.min(100, dealScore));

  let recommendation: AIAnalysis['recommendation'];
  let recommendationText: string;
  const reasons: string[] = [];

  if (clampedScore >= 80) {
    recommendation = 'buy_now';
    recommendationText = 'Excelente negocio! Recomendamos comprar agora.';
    reasons.push('Preco muito competitivo em relacao ao mercado');
  } else if (clampedScore >= 60) {
    recommendation = 'good_deal';
    recommendationText = 'Bom negocio. Vale a pena considerar a compra.';
    reasons.push('Preco dentro da media com bom custo-beneficio');
  } else if (clampedScore >= 40) {
    recommendation = 'wait';
    recommendationText = 'Considere esperar. O preco pode melhorar.';
    reasons.push('Ha opcoes mais baratas disponiveis');
  } else {
    recommendation = 'avoid';
    recommendationText = 'Nao recomendado. Existem opcoes muito melhores.';
    reasons.push('Preco acima da media do mercado');
  }

  if (product.shipping.freeShipping) reasons.push('Frete gratis incluso');
  if (product.seller.reputation >= 80) reasons.push('Vendedor com otima reputacao');
  if (prediction.trend === 'falling') reasons.push('Tendencia de queda no preco');
  if (prediction.trend === 'rising') reasons.push('Preco em tendencia de alta');
  if (product.originalPrice && product.price < product.originalPrice) {
    const discount = Math.round((1 - product.price / product.originalPrice) * 100);
    reasons.push(`${discount}% de desconto sobre o preco original`);
  }

  return {
    dealScore: clampedScore,
    recommendation,
    recommendationText,
    reasons,
    priceHistory,
    prediction,
    costBenefit,
  };
}

export function findSmartDeals(products: Product[]): SmartDeal[] {
  if (products.length === 0) return [];

  const avgPrice = products.reduce((sum, p) => sum + p.price, 0) / products.length;

  return products
    .map(product => {
      const savings = Math.max(0, avgPrice - product.price);
      const savingsPercent = Math.round((savings / avgPrice) * 100);

      const costBenefit = analyzeCostBenefit(product, avgPrice);

      let reason: string;
      if (savingsPercent > 20) reason = `${savingsPercent}% abaixo da media! Preco excelente.`;
      else if (product.shipping.freeShipping && savingsPercent > 5) reason = 'Bom preco com frete gratis!';
      else if (product.seller.reputation >= 85) reason = 'Vendedor top com preco competitivo.';
      else if (product.originalPrice && product.price < product.originalPrice) reason = 'Produto em promocao!';
      else reason = 'Bom custo-beneficio geral.';

      return {
        product,
        dealScore: costBenefit.score,
        reason,
        savings: Math.round(savings * 100) / 100,
        savingsPercent,
      };
    })
    .sort((a, b) => b.dealScore - a.dealScore)
    .slice(0, 10);
}
