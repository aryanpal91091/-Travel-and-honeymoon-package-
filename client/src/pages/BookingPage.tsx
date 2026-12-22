import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Tag,
  Users,
  Calendar,
  ArrowLeft,
  AlertCircle,
  Hotel,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { Booking, TravelPackage, TravelerInput } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatINR, handleImageError } from '../utils/format';
import { initiatePayzoPlusCheckout } from '../utils/payzoplus';
import { ErrorState } from '../components/StateViews';

export default function BookingPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [pkg, setPkg] = useState<TravelPackage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [departureDateId, setDepartureDateId] = useState(searchParams.get('departureId') || '');
  const [travelersCount, setTravelersCount] = useState(
    Math.max(1, Number(searchParams.get('travelers')) || 2)
  );
  const [travelers, setTravelers] = useState<TravelerInput[]>([]);
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [contactPhone, setContactPhone] = useState(user?.phone || '');
  const [specialRequests, setSpecialRequests] = useState('');
  const [hotelPartnerType, setHotelPartnerType] = useState<'OYO' | 'Hotel'>('Hotel');
  const [selectedAddOns, setSelectedAddOns] = useState<string[]>([]);

  // Coupon state
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  // Checkout state
  const [submitting, setSubmitting] = useState(false);
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);
  const [paymentMessage, setPaymentMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api
      .get(`/packages/${slug}`)
      .then(({ data }) => {
        const fetched: TravelPackage = data.package;
        setPkg(fetched);
        if (fetched.hotelBookingPartner?.startsWith('OYO')) {
          setHotelPartnerType('OYO');
        } else {
          setHotelPartnerType('Hotel');
        }
        if (!departureDateId) {
          const firstAvail = fetched.departureDates.find((d) => d.availableSeats > 0);
          if (firstAvail) setDepartureDateId(firstAvail._id);
        }
      })
      .catch((err) => setError(getApiErrorMessage(err, 'Unable to load booking package')))
      .finally(() => setLoading(false));
  }, [slug, departureDateId]);

  useEffect(() => {
    setTravelers((prev) => {
      const next: TravelerInput[] = [];
      for (let i = 0; i < travelersCount; i += 1) {
        next.push(
          prev[i] || {
            fullName: i === 0 && user ? user.name : '',
            age: 28,
            gender: 'Male',
            idType: 'Aadhaar',
            idNumber: '',
          }
        );
      }
      return next;
    });
  }, [travelersCount, user]);

  useEffect(() => {
    if (user) {
      setContactEmail((prev) => prev || user.email);
      setContactPhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-3xl bg-slate-200" />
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

  const selectedDep = pkg.departureDates.find((d) => d._id === departureDateId);
  const subtotal = pkg.pricePerPerson * travelersCount;
  const addOnsTotal = (pkg.addOnServices || [])
    .filter((s) => selectedAddOns.includes(s.name))
    .reduce((sum, s) => sum + Number(s.price || 0), 0);
  const taxes = Math.round((subtotal + addOnsTotal) * 0.05);
  const discount = appliedCoupon?.discountAmount || 0;
  const totalAmount = Math.max(0, subtotal + addOnsTotal + taxes - discount);

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    setApplyingCoupon(true);
    try {
      const { data } = await api.post('/coupons/validate', {
        code: couponInput.trim(),
        pricePerPerson: pkg.pricePerPerson,
        travelersCount,
        addOnsTotal,
      });
      setAppliedCoupon({
        code: data.coupon.code,
        discountAmount: data.pricing.discountAmount,
      });
      showToast(`Coupon ${data.coupon.code} applied! Saved ${formatINR(data.pricing.discountAmount)}`, 'success');
    } catch (err) {
      setAppliedCoupon(null);
      showToast(getApiErrorMessage(err, 'Invalid coupon code'), 'error');
    } finally {
      setApplyingCoupon(false);
    }
  };

  const launchPayzoPlusCheckout = async (booking: Booking) => {
    await initiatePayzoPlusCheckout({
      bookingId: booking._id,
      packageTitle: pkg.title,
      onVerified: (confirmedBooking) => {
        setCreatedBooking(confirmedBooking);
        setPaymentMessage(null);
        showToast('PayzoPlus payment verified & booking confirmed!', 'success');
      },
      onPendingOrFailed: (msg) => {
        setPaymentMessage(msg);
        showToast(msg, 'info');
      },
    });
  };

  const handleConfirmAndPay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDep) {
      showToast('Please select a departure date', 'error');
      return;
    }
    if (selectedDep.availableSeats < travelersCount) {
      showToast('Selected travelers exceed available seats for this date', 'error');
      return;
    }

    setSubmitting(true);
    setPaymentMessage(null);
    try {
      const { data } = await api.post('/bookings', {
        packageId: pkg._id,
        departureDateId: selectedDep._id,
        travelersCount,
        travelers,
        contactEmail,
        contactPhone,
        specialRequests,
        additionalServices: selectedAddOns,
        couponCode: appliedCoupon?.code || '',
        hotelBookingPartnerType: hotelPartnerType,
      });

      const booking: Booking = data.booking;
      setCreatedBooking(booking);
      showToast(`Booking ${booking.bookingId} created! Opening PayzoPlus checkout...`, 'success');
      await launchPayzoPlusCheckout(booking);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not create booking'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Confirmation View after Booking Creation
  if (createdBooking) {
    const isConfirmed = createdBooking.status === 'Confirmed' && createdBooking.paymentStatus === 'Paid';
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-card text-center">
          <div
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${
              isConfirmed ? 'bg-emerald-100 text-emerald-600' : 'bg-[#FFF4E8] text-[#FF9F43]'
            }`}
          >
            {isConfirmed ? <CheckCircle2 className="h-9 w-9" /> : <AlertCircle className="h-9 w-9" />}
          </div>

          <h1 className="mt-4 font-display text-2xl font-extrabold text-[#123B5D]">
            {isConfirmed ? 'Booking Confirmed!' : 'Booking Created — Payment Pending'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Booking Reference:{' '}
            <span className="font-mono font-bold text-[#123B5D]">{createdBooking.bookingId}</span>
          </p>

          {paymentMessage && (
            <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left text-xs text-amber-900">
              <strong>Payment Notice:</strong> {paymentMessage}
            </div>
          )}

          <div className="mt-6 rounded-2xl bg-[#F8FAFC] p-5 text-left text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Package</span>
              <span className="font-semibold text-[#172B4D]">{pkg.title}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Departure Date</span>
              <span className="font-semibold">{formatDate(createdBooking.departureDate)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Travelers</span>
              <span className="font-semibold">{createdBooking.travelersCount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">OYO & Hotel Stay</span>
              <span className="font-semibold text-[#172B4D]">
                {createdBooking.hotelBooking?.partnerType || 'Hotel'} ·{' '}
                {createdBooking.hotelBooking?.hotelName || pkg.hotelDetails?.name} (
                {createdBooking.hotelBooking?.voucherCode || 'Pending'})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Booking Status</span>
              <span className="font-bold text-[#123B5D]">{createdBooking.status}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Payment Status</span>
              <span className="font-bold text-[#20B8A9]">{createdBooking.paymentStatus}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 font-display font-extrabold text-[#123B5D]">
              <span>Total Amount</span>
              <span>{formatINR(createdBooking.pricing.totalAmount)}</span>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {!isConfirmed && (
              <button
                type="button"
                onClick={() => launchPayzoPlusCheckout(createdBooking)}
                className="btn-accent"
              >
                <CreditCard className="h-4 w-4" />
                Retry PayzoPlus Payment
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/my-bookings')}
              className="btn-primary"
            >
              Go to My Bookings
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to={`/packages/${pkg.slug}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#123B5D] hover:text-[#20B8A9]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Package Details
      </Link>

      <h1 className="mt-3 font-display text-3xl font-extrabold text-[#123B5D]">
        Complete Your Booking
      </h1>

      <form onSubmit={handleConfirmAndPay} className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Step 1: Departure & Travelers Count */}
          <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
            <h2 className="font-display text-lg font-bold text-[#123B5D]">
              1. Trip Schedule & Group Size
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold">
                  <Calendar className="h-3.5 w-3.5 text-[#20B8A9]" />
                  Departure Date
                </label>
                <select
                  value={departureDateId}
                  onChange={(e) => setDepartureDateId(e.target.value)}
                  required
                  className="input-field"
                >
                  {pkg.departureDates.map((d) => (
                    <option key={d._id} value={d._id} disabled={d.availableSeats === 0}>
                      {formatDate(d.date)} ({d.availableSeats} seats available)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold">
                  <Users className="h-3.5 w-3.5 text-[#20B8A9]" />
                  Number of Travelers
                </label>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, Math.min(15, selectedDep?.availableSeats || 10))}
                  value={travelersCount}
                  onChange={(e) => setTravelersCount(Math.max(1, Number(e.target.value) || 1))}
                  className="input-field"
                />
              </div>
            </div>

            {/* OYO & Hotel Booking Preference */}
            <div className="mt-5 border-t border-slate-100 pt-4">
              <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#172B4D]">
                <Hotel className="h-3.5 w-3.5 text-[#20B8A9]" />
                OYO & Hotel Stay Booking Partner
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                {(
                  [
                    {
                      id: 'OYO',
                      title: 'OYO Partner Booking',
                      desc: `Express OYO check-in voucher for ${pkg.hotelDetails?.name}`,
                    },
                    {
                      id: 'Hotel',
                      title: 'Direct Hotel Booking',
                      desc: `Direct hotel reservation (${pkg.hotelCategory} · ${pkg.hotelDetails?.roomType})`,
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setHotelPartnerType(opt.id)}
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      hotelPartnerType === opt.id
                        ? 'border-[#20B8A9] bg-[#E6F7F5]/60 ring-2 ring-[#20B8A9]/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <p className="text-xs font-bold text-[#123B5D]">{opt.title}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Step 2: Traveler Details */}
          <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
            <h2 className="font-display text-lg font-bold text-[#123B5D]">
              2. Traveler Details
            </h2>
            <div className="mt-4 space-y-5">
              {travelers.map((t, idx) => (
                <div key={idx} className="rounded-2xl border border-slate-100 bg-[#F8FAFC] p-4">
                  <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#20B8A9]">
                    Traveler {idx + 1}
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <input
                      type="text"
                      required
                      value={t.fullName}
                      onChange={(e) => {
                        const copy = [...travelers];
                        copy[idx] = { ...copy[idx], fullName: e.target.value };
                        setTravelers(copy);
                      }}
                      placeholder="Full Name (as per ID)"
                      className="input-field sm:col-span-2"
                    />
                    <input
                      type="number"
                      required
                      min={1}
                      max={120}
                      value={t.age}
                      onChange={(e) => {
                        const copy = [...travelers];
                        copy[idx] = { ...copy[idx], age: Number(e.target.value) || 18 };
                        setTravelers(copy);
                      }}
                      placeholder="Age"
                      className="input-field"
                    />
                    <select
                      value={t.gender}
                      onChange={(e) => {
                        const copy = [...travelers];
                        copy[idx] = {
                          ...copy[idx],
                          gender: e.target.value as TravelerInput['gender'],
                        };
                        setTravelers(copy);
                      }}
                      className="input-field"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Step 3: Contact & Requests */}
          <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
            <h2 className="font-display text-lg font-bold text-[#123B5D]">
              3. Contact Information
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Contact Email</label>
                <input
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Phone / WhatsApp</label>
                <input
                  type="tel"
                  required
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+91 9876543210"
                  className="input-field"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold">
                  Special Requests (Dietary, Accessibility, Bed Preference)
                </label>
                <textarea
                  rows={2}
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  placeholder="Optional notes for our travel team..."
                  className="input-field"
                />
              </div>
            </div>

            {(pkg.addOnServices?.length || 0) > 0 && (
              <div className="mt-5 border-t border-slate-100 pt-5">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#123B5D]">
                  Optional Additional Experiences & Services
                </p>
                <div className="space-y-2.5">
                  {pkg.addOnServices?.map((svc) => {
                    const checked = selectedAddOns.includes(svc.name);
                    return (
                      <label
                        key={svc.name}
                        className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${
                          checked
                            ? 'border-[#20B8A9] bg-[#E6F7F5]/60'
                            : 'border-slate-200 bg-[#F8FAFC] hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setSelectedAddOns((prev) =>
                                e.target.checked
                                  ? [...prev, svc.name]
                                  : prev.filter((item) => item !== svc.name)
                              );
                            }}
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#20B8A9] focus:ring-[#20B8A9]"
                          />
                          <div>
                            <p className="text-xs font-bold text-[#123B5D]">{svc.name}</p>
                            {svc.description && (
                              <p className="text-[11px] text-slate-500">{svc.description}</p>
                            )}
                          </div>
                        </div>
                        <span className="shrink-0 text-xs font-extrabold text-[#123B5D]">
                          +{formatINR(svc.price)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Summary & PayzoPlus Checkout */}
        <aside className="lg:col-span-1">
          <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-card">
            <div className="flex gap-3 border-b border-slate-100 pb-4">
              <img
                src={pkg.images[0]}
                alt={pkg.title}
                onError={handleImageError}
                className="h-16 w-20 rounded-xl object-cover"
              />
              <div>
                <h3 className="font-display text-sm font-bold text-[#123B5D] line-clamp-2">
                  {pkg.title}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {pkg.days}D/{pkg.nights}N · {pkg.destinationName}
                </p>
              </div>
            </div>

            {/* Coupon Code */}
            <div className="mt-4">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#172B4D]">
                <Tag className="h-3.5 w-3.5 text-[#FF9F43]" />
                Have a Promo Coupon?
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="e.g. WANDER15"
                  className="input-field uppercase"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  disabled={applyingCoupon}
                  className="btn-outline px-4 text-xs"
                >
                  {applyingCoupon ? '...' : 'Apply'}
                </button>
              </div>
            </div>

            {/* Price Breakdown */}
            <div className="mt-5 space-y-2.5 rounded-2xl bg-[#F8FAFC] p-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>
                  {formatINR(pkg.pricePerPerson)} × {travelersCount}
                </span>
                <span>{formatINR(subtotal)}</span>
              </div>
              {addOnsTotal > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Additional Services ({selectedAddOns.length})</span>
                  <span>{formatINR(addOnsTotal)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>GST & Service Fees (5%)</span>
                <span>{formatINR(taxes)}</span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between font-semibold text-emerald-600">
                  <span>Coupon ({appliedCoupon.code})</span>
                  <span>-{formatINR(appliedCoupon.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2.5 font-display text-lg font-extrabold text-[#123B5D]">
                <span>Total Payable</span>
                <span>{formatINR(totalAmount)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !selectedDep || selectedDep.availableSeats < travelersCount}
              className="btn-accent mt-5 w-full py-3.5 text-base"
            >
              <CreditCard className="h-4 w-4" />
              {submitting ? 'Creating Booking...' : 'Confirm & Pay with PayzoPlus'}
            </button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="h-4 w-4 text-[#20B8A9]" />
              256-bit secured server-verified PayzoPlus checkout
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
