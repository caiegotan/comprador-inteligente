import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { SlidersHorizontal, Truck, ArrowUpDown } from 'lucide-react';
import { SearchBar } from '../components/SearchBar';
import { ProductCard } from '../components/ProductCard';
import { LoadingSpinner, ProductSkeleton } from '../components/LoadingSpinner';
import { useFavorites } from '../hooks/useFavorites';
import { useSearch } from '../hooks/useSearch';

export function SearchResults() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get('q') || '';
  const { results, scores, loading, error, search } = useSearch();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [sort, setSort] = useState('relevance');
  const [freeShipping, setFreeShipping] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    if (query) {
      search(query, { sort, freeShipping });
    }
  }, [query, sort, freeShipping, search]);

  const handleSearch = (newQuery: string) => {
    navigate(`/search?q=${encodeURIComponent(newQuery)}`);
  };

  return (
    <div className="space-y-4">
      <SearchBar onSearch={handleSearch} initialQuery={query} compact />

      {/* Filters Bar */}
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`btn-secondary flex items-center gap-1.5 whitespace-nowrap text-sm ${
            showFilters ? 'ring-2 ring-brand-400' : ''
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          Filtros
        </button>

        <button
          onClick={() => setFreeShipping(!freeShipping)}
          className={`btn-secondary flex items-center gap-1.5 whitespace-nowrap text-sm ${
            freeShipping ? 'bg-brand-50 border-brand-300 text-brand-700' : ''
          }`}
        >
          <Truck className="w-4 h-4" />
          Frete gratis
        </button>

        <div className="flex items-center gap-1.5 ml-auto">
          <ArrowUpDown className="w-4 h-4 text-gray-400" />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="text-sm bg-transparent text-gray-600 font-medium focus:outline-none cursor-pointer"
          >
            <option value="relevance">Relevancia</option>
            <option value="price_asc">Menor preco</option>
            <option value="price_desc">Maior preco</option>
          </select>
        </div>
      </div>

      {/* Results Count */}
      {results && !loading && (
        <p className="text-sm text-gray-500">
          <strong className="text-gray-900">{results.total.toLocaleString('pt-BR')}</strong> resultados para{' '}
          <strong className="text-gray-900">"{results.query}"</strong>
        </p>
      )}

      {/* Filter Panel */}
      {showFilters && results?.filters && (
        <div className="bg-white rounded-xl border border-gray-100 p-4 space-y-3">
          <h4 className="text-sm font-semibold text-gray-700">Filtros disponiveis</h4>
          <div className="flex flex-wrap gap-2">
            {results.filters.slice(0, 5).map(filter => (
              <div key={filter.id}>
                <p className="text-xs text-gray-500 mb-1">{filter.name}</p>
                <div className="flex flex-wrap gap-1">
                  {filter.values.slice(0, 5).map(v => (
                    <button
                      key={v.id}
                      className="text-xs px-2 py-1 rounded-lg bg-gray-100 hover:bg-brand-50 hover:text-brand-700 transition-colors"
                    >
                      {v.name} ({v.results})
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-50 text-red-700 rounded-xl p-4 text-sm">
          {error}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <ProductSkeleton key={i} />
          ))}
        </div>
      )}

      {/* Results Grid */}
      {results && !loading && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {results.products.map(product => (
            <ProductCard
              key={product.id}
              product={product}
              score={scores[product.id]}
              isFavorite={isFavorite(product.id)}
              onToggleFavorite={toggleFavorite}
            />
          ))}
        </div>
      )}

      {/* Empty State */}
      {results && results.products.length === 0 && !loading && (
        <div className="text-center py-16 space-y-3">
          <p className="text-lg font-medium text-gray-600">Nenhum produto encontrado</p>
          <p className="text-sm text-gray-400">Tente buscar com outros termos</p>
        </div>
      )}

      {/* No query */}
      {!query && !loading && (
        <div className="text-center py-16 space-y-3">
          <p className="text-lg font-medium text-gray-600">O que voce procura?</p>
          <p className="text-sm text-gray-400">Digite um produto na barra de busca acima</p>
        </div>
      )}
    </div>
  );
}
