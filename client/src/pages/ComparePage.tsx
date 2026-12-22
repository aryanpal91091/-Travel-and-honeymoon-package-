import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Plus, Scale, Star, Trash2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { TravelPackage } from '../types';
import { useCompare } from '../context/CompareContext';
import { formatINR, handleImageError } from '../utils/format';
import { EmptyState } from '../components/StateViews';
import { useToast } from '../context/ToastContext';

export default function ComparePage() {
  const { compareItems, addToCompare, removeFromCompare, clearCompare } = useCompare();
  const { showToast } = useToast();

  const [allPackages, setAllPackages] = useState<TravelPackage[]>([]);
  const [comparedPackages, setComparedPackages] = useState<TravelPackage[]>([]);
  const [bestValueId, setBestValueId] = useState<string | null>(null);
  const [criteriaNote, setCriteriaNote] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api
      .get('/packages?limit=30')
      .then(({ data }) => setAllPackages(data.packages || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (compareItems.length < 2) {
      setComparedPackages([]);
      setBestValueId(null);
      return;
    }

    setLoading(true);
    const ids = compareItems.map((i) => i._id).join(',');
    api
      .get(`/packages/compare?ids=${ids}`)
      .then(({ data }) => {
        setComparedPackages(data.packages || []);
        setBestValueId(data.bestValueId || null);
        setCriteriaNote(data.criteriaNote || '');
      })
      .catch((err) => showToast(getApiErrorMessage(err, 'Comparison failed'), 'error'))
      .finally(() => setLoading(false));
  }, [compareItems, showToast]);

  const handleSelectPackage = (pkgId: string) => {
    const found = allPackages.find((p) => p._id === pkgId);
    if (!found) return;
    const res = addToCompare(found);
    if (!res.added && res.reason) {
      showToast(res.reason, 'info');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#20B8A9]">
            Side-by-Side Analysis
          </span>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-[#123B5D]">
            Compare Travel Packages
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Select 2 to 4 packages to compare pricing, stays, meals, transport, and transparent
            value scores.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                handleSelectPackage(e.target.value);
                e.target.value = '';
              }
            }}
            aria-label="Add package to compare"
            className="input-field w-auto min-w-[230px]"
          >
            <option value="">+ Add package to compare...</option>
            {allPackages
              .filter((p) => !compareItems.some((c) => c._id === p._id))
              .map((p) => (
                <option key={p._id} value={p._id}>
                  {p.title} ({formatINR(p.pricePerPerson)})
                </option>
              ))}
          </select>

          {compareItems.length > 0 && (
            <button type="button" onClick={clearCompare} className="btn-outline text-xs">
              Clear All
            </button>
          )}
        </div>
      </div>

      {compareItems.length < 2 ? (
        <div className="mt-10">
          <EmptyState
            title={
              compareItems.length === 0
                ? 'Select at least 2 packages to compare'
                : 'Add 1 more package to start comparing'
            }
            description="Use the dropdown above or click the Compare icon on any package card."
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <Link to="/packages" className="btn-primary">
                  <Plus className="h-4 w-4" />
                  Browse Packages
                </Link>
              </div>
            }
          />
        </div>
      ) : loading ? (
        <div className="mt-10 h-96 animate-pulse rounded-3xl bg-slate-200" />
      ) : (
        <div className="mt-8 space-y-4">
          {criteriaNote && (
            <div className="flex items-start gap-3 rounded-2xl border border-[#20B8A9]/30 bg-[#E6F7F5] p-4 text-xs text-[#123B5D]">
              <Award className="mt-0.5 h-4 w-4 shrink-0 text-[#20B8A9]" />
              <div>
                <strong className="font-semibold">Transparent Best Value Criteria:</strong>{' '}
                {criteriaNote}
              </div>
            </div>
          )}

          <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-card">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70">
                  <th className="w-48 p-4 font-display text-xs font-bold uppercase tracking-wider text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Scale className="h-4 w-4 text-[#20B8A9]" />
                      Comparison Field
                    </span>
                  </th>
                  {comparedPackages.map((pkg) => {
                    const isBest = pkg._id === bestValueId;
                    return (
                      <th key={pkg._id} className="min-w-[210px] p-4 align-top">
                        <div className="relative">
                          {isBest && (
                            <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-[#FF9F43] px-2.5 py-0.5 text-[11px] font-bold text-white">
                              <Award className="h-3 w-3" />
                              Best Value ({pkg.valueScore}/100)
                            </span>
                          )}
                          <div className="aspect-[16/9] overflow-hidden rounded-xl bg-slate-100">
                            <img
                              src={pkg.images[0]}
                              alt={pkg.title}
                              onError={handleImageError}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="mt-2.5 flex items-start justify-between gap-2">
                            <Link
                              to={`/packages/${pkg.slug}`}
                              className="font-display text-base font-bold text-[#123B5D] hover:text-[#20B8A9]"
                            >
                              {pkg.title}
                            </Link>
                            <button
                              type="button"
                              onClick={() => removeFromCompare(pkg._id)}
                              aria-label={`Remove ${pkg.title}`}
                              className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-500"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="p-4 font-semibold text-[#123B5D]">Destination</td>
                  {comparedPackages.map((p) => (
                    <td key={p._id} className="p-4 font-medium">{p.destinationName}</td>
                  ))}
                </tr>
                <tr className="bg-slate-50/40">
                  <td className="p-4 font-semibold text-[#123B5D]">Total Price / Person</td>
                  {comparedPackages.map((p) => (
                    <td key={p._id} className="p-4">
                      <span className="font-display text-lg font-extrabold text-[#123B5D]">
                        {formatINR(p.pricePerPerson)}
                      </span>
                      <span className="block text-xs text-slate-500">
                        ~{formatINR(p.pricePerDay)} / day
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#123B5D]">Duration</td>
                  {comparedPackages.map((p) => (
                    <td key={p._id} className="p-4">
                      {p.days} Days / {p.nights} Nights
                    </td>
                  ))}
                </tr>
                <tr className="bg-slate-50/40">
                  <td className="p-4 font-semibold text-[#123B5D]">Hotel Category</td>
                  {comparedPackages.map((p) => (
                    <td key={p._id} className="p-4">
                      <span className="font-semibold">{p.hotelCategory}</span>
                      <span className="block text-xs text-slate-500">{p.hotelDetails?.name}</span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#123B5D]">OYO & Hotel Booking</td>
                  {comparedPackages.map((p) => {
                    const isOyo = p.hotelBookingPartner?.startsWith('OYO');
                    return (
                      <td key={p._id} className="p-4">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            isOyo
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-[#E6F7F5] text-[#123B5D]'
                          }`}
                        >
                          {p.hotelBookingPartner || 'Direct Hotel Partner'}
                        </span>
                        <span className="mt-1 block text-xs text-slate-500">
                          {p.hotelDetails?.roomType || 'Deluxe Room'} · Instant Voucher
                        </span>
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#123B5D]">Meals</td>
                  {comparedPackages.map((p) => (
                    <td key={p._id} className="p-4">{p.mealsIncluded}</td>
                  ))}
                </tr>
                <tr className="bg-slate-50/40">
                  <td className="p-4 font-semibold text-[#123B5D]">Transportation</td>
                  {comparedPackages.map((p) => (
                    <td key={p._id} className="p-4 text-xs leading-relaxed">
                      {p.transportDetails?.mode}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#123B5D]">Sightseeing</td>
                  {comparedPackages.map((p) => (
                    <td key={p._id} className="p-4 text-xs text-slate-600">
                      {p.sightseeingDetails?.join(', ')}
                    </td>
                  ))}
                </tr>
                <tr className="bg-slate-50/40">
                  <td className="p-4 font-semibold text-[#123B5D]">Activities</td>
                  {comparedPackages.map((p) => (
                    <td key={p._id} className="p-4 text-xs text-slate-600">
                      {p.activities?.join(', ')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#123B5D]">Customer Rating</td>
                  {comparedPackages.map((p) => (
                    <td key={p._id} className="p-4">
                      <span className="inline-flex items-center gap-1 font-bold text-[#FF9F43]">
                        <Star className="h-4 w-4 fill-current" />
                        {p.rating.toFixed(1)}
                      </span>
                      <span className="ml-1.5 text-xs text-slate-500">
                        ({p.reviewsCount} reviews)
                      </span>
                    </td>
                  ))}
                </tr>
                <tr className="bg-slate-50/40">
                  <td className="p-4 font-semibold text-[#123B5D]">Included Facilities</td>
                  {comparedPackages.map((p) => (
                    <td key={p._id} className="p-4">
                      <ul className="space-y-1 text-xs text-slate-600">
                        {p.includedFacilities.map((f) => (
                          <li key={f}>• {f}</li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#123B5D]">Action</td>
                  {comparedPackages.map((p) => (
                    <td key={p._id} className="p-4">
                      <Link to={`/packages/${p.slug}`} className="btn-primary w-full text-xs">
                        View & Book
                      </Link>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
