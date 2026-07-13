const API_BASE = '/api';

async function fetchJSON<T>(url: string): Promise<T> {
  const response = await fetch(`${API_BASE}${url}`);
  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: 'Erro desconhecido' }));
    throw new Error(err.error || `HTTP ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export const api = {
  search: (q: string, options?: { offset?: number; sort?: string; freeShipping?: boolean }) => {
    const params = new URLSearchParams({ q });
    if (options?.offset) params.set('offset', String(options.offset));
    if (options?.sort) params.set('sort', options.sort);
    if (options?.freeShipping) params.set('freeShipping', 'true');
    return fetchJSON<import('../types').SearchResult>(`/search?${params}`);
  },

  trending: () =>
    fetchJSON<{ products: import('../types').Product[] }>('/search/trending'),

  product: (id: string) =>
    fetchJSON<{ product: import('../types').Product; similar: import('../types').Product[] }>(`/products/${id}`),

  aiAnalyze: (id: string) =>
    fetchJSON<import('../types').AIAnalysis>(`/ai/analyze/${id}`),

  aiDeals: (q: string) =>
    fetchJSON<{ query: string; deals: import('../types').SmartDeal[] }>(`/ai/deals?q=${encodeURIComponent(q)}`),

  aiScores: (ids: string[]) =>
    fetchJSON<import('../types').AIScores>(`/ai/scores?ids=${ids.join(',')}`),
};
