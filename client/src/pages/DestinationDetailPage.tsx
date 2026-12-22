import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, MapPin, Star, ArrowLeft, Sparkles } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { Destination, TravelPackage } from '../types';
import PackageCard from '../components/PackageCard';
import { CardGridSkeleton, EmptyState, ErrorState } from '../components/StateViews';
import { formatINR, handleImageError } from '../utils/format';

export default function DestinationDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [destination, setDestination] = useState<Destination | null>(null);
  const [packages, setPackages] = useState<TravelPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    api
      .get(`/destinations/${slug}`)
      .then(({ data }) => {
        setDestination(data.destination);
        setPackages(data.packages || []);
      })
      .catch((err) => setError(getApiErrorMessage(err, 'Destination not found')))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <CardGridSkeleton count={3} />
      </div>
    );
  }

  if (error || !destination) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <ErrorState message={error || 'Destination unavailable'} />
      </div>
    );
  }

  return (
    <div>
      <section className="relative bg-[#123B5D] text-white">
        <img
          src={destination.image}
          alt={destination.name}
          onError={handleImageError}
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#123B5D] via-[#123B5D]/60 to-transparent" />
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <Link
            to="/destinations"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-200 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            All Destinations
          </Link>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-[#20B8A9] px-3 py-1 text-xs font-bold text-white">
              {destination.category}
            </span>
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              {destination.region}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-black/30 px-3 py-1 text-xs font-semibold">
              <Star className="h-3.5 w-3.5 fill-[#FF9F43] text-[#FF9F43]" />
              {destination.rating.toFixed(1)}
            </span>
          </div>

          <h1 className="mt-4 font-display text-4xl font-extrabold sm:text-5xl">
            {destination.name}
          </h1>
          <p className="mt-2 max-w-2xl text-base text-slate-200">{destination.description}</p>

          <div className="mt-6 flex flex-wrap gap-6 text-sm">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#20B8A9]" />
              <span>Best Time: {destination.bestTimeToVisit}</span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#FF9F43]" />
              <span>Packages starting at {formatINR(destination.startingPrice)}</span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {destination.popularAttractions.map((attr) => (
              <span
                key={attr}
                className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-medium backdrop-blur-sm"
              >
                <MapPin className="h-3.5 w-3.5 text-[#20B8A9]" />
                {attr}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <h2 className="font-display text-2xl font-extrabold text-[#123B5D]">
          Available {destination.name} Packages ({packages.length})
        </h2>
        <div className="mt-6">
          {packages.length === 0 ? (
            <EmptyState
              title="No active packages right now"
              description="Check back soon or browse other destinations."
              action={
                <Link to="/packages" className="btn-primary">
                  Explore All Packages
                </Link>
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
      </section>
    </div>
  );
}
