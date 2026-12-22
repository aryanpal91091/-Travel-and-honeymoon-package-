import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgePercent,
  Heart,
  MessageCircle,
  Send,
  Sparkles,
  Sun,
  Utensils,
  Waves,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { TravelPackage } from '../types';
import PackageCard from '../components/PackageCard';
import { CardGridSkeleton, EmptyState, ErrorState } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { handleImageError } from '../utils/format';

const HONEYMOON_EXPERIENCES = [
  {
    icon: Utensils,
    title: 'Candlelight Dinners',
    desc: 'Beachfront sandbank & lakeside candlelit couple dining.',
  },
  {
    icon: Waves,
    title: 'Private Beach & Lagoon',
    desc: 'Overwater villas in Maldives, Havelock & South Goa.',
  },
  {
    icon: Sun,
    title: 'Romantic Sightseeing',
    desc: 'Dal Lake sunset shikaras, Uluwatu cliffs & Lake Pichola cruises.',
  },
  {
    icon: Sparkles,
    title: 'Custom Couple Itineraries',
    desc: 'Tailored pace, couple spa rituals & flower-decorated suites.',
  },
];

export default function HoneymoonPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [packages, setPackages] = useState<TravelPackage[]>([]);
  const [scopeFilter, setScopeFilter] = useState<'All' | 'Domestic' | 'International'>('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [enquiry, setEnquiry] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    destination: 'Maldives',
    travelDate: '',
    budget: '₹50,000 – ₹1,50,000',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadHoneymoonPackages = () => {
    setLoading(true);
    setError(null);
    api
      .get('/packages', {
        params: {
          honeymoonOnly: 'true',
          travelScope: scopeFilter !== 'All' ? scopeFilter : undefined,
          limit: 20,
        },
      })
      .then(({ data }) => setPackages(data.packages || []))
      .catch((err) => setError(getApiErrorMessage(err, 'Unable to load honeymoon packages')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadHoneymoonPackages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeFilter]);

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/enquiries', {
        ...enquiry,
        enquiryType: 'Honeymoon',
        subject: `Personalized Honeymoon Enquiry – ${enquiry.destination}`,
      });
      showToast(data.message || 'Honeymoon enquiry sent!', 'success');
      setEnquiry((prev) => ({ ...prev, message: '', travelDate: '' }));
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not submit enquiry'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappText = encodeURIComponent(
    `Hi WanderWise AI! I'm interested in a customized honeymoon package (${enquiry.destination}, Budget: ${enquiry.budget}).`
  );

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-[#123B5D] text-white">
        <img
          src="https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=1800&q=80"
          alt="Maldives overwater honeymoon villas"
          onError={handleImageError}
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#123B5D]/95 via-[#123B5D]/75 to-[#0C2942]/60" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-22 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-rose-500/20 px-4 py-1.5 text-xs font-bold text-rose-200 backdrop-blur-sm">
            <Heart className="h-3.5 w-3.5 fill-current text-rose-400" />
            Special Honeymoon & Couple Collection
          </span>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-extrabold sm:text-5xl">
            Romantic Escapes Crafted Just for Two
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
            From overwater villas in the Maldives and jungle pool suites in Bali to Dal Lake
            houseboats and South Goa beachfront resorts—complete with candlelight dinners and
            custom couple experiences.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText('HONEYMOON20');
                showToast('Coupon HONEYMOON20 copied (20% off up to ₹6,000)!', 'success');
              }}
              className="btn-accent"
            >
              <BadgePercent className="h-4 w-4" />
              Copy Code: HONEYMOON20 (20% OFF)
            </button>
            <a
              href="#honeymoon-enquiry"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              Request Custom Itinerary
            </a>
          </div>
        </div>
      </section>

      {/* Romantic Experience Highlights */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {HONEYMOON_EXPERIENCES.map((item) => (
            <div key={item.title} className="m3-card p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
                <item.icon className="h-5 w-5" />
              </span>
              <h2 className="mt-3 font-display text-base font-bold text-[#123B5D]">
                {item.title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Curated Honeymoon Packages Grid */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-rose-500">
              Couple-Friendly Resorts & Stays
            </span>
            <h2 className="mt-1 font-display text-3xl font-extrabold text-[#123B5D]">
              Honeymoon & Luxury Couple Packages
            </h2>
          </div>

          <div className="flex gap-2">
            {(['All', 'Domestic', 'International'] as const).map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => setScopeFilter(sc)}
                className={`m3-chip ${
                  scopeFilter === sc
                    ? 'border-[#123B5D] bg-[#123B5D] text-white'
                    : 'border-slate-200 bg-white text-[#172B4D]'
                }`}
              >
                {sc}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8">
          {loading ? (
            <CardGridSkeleton count={3} />
          ) : error ? (
            <ErrorState message={error} onRetry={loadHoneymoonPackages} />
          ) : packages.length === 0 ? (
            <EmptyState
              title="No honeymoon packages in this filter"
              description="Try switching between Domestic and International escapes."
              action={
                <Link to="/packages" className="btn-primary">
                  Browse All Packages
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

      {/* Personalized Honeymoon Enquiry Form */}
      <section id="honeymoon-enquiry" className="bg-white py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="m3-card p-6 sm:p-10">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#20B8A9]">
                  Bespoke Romance Planning
                </span>
                <h2 className="mt-1 font-display text-2xl font-extrabold text-[#123B5D]">
                  Personalized Honeymoon Enquiry
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Tell us your dream destination and our specialists will craft a private
                  itinerary with special couple discounts.
                </p>
              </div>
              <a
                href={`https://wa.me/919109163433?text=${whatsappText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp Planner
              </a>
            </div>

            <form onSubmit={handleEnquirySubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={enquiry.name}
                  onChange={(e) => setEnquiry({ ...enquiry, name: e.target.value })}
                  placeholder="Couple / Primary Traveler Name"
                  className="input-field"
                />
                <input
                  type="email"
                  required
                  value={enquiry.email}
                  onChange={(e) => setEnquiry({ ...enquiry, email: e.target.value })}
                  placeholder="Email Address"
                  className="input-field"
                />
                <input
                  type="tel"
                  required
                  value={enquiry.phone}
                  onChange={(e) => setEnquiry({ ...enquiry, phone: e.target.value })}
                  placeholder="Phone / WhatsApp Number"
                  className="input-field"
                />
                <select
                  value={enquiry.destination}
                  onChange={(e) => setEnquiry({ ...enquiry, destination: e.target.value })}
                  className="input-field"
                >
                  {[
                    'Maldives',
                    'Bali',
                    'Kashmir',
                    'Andaman',
                    'South Goa',
                    'Kerala',
                    'Udaipur',
                    'Custom Multi-City',
                  ].map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={enquiry.travelDate}
                  onChange={(e) => setEnquiry({ ...enquiry, travelDate: e.target.value })}
                  placeholder="Preferred Travel Month / Dates"
                  className="input-field"
                />
                <select
                  value={enquiry.budget}
                  onChange={(e) => setEnquiry({ ...enquiry, budget: e.target.value })}
                  className="input-field"
                >
                  <option value="Under ₹40,000">Under ₹40,000 (Couple)</option>
                  <option value="₹40,000 – ₹80,000">₹40,000 – ₹80,000 (Couple)</option>
                  <option value="₹50,000 – ₹1,50,000">₹50,000 – ₹1,50,000 (Couple)</option>
                  <option value="₹1,50,000+ Luxury">₹1,50,000+ Luxury</option>
                </select>
              </div>
              <textarea
                rows={3}
                required
                minLength={10}
                value={enquiry.message}
                onChange={(e) => setEnquiry({ ...enquiry, message: e.target.value })}
                placeholder="Share preferences (overwater villa, candlelight dinner, private beach, room decor, flight help)..."
                className="input-field"
              />
              <button type="submit" disabled={submitting} className="btn-primary px-7">
                <Send className="h-4 w-4" />
                {submitting ? 'Submitting Enquiry...' : 'Submit Honeymoon Enquiry'}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
