import { useState, useCallback } from 'react';
import { api } from '../api/client';
import type { SearchResult, AIScores } from '../types';

export function useSearch() {
  const [results, setResults] = useState<SearchResult | null>(null);
  const [scores, setScores] = useState<AIScores['scores']>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(async (
    query: string,
    options?: { offset?: number; sort?: string; freeShipping?: boolean }
  ) => {
    if (!query.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const data = await api.search(query, options);
      setResults(data);

      // Fetch AI scores in background
      if (data.products.length > 0) {
        const ids = data.products.map(p => p.id);
        api.aiScores(ids)
          .then(s => setScores(s.scores))
          .catch(() => {}); // Silently fail for scores
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao buscar');
      setResults(null);
    } finally {
      setLoading(false);
    }
  }, []);

  return { results, scores, loading, error, search };
}
