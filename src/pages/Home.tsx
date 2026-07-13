import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, TrendingUp, ShieldCheck, ArrowRight } from 'lucide-react';
import { SearchBar } from '../components/SearchBar';
import { ProductCard } from '../components/ProductCard';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useFavorites } from '../hooks/useFavorites';
import { api } from '../api/client';
import type { Product } from '../types';

const features = [
  {
    icon: Sparkles,
    title: 'Comparacao IA',
    desc: 'Analise inteligente de precos em tempo real',
    color: 'bg-brand-100 text-brand-700',
  },
  {
    icon: TrendingUp,
    title: 'Previsao de Preco',
    desc: 'Saiba o melhor momento para comprar',
    color: 'bg-accent-100 text-accent-700',
  },
  {
    icon: ShieldCheck,
    title: 'Custo-Beneficio',
    desc: 'Ranking inteligente dos melhores negocios',
    color: 'bg-purple-100 text-purple-700',
  },
];

export function Home() {
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [trending, setTrending] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.trending()
      .then(data => setTrending(data.products))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (query: string) => {
    navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="text-center space-y-4 pt-4">
        <div className="inline-flex items-center gap-2 bg-brand-50 text-brand-700 px-4 py-1.5 rounded-full text-sm font-medium">
          <Sparkles className="w-4 h-4" />
          Powered by IA
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 leading-tight">
          Encontre o <span className="text-brand-500">melhor preco</span>
          <br />com inteligencia artificial
        </h2>
        <p className="text-sm text-gray-500 max-w-md mx-auto">
          Busque qualquer produto e nossa IA analisa precos, compara vendedores e recomenda o melhor negocio para voce.
        </p>
      </section>

      {/* Search */}
      <section className="max-w-lg mx-auto">
        <SearchBar onSearch={handleSearch} />
      </section>

      {/* Features */}
      <section className="grid grid-cols-3 gap-3">
        {features.map(({ icon: Icon, title, desc, color }) => (
          <div key={title} className="text-center space-y-2 p-3">
            <div className={`inline-flex p-3 rounded-2xl ${color}`}>
              <Icon className="w-5 h-5" />
            </div>
            <h3 className="text-xs sm:text-sm font-semibold text-gray-800">{title}</h3>
            <p className="text-[10px] sm:text-xs text-gray-500 leading-tight">{desc}</p>
          </div>
        ))}
      </section>

      {/* Trending */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">
            Em alta agora
          </h3>
          <button
            onClick={() => navigate('/deals')}
            className="flex items-center gap-1 text-sm text-brand-600 font-medium hover:text-brand-700"
          >
            Ver ofertas IA <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <LoadingSpinner text="Buscando tendencias..." />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {trending.slice(0, 8).map(product => (
              <ProductCard
                key={product.id}
                product={product}
                isFavorite={isFavorite(product.id)}
                onToggleFavorite={toggleFavorite}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
