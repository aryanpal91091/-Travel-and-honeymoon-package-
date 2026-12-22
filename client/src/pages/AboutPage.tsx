import { Link } from 'react-router-dom';
import { Bot, Compass, Globe2, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { handleImageError } from '../utils/format';

export default function AboutPage() {
  return (
    <div>
      <section className="bg-[#123B5D] py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-[#20B8A9]">
            <Compass className="h-4 w-4" />
            Our Story & Architecture
          </span>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-extrabold sm:text-5xl">
            Making Smart, Transparent Travel Effortless Across India
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-200">
            WanderWise AI combines curated local hospitality with real-time seat inventory,
            side-by-side Best Value comparisons, and a database-grounded AI assistant that never
            hallucinates prices or availability.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="overflow-hidden rounded-3xl shadow-card">
            <img
              src="https://images.unsplash.com/photo-1589793907316-f94025b46850?auto=format&fit=crop&w=1200&q=80"
              alt="Ladakh mountain valley"
              onError={handleImageError}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="space-y-5">
            <h2 className="font-display text-3xl font-extrabold text-[#123B5D]">
              Built for Modern Explorers
            </h2>
            <p className="text-slate-600 leading-relaxed">
              Planning a multi-day trip shouldn’t mean guessing hidden taxes, comparing messy PDFs,
              or waiting hours for agent callbacks. Every package on WanderWise AI displays exact
              hotel categories, meal inclusions, transport modes, and live departure seat counts.
            </p>
            <div className="grid gap-4 sm:grid-cols-2 pt-2">
              {[
                { icon: ShieldCheck, title: 'Verified Partners', desc: 'Hand-vetted 3★ to 5★ stays & boutique camps' },
                { icon: Bot, title: 'Grounded AI', desc: 'Answers backed directly by live MongoDB catalog' },
                { icon: Globe2, title: '10+ Iconic Regions', desc: 'Himalayas, Rajasthan, Kerala, Goa & Andaman' },
                { icon: Users, title: 'Transparent Pricing', desc: 'Clear 5% GST breakdown & instant coupons' },
              ].map((item) => (
                <div key={item.title} className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
                  <item.icon className="h-5 w-5 text-[#20B8A9]" />
                  <h3 className="mt-2 font-display text-sm font-bold text-[#123B5D]">{item.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">{item.desc}</p>
                </div>
              ))}
            </div>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link to="/packages" className="btn-primary">
                <Sparkles className="h-4 w-4" />
                Explore Packages
              </Link>
              <Link to="/contact" className="btn-outline">
                Talk to Our Team
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
