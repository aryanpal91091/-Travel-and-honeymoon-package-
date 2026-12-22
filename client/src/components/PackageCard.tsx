import { Link, useNavigate } from 'react-router-dom';
import {
  Clock,
  Heart,
  MapPin,
  Scale,
  Star,
  Utensils,
  Hotel,
  Users,
} from 'lucide-react';
import { TravelPackage } from '../types';
import { formatINR, handleImageError } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { useCompare } from '../context/CompareContext';
import { useToast } from '../context/ToastContext';

interface PackageCardProps {
  pkg: TravelPackage;
}

export default function PackageCard({ pkg }: PackageCardProps) {
  const { user, wishlistIds, toggleWishlist } = useAuth();
  const { addToCompare, removeFromCompare, isInCompare } = useCompare();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const wishlisted = wishlistIds.includes(pkg._id);
  const compared = isInCompare(pkg._id);
  const discountPct =
    pkg.originalPrice && pkg.originalPrice > pkg.pricePerPerson
      ? Math.round(((pkg.originalPrice - pkg.pricePerPerson) / pkg.originalPrice) * 100)
      : 0;

  const handleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Please log in to save packages to your wishlist', 'info');
      navigate('/login');
      return;
    }
    try {
      const added = await toggleWishlist(pkg._id);
      showToast(added ? 'Saved to your wishlist' : 'Removed from wishlist', 'success');
    } catch {
      showToast('Could not update wishlist', 'error');
    }
  };

  const handleCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    if (compared) {
      removeFromCompare(pkg._id);
      showToast('Removed from comparison', 'info');
    } else {
      const res = addToCompare(pkg);
      if (res.added) {
        showToast('Added to comparison tray', 'success');
      } else {
        showToast(res.reason || 'Comparison limit reached', 'info');
      }
    }
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-[24px] border border-slate-200/70 bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-cardHover">
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
        <Link to={`/packages/${pkg.slug}`} className="block h-full w-full">
          <img
            src={pkg.images?.[0]}
            alt={pkg.title}
            onError={handleImageError}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        </Link>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {discountPct > 0 && (
            <span className="rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
              {discountPct}% OFF
            </span>
          )}
          {pkg.isTrending && (
            <span className="rounded-full bg-[#FF9F43] px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
              Trending
            </span>
          )}
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#123B5D] backdrop-blur-sm">
            {pkg.packageType}
          </span>
          {pkg.travelScope === 'International' && (
            <span className="rounded-full bg-[#123B5D]/90 px-2.5 py-1 text-[11px] font-semibold text-[#20B8A9] backdrop-blur-sm">
              International
            </span>
          )}
        </div>

        <div className="absolute right-3 top-3 flex gap-1.5">
          <button
            type="button"
            onClick={handleCompare}
            title={compared ? 'Remove from comparison' : 'Compare package'}
            className={`flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-sm transition ${
              compared
                ? 'bg-[#20B8A9] text-white'
                : 'bg-white/90 text-[#172B4D] hover:bg-white'
            }`}
          >
            <Scale className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleWishlist}
            title={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
            className={`flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-sm transition ${
              wishlisted
                ? 'bg-rose-500 text-white'
                : 'bg-white/90 text-[#172B4D] hover:bg-white'
            }`}
          >
            <Heart className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs font-medium text-white">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-[#20B8A9]" />
            {pkg.destinationName}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 backdrop-blur-sm">
            <Star className="h-3.5 w-3.5 fill-[#FF9F43] text-[#FF9F43]" />
            {pkg.rating?.toFixed(1)}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <Link to={`/packages/${pkg.slug}`} className="block">
          <h3 className="font-display text-lg font-bold text-[#172B4D] transition group-hover:text-[#123B5D] line-clamp-1">
            {pkg.title}
          </h3>
        </Link>
        <p className="mt-1.5 text-sm text-slate-600 line-clamp-2">{pkg.description}</p>

        <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-medium">
            <Clock className="h-3.5 w-3.5 text-[#20B8A9]" />
            {pkg.days}D / {pkg.nights}N
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-medium">
            <Hotel className="h-3.5 w-3.5 text-[#123B5D]" />
            {pkg.hotelCategory}
          </span>
          {pkg.hotelBookingPartner && (
            <span
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold ${
                pkg.hotelBookingPartner.startsWith('OYO')
                  ? 'bg-rose-50 text-rose-700'
                  : 'bg-[#E6F7F5] text-[#123B5D]'
              }`}
            >
              {pkg.hotelBookingPartner.startsWith('OYO') ? 'OYO Stay' : 'Hotel Stay'}
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-medium">
            <Utensils className="h-3.5 w-3.5 text-[#FF9F43]" />
            {pkg.mealsIncluded.split('&')[0]}
          </span>
        </div>

        <div className="mt-auto pt-5">
          <div className="flex items-end justify-between border-t border-slate-100 pt-4">
            <div>
              {pkg.originalPrice && pkg.originalPrice > pkg.pricePerPerson && (
                <span className="block text-xs text-slate-400 line-through">
                  {formatINR(pkg.originalPrice)}
                </span>
              )}
              <div className="flex items-baseline gap-1">
                <span className="font-display text-xl font-extrabold text-[#123B5D]">
                  {formatINR(pkg.pricePerPerson)}
                </span>
                <span className="text-xs text-slate-500">/ person</span>
              </div>
              <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                <Users className="h-3 w-3" />
                {pkg.availableSeats > 0 ? `${pkg.availableSeats} seats left` : 'Sold out'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Link
                to={`/packages/${pkg.slug}`}
                className="btn-outline min-h-[38px] px-3.5 py-1.5 text-xs"
              >
                Details
              </Link>
              <Link
                to={user ? `/book/${pkg.slug}` : `/packages/${pkg.slug}`}
                className="btn-primary min-h-[38px] px-4 py-1.5 text-xs"
              >
                Book Now
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
