import { getScoreColor } from '../utils/format';

interface DealScoreProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
}

export function DealScore({ score, size = 'md' }: DealScoreProps) {
  const sizeClasses = {
    sm: 'w-10 h-10 text-xs',
    md: 'w-14 h-14 text-sm',
    lg: 'w-20 h-20 text-lg',
  };

  const borderColor = score >= 80
    ? 'border-emerald-400'
    : score >= 60
    ? 'border-brand-400'
    : score >= 40
    ? 'border-yellow-400'
    : 'border-red-400';

  const bgColor = score >= 80
    ? 'bg-emerald-50'
    : score >= 60
    ? 'bg-brand-50'
    : score >= 40
    ? 'bg-yellow-50'
    : 'bg-red-50';

  return (
    <div
      className={`score-ring ${sizeClasses[size]} ${borderColor} ${bgColor} ${getScoreColor(score)}`}
      title={`Score: ${score}/100`}
    >
      {score}
    </div>
  );
}
