import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { TravelPackage } from '../types';
import PackageCard from '../components/PackageCard';
import { CardGridSkeleton, EmptyState, ErrorState } from '../components/StateViews';

export default function WishlistPage() {
  const [packages, setPackages] = useState<TravelPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWishlist = () => {
    setLoading(true);
    api
      .get('/wishlist')
      .then(({ data }) => setPackages(data.packages || []))
      .catch((err) => setError(getApiErrorMessage(err, 'Unable to load wishlist')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadWishlist();
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
          <Heart className="h-5 w-5 fill-current" />
        </span>
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#123B5D]">
            Saved Wishlist
          </h1>
          <p className="text-sm text-slate-500">Your favorite packages ready to compare or book</p>
        </div>
      </div>

      <div className="mt-8">
        {loading ? (
          <CardGridSkeleton count={3} />
        ) : error ? (
          <ErrorState message={error} onRetry={loadWishlist} />
        ) : packages.length === 0 ? (
          <EmptyState
            title="Your wishlist is empty"
            description="Tap the heart icon on any package to save it for later."
            action={
              <Link to="/packages" className="btn-primary">
                Explore Packages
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
    </div>
  );
}
