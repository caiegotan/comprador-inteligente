import { useState, type FormEvent } from 'react';
import { Search, Sparkles } from 'lucide-react';

interface SearchBarProps {
  onSearch: (query: string) => void;
  initialQuery?: string;
  compact?: boolean;
}

const suggestions = [
  'iPhone 15', 'Galaxy S24', 'Notebook Gamer', 'Air Fryer',
  'Fone Bluetooth', 'Smart TV 55', 'PlayStation 5', 'Aspirador Robo',
];

export function SearchBar({ onSearch, initialQuery = '', compact = false }: SearchBarProps) {
  const [query, setQuery] = useState(initialQuery);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query.trim());
      setShowSuggestions(false);
    }
  };

  const handleSuggestion = (suggestion: string) => {
    setQuery(suggestion);
    onSearch(suggestion);
    setShowSuggestions(false);
  };

  return (
    <div className="relative w-full">
      <form onSubmit={handleSubmit}>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
            placeholder="Buscar produto... ex: iPhone 15, Notebook Gamer"
            className={compact ? 'input-search !py-3 !text-sm' : 'input-search'}
          />
          {query && (
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-brand-500 hover:bg-brand-600 text-white p-2 rounded-xl transition-colors"
            >
              <Sparkles className="w-5 h-5" />
            </button>
          )}
        </div>
      </form>

      {showSuggestions && !query && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-lg border border-gray-100 z-50 overflow-hidden">
          <p className="px-4 py-2 text-xs font-medium text-gray-400 uppercase tracking-wider">
            Sugestoes populares
          </p>
          {suggestions.map(s => (
            <button
              key={s}
              onMouseDown={() => handleSuggestion(s)}
              className="flex items-center gap-3 w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors text-sm"
            >
              <Search className="w-4 h-4 text-gray-300" />
              <span>{s}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
