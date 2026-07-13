import { Heart, Trash2, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useFavorites } from '../hooks/useFavorites';
import { formatBRL } from '../utils/format';

export function Favorites() {
  const { favorites, removeFavorite } = useFavorites();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Heart className="w-6 h-6 text-red-500" />
          <h2 className="text-xl font-bold text-gray-900">Meus Favoritos</h2>
        </div>
        <p className="text-sm text-gray-500">
          {favorites.length === 0
            ? 'Voce ainda nao salvou nenhum produto'
            : `${favorites.length} produto${favorites.length > 1 ? 's' : ''} salvo${favorites.length > 1 ? 's' : ''}`
          }
        </p>
      </div>

      {/* Empty State */}
      {favorites.length === 0 && (
        <div className="text-center py-16 space-y-4">
          <div className="inline-flex p-4 bg-gray-100 rounded-full">
            <Heart className="w-8 h-8 text-gray-300" />
          </div>
          <div className="space-y-2">
            <p className="text-lg font-medium text-gray-600">Nenhum favorito ainda</p>
            <p className="text-sm text-gray-400">
              Toque no coracao nos produtos para salvar aqui
            </p>
          </div>
          <Link to="/" className="btn-primary inline-flex">
            Explorar produtos
          </Link>
        </div>
      )}

      {/* Favorites List */}
      <div className="space-y-3">
        {favorites.map(product => (
          <div key={product.id} className="card p-4">
            <div className="flex gap-4">
              <Link to={`/product/${product.id}`} className="flex-shrink-0">
                <img
                  src={product.thumbnail}
                  alt={product.title}
                  className="w-20 h-20 object-contain rounded-lg bg-gray-50"
                />
              </Link>

              <div className="flex-1 min-w-0 space-y-2">
                <Link to={`/product/${product.id}`}>
                  <h4 className="text-sm font-medium text-gray-800 line-clamp-2 hover:text-brand-600 transition-colors">
                    {product.title}
                  </h4>
                </Link>

                <div className="flex items-baseline gap-2">
                  {product.originalPrice && product.originalPrice > product.price && (
                    <span className="text-xs text-gray-400 line-through">
                      {formatBRL(product.originalPrice)}
                    </span>
                  )}
                  <span className="text-lg font-bold text-gray-900">
                    {formatBRL(product.price)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={product.permalink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-xs text-brand-600 font-medium hover:underline"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Ver na loja
                  </a>

                  <button
                    onClick={() => removeFavorite(product.id)}
                    className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700 ml-auto transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                    Remover
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
