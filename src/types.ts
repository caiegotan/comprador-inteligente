export interface Product {
  id: string;
  title: string;
  price: number;
  originalPrice?: number;
  thumbnail: string;
  permalink: string;
  condition: string;
  seller: {
    name: string;
    reputation: number;
  };
  shipping: {
    freeShipping: boolean;
    cost?: number;
  };
  installments?: {
    quantity: number;
    amount: number;
    noInterest: boolean;
  };
  category: string;
  attributes: Record<string, string>;
  availableQuantity: number;
  soldQuantity: number;
}

export interface SearchResult {
  query: string;
  total: number;
  products: Product[];
  filters: FilterOption[];
}

export interface FilterOption {
  id: string;
  name: string;
  values: { id: string; name: string; results: number }[];
}

export interface AIAnalysis {
  dealScore: number;
  recommendation: 'buy_now' | 'wait' | 'good_deal' | 'avoid';
  recommendationText: string;
  reasons: string[];
  priceHistory: PricePoint[];
  prediction: PricePrediction;
  costBenefit: CostBenefitAnalysis;
}

export interface PricePoint {
  date: string;
  price: number;
}

export interface PricePrediction {
  trend: 'rising' | 'falling' | 'stable';
  trendText: string;
  predictedPrice7d: number;
  predictedPrice30d: number;
  confidence: number;
}

export interface CostBenefitAnalysis {
  score: number;
  priceScore: number;
  reputationScore: number;
  shippingScore: number;
  popularityScore: number;
  breakdown: { label: string; score: number; weight: number }[];
}

export interface SmartDeal {
  product: Product;
  dealScore: number;
  reason: string;
  savings: number;
  savingsPercent: number;
}

export interface AIScores {
  scores: Record<string, { score: number; badge: string }>;
}
