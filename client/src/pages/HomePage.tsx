import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search,
  Sparkles,
  ShieldCheck,
  Headphones,
  BadgePercent,
  Star,
  ArrowRight,
  Bot,
  Send,
  CheckCircle2,
  MapPin,
  Heart,
  Plane,
  Compass,
  Crown,
  Mountain,
  Users,
  CalendarClock,
  Sliders,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { Coupon, Destination, Review, TravelPackage } from '../types';
import DestinationCard from '../components/DestinationCard';
import PackageCard from '../components/PackageCard';
import { CardGridSkeleton } from '../components/StateViews';
import { useToast } from '../context/ToastContext';
import { handleImageError } from '../utils/format';

export default function HomePage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [trendingPackages, setTrendingPackages] = useState<TravelPackage[]>([]);
  const [offers, setOffers] = useState<Coupon[]>([]);
  const [testimonials, setTestimonials] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/destinations?popularOnly=true&limit=6'),
      api.get('/packages?trending=true&limit=6'),
      api.get('/offers'),
      api.get('/testimonials'),
    ])
      .then(([destRes, pkgRes, offersRes, testRes]) => {
        if (!active) return;
        setDestinations(destRes.data.destinations || []);
        setTrendingPackages(pkgRes.data.packages || []);
        setOffers(offersRes.data.offers || []);
        setTestimonials(testRes.data.testimonials || []);
      })
      .catch(() => {
        // Fallback gracefully handled by empty arrays
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/packages?q=${encodeURIComponent(q)}` : '/packages');
  };

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      const { data } = await api.post('/newsletter', { email: newsletterEmail.trim() });
      showToast(data.message || 'Subscribed successfully!', 'success');
      setNewsletterEmail('');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not subscribe right now'), 'error');
    } finally {
      setSubscribing(false);
    }
  };

  const openAiPrompt = (prompt?: string) => {
    window.dispatchEvent(new CustomEvent('open-wanderwise-ai', { detail: { prompt } }));
  };

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden bg-[#123B5D]">
        <img
          src="https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1800&q=80"
          alt="Majestic mountain peaks at golden hour"
          onError={handleImageError}
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#123B5D]/80 via-[#123B5D]/70 to-[#0C2942]/90" />

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-3xl"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-[#20B8A9] backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              AI-Powered Curated Indian Holidays
            </span>

            <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Your Next Adventure Starts Here.
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
              Discover unforgettable destinations across the Himalayas, royal heritage cities,
              emerald backwaters, and tropical islands—with transparent pricing, instant seat
              availability, and smart AI guidance.
            </p>

            {/* M3 Search Pill Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="mt-8 flex flex-col gap-3 rounded-[28px] bg-white p-2.5 shadow-2xl sm:flex-row sm:items-center sm:rounded-full"
            >
              <div className="flex flex-1 items-center gap-3 px-3">
                <Search className="h-5 w-5 shrink-0 text-[#20B8A9]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Where do you want to go? (e.g., Manali, Goa, Kashmir, Kerala)"
                  className="w-full py-2 text-sm text-[#172B4D] placeholder-slate-400 focus:outline-none"
                />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="btn-secondary flex-1 sm:flex-none">
                  Search Trips
                </button>
                <Link to="/packages" className="btn-primary flex-1 sm:flex-none">
                  Explore Packages
                </Link>
              </div>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-300">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#20B8A9]" />
                No hidden fees
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#20B8A9]" />
                PayzoPlus verified checkout
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#20B8A9]" />
                Instant itinerary comparison
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Popular Destinations */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#20B8A9]">
              Handpicked Escapes
            </span>
            <h2 className="mt-1 font-display text-3xl font-extrabold text-[#123B5D]">
              Popular Destinations
            </h2>
          </div>
          <Link
            to="/destinations"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#123B5D] hover:text-[#20B8A9]"
          >
            View all 10 destinations
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8">
          {loading ? (
            <CardGridSkeleton count={6} />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {destinations.map((dest) => (
                <DestinationCard key={dest._id} destination={dest} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 2b. Travel & Honeymoon Packages Categories */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-rose-500">
              Curated Travel Collections
            </span>
            <h2 className="mt-1 font-display text-3xl font-extrabold text-[#123B5D]">
              Travel & Honeymoon Packages
            </h2>
          </div>
          <Link
            to="/honeymoon"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose-600 hover:text-[#123B5D]"
          >
            Explore Honeymoon Specials
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          {[
            {
              title: 'Domestic Packages',
              desc: 'Kashmir, Manali, Goa & Kerala',
              to: '/packages?scope=Domestic',
              icon: Compass,
              tone: 'bg-[#E6F7F5] text-[#123B5D]',
            },
            {
              title: 'International Holidays',
              desc: 'Maldives, Bali & island retreats',
              to: '/packages?scope=International',
              icon: Plane,
              tone: 'bg-sky-50 text-sky-700',
            },
            {
              title: 'Honeymoon Specials',
              desc: 'Candlelight dinners & couple resorts',
              to: '/honeymoon',
              icon: Heart,
              tone: 'bg-rose-50 text-rose-600',
            },
            {
              title: 'Luxury Vacations',
              desc: '5-star villas & boutique palaces',
              to: '/packages?type=Luxury',
              icon: Crown,
              tone: 'bg-[#FFF4E8] text-[#FF9F43]',
            },
            {
              title: 'Adventure Tours',
              desc: 'Ladakh passes, rafting & snow treks',
              to: '/packages?type=Adventure',
              icon: Mountain,
              tone: 'bg-emerald-50 text-emerald-700',
            },
            {
              title: 'Family Vacations',
              desc: 'Comfort stays & kid-friendly sightseeing',
              to: '/packages?type=Family',
              icon: Users,
              tone: 'bg-indigo-50 text-indigo-700',
            },
            {
              title: 'Weekend Getaways',
              desc: '2–3 day express breaks',
              to: '/packages?type=Weekend%20Getaway',
              icon: CalendarClock,
              tone: 'bg-amber-50 text-amber-700',
            },
            {
              title: 'Custom Packages',
              desc: 'Tailored routes & flexible hotels',
              to: '/packages?type=Custom',
              icon: Sliders,
              tone: 'bg-slate-100 text-[#123B5D]',
            },
          ].map((cat) => (
            <Link
              key={cat.title}
              to={cat.to}
              className="m3-card group flex flex-col justify-between p-4 hover:-translate-y-0.5 hover:shadow-cardHover"
            >
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-2xl ${cat.tone}`}
              >
                <cat.icon className="h-5 w-5" />
              </span>
              <div className="mt-3">
                <h3 className="font-display text-sm font-bold text-[#123B5D] group-hover:text-[#20B8A9]">
                  {cat.title}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">{cat.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Trending Travel Packages */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#FF9F43]">
                Most Booked This Season
              </span>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-[#123B5D]">
                Trending Travel Packages
              </h2>
            </div>
            <Link
              to="/packages"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#123B5D] hover:text-[#20B8A9]"
            >
              Browse all packages
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8">
            {loading ? (
              <CardGridSkeleton count={6} />
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {trendingPackages.map((pkg) => (
                  <PackageCard key={pkg._id} pkg={pkg} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4. Exclusive Travel Offers */}
      {offers.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-[#FF9F43]">
              Limited-Time Savings
            </span>
            <h2 className="mt-1 font-display text-3xl font-extrabold text-[#123B5D]">
              Exclusive Travel Offers
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
              Apply verified promo codes directly at checkout to unlock instant savings.
            </p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {offers.slice(0, 3).map((offer) => (
              <div
                key={offer._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-card"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF4E8] px-3 py-1 text-xs font-bold text-[#FF9F43]">
                      <BadgePercent className="h-3.5 w-3.5" />
                      {offer.discountType === 'percentage'
                        ? `${offer.discountValue}% OFF`
                        : `₹${offer.discountValue} OFF`}
                    </span>
                    <span className="font-mono text-xs font-bold tracking-wider text-[#123B5D] rounded-lg bg-slate-100 px-2.5 py-1">
                      {offer.code}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-[#172B4D]">
                    {offer.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600">{offer.description}</p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-xs text-slate-500">
                    Min spend: ₹{offer.minBookingAmount.toLocaleString('en-IN')}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(offer.code);
                      showToast(`Coupon ${offer.code} copied!`, 'success');
                    }}
                    className="text-xs font-semibold text-[#20B8A9] hover:text-[#123B5D]"
                  >
                    Copy Code
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. Why Choose Us */}
      <section className="bg-[#123B5D] py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-[#20B8A9]">
              The WanderWise Promise
            </span>
            <h2 className="mt-1 font-display text-3xl font-extrabold">
              Why Travelers Choose Us
            </h2>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: ShieldCheck,
                title: 'Verified Stays & Transport',
                desc: 'Every hotel, houseboat, and cab partner is vetted for safety, comfort, and transparent inclusions.',
              },
              {
                icon: Bot,
                title: 'Database-Grounded AI',
                desc: 'Our AI assistant queries real-time seats, prices, and policies—never inventing imaginary quotes.',
              },
              {
                icon: BadgePercent,
                title: 'Side-by-Side Comparison',
                desc: 'Compare up to 4 packages objectively with transparent Best Value scoring.',
              },
              {
                icon: Headphones,
                title: '24/7 Trip Concierge',
                desc: 'Dedicated support from airport pickup to final drop-off, plus instant invoice & cancellation tools.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#20B8A9]/20 text-[#20B8A9]">
                  <item.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. AI Travel Assistant Promo Section */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card">
          <div className="grid items-center gap-8 p-8 lg:grid-cols-2 lg:p-12">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F7F5] px-3 py-1 text-xs font-bold text-[#123B5D]">
                <Bot className="h-4 w-4 text-[#20B8A9]" />
                Meet WanderWise AI Assistant
              </span>
              <h2 className="mt-4 font-display text-3xl font-extrabold text-[#123B5D]">
                Ask Anything About Budgets, Seasons, or Comparisons
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Not sure whether Manali or Kashmir fits your timeline? Want a 5-day trip under
                ₹15,000? Chat with our assistant anytime—every recommendation links directly to live
                database packages.
              </p>

              <div className="mt-6 flex flex-wrap gap-2">
                {[
                  'Suggest a 5-day trip under ₹15,000.',
                  'Which is better, Manali or Kashmir?',
                  'Show me the cheapest Goa packages.',
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => openAiPrompt(sample)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-[#123B5D] transition hover:border-[#20B8A9] hover:bg-[#E6F7F5]"
                  >
                    “{sample}”
                  </button>
                ))}
              </div>

              <div className="mt-7">
                <button
                  type="button"
                  onClick={() => openAiPrompt()}
                  className="btn-secondary"
                >
                  <Sparkles className="h-4 w-4" />
                  Launch AI Travel Assistant
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-[#F8FAFC] p-5">
              <div className="space-y-3">
                <div className="flex justify-end">
                  <div className="rounded-2xl rounded-tr-none bg-[#123B5D] px-4 py-2.5 text-xs text-white">
                    Suggest a 5-day trip under ₹15,000.
                  </div>
                </div>
                <div className="flex gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#20B8A9] text-white">
                    <Bot className="h-4 w-4" />
                  </span>
                  <div className="rounded-2xl rounded-tl-none border border-slate-200 bg-white p-3.5 text-xs leading-relaxed text-[#172B4D] shadow-sm">
                    <p className="font-semibold text-[#123B5D]">
                      Top verified 5-day options under ₹15,000/person:
                    </p>
                    <ul className="mt-2 space-y-1.5 text-slate-600">
                      <li className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#20B8A9]" />
                        <span>
                          <strong>Manali Snow & Solang Escape</strong> — ₹12,499 (4-Star, Meals
                          included)
                        </span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#20B8A9]" />
                        <span>
                          <strong>Kerala Backwaters & Munnar</strong> — ₹14,499 (Private
                          Houseboat)
                        </span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Customer Testimonials */}
      {testimonials.length > 0 && (
        <section className="bg-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-[#20B8A9]">
                Verified Traveler Stories
              </span>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-[#123B5D]">
                Loved by Explorers Across India
              </h2>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {testimonials.slice(0, 3).map((rev) => {
                const pkgObj =
                  rev.package && typeof rev.package === 'object' ? rev.package : null;
                return (
                  <div
                    key={rev._id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-100 bg-[#F8FAFC] p-6"
                  >
                    <div>
                      <div className="flex items-center gap-1 text-[#FF9F43]">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="h-4 w-4 fill-current" />
                        ))}
                      </div>
                      {rev.title && (
                        <h3 className="mt-3 font-display text-base font-bold text-[#172B4D]">
                          {rev.title}
                        </h3>
                      )}
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        “{rev.comment}”
                      </p>
                    </div>
                    <div className="mt-5 border-t border-slate-200 pt-4 text-xs">
                      <p className="font-bold text-[#123B5D]">
                        {rev.user?.name || 'Verified Traveler'}
                      </p>
                      {pkgObj && (
                        <Link
                          to={`/packages/${pkgObj.slug}`}
                          className="text-[#20B8A9] hover:underline"
                        >
                          {pkgObj.title}
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 8. Newsletter Subscription */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-r from-[#123B5D] to-[#1C517D] px-6 py-12 text-center text-white shadow-xl sm:px-12">
          <h2 className="font-display text-2xl font-extrabold sm:text-3xl">
            Get Early Access to Seasonal Deals & New Routes
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-200">
            Join thousands of smart travelers receiving handpicked offers and zero spam.
          </p>
          <form
            onSubmit={handleNewsletter}
            className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:flex-row"
          >
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white placeholder-slate-300 backdrop-blur-sm focus:border-[#20B8A9] focus:outline-none"
            />
            <button
              type="submit"
              disabled={subscribing}
              className="btn-accent px-6 py-3"
            >
              <Send className="h-4 w-4" />
              {subscribing ? 'Subscribing...' : 'Subscribe'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
