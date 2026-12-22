import { Link } from 'react-router-dom';
import { Calendar, ArrowRight, Star } from 'lucide-react';
import { Destination } from '../types';
import { formatINR, handleImageError } from '../utils/format';

export default function DestinationCard({ destination }: { destination: Destination }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-[24px] border border-slate-200/70 bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-cardHover">
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
        <img
          src={destination.image}
          alt={destination.name}
          onError={handleImageError}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#123B5D]/80 via-[#123B5D]/20 to-transparent" />
        <div className="absolute left-3 top-3 flex gap-2">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#123B5D]">
            {destination.category}
          </span>
          <span className="rounded-full bg-[#123B5D]/80 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
            {destination.region}
          </span>
        </div>
        <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white">
          <div>
            <h3 className="font-display text-xl font-extrabold">{destination.name}</h3>
            <p className="text-xs text-slate-200 line-clamp-1">{destination.tagline}</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-black/40 px-2 py-0.5 text-xs font-semibold">
            <Star className="h-3.5 w-3.5 fill-[#FF9F43] text-[#FF9F43]" />
            {destination.rating.toFixed(1)}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-sm text-slate-600 line-clamp-2">{destination.description}</p>

        <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-slate-600">
          <Calendar className="h-3.5 w-3.5 text-[#20B8A9]" />
          <span>Best time: {destination.bestTimeToVisit}</span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {destination.popularAttractions.slice(0, 3).map((attr) => (
            <span
              key={attr}
              className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
            >
              {attr}
            </span>
          ))}
        </div>

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <div>
              <span className="block text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                Starting From
              </span>
              <span className="font-display text-lg font-extrabold text-[#123B5D]">
                {formatINR(destination.startingPrice)}
              </span>
            </div>
            <Link
              to={`/packages?destination=${encodeURIComponent(destination.name)}`}
              className="btn-secondary px-4 py-2 text-xs sm:text-sm"
            >
              View Packages
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
