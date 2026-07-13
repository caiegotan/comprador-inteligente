import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Truck, Package } from 'lucide-react';
import type { Product } from '../types';
import { formatBRL, truncate } from '../utils/format';
import { AIBadge } from './AIBadge';

interface ProductCardProps {
  product: Product;
  score?: { score: number; badge: string };
  isFavorite?: boolean;
  onToggleFavorite?: (product: Product) => void;
}

export function ProductCard({ product, score, isFavorite, onToggleFavorite }: ProductCardProps) {
  const [imgError, setImgError] = useState(false);
  const discount = product.originalPrice
    ? Math.round((1 - product.price / product.originalPrice) * 100)
    : 0;

  return (
    <Link to={`/product/${product.id}`} className="card group">
      <div className="relative">
        <div className="aspect-square bg-gradient-to-br from-gray-50 to-gray-100 p-4 flex items-center justify-center overflow-hidden">
          {imgError ? (
            <div className="flex flex-col items-center gap-2 text-gray-300">
              <Package className="w-12 h-12" />
              <span className="text-[10px] text-center line-clamp-2">{product.title.split(' ').slice(0, 3).join(' ')}</span>
            </div>
          ) : (
            <img
              src={product.thumbnail}
              alt={product.title}
              className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
              onError={() => setImgError(true)}
            />
          )}
        </div>

        {discount > 0 && (
          <span className="absolute top-2 left-2 badge bg-red-500 text-white">
            -{discount}%
          </span>
        )}

        {score?.badge && (
          <div className="absolute top-2 right-2">
            <AIBadge score={score.score} badge={score.badge} />
          </div>
        )}

        {onToggleFavorite && (
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleFavorite(product);
            }}
            className="absolute bottom-2 right-2 p-2 rounded-full bg-white/90 hover:bg-white shadow-sm transition-all"
          >
            <Heart
              className={`w-4 h-4 ${isFavorite ? 'fill-red-500 text-red-500' : 'text-gray-400'}`}
            />
          </button>
        )}
      </div>

      <div className="p-3 space-y-2">
        <h3 className="text-sm leading-tight font-medium text-gray-800 line-clamp-2 min-h-[2.5rem]">
          {truncate(product.title, 70)}
        </h3>

        <div className="space-y-1">
          {product.originalPrice && product.originalPrice > product.price && (
            <p className="text-xs text-gray-400 line-through">
              {formatBRL(product.originalPrice)}
            </p>
          )}
          <p className="text-lg font-bold text-gray-900">
            {formatBRL(product.price)}
          </p>
          {product.installments && (
            <p className="text-xs text-gray-500">
              {product.installments.quantity}x {formatBRL(product.installments.amount)}
              {product.installments.noInterest && (
                <span className="text-brand-600 font-medium"> sem juros</span>
              )}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 pt-1">
          {product.shipping.freeShipping && (
            <span className="flex items-center gap-1 text-xs text-brand-600 font-medium">
              <Truck className="w-3 h-3" />
              Frete gratis
            </span>
          )}
          {score && (
            <span className="text-xs text-gray-400 ml-auto">
              Score {score.score}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
