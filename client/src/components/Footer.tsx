import { Link } from 'react-router-dom';
import { Compass, Mail, Phone, MapPin, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="no-print border-t border-slate-200 bg-[#123B5D] text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link to="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
                <Compass className="h-5 w-5 text-[#20B8A9]" />
              </span>
              <span className="font-display text-lg font-extrabold text-white">
                WanderWise <span className="text-[#20B8A9]">AI</span>
              </span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              Smart travel package discovery, transparent comparisons, real-time seat
              reservations, and AI-guided itinerary planning across India’s finest destinations.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[#20B8A9]">
              <ShieldCheck className="h-4 w-4" />
              Verified Pricing & PayzoPlus Secured
            </div>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              <li>
                <Link to="/destinations" className="hover:text-[#20B8A9] transition">
                  Popular Destinations
                </Link>
              </li>
              <li>
                <Link to="/packages" className="hover:text-[#20B8A9] transition">
                  Travel Packages
                </Link>
              </li>
              <li>
                <Link to="/compare" className="hover:text-[#20B8A9] transition">
                  Compare Packages
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#20B8A9] transition">
                  About WanderWise AI
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#20B8A9] transition">
                  Contact & FAQs
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Top Destinations
            </h3>
            <ul className="mt-4 grid grid-cols-2 gap-2.5 text-sm text-slate-300">
              {[
                { name: 'Manali', slug: 'manali' },
                { name: 'Goa', slug: 'goa' },
                { name: 'Kashmir', slug: 'kashmir' },
                { name: 'Kerala', slug: 'kerala' },
                { name: 'Jaipur', slug: 'jaipur' },
                { name: 'Ladakh', slug: 'ladakh' },
                { name: 'Udaipur', slug: 'udaipur' },
                { name: 'Andaman', slug: 'andaman' },
              ].map((d) => (
                <li key={d.slug}>
                  <Link
                    to={`/destinations/${d.slug}`}
                    className="hover:text-[#20B8A9] transition"
                  >
                    {d.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              24/7 Traveler Desk
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#20B8A9]" />
                <span>palaryan7546@gmail.com</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#20B8A9]" />
                <span>
                  +91 91091 63433 / +91 94069 23870 (Toll Free)
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#20B8A9]" />
                <span>23/11 MIG Colony, Near LIG Square, Indore (M.P.)</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} WanderWise AI Technologies Pvt. Ltd. All rights reserved.</p>
          <div className="flex gap-6">
            <Link to="/contact" className="hover:text-white">
              Cancellation Policy
            </Link>
            <Link to="/about" className="hover:text-white">
              Privacy & Security
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
