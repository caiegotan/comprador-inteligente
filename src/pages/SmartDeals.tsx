import { useState } from 'react';
import { Zap, Brain, Search } from 'lucide-react';
import { api } from '../api/client';
import { ProductCard } from '../components/ProductCard';
import { DealScore } from '../components/DealScore';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { SearchBar } from '../components/SearchBar';
import { useFavorites } from '../hooks/useFavorites';
import { formatBRL } from '../utils/format';
import type { SmartDeal } from '../types';

const popularSearches = [
  'iPhone', 'Samsung Galaxy', 'Notebook', 'Fone Bluetooth',
  'Smart TV', 'Air Fryer', 'Playstation', 'Aspirador Robo',
];

export function SmartDeals() {
  const [deals, setDeals] = useState<SmartDeal[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchedQuery, setSearchedQuery] = useState('');
  const { isFavorite, toggleFavorite } = useFavorites();

  const searchDeals = async (query: string) => {
    setLoading(true);
    setSearchedQuery(query);
    try {
      const data = await api.aiDeals(query);
      setDeals(data.deals);
    } catch {
      setDeals([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Zap className="w-6 h-6 text-yellow-500" />
          <h2 className="text-xl font-bold text-gray-900">Ofertas Inteligentes</h2>
        </div>
        <p className="text-sm text-gray-500">
          Nossa IA analisa centenas de ofertas e seleciona os melhores negocios para voce
        </p>
      </div>

      {/* Search */}
      <SearchBar onSearch={searchDeals} compact />

      {/* Quick Categories */}
      {!searchedQuery && (
        <div className="space-y-3">
          <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">
            Buscar ofertas por categoria
          </p>
          <div className="flex flex-wrap gap-2">
            {popularSearches.map(term => (
              <button
                key={term}
                onClick={() => searchDeals(term)}
                className="btn-secondary text-sm flex items-center gap-1.5"
              >
                <Search className="w-3.5 h-3.5" />
                {term}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && <LoadingSpinner text="IA analisando ofertas..." />}

      {/* Results */}
      {!loading && deals.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-brand-500" />
            <p className="text-sm font-medium text-gray-700">
              <strong>{deals.length}</strong> melhores ofertas para "{searchedQuery}"
            </p>
          </div>

          <div className="space-y-3">
            {deals.map(deal => (
              <div key={deal.product.id} className="card p-4">
                <div className="flex gap-4">
                  {/* Score */}
                  <div className="flex-shrink-0 flex flex-col items-center gap-1">
                    <DealScore score={deal.dealScore} size="md" />
                    <span className="text-[10px] text-gray-400">Score</span>
                  </div>

                  {/* Product Info */}
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex gap-3">
                      <img
                        src={deal.product.thumbnail}
                        alt={deal.product.title}
                        className="w-16 h-16 object-contain rounded-lg bg-gray-50 flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <h4 className="text-sm font-medium text-gray-800 line-clamp-2">
                          {deal.product.title}
                        </h4>
                        <p className="text-lg font-bold text-gray-900 mt-1">
                          {formatBRL(deal.product.price)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="badge bg-brand-100 text-brand-800">
                        <Zap className="w-3 h-3 mr-1" />
                        {deal.reason}
                      </span>
                      {deal.savingsPercent > 0 && (
                        <span className="badge bg-emerald-100 text-emerald-800">
                          Economia de {deal.savingsPercent}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && searchedQuery && deals.length === 0 && (
        <div className="text-center py-12 space-y-3">
          <p className="text-lg font-medium text-gray-600">Nenhuma oferta encontrada</p>
          <p className="text-sm text-gray-400">Tente buscar por outro produto</p>
        </div>
      )}
    </div>
  );
}
