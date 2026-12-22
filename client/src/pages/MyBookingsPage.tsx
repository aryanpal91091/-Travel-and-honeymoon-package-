import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Calendar,
  CreditCard,
  Download,
  Hotel,
  Printer,
  XCircle,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { Booking } from '../types';
import { formatDate, formatINR, handleImageError } from '../utils/format';
import { initiatePayzoPlusCheckout } from '../utils/payzoplus';
import { EmptyState, ErrorState } from '../components/StateViews';
import { useToast } from '../context/ToastContext';
import BottomSheetModal from '../components/BottomSheetModal';

export default function MyBookingsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'upcoming' | 'past' | 'all'>('all');
  const [invoiceBooking, setInvoiceBooking] = useState<Booking | null>(null);
  const [confirmCancelBooking, setConfirmCancelBooking] = useState<Booking | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/bookings/my');
      setBookings(data.bookings || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to fetch your bookings'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = async (booking: Booking) => {
    setCancellingId(booking._id);
    try {
      const { data } = await api.patch(`/bookings/${booking._id}/cancel`, {
        reason: 'Cancelled by traveler from My Bookings dashboard',
      });
      showToast(data.message, 'success');
      setConfirmCancelBooking(null);
      await loadBookings();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Unable to cancel booking'), 'error');
    } finally {
      setCancellingId(null);
    }
  };

  const handleRetryPayment = async (booking: Booking) => {
    await initiatePayzoPlusCheckout({
      bookingId: booking._id,
      packageTitle: booking.package?.title || 'Travel Package',
      onVerified: () => {
        showToast('PayzoPlus payment verified & booking confirmed!', 'success');
        loadBookings();
      },
      onPendingOrFailed: (msg) => {
        showToast(msg, 'error');
      },
    });
  };

  const now = new Date();
  const filteredBookings = bookings.filter((b) => {
    const dep = new Date(b.departureDate);
    if (tab === 'upcoming') return dep >= now && b.status !== 'Cancelled';
    if (tab === 'past') return dep < now || b.status === 'Completed';
    return true;
  });

  const statusBadge = (status: string) => {
    switch (status) {
      case 'Confirmed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Pending':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Cancelled':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'Completed':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#20B8A9]">
            Traveler Dashboard
          </span>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-[#123B5D]">
            My Bookings
          </h1>
        </div>

        <div className="flex gap-2 rounded-2xl border border-slate-200 bg-white p-1.5">
          {(
            [
              { id: 'all', label: `All (${bookings.length})` },
              { id: 'upcoming', label: 'Upcoming' },
              { id: 'past', label: 'Past Trips' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition ${tab === item.id
                  ? 'bg-[#123B5D] text-white'
                  : 'text-slate-600 hover:bg-slate-50'
                }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8">
        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="h-40 animate-pulse rounded-3xl bg-slate-200" />
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={loadBookings} />
        ) : filteredBookings.length === 0 ? (
          <EmptyState
            title="No bookings found in this view"
            description="Ready for your next adventure? Explore curated mountain, beach, and heritage tours."
            action={
              <Link to="/packages" className="btn-primary">
                <Briefcase className="h-4 w-4" />
                Browse Packages
              </Link>
            }
          />
        ) : (
          <div className="space-y-5">
            {filteredBookings.map((booking) => (
              <article
                key={booking._id}
                className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-6"
              >
                <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                  <div className="flex gap-4">
                    <img
                      src={booking.package?.images?.[0]}
                      alt={booking.package?.title}
                      onError={handleImageError}
                      className="h-24 w-28 shrink-0 rounded-2xl object-cover"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#123B5D]">
                          {booking.bookingId}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadge(
                            booking.status
                          )}`}
                        >
                          {booking.status}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                          Payment: {booking.paymentStatus}
                        </span>
                      </div>

                      <Link
                        to={`/packages/${booking.package?.slug}`}
                        className="mt-1.5 block font-display text-lg font-bold text-[#172B4D] hover:text-[#20B8A9]"
                      >
                        {booking.package?.title}
                      </Link>

                      <div className="mt-1.5 flex flex-wrap gap-4 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-[#20B8A9]" />
                          Departure: {formatDate(booking.departureDate)}
                        </span>
                        <span>{booking.travelersCount} Traveler(s)</span>
                        {booking.payment?.transactionId && (
                          <span className="font-mono">
                            Txn: {booking.payment.transactionId}
                          </span>
                        )}
                      </div>

                      {/* Dedicated OYO & Hotel Booking Column / Summary */}
                      <div className="mt-2.5 inline-flex flex-wrap items-center gap-2 rounded-xl border border-slate-100 bg-[#F8FAFC] px-3 py-1.5 text-xs">
                        <Hotel className="h-3.5 w-3.5 text-[#20B8A9]" />
                        <span className="font-bold text-[#123B5D]">
                          OYO & Hotel Booking:
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${booking.hotelBooking?.partnerType === 'OYO'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-[#E6F7F5] text-[#123B5D]'
                            }`}
                        >
                          {booking.hotelBooking?.partnerType || 'Hotel'}
                        </span>
                        <span className="text-slate-700">
                          {booking.hotelBooking?.hotelName ||
                            booking.package?.hotelDetails?.name ||
                            'Partner Hotel'}
                        </span>
                        {booking.hotelBooking?.voucherCode && (
                          <span className="font-mono text-[11px] font-semibold text-slate-500">
                            ({booking.hotelBooking.voucherCode} · {booking.hotelBooking.status})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-start gap-3 border-t border-slate-100 pt-4 md:items-end md:border-t-0 md:pt-0">
                    <div className="text-left md:text-right">
                      <span className="text-xs text-slate-500">Total Amount</span>
                      <p className="font-display text-xl font-extrabold text-[#123B5D]">
                        {formatINR(booking.pricing?.totalAmount)}
                      </p>
                      {booking.status === 'Cancelled' && (booking.refundAmount || 0) > 0 && (
                        <span className="text-xs font-semibold text-emerald-600">
                          Refunded: {formatINR(booking.refundAmount)}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setInvoiceBooking(booking)}
                        className="btn-outline px-3.5 py-2 text-xs"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Invoice
                      </button>

                      {booking.status === 'Pending' && booking.paymentStatus !== 'Paid' && (
                        <button
                          type="button"
                          onClick={() => handleRetryPayment(booking)}
                          className="btn-accent px-3.5 py-2 text-xs"
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          Pay Now
                        </button>
                      )}

                      {(booking.status === 'Pending' || booking.status === 'Confirmed') && (
                        <button
                          type="button"
                          disabled={cancellingId === booking._id}
                          onClick={() => setConfirmCancelBooking(booking)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {cancellingId === booking._id ? 'Cancelling...' : 'Cancel'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Printable Invoice M3 Bottom Sheet / Dialog */}
      <BottomSheetModal
        open={Boolean(invoiceBooking)}
        onClose={() => setInvoiceBooking(null)}
        title="Tax & Booking Invoice"
        maxWidthClass="sm:max-w-2xl"
        headerActions={
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-primary min-h-[36px] px-4 py-1.5 text-xs"
          >
            <Printer className="h-4 w-4" />
            Print / PDF
          </button>
        }
      >
        {invoiceBooking && (
          <div className="space-y-6 text-sm">
            <div className="flex justify-between">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-[#123B5D]">
                  WanderWise AI
                </h2>
                <p className="text-xs text-slate-500">
                  Indiranagar, Bengaluru · concierge@wanderwise.ai
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono font-bold text-[#123B5D]">{invoiceBooking.bookingId}</p>
                <p className="text-xs text-slate-500">
                  Booked: {formatDate(invoiceBooking.createdAt)}
                </p>
              </div>
            </div>

            <div className="grid gap-4 rounded-2xl bg-[#F8FAFC] p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Trip Details</p>
                <p className="mt-1 font-semibold text-[#172B4D]">
                  {invoiceBooking.package?.title}
                </p>
                <p className="text-xs text-slate-600">
                  Departure: {formatDate(invoiceBooking.departureDate)}
                </p>
                <p className="text-xs text-slate-600">
                  {invoiceBooking.package?.days}D / {invoiceBooking.package?.nights}N
                </p>
                <p className="mt-1 text-xs font-semibold text-[#123B5D]">
                  OYO & Hotel Stay: {invoiceBooking.hotelBooking?.partnerType || 'Hotel'} —{' '}
                  {invoiceBooking.hotelBooking?.hotelName ||
                    invoiceBooking.package?.hotelDetails?.name}{' '}
                  ({invoiceBooking.hotelBooking?.voucherCode || 'Pending'})
                </p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Payment & Contact</p>
                <p className="mt-1 text-xs text-slate-700">{invoiceBooking.contactEmail}</p>
                <p className="text-xs text-slate-700">{invoiceBooking.contactPhone}</p>
                <p className="mt-1 text-xs font-semibold text-[#20B8A9]">
                  Status: {invoiceBooking.status} ({invoiceBooking.paymentStatus})
                </p>
                {invoiceBooking.payment?.transactionId && (
                  <p className="font-mono text-[11px] text-slate-500">
                    Txn ID: {invoiceBooking.payment.transactionId}
                  </p>
                )}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold uppercase text-slate-400">Travelers</p>
              <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
                {invoiceBooking.travelers.map((t, idx) => (
                  <div key={idx} className="flex justify-between px-4 py-2.5 text-xs">
                    <span className="font-semibold text-[#172B4D]">{t.fullName}</span>
                    <span className="text-slate-500">
                      {t.age} yrs · {t.gender}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-4">
              <div className="flex justify-between text-slate-600">
                <span>
                  Package Fare ({formatINR(invoiceBooking.pricing.pricePerPerson)} ×{' '}
                  {invoiceBooking.travelersCount})
                </span>
                <span>{formatINR(invoiceBooking.pricing.subtotal)}</span>
              </div>
              {(invoiceBooking.pricing.addOnsTotal || 0) > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>
                    Additional Services (
                    {invoiceBooking.additionalServices?.map((s) => s.name).join(', ')})
                  </span>
                  <span>{formatINR(invoiceBooking.pricing.addOnsTotal)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Taxes & Service Fees (5% GST)</span>
                <span>{formatINR(invoiceBooking.pricing.taxesAndFees)}</span>
              </div>
              {invoiceBooking.pricing.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Promo Discount ({invoiceBooking.pricing.couponCode})</span>
                  <span>-{formatINR(invoiceBooking.pricing.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2 font-display text-lg font-extrabold text-[#123B5D]">
                <span>Total Amount</span>
                <span>{formatINR(invoiceBooking.pricing.totalAmount)}</span>
              </div>
            </div>
          </div>
        )}
      </BottomSheetModal>

      {/* Cancel Booking Confirmation Bottom Sheet / Dialog */}
      <BottomSheetModal
        open={Boolean(confirmCancelBooking)}
        onClose={() => setConfirmCancelBooking(null)}
        title="Cancel This Booking?"
        maxWidthClass="sm:max-w-md"
      >
        {confirmCancelBooking && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-slate-600">
              You are about to cancel booking{' '}
              <span className="font-mono font-bold text-[#123B5D]">
                {confirmCancelBooking.bookingId}
              </span>{' '}
              for <strong>{confirmCancelBooking.package?.title}</strong>. Reserved seats and your
              OYO/Hotel stay voucher will be released immediately per policy.
            </p>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmCancelBooking(null)}
                className="btn-outline flex-1"
              >
                Keep Trip
              </button>
              <button
                type="button"
                disabled={cancellingId === confirmCancelBooking._id}
                onClick={() => handleCancel(confirmCancelBooking)}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
              >
                {cancellingId === confirmCancelBooking._id ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        )}
      </BottomSheetModal>
    </div>
  );
}
