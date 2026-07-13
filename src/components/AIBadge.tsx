import { getScoreBg } from '../utils/format';

interface AIBadgeProps {
  score: number;
  badge: string;
}

export function AIBadge({ score, badge }: AIBadgeProps) {
  if (!badge) return null;

  return (
    <span className={`badge ${getScoreBg(score)}`}>
      {badge}
    </span>
  );
}
