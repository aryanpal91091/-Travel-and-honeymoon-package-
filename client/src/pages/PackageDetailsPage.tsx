import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Calendar,
  Car,
  Check,
  Clock,
  Heart,
  Hotel,
  MapPin,
  Scale,
  ShieldCheck,
  Star,
  Users,
  Utensils,
  X,
  Sparkles,
  MessageCircle,
  Send,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { Review, TravelPackage } from '../types';
import { formatDate, formatINR, handleImageError } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { useCompare } from '../context/CompareContext';
import { useToast } from '../context/ToastContext';
import { ErrorState } from '../components/StateViews';

export default function PackageDetailsPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user, wishlistIds, toggleWishlist } = useAuth();
  const { addToCompare, isInCompare, removeFromCompare } = useCompare();
  const { showToast } = useToast();

  const [pkg, setPkg] = useState<TravelPackage | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedDepartureId, setSelectedDepartureId] = useState('');
  const [travelers, setTravelers] = useState(2);

  // Review form state
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  // Quick package enquiry state
  const [enqForm, setEnqForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    message: '',
  });
  const [sendingEnq, setSendingEnq] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    api
      .get(`/packages/${slug}`)
      .then(({ data }) => {
        setPkg(data.package);
        setReviews(data.reviews || []);
        const firstAvailable = (data.package?.departureDates || []).find(
          (d: { availableSeats: number; date: string }) =>
            d.availableSeats > 0 && new Date(d.date) > new Date()
        );
        if (firstAvailable) setSelectedDepartureId(firstAvailable._id);
      })
      .catch((err) => setError(getApiErrorMessage(err, 'Travel package not found')))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-80 animate-pulse rounded-3xl bg-slate-200" />
      </div>
    );
  }

  if (error || !pkg) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <ErrorState message={error || 'Package not found'} />
      </div>
    );
  }

  const wishlisted = wishlistIds.includes(pkg._id);
  const compared = isInCompare(pkg._id);
  const selectedDep = pkg.departureDates.find((d) => d._id === selectedDepartureId);
  const maxSeatsForDate = selectedDep ? selectedDep.availableSeats : pkg.availableSeats;

  const subtotal = pkg.pricePerPerson * travelers;
  const taxes = Math.round(subtotal * 0.05);
  const estimatedTotal = subtotal + taxes;

  const handleBookNow = () => {
    if (!selectedDep || selectedDep.availableSeats < travelers) {
      showToast('Please select an available departure date with enough seats', 'error');
      return;
    }
    const targetUrl = `/book/${pkg.slug}?departureId=${selectedDep._id}&travelers=${travelers}`;
    if (!user) {
      showToast('Please sign in to proceed with booking', 'info');
      navigate('/login', { state: { from: targetUrl } });
      return;
    }
    navigate(targetUrl);
  };

  const handleWishlistClick = async () => {
    if (!user) {
      showToast('Log in to save packages to your wishlist', 'info');
      navigate('/login');
      return;
    }
    const added = await toggleWishlist(pkg._id);
    showToast(added ? 'Added to wishlist' : 'Removed from wishlist', 'success');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Please log in to submit a review', 'info');
      return;
    }
    setSubmittingReview(true);
    try {
      const { data } = await api.post(`/packages/${pkg._id}/reviews`, reviewForm);
      setReviews((prev) => {
        const filtered = prev.filter((r) => r._id !== data.review._id);
        return [data.review, ...filtered];
      });
      setPkg((prev) =>
        prev ? { ...prev, rating: data.rating, reviewsCount: data.reviewsCount } : prev
      );
      setReviewForm({ rating: 5, title: '', comment: '' });
      showToast('Review submitted!', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not submit review'), 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb & Top Title */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-[#123B5D]">Home</Link>
        <span>/</span>
        <Link to="/packages" className="hover:text-[#123B5D]">Packages</Link>
        <span>/</span>
        <span className="font-semibold text-[#123B5D]">{pkg.title}</span>
      </div>

      <div className="mt-4 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#E6F7F5] px-3 py-1 text-xs font-bold text-[#123B5D]">
              {pkg.packageType}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF4E8] px-3 py-1 text-xs font-bold text-[#FF9F43]">
              <Star className="h-3.5 w-3.5 fill-current" />
              {pkg.rating.toFixed(1)} ({pkg.reviewsCount} reviews)
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
              <MapPin className="h-3.5 w-3.5 text-[#20B8A9]" />
              {pkg.destinationName}
            </span>
          </div>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-[#123B5D] sm:text-4xl">
            {pkg.title}
          </h1>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (compared) {
                removeFromCompare(pkg._id);
                showToast('Removed from comparison', 'info');
              } else {
                const res = addToCompare(pkg);
                showToast(res.added ? 'Added to comparison tray' : res.reason || '', res.added ? 'success' : 'info');
              }
            }}
            className="btn-outline"
          >
            <Scale className="h-4 w-4 text-[#20B8A9]" />
            {compared ? 'In Comparison' : 'Compare'}
          </button>
          <button type="button" onClick={handleWishlistClick} className="btn-outline">
            <Heart className={`h-4 w-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : 'text-rose-500'}`} />
            {wishlisted ? 'Wishlisted' : 'Add to Wishlist'}
          </button>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          {/* Gallery */}
          <div className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-card">
            <div className="aspect-[16/9] overflow-hidden bg-slate-100">
              <img
                src={pkg.images[activeImage] || pkg.images[0]}
                alt={pkg.title}
                onError={handleImageError}
                className="h-full w-full object-cover"
              />
            </div>
            {pkg.images.length > 1 && (
              <div className="flex gap-3 p-4">
                {pkg.images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImage(idx)}
                    className={`h-16 w-24 overflow-hidden rounded-xl border-2 transition ${
                      activeImage === idx ? 'border-[#20B8A9]' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${pkg.title} view ${idx + 1}`}
                      onError={handleImageError}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Overview */}
          <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="font-display text-xl font-bold text-[#123B5D]">Package Overview</h2>
            <p className="mt-3 leading-relaxed text-slate-600">{pkg.description}</p>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-[#F8FAFC] p-4">
                <Clock className="h-5 w-5 text-[#20B8A9]" />
                <p className="mt-2 text-xs text-slate-500">Duration</p>
                <p className="font-display font-bold text-[#172B4D]">
                  {pkg.days} Days / {pkg.nights} Nights
                </p>
              </div>
              <div className="rounded-2xl bg-[#F8FAFC] p-4">
                <Hotel className="h-5 w-5 text-[#123B5D]" />
                <p className="mt-2 text-xs text-slate-500">Accommodation</p>
                <p className="font-display font-bold text-[#172B4D]">{pkg.hotelCategory}</p>
              </div>
              <div className="rounded-2xl bg-[#F8FAFC] p-4">
                <Utensils className="h-5 w-5 text-[#FF9F43]" />
                <p className="mt-2 text-xs text-slate-500">Meals</p>
                <p className="font-display font-bold text-[#172B4D]">{pkg.mealsIncluded}</p>
              </div>
            </div>

            {pkg.isHoneymoonSpecial && (pkg.honeymoonPerks?.length || 0) > 0 && (
              <div className="mt-6 rounded-2xl border border-rose-100 bg-rose-50/60 p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-600">
                  <Heart className="h-4 w-4 fill-current" />
                  Special Honeymoon Inclusions
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {pkg.honeymoonPerks?.map((perk) => (
                    <span
                      key={perk}
                      className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-rose-700 shadow-sm"
                    >
                      ♥ {perk}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {(pkg.addOnServices?.length || 0) > 0 && (
              <div className="mt-6 border-t border-slate-100 pt-5">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#123B5D]">
                  <Sparkles className="h-4 w-4 text-[#20B8A9]" />
                  Optional Add-On Experiences (Selectable at Checkout)
                </p>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {pkg.addOnServices?.map((svc) => (
                    <div
                      key={svc.name}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#172B4D]">{svc.name}</p>
                        {svc.description && (
                          <p className="text-[11px] text-slate-500">{svc.description}</p>
                        )}
                      </div>
                      <span className="font-bold text-[#123B5D]">+{formatINR(svc.price)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Hotel & Transportation */}
          <section className="grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-2 text-[#123B5D]">
                <div className="flex items-center gap-2">
                  <Hotel className="h-5 w-5 text-[#20B8A9]" />
                  <h2 className="font-display text-lg font-bold">Hotel Information</h2>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    pkg.hotelBookingPartner?.startsWith('OYO')
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-[#E6F7F5] text-[#123B5D]'
                  }`}
                >
                  {pkg.hotelBookingPartner || 'Direct Hotel Partner'}
                </span>
              </div>
              <p className="mt-3 font-semibold text-[#172B4D]">{pkg.hotelDetails.name}</p>
              <p className="text-xs text-slate-500">
                {pkg.hotelDetails.category} · {pkg.hotelDetails.location}
              </p>
              <p className="mt-2 text-xs font-medium text-[#123B5D]">
                Room Type: {pkg.hotelDetails.roomType}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {pkg.hotelDetails.amenities.map((a) => (
                  <span key={a} className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs text-slate-700">
                    {a}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2 text-[#123B5D]">
                <Car className="h-5 w-5 text-[#20B8A9]" />
                <h2 className="font-display text-lg font-bold">Transportation Details</h2>
              </div>
              <p className="mt-3 font-semibold text-[#172B4D]">{pkg.transportDetails.mode}</p>
              <p className="mt-2 text-xs text-slate-600">
                <strong>Pickup/Drop:</strong> {pkg.transportDetails.pickupDrop}
              </p>
              <p className="mt-1.5 text-xs text-slate-600">
                <strong>Local Transfers:</strong> {pkg.transportDetails.localTransfers}
              </p>
              {pkg.transportDetails.notes && (
                <p className="mt-2 rounded-xl bg-[#F8FAFC] p-2.5 text-xs text-slate-500">
                  {pkg.transportDetails.notes}
                </p>
              )}
            </div>
          </section>

          {/* Detailed Itinerary */}
          <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="font-display text-xl font-bold text-[#123B5D]">Day-by-Day Itinerary</h2>
            <div className="mt-6 space-y-5">
              {pkg.itinerary.map((day) => (
                <div
                  key={day.day}
                  className="relative border-l-2 border-[#20B8A9]/40 pl-5 pb-2"
                >
                  <span className="absolute -left-[9px] top-0.5 h-4 w-4 rounded-full border-2 border-white bg-[#20B8A9]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-[#20B8A9]">
                    Day {day.day}
                  </span>
                  <h3 className="mt-0.5 font-display text-base font-bold text-[#172B4D]">
                    {day.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">{day.description}</p>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
                    {day.stay && <span>Stay: {day.stay}</span>}
                    {day.meals?.length > 0 && <span>Meals: {day.meals.join(', ')}</span>}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Inclusions & Exclusions */}
          <section className="grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm">
              <h2 className="font-display text-lg font-bold text-emerald-800">Included Facilities</h2>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
                {pkg.includedFacilities.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-3xl border border-rose-100 bg-white p-6 shadow-sm">
              <h2 className="font-display text-lg font-bold text-rose-800">Excluded Facilities</h2>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
                {pkg.excludedFacilities.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <X className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Reviews */}
          <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="font-display text-xl font-bold text-[#123B5D]">
              Traveler Reviews ({reviews.length})
            </h2>

            <div className="mt-5 space-y-4">
              {reviews.length === 0 ? (
                <p className="text-sm text-slate-500">No reviews yet. Be the first to review this trip!</p>
              ) : (
                reviews.map((rev) => (
                  <div key={rev._id} className="rounded-2xl bg-[#F8FAFC] p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-[#123B5D]">
                        {rev.user?.name || 'Traveler'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#FF9F43]">
                        <Star className="h-3.5 w-3.5 fill-current" />
                        {rev.rating}/5
                      </span>
                    </div>
                    {rev.title && <p className="mt-1 text-sm font-semibold text-[#172B4D]">{rev.title}</p>}
                    <p className="mt-1 text-sm text-slate-600">{rev.comment}</p>
                  </div>
                ))
              )}
            </div>

            {user && (
              <form onSubmit={handleReviewSubmit} className="mt-6 border-t border-slate-100 pt-6 space-y-3">
                <h3 className="text-sm font-bold text-[#123B5D]">Write a Review</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    value={reviewForm.rating}
                    onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                    className="input-field"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>{r} Stars</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={reviewForm.title}
                    onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                    placeholder="Short review headline"
                    className="input-field"
                  />
                </div>
                <textarea
                  rows={3}
                  required
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  placeholder="Share your experience with hotels, transport, and sightseeing..."
                  className="input-field"
                />
                <button type="submit" disabled={submittingReview} className="btn-secondary">
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            )}
          </section>
        </div>

        {/* Sticky Booking Sidebar */}
        <aside className="lg:col-span-1">
          <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-card">
            <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
              <div>
                {pkg.originalPrice && pkg.originalPrice > pkg.pricePerPerson && (
                  <span className="block text-xs text-slate-400 line-through">
                    {formatINR(pkg.originalPrice)}
                  </span>
                )}
                <span className="font-display text-3xl font-extrabold text-[#123B5D]">
                  {formatINR(pkg.pricePerPerson)}
                </span>
                <span className="text-xs text-slate-500"> / person</span>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                {pkg.availableSeats > 0 ? `${pkg.availableSeats} total seats` : 'Sold Out'}
              </span>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#172B4D]">
                  <Calendar className="h-3.5 w-3.5 text-[#20B8A9]" />
                  Select Departure Date
                </label>
                <select
                  value={selectedDepartureId}
                  onChange={(e) => setSelectedDepartureId(e.target.value)}
                  className="input-field"
                >
                  {pkg.departureDates.map((d) => (
                    <option key={d._id} value={d._id} disabled={d.availableSeats === 0}>
                      {formatDate(d.date)} ({d.availableSeats} seats left)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#172B4D]">
                  <Users className="h-3.5 w-3.5 text-[#20B8A9]" />
                  Number of Travelers
                </label>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, Math.min(10, maxSeatsForDate))}
                  value={travelers}
                  onChange={(e) => setTravelers(Math.max(1, Number(e.target.value) || 1))}
                  className="input-field"
                />
              </div>

              {/* Pricing Breakdown */}
              <div className="space-y-2 rounded-2xl bg-[#F8FAFC] p-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>
                    {formatINR(pkg.pricePerPerson)} × {travelers} traveler(s)
                  </span>
                  <span>{formatINR(subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>GST & Service Taxes (5%)</span>
                  <span>{formatINR(taxes)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 font-display text-base font-extrabold text-[#123B5D]">
                  <span>Estimated Total</span>
                  <span>{formatINR(estimatedTotal)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleBookNow}
                disabled={!selectedDep || selectedDep.availableSeats < travelers}
                className="btn-accent w-full py-3.5 text-base"
              >
                Book Now
              </button>

              <div className="flex items-start gap-2 rounded-xl bg-[#E6F7F5]/60 p-3 text-xs text-[#123B5D]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#20B8A9]" />
                <span>{pkg.cancellationPolicy}</span>
              </div>
            </div>

            {/* Quick Custom Enquiry & WhatsApp */}
            <div className="mt-6 border-t border-slate-100 pt-5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-[#123B5D]">
                  Need Custom Dates or Info?
                </h3>
                <a
                  href={`https://wa.me/919109163433?text=${encodeURIComponent(
                    `Hi WanderWise AI! I'd like details about "${pkg.title}" (${pkg.destinationName}).`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-3 w-3" />
                  WhatsApp
                </a>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSendingEnq(true);
                  try {
                    const { data } = await api.post('/enquiries', {
                      ...enqForm,
                      enquiryType: pkg.packageType === 'Honeymoon' ? 'Honeymoon' : 'Package Enquiry',
                      destination: pkg.destinationName,
                      packageTitle: pkg.title,
                      subject: `Package Enquiry: ${pkg.title}`,
                    });
                    showToast(data.message || 'Enquiry submitted!', 'success');
                    setEnqForm((prev) => ({ ...prev, message: '' }));
                  } catch (err) {
                    showToast(getApiErrorMessage(err, 'Could not submit enquiry'), 'error');
                  } finally {
                    setSendingEnq(false);
                  }
                }}
                className="mt-3 space-y-2.5"
              >
                <input
                  type="text"
                  required
                  value={enqForm.name}
                  onChange={(e) => setEnqForm({ ...enqForm, name: e.target.value })}
                  placeholder="Your Name"
                  className="input-field py-2 text-xs"
                />
                <input
                  type="email"
                  required
                  value={enqForm.email}
                  onChange={(e) => setEnqForm({ ...enqForm, email: e.target.value })}
                  placeholder="Email Address"
                  className="input-field py-2 text-xs"
                />
                <input
                  type="tel"
                  value={enqForm.phone}
                  onChange={(e) => setEnqForm({ ...enqForm, phone: e.target.value })}
                  placeholder="Phone / WhatsApp"
                  className="input-field py-2 text-xs"
                />
                <textarea
                  rows={2}
                  required
                  minLength={10}
                  value={enqForm.message}
                  onChange={(e) => setEnqForm({ ...enqForm, message: e.target.value })}
                  placeholder="Ask about custom dates, couple surprises, or group rates..."
                  className="input-field py-2 text-xs"
                />
                <button type="submit" disabled={sendingEnq} className="btn-outline w-full py-2 text-xs">
                  <Send className="h-3.5 w-3.5" />
                  {sendingEnq ? 'Sending...' : 'Send Enquiry'}
                </button>
              </form>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Android Action Bar */}
      <div className="no-print fixed inset-x-0 bottom-16 z-30 flex items-center justify-between border-t border-slate-200 bg-white/95 px-4 py-3 shadow-m3Sheet backdrop-blur-lg lg:hidden">
        <div>
          <span className="block text-[11px] font-medium text-slate-500">
            Est. Total ({travelers} traveler{travelers > 1 ? 's' : ''})
          </span>
          <span className="font-display text-lg font-extrabold text-[#123B5D]">
            {formatINR(estimatedTotal)}
          </span>
        </div>
        <button
          type="button"
          onClick={handleBookNow}
          disabled={!selectedDep || selectedDep.availableSeats < travelers}
          className="btn-accent px-6"
        >
          Book Now
        </button>
      </div>
    </div>
  );
}
