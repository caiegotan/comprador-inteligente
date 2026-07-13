import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ text = 'Carregando...' }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      <p className="text-sm text-gray-500">{text}</p>
    </div>
  );
}

export function ProductSkeleton() {
  return (
    <div className="card p-4 space-y-3">
      <div className="skeleton h-40 w-full" />
      <div className="skeleton h-4 w-3/4" />
      <div className="skeleton h-4 w-1/2" />
      <div className="skeleton h-6 w-1/3" />
    </div>
  );
}
