import { useState, useEffect } from 'react';
import { api } from '../api/client';
import type { AIAnalysis } from '../types';

export function useAIAnalysis(productId: string | undefined) {
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!productId) return;

    setLoading(true);
    setError(null);

    api.aiAnalyze(productId)
      .then(data => setAnalysis(data))
      .catch(err => setError(err instanceof Error ? err.message : 'Erro na analise'))
      .finally(() => setLoading(false));
  }, [productId]);

  return { analysis, loading, error };
}
