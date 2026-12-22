import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, Search, RotateCcw } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { Destination, TravelPackage } from '../types';
import PackageCard from '../components/PackageCard';
import { CardGridSkeleton, EmptyState, ErrorState } from '../components/StateViews';

const HOTEL_CATEGORIES = ['All', '3-Star', '4-Star', '5-Star', 'Boutique Resort', 'Luxury Camp'];
const PACKAGE_TYPES = [
  'All',
  'Honeymoon',
  'Luxury',
  'Adventure',
  'Family',
  'Weekend Getaway',
  'Custom',
  'Budget',
  'Cultural',
  'Group Tour',
];
const TRAVEL_SCOPES = ['All', 'Domestic', 'International'];

export default function PackagesPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [destination, setDestination] = useState(searchParams.get('destination') || 'All');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [durationFilter, setDurationFilter] = useState('All');
  const [hotelCategory, setHotelCategory] = useState('All');
  const [packageType, setPackageType] = useState(searchParams.get('type') || 'All');
  const [travelScope, setTravelScope] = useState(searchParams.get('scope') || 'All');
  const [minRating, setMinRating] = useState('');
  const [sort, setSort] = useState('popular');

  const [packages, setPackages] = useState<TravelPackage[]>([]);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get('/destinations?limit=50')
      .then(({ data }) => setDestinations(data.destinations || []))
      .catch(() => { });
  }, []);

  const fetchPackages = useCallback(async () => {
    setLoading(true);
    setError(null);

    let minDays: string | undefined;
    let maxDays: string | undefined;
    if (durationFilter === 'short') {
      minDays = '1';
      maxDays = '3';
    } else if (durationFilter === 'medium') {
      minDays = '4';
      maxDays = '5';
    } else if (durationFilter === 'long') {
      minDays = '6';
    }

    try {
      const { data } = await api.get('/packages', {
        params: {
          q: q || undefined,
          destination: destination !== 'All' ? destination : undefined,
          maxPrice: maxPrice || undefined,
          minDays,
          maxDays,
          hotelCategory: hotelCategory !== 'All' ? hotelCategory : undefined,
          packageType: packageType !== 'All' ? packageType : undefined,
          travelScope: travelScope !== 'All' ? travelScope : undefined,
          minRating: minRating || undefined,
          sort,
          limit: 30,
        },
      });
      setPackages(data.packages || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to fetch packages'));
    } finally {
      setLoading(false);
    }
  }, [q, destination, maxPrice, durationFilter, hotelCategory, packageType, travelScope, minRating, sort]);

  useEffect(() => {
    const timer = setTimeout(fetchPackages, 200);
    return () => clearTimeout(timer);
  }, [fetchPackages]);

  const resetFilters = () => {
    setQ('');
    setDestination('All');
    setMaxPrice('');
    setDurationFilter('All');
    setHotelCategory('All');
    setPackageType('All');
    setTravelScope('All');
    setMinRating('');
    setSort('popular');
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#20B8A9]">
            All Curated Tours
          </span>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-[#123B5D]">
            Explore Travel Packages
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Filter by budget, duration, hotel star rating, and travel style—or add up to 4 to
            compare.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort travel packages"
            className="input-field w-auto min-w-[200px]"
          >
            <option value="popular">Sort: Most Popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#123B5D]">
            <Filter className="h-4 w-4 text-[#20B8A9]" />
            Smart Filters
          </span>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#123B5D]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset All
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search packages, attractions..."
              className="input-field pl-9"
            />
          </div>

          <select
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            aria-label="Destination filter"
            className="input-field"
          >
            <option value="All">All Destinations</option>
            {destinations.map((d) => (
              <option key={d._id} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            aria-label="Price range filter"
            className="input-field"
          >
            <option value="">Any Budget</option>
            <option value="10000">Under ₹10,000</option>
            <option value="15000">Under ₹15,000</option>
            <option value="20000">Under ₹20,000</option>
            <option value="30000">Under ₹30,000</option>
          </select>

          <select
            value={durationFilter}
            onChange={(e) => setDurationFilter(e.target.value)}
            aria-label="Duration filter"
            className="input-field"
          >
            <option value="All">Any Duration</option>
            <option value="short">1–3 Days (Weekend)</option>
            <option value="medium">4–5 Days (Getaway)</option>
            <option value="long">6+ Days (Expedition)</option>
          </select>

          <select
            value={hotelCategory}
            onChange={(e) => setHotelCategory(e.target.value)}
            aria-label="Hotel category filter"
            className="input-field"
          >
            {HOTEL_CATEGORIES.map((h) => (
              <option key={h} value={h}>
                {h === 'All' ? 'All Hotel Categories' : h}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex flex-col gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:pb-0">
            {PACKAGE_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setPackageType(t)}
                className={`m3-chip ${packageType === t
                    ? 'border-[#20B8A9] bg-[#20B8A9] text-white'
                    : 'border-slate-200 bg-[#F8FAFC] text-[#172B4D] hover:bg-slate-200'
                  }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={travelScope}
              onChange={(e) => setTravelScope(e.target.value)}
              aria-label="Travel scope filter"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#172B4D]"
            >
              {TRAVEL_SCOPES.map((s) => (
                <option key={s} value={s}>
                  {s === 'All' ? 'Domestic & Intl' : s}
                </option>
              ))}
            </select>
            <select
              value={minRating}
              onChange={(e) => setMinRating(e.target.value)}
              aria-label="Minimum rating filter"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#172B4D]"
            >
              <option value="">Any Rating</option>
              <option value="4.5">4.5★ & above</option>
              <option value="4.8">4.8★ & above</option>
            </select>
          </div>
        </div>
      </div>

      <div className="mt-8">
        {loading ? (
          <CardGridSkeleton count={6} />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchPackages} />
        ) : packages.length === 0 ? (
          <EmptyState
            title="No packages match these filters"
            description="Try expanding your budget, duration, or clearing filters."
            action={
              <button type="button" onClick={resetFilters} className="btn-primary">
                Show All Packages
              </button>
            }
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {packages.map((pkg) => (
              <PackageCard key={pkg._id} pkg={pkg} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
