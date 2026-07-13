import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, Heart, ExternalLink, Truck, Star, ShieldCheck,
  TrendingUp, TrendingDown, Minus, Brain, CheckCircle, Clock,
  XCircle, ThumbsUp,
} from 'lucide-react';
import { api } from '../api/client';
import { useAIAnalysis } from '../hooks/useAIAnalysis';
import { useFavorites } from '../hooks/useFavorites';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { PriceChart } from '../components/PriceChart';
import { DealScore } from '../components/DealScore';
import { ProductCard } from '../components/ProductCard';
import { formatBRL } from '../utils/format';
import type { Product } from '../types';

const recIcons: Record<string, typeof CheckCircle> = {
  buy_now: CheckCircle,
  good_deal: ThumbsUp,
  wait: Clock,
  avoid: XCircle,
};

const recColors: Record<string, string> = {
  buy_now: 'bg-emerald-500 text-white',
  good_deal: 'bg-brand-500 text-white',
  wait: 'bg-yellow-500 text-white',
  avoid: 'bg-red-500 text-white',
};

const recLabels: Record<string, string> = {
  buy_now: 'Compre Agora',
  good_deal: 'Bom Negocio',
  wait: 'Aguarde',
  avoid: 'Evite',
};

export function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [similar, setSimilar] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { analysis, loading: aiLoading } = useAIAnalysis(id);
  const { isFavorite, toggleFavorite } = useFavorites();

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api.product(id)
      .then(data => {
        setProduct(data.product);
        setSimilar(data.similar);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSpinner text="Carregando produto..." />;
  if (error || !product) {
    return (
      <div className="text-center py-16 space-y-3">
        <p className="text-lg font-medium text-red-600">{error || 'Produto nao encontrado'}</p>
        <Link to="/" className="text-brand-600 text-sm hover:underline">Voltar ao inicio</Link>
      </div>
    );
  }

  const TrendIcon = analysis?.prediction.trend === 'rising' ? TrendingUp
    : analysis?.prediction.trend === 'falling' ? TrendingDown : Minus;

  const RecIcon = analysis ? recIcons[analysis.recommendation] || ThumbsUp : ThumbsUp;

  return (
    <div className="space-y-6 -mx-4">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4">
        <Link to={-1 as unknown as string} className="p-2 -ml-2 rounded-xl hover:bg-gray-100 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <button
          onClick={() => toggleFavorite(product)}
          className="p-2 -mr-2 rounded-xl hover:bg-gray-100 transition-colors"
        >
          <Heart className={`w-5 h-5 ${isFavorite(product.id) ? 'fill-red-500 text-red-500' : 'text-gray-400'}`} />
        </button>
      </div>

      {/* Product Image */}
      <div className="bg-white p-8 flex items-center justify-center">
        <img
          src={product.thumbnail.replace('-I.jpg', '-O.jpg')}
          alt={product.title}
          className="max-h-64 max-w-full object-contain"
        />
      </div>

      <div className="px-4 space-y-6">
        {/* Product Info */}
        <div className="space-y-2">
          <span className="badge bg-gray-100 text-gray-600">{product.condition}</span>
          <h2 className="text-xl font-bold text-gray-900 leading-tight">{product.title}</h2>

          <div className="flex items-baseline gap-3">
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-sm text-gray-400 line-through">{formatBRL(product.originalPrice)}</span>
            )}
            <span className="text-3xl font-bold text-gray-900">{formatBRL(product.price)}</span>
          </div>

          {product.installments && (
            <p className="text-sm text-gray-600">
              em {product.installments.quantity}x de{' '}
              <strong>{formatBRL(product.installments.amount)}</strong>
              {product.installments.noInterest && (
                <span className="text-brand-600"> sem juros</span>
              )}
            </p>
          )}

          <div className="flex items-center gap-4 pt-2">
            {product.shipping.freeShipping && (
              <span className="flex items-center gap-1.5 text-sm text-brand-600 font-medium">
                <Truck className="w-4 h-4" /> Frete gratis
              </span>
            )}
            <span className="flex items-center gap-1.5 text-sm text-gray-500">
              <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
              Vendedor: {product.seller.name}
            </span>
          </div>
        </div>

        {/* AI Analysis Panel */}
        <div className="card p-5 space-y-5">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-brand-500" />
            <h3 className="text-base font-bold text-gray-900">Analise da IA</h3>
          </div>

          {aiLoading ? (
            <LoadingSpinner text="Analisando com IA..." />
          ) : analysis ? (
            <div className="space-y-5">
              {/* Score & Recommendation */}
              <div className="flex items-center gap-4">
                <DealScore score={analysis.dealScore} size="lg" />
                <div className="flex-1 space-y-1.5">
                  <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold ${recColors[analysis.recommendation]}`}>
                    <RecIcon className="w-4 h-4" />
                    {recLabels[analysis.recommendation]}
                  </div>
                  <p className="text-sm text-gray-600">{analysis.recommendationText}</p>
                </div>
              </div>

              {/* Reasons */}
              <div className="space-y-2">
                {analysis.reasons.map((reason, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-brand-500 mt-0.5 flex-shrink-0" />
                    <span className="text-sm text-gray-600">{reason}</span>
                  </div>
                ))}
              </div>

              {/* Price History Chart */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <TrendIcon className={`w-4 h-4 ${
                    analysis.prediction.trend === 'falling' ? 'text-emerald-500' :
                    analysis.prediction.trend === 'rising' ? 'text-red-500' : 'text-gray-400'
                  }`} />
                  <h4 className="text-sm font-semibold text-gray-800">Historico e Previsao de Preco</h4>
                  <span className="text-xs text-gray-400 ml-auto">
                    Confianca: {analysis.prediction.confidence}%
                  </span>
                </div>
                <p className="text-xs text-gray-500">{analysis.prediction.trendText}</p>
                <PriceChart
                  history={analysis.priceHistory}
                  currentPrice={product.price}
                  predictedPrice7d={analysis.prediction.predictedPrice7d}
                  predictedPrice30d={analysis.prediction.predictedPrice30d}
                />
              </div>

              {/* Cost-Benefit Breakdown */}
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-gray-800">Custo-Beneficio</h4>
                {analysis.costBenefit.breakdown.map(item => (
                  <div key={item.label} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">{item.label}</span>
                      <span className="font-medium">{item.score}/100</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          item.score >= 70 ? 'bg-brand-400' :
                          item.score >= 40 ? 'bg-yellow-400' : 'bg-red-400'
                        }`}
                        style={{ width: `${item.score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-500">Nao foi possivel analisar este produto</p>
          )}
        </div>

        {/* Buy Button */}
        <a
          href={product.permalink}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary w-full flex items-center justify-center gap-2 text-center"
        >
          Ver no Mercado Livre <ExternalLink className="w-4 h-4" />
        </a>

        {/* Attributes */}
        {Object.keys(product.attributes).length > 0 && (
          <div className="card p-4 space-y-3">
            <h4 className="text-sm font-semibold text-gray-800">Caracteristicas</h4>
            <div className="grid grid-cols-1 gap-2">
              {Object.entries(product.attributes).slice(0, 8).map(([key, value]) => (
                <div key={key} className="flex justify-between text-sm py-1 border-b border-gray-50 last:border-0">
                  <span className="text-gray-500">{key}</span>
                  <span className="font-medium text-gray-800 text-right">{value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Similar Products */}
        {similar.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-base font-bold text-gray-900">Produtos similares</h4>
            <div className="grid grid-cols-2 gap-3">
              {similar.map(p => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
