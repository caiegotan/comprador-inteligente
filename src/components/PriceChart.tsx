import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  CartesianGrid,
} from 'recharts';
import type { PricePoint } from '../types';
import { formatBRL, formatDate } from '../utils/format';

interface PriceChartProps {
  history: PricePoint[];
  predictedPrice7d?: number;
  predictedPrice30d?: number;
  currentPrice: number;
}

export function PriceChart({ history, predictedPrice7d, predictedPrice30d, currentPrice }: PriceChartProps) {
  const data = history.map(p => ({
    ...p,
    dateLabel: formatDate(p.date),
  }));

  const prices = history.map(p => p.price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const padding = (maxPrice - minPrice) * 0.1 || currentPrice * 0.05;

  return (
    <div className="space-y-3">
      <div className="h-48 sm:h-56">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 5, right: 5, left: -10, bottom: 5 }}>
            <defs>
              <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22a86a" stopOpacity={0.3} />
                <stop offset="100%" stopColor="#22a86a" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="dateLabel"
              tick={{ fontSize: 10, fill: '#9ca3af' }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fontSize: 10, fill: '#9ca3af' }}
              tickLine={false}
              axisLine={false}
              domain={[minPrice - padding, maxPrice + padding]}
              tickFormatter={(v) => `R$${(v / 1).toFixed(0)}`}
            />
            <Tooltip
              content={({ payload, label }) => {
                if (!payload?.length) return null;
                return (
                  <div className="bg-white border border-gray-200 rounded-lg px-3 py-2 shadow-lg">
                    <p className="text-xs text-gray-500">{label}</p>
                    <p className="text-sm font-bold text-gray-900">{formatBRL(payload[0].value as number)}</p>
                  </div>
                );
              }}
            />
            <ReferenceLine
              y={currentPrice}
              stroke="#22a86a"
              strokeDasharray="5 5"
              strokeWidth={1}
            />
            <Area
              type="monotone"
              dataKey="price"
              stroke="#22a86a"
              strokeWidth={2}
              fill="url(#priceGradient)"
              dot={false}
              activeDot={{ r: 4, fill: '#22a86a', strokeWidth: 2, stroke: '#fff' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {(predictedPrice7d || predictedPrice30d) && (
        <div className="grid grid-cols-2 gap-3">
          {predictedPrice7d && (
            <div className="bg-accent-50 rounded-xl p-3 text-center">
              <p className="text-xs text-accent-600 font-medium">Previsao 7 dias</p>
              <p className="text-sm font-bold text-accent-800">{formatBRL(predictedPrice7d)}</p>
              <p className={`text-xs ${predictedPrice7d < currentPrice ? 'text-emerald-600' : 'text-red-500'}`}>
                {predictedPrice7d < currentPrice ? 'Queda' : 'Alta'} de{' '}
                {Math.abs(Math.round((1 - predictedPrice7d / currentPrice) * 100))}%
              </p>
            </div>
          )}
          {predictedPrice30d && (
            <div className="bg-purple-50 rounded-xl p-3 text-center">
              <p className="text-xs text-purple-600 font-medium">Previsao 30 dias</p>
              <p className="text-sm font-bold text-purple-800">{formatBRL(predictedPrice30d)}</p>
              <p className={`text-xs ${predictedPrice30d < currentPrice ? 'text-emerald-600' : 'text-red-500'}`}>
                {predictedPrice30d < currentPrice ? 'Queda' : 'Alta'} de{' '}
                {Math.abs(Math.round((1 - predictedPrice30d / currentPrice) * 100))}%
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
