export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatDate(dateStr: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
  }).format(new Date(dateStr));
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + '...';
}

export function getScoreColor(score: number): string {
  if (score >= 80) return 'text-emerald-600';
  if (score >= 60) return 'text-brand-600';
  if (score >= 40) return 'text-yellow-600';
  return 'text-red-500';
}

export function getScoreBg(score: number): string {
  if (score >= 80) return 'bg-emerald-100 text-emerald-800';
  if (score >= 60) return 'bg-brand-100 text-brand-800';
  if (score >= 40) return 'bg-yellow-100 text-yellow-800';
  return 'bg-red-100 text-red-800';
}

export function getRecommendationColor(rec: string): string {
  switch (rec) {
    case 'buy_now': return 'bg-emerald-500';
    case 'good_deal': return 'bg-brand-500';
    case 'wait': return 'bg-yellow-500';
    case 'avoid': return 'bg-red-500';
    default: return 'bg-gray-500';
  }
}

export function getRecommendationIcon(rec: string): string {
  switch (rec) {
    case 'buy_now': return 'check-circle';
    case 'good_deal': return 'thumbs-up';
    case 'wait': return 'clock';
    case 'avoid': return 'x-circle';
    default: return 'help-circle';
  }
}
