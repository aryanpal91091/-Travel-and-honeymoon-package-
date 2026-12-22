import { useCallback, useEffect, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { Destination } from '../types';
import DestinationCard from '../components/DestinationCard';
import { CardGridSkeleton, EmptyState, ErrorState } from '../components/StateViews';

const CATEGORIES = ['All', 'Mountains', 'Beaches', 'Heritage', 'Adventure', 'Spiritual', 'Backwaters', 'Honeymoon', 'Luxury'];
const REGIONS = ['All', 'Himalayas', 'North India', 'South India', 'West India', 'East India', 'Islands', 'International'];

export default function DestinationsPage() {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [q, setQ] = useState('');
  const [category, setCategory] = useState('All');
  const [region, setRegion] = useState('All');
  const [sort, setSort] = useState('popular');

  const fetchDestinations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/destinations', {
        params: { q, category, region, sort, limit: 30 },
      });
      setDestinations(data.destinations || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load destinations'));
    } finally {
      setLoading(false);
    }
  }, [q, category, region, sort]);

  useEffect(() => {
    const timer = setTimeout(fetchDestinations, 200);
    return () => clearTimeout(timer);
  }, [fetchDestinations]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-3xl bg-[#123B5D] p-8 text-white sm:p-10">
        <span className="text-xs font-bold uppercase tracking-wider text-[#20B8A9]">
          Explore Incredible India
        </span>
        <h1 className="mt-1 font-display text-3xl font-extrabold sm:text-4xl">
          Destinations Crafted for Every Traveler
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-200">
          Filter by terrain, region, or budget to discover peak seasons, top attractions, and
          tailored holiday packages.
        </p>

        <div className="mt-6 grid gap-3 rounded-2xl bg-white p-3 text-[#172B4D] shadow-lg md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search destination or attraction (e.g., Dal Lake, Solang)"
              className="input-field pl-9"
            />
          </div>
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            aria-label="Filter by region"
            className="input-field"
          >
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r === 'All' ? 'All Regions' : r}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort destinations"
            className="input-field"
          >
            <option value="popular">Sort: Most Popular</option>
            <option value="price_asc">Starting Price: Low to High</option>
            <option value="price_desc">Starting Price: High to Low</option>
            <option value="rating">Highest Rated</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Category Chips (Horizontal App Rail on Mobile) */}
      <div className="mt-6 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap">
        <span className="mr-1 inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-slate-500">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Category:
        </span>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`m3-chip ${category === cat
                ? 'border-[#123B5D] bg-[#123B5D] text-white'
                : 'border-slate-200 bg-white text-[#172B4D] hover:border-[#20B8A9]'
              }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {loading ? (
          <CardGridSkeleton count={6} />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchDestinations} />
        ) : destinations.length === 0 ? (
          <EmptyState
            title="No destinations matched your filters"
            description="Try clearing your search term or selecting All Categories and All Regions."
            action={
              <button
                type="button"
                onClick={() => {
                  setQ('');
                  setCategory('All');
                  setRegion('All');
                }}
                className="btn-primary"
              >
                Reset Filters
              </button>
            }
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {destinations.map((dest) => (
              <DestinationCard key={dest._id} destination={dest} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
