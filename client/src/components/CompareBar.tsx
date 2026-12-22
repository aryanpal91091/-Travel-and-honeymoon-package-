import { Link } from 'react-router-dom';
import { Scale, X, ArrowRight } from 'lucide-react';
import { useCompare } from '../context/CompareContext';

export default function CompareBar() {
  const { compareItems, removeFromCompare, clearCompare } = useCompare();

  if (compareItems.length === 0) return null;

  return (
    <div className="no-print fixed bottom-20 left-3 right-3 z-30 mx-auto max-w-3xl rounded-[24px] border border-slate-200 bg-white/95 p-3 shadow-xl backdrop-blur-md lg:bottom-4 lg:left-4 lg:right-20">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#123B5D]">
          <Scale className="h-4 w-4 text-[#20B8A9]" />
          <span>Compare ({compareItems.length}/4)</span>
        </div>

        <div className="flex flex-1 flex-wrap items-center gap-2">
          {compareItems.map((item) => (
            <span
              key={item._id}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-[#172B4D]"
            >
              <span className="max-w-[130px] truncate">{item.title}</span>
              <button
                type="button"
                onClick={() => removeFromCompare(item._id)}
                className="text-slate-400 hover:text-rose-500"
                aria-label={`Remove ${item.title}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={clearCompare}
            className="text-xs font-medium text-slate-500 hover:text-slate-700"
          >
            Clear
          </button>
          <Link
            to="/compare"
            className="btn-secondary px-3.5 py-1.5 text-xs"
          >
            Compare Now
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
