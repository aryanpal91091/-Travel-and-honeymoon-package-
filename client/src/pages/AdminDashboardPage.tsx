import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Briefcase,
  Check,
  Edit3,
  IndianRupee,
  MapPin,
  MessageSquare,
  Package as PackageIcon,
  Plus,
  Search,
  ShieldCheck,
  Tag,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { Booking, Coupon, CustomerEnquiry, Destination, Review, TravelPackage } from '../types';
import { formatDate, formatINR } from '../utils/format';
import { useToast } from '../context/ToastContext';

type Tab = 'overview' | 'destinations' | 'packages' | 'bookings' | 'users' | 'offers' | 'reviews' | 'enquiries';

interface AdminStats {
  totalUsers: number;
  totalDestinations: number;
  totalPackages: number;
  totalBookings: number;
  totalRevenue: number;
  pendingBookings: number;
  statusBreakdown: { _id: string; count: number }[];
  monthlyRevenue: { label: string; revenue: number; bookings: number }[];
  recentTransactions: {
    _id: string;
    gateway?: string;
    payzoplusOrderId: string;
    transactionId?: string;
    amount: number;
    status: string;
    createdAt: string;
    user?: { name: string; email: string };
    booking?: { bookingId: string; status: string };
  }[];
}

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  isActive: boolean;
  bookingsCount: number;
  totalSpent: number;
  createdAt: string;
}

export default function AdminDashboardPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<Tab>('overview');
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [packages, setPackages] = useState<TravelPackage[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [enquiries, setEnquiries] = useState<CustomerEnquiry[]>([]);

  // Filters / Pagination
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('All');
  const [bookingPage, setBookingPage] = useState(1);
  const [bookingTotalPages, setBookingTotalPages] = useState(1);
  const [userSearch, setUserSearch] = useState('');

  // Modal states
  const [destModalOpen, setDestModalOpen] = useState(false);
  const [editingDest, setEditingDest] = useState<Destination | null>(null);
  const [destForm, setDestForm] = useState({
    name: '',
    tagline: '',
    description: '',
    region: 'Himalayas',
    category: 'Mountains',
    image: '',
    startingPrice: 9999,
    bestTimeToVisit: 'October to March',
    popularAttractions: '',
    isPopular: true,
  });

  const [pkgModalOpen, setPkgModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<TravelPackage | null>(null);
  const [pkgForm, setPkgForm] = useState({
    title: '',
    destination: '',
    description: '',
    image: '',
    days: 4,
    nights: 3,
    pricePerPerson: 11999,
    originalPrice: 14999,
    hotelCategory: '4-Star',
    hotelBookingPartner: 'Direct Hotel Partner',
    packageType: 'Family',
    travelScope: 'Domestic',
    isHoneymoonSpecial: false,
    honeymoonPerks: '',
    itineraryText: 'Arrival & Local Check-in | Meet our local representative and check in.',
    hotelName: 'Grand Heritage Resort',
    hotelLocation: 'City Center',
    transportMode: 'Private AC SUV',
    pickupDrop: 'Airport & Railway Station',
    localTransfers: 'Private AC Vehicle',
    mealsIncluded: 'Daily Breakfast & Dinner',
    includedFacilities: 'Accommodation, Breakfast & Dinner, Sightseeing Cab',
    excludedFacilities: 'Airfare, Personal Expenses',
    departureDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    totalSeats: 20,
    availableSeats: 20,
    isTrending: false,
  });

  const [couponForm, setCouponForm] = useState({
    code: '',
    title: '',
    description: '',
    discountType: 'percentage' as 'percentage' | 'flat',
    discountValue: 10,
    maxDiscount: 2500,
    minBookingAmount: 5000,
    expiryDate: new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10),
  });

  const [selectedUserBookings, setSelectedUserBookings] = useState<{
    user: AdminUserRow;
    bookings: Booking[];
  } | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, destRes, pkgRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/destinations?limit=50'),
        api.get('/packages?limit=50&includeInactive=true'),
      ]);
      setStats(statsRes.data.stats);
      setDestinations(destRes.data.destinations || []);
      setPackages(pkgRes.data.packages || []);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load admin overview'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const loadBookings = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/bookings', {
        params: {
          q: bookingSearch,
          status: bookingStatusFilter,
          page: bookingPage,
          limit: 10,
        },
      });
      setBookings(data.bookings || []);
      setBookingTotalPages(data.pagination?.pages || 1);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load bookings'), 'error');
    }
  }, [bookingSearch, bookingStatusFilter, bookingPage, showToast]);

  const loadUsers = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/users', { params: { q: userSearch, limit: 30 } });
      setUsers(data.users || []);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load users'), 'error');
    }
  }, [userSearch, showToast]);

  const loadCoupons = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/coupons');
      setCoupons(data.coupons || []);
    } catch {
      // handled
    }
  }, []);

  const loadReviews = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/reviews');
      setReviews(data.reviews || []);
    } catch {
      // handled
    }
  }, []);

  const loadEnquiries = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/messages');
      setEnquiries(data.messages || []);
    } catch {
      // handled
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (tab === 'bookings') loadBookings();
    if (tab === 'users') loadUsers();
    if (tab === 'offers') loadCoupons();
    if (tab === 'reviews') loadReviews();
    if (tab === 'enquiries') loadEnquiries();
  }, [tab, loadBookings, loadUsers, loadCoupons, loadReviews, loadEnquiries]);

  const handleImageUpload = async (
    file: File,
    onUrl: (url: string) => void
  ) => {
    const fd = new FormData();
    fd.append('image', file);
    try {
      const { data } = await api.post('/admin/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      onUrl(data.url);
      showToast('Image uploaded!', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Image upload failed'), 'error');
    }
  };

  const handleSaveDestination = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...destForm,
      startingPrice: Number(destForm.startingPrice),
      popularAttractions: destForm.popularAttractions
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };
    try {
      if (editingDest) {
        await api.put(`/admin/destinations/${editingDest._id}`, payload);
        showToast('Destination updated', 'success');
      } else {
        await api.post('/admin/destinations', payload);
        showToast('Destination added', 'success');
      }
      setDestModalOpen(false);
      loadOverview();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not save destination'), 'error');
    }
  };

  const handleDeleteDestination = async (id: string) => {
    if (!window.confirm('Delete this destination?')) return;
    try {
      await api.delete(`/admin/destinations/${id}`);
      showToast('Destination deleted', 'success');
      loadOverview();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Cannot delete destination'), 'error');
    }
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedItinerary = pkgForm.itineraryText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, index) => {
        const [titlePart, ...descParts] = line.split('|');
        return {
          day: index + 1,
          title: (titlePart || `Day ${index + 1}`).trim(),
          description: (descParts.join('|') || 'Sightseeing and leisure stay.').trim(),
          meals: ['Breakfast'],
          stay: pkgForm.hotelName,
        };
      });

    const payload = {
      title: pkgForm.title,
      destination: pkgForm.destination || destinations[0]?._id,
      description: pkgForm.description,
      images: [pkgForm.image],
      days: Number(pkgForm.days),
      nights: Number(pkgForm.nights),
      pricePerPerson: Number(pkgForm.pricePerPerson),
      originalPrice: Number(pkgForm.originalPrice),
      hotelCategory: pkgForm.hotelCategory,
      hotelBookingPartner: pkgForm.hotelBookingPartner,
      packageType: pkgForm.packageType,
      travelScope: pkgForm.travelScope,
      isHoneymoonSpecial: pkgForm.isHoneymoonSpecial || pkgForm.packageType === 'Honeymoon',
      honeymoonPerks: pkgForm.honeymoonPerks
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      hotelDetails: {
        name: pkgForm.hotelName,
        category: pkgForm.hotelCategory,
        location: pkgForm.hotelLocation,
        roomType: 'Deluxe Room',
        amenities: ['Wi-Fi', 'Breakfast Dining'],
      },
      transportDetails: {
        mode: pkgForm.transportMode,
        pickupDrop: pkgForm.pickupDrop,
        localTransfers: pkgForm.localTransfers,
      },
      mealsIncluded: pkgForm.mealsIncluded,
      includedFacilities: pkgForm.includedFacilities
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      excludedFacilities: pkgForm.excludedFacilities
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      itinerary: parsedItinerary.length
        ? parsedItinerary
        : [
            {
              day: 1,
              title: 'Arrival & Local Check-in',
              description: 'Meet our local representative, check in to your hotel, and enjoy evening leisure.',
              meals: ['Dinner'],
              stay: pkgForm.hotelName,
            },
          ],
      departureDates:
        editingPkg && editingPkg.departureDates?.length > 1
          ? [
              {
                date: pkgForm.departureDate,
                totalSeats: Number(pkgForm.totalSeats),
                availableSeats: Number(pkgForm.availableSeats),
              },
              ...editingPkg.departureDates.slice(1),
            ]
          : [
              {
                date: pkgForm.departureDate,
                totalSeats: Number(pkgForm.totalSeats),
                availableSeats: Number(pkgForm.availableSeats),
              },
            ],
      isTrending: pkgForm.isTrending,
    };

    try {
      if (editingPkg) {
        await api.put(`/admin/packages/${editingPkg._id}`, payload);
        showToast('Package updated', 'success');
      } else {
        await api.post('/admin/packages', payload);
        showToast('Package created', 'success');
      }
      setPkgModalOpen(false);
      loadOverview();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not save package'), 'error');
    }
  };

  const handleDeactivatePackage = async (id: string) => {
    if (!window.confirm('Deactivate this package from public listings?')) return;
    try {
      await api.delete(`/admin/packages/${id}`);
      showToast('Package deactivated', 'success');
      loadOverview();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to deactivate package'), 'error');
    }
  };

  const handleBookingStatusChange = async (id: string, status: string) => {
    try {
      await api.patch(`/admin/bookings/${id}/status`, { status });
      showToast(`Booking marked ${status}`, 'success');
      loadBookings();
      loadOverview();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update status'), 'error');
    }
  };

  const handleHotelBookingChange = async (
    id: string,
    patch: { hotelBookingStatus?: string; hotelBookingPartnerType?: string }
  ) => {
    try {
      await api.patch(`/admin/bookings/${id}/status`, patch);
      showToast('OYO / Hotel booking updated', 'success');
      loadBookings();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update hotel booking'), 'error');
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/coupons', couponForm);
      showToast('Coupon offer created!', 'success');
      setCouponForm({
        ...couponForm,
        code: '',
        title: '',
        description: '',
      });
      loadCoupons();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to create coupon'), 'error');
    }
  };

  const handleModerateReview = async (id: string, patch: Partial<Review>) => {
    try {
      await api.patch(`/admin/reviews/${id}`, patch);
      showToast('Review updated', 'success');
      loadReviews();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update review'), 'error');
    }
  };

  const navTabs: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'destinations', label: 'Destinations', icon: MapPin },
    { id: 'packages', label: 'Packages', icon: PackageIcon },
    { id: 'bookings', label: 'Bookings', icon: Briefcase },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'offers', label: 'Offers', icon: Tag },
    { id: 'reviews', label: 'Reviews', icon: MessageSquare },
    { id: 'enquiries', label: 'Enquiries', icon: MessageSquare },
  ];

  const maxStatusCount = Math.max(
    ...(stats?.statusBreakdown?.map((s) => s.count) || [1]),
    1
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#20B8A9]">
            <ShieldCheck className="h-4 w-4" />
            Role-Verified Admin Console
          </span>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-[#123B5D]">
            WanderWise Admin Dashboard
          </h1>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
        {navTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
              tab === t.id
                ? 'bg-[#123B5D] text-white shadow-sm'
                : 'border border-slate-200 bg-white text-[#172B4D] hover:bg-slate-50'
            }`}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {tab === 'overview' && (
        <div className="mt-6 space-y-6">
          {loading || !stats ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200" />
              ))}
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { label: 'Total Revenue', value: formatINR(stats.totalRevenue), icon: IndianRupee, accent: 'bg-emerald-50 text-emerald-600' },
                  { label: 'Total Bookings', value: stats.totalBookings, icon: Briefcase, accent: 'bg-[#E6F7F5] text-[#20B8A9]' },
                  { label: 'Pending Bookings', value: stats.pendingBookings, icon: Briefcase, accent: 'bg-[#FFF4E8] text-[#FF9F43]' },
                  { label: 'Registered Travelers', value: stats.totalUsers, icon: Users, accent: 'bg-sky-50 text-sky-600' },
                  { label: 'Active Destinations', value: stats.totalDestinations, icon: MapPin, accent: 'bg-indigo-50 text-indigo-600' },
                  { label: 'Active Packages', value: stats.totalPackages, icon: PackageIcon, accent: 'bg-teal-50 text-[#123B5D]' },
                ].map((kpi) => (
                  <div key={kpi.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500">{kpi.label}</span>
                      <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${kpi.accent}`}>
                        <kpi.icon className="h-4 w-4" />
                      </span>
                    </div>
                    <p className="mt-2 font-display text-2xl font-extrabold text-[#123B5D]">
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Charts Row */}
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="font-display text-base font-bold text-[#123B5D]">
                    Booking Status Distribution
                  </h2>
                  <div className="mt-5 space-y-3">
                    {stats.statusBreakdown.length === 0 ? (
                      <p className="text-sm text-slate-500">No bookings recorded yet.</p>
                    ) : (
                      stats.statusBreakdown.map((item) => (
                        <div key={item._id}>
                          <div className="flex justify-between text-xs font-semibold">
                            <span>{item._id}</span>
                            <span>{item.count}</span>
                          </div>
                          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-[#20B8A9]"
                              style={{ width: `${Math.round((item.count / maxStatusCount) * 100)}%` }}
                            />
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="font-display text-base font-bold text-[#123B5D]">
                    Recent Payment Transactions
                  </h2>
                  <div className="mt-4 overflow-x-auto">
                    {stats.recentTransactions.length === 0 ? (
                      <p className="text-sm text-slate-500">No transactions yet.</p>
                    ) : (
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-100 text-slate-400">
                            <th className="py-2">Booking</th>
                            <th className="py-2">User</th>
                            <th className="py-2">Amount</th>
                            <th className="py-2">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {stats.recentTransactions.map((tx) => (
                            <tr key={tx._id}>
                              <td className="py-2.5 font-mono font-semibold text-[#123B5D]">
                                {tx.booking?.bookingId || tx.payzoplusOrderId}
                              </td>
                              <td className="py-2.5">{tx.user?.name || 'Traveler'}</td>
                              <td className="py-2.5 font-semibold">{formatINR(tx.amount)}</td>
                              <td className="py-2.5">
                                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold">
                                  {tx.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: DESTINATIONS */}
      {tab === 'destinations' && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#123B5D]">
              Manage Destinations ({destinations.length})
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditingDest(null);
                setDestForm({
                  name: '',
                  tagline: '',
                  description: '',
                  region: 'Himalayas',
                  category: 'Mountains',
                  image: '',
                  startingPrice: 9999,
                  bestTimeToVisit: 'October to March',
                  popularAttractions: '',
                  isPopular: true,
                });
                setDestModalOpen(true);
              }}
              className="btn-primary text-xs"
            >
              <Plus className="h-4 w-4" />
              Add Destination
            </button>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                  <th className="py-3">Destination</th>
                  <th className="py-3">Region / Category</th>
                  <th className="py-3">Starting Price</th>
                  <th className="py-3">Best Time</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {destinations.map((d) => (
                  <tr key={d._id}>
                    <td className="py-3 font-semibold text-[#123B5D]">{d.name}</td>
                    <td className="py-3 text-xs text-slate-600">
                      {d.region} · {d.category}
                    </td>
                    <td className="py-3 font-semibold">{formatINR(d.startingPrice)}</td>
                    <td className="py-3 text-xs text-slate-500">{d.bestTimeToVisit}</td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDest(d);
                          setDestForm({
                            name: d.name,
                            tagline: d.tagline,
                            description: d.description,
                            region: d.region,
                            category: d.category,
                            image: d.image,
                            startingPrice: d.startingPrice,
                            bestTimeToVisit: d.bestTimeToVisit,
                            popularAttractions: d.popularAttractions.join(', '),
                            isPopular: d.isPopular,
                          });
                          setDestModalOpen(true);
                        }}
                        className="mr-2 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#123B5D]"
                        aria-label="Edit destination"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDestination(d._id)}
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                        aria-label="Delete destination"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: PACKAGES */}
      {tab === 'packages' && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#123B5D]">
              Manage Travel Packages ({packages.length})
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditingPkg(null);
                setPkgForm({
                  ...pkgForm,
                  title: '',
                  destination: destinations[0]?._id || '',
                  description: '',
                  image: destinations[0]?.image || '',
                });
                setPkgModalOpen(true);
              }}
              className="btn-primary text-xs"
            >
              <Plus className="h-4 w-4" />
              Create Package
            </button>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                  <th className="py-3">Package</th>
                  <th className="py-3">Destination</th>
                  <th className="py-3">OYO & Hotel</th>
                  <th className="py-3">Duration</th>
                  <th className="py-3">Price</th>
                  <th className="py-3">Seats</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {packages.map((p) => (
                  <tr key={p._id} className={!p.isActive ? 'opacity-50' : ''}>
                    <td className="py-3 font-semibold text-[#123B5D]">{p.title}</td>
                    <td className="py-3 text-xs">{p.destinationName}</td>
                    <td className="py-3 text-xs">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 font-semibold ${
                          p.hotelBookingPartner?.startsWith('OYO')
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-[#E6F7F5] text-[#123B5D]'
                        }`}
                      >
                        {p.hotelBookingPartner || 'Direct Hotel Partner'}
                      </span>
                    </td>
                    <td className="py-3 text-xs">{p.days}D/{p.nights}N</td>
                    <td className="py-3 font-semibold">{formatINR(p.pricePerPerson)}</td>
                    <td className="py-3 text-xs font-semibold text-emerald-700">
                      {p.availableSeats}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPkg(p);
                          setPkgForm({
                            title: p.title,
                            destination:
                              typeof p.destination === 'string'
                                ? p.destination
                                : p.destination?._id || '',
                            description: p.description,
                            image: p.images?.[0] || '',
                            days: p.days,
                            nights: p.nights,
                            pricePerPerson: p.pricePerPerson,
                            originalPrice: p.originalPrice || p.pricePerPerson,
                            hotelCategory: p.hotelCategory,
                            hotelBookingPartner: p.hotelBookingPartner || 'Direct Hotel Partner',
                            packageType: p.packageType,
                            travelScope: p.travelScope || 'Domestic',
                            isHoneymoonSpecial: Boolean(p.isHoneymoonSpecial),
                            honeymoonPerks: (p.honeymoonPerks || []).join(', '),
                            itineraryText: (p.itinerary || [])
                              .map((d) => `${d.title} | ${d.description}`)
                              .join('\n'),
                            hotelName: p.hotelDetails?.name || '',
                            hotelLocation: p.hotelDetails?.location || '',
                            transportMode: p.transportDetails?.mode || '',
                            pickupDrop: p.transportDetails?.pickupDrop || '',
                            localTransfers: p.transportDetails?.localTransfers || '',
                            mealsIncluded: p.mealsIncluded,
                            includedFacilities: p.includedFacilities.join(', '),
                            excludedFacilities: p.excludedFacilities.join(', '),
                            departureDate: p.departureDates?.[0]?.date
                              ? new Date(p.departureDates[0].date).toISOString().slice(0, 10)
                              : new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
                            totalSeats: p.departureDates?.[0]?.totalSeats || 20,
                            availableSeats: p.departureDates?.[0]?.availableSeats || 20,
                            isTrending: p.isTrending,
                          });
                          setPkgModalOpen(true);
                        }}
                        className="mr-2 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#123B5D]"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeactivatePackage(p._id)}
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: BOOKINGS */}
      {tab === 'bookings' && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-[#123B5D]">Manage Bookings</h2>
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={bookingSearch}
                  onChange={(e) => {
                    setBookingSearch(e.target.value);
                    setBookingPage(1);
                  }}
                  placeholder="Booking ID or email..."
                  className="input-field pl-9 py-2 text-xs"
                />
              </div>
              <select
                value={bookingStatusFilter}
                onChange={(e) => {
                  setBookingStatusFilter(e.target.value);
                  setBookingPage(1);
                }}
                className="input-field w-auto py-2 text-xs"
              >
                {['All', 'Pending', 'Confirmed', 'Cancelled', 'Completed'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                  <th className="py-3">Booking ID</th>
                  <th className="py-3">Traveler</th>
                  <th className="py-3">Package</th>
                  <th className="py-3">OYO & Hotel Booking</th>
                  <th className="py-3">Amount</th>
                  <th className="py-3">Payment</th>
                  <th className="py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b._id}>
                    <td className="py-3 font-mono text-xs font-bold text-[#123B5D]">
                      {b.bookingId}
                    </td>
                    <td className="py-3 text-xs">
                      <p className="font-semibold">{typeof b.user === 'object' ? b.user.name : 'Traveler'}</p>
                      <p className="text-slate-500">{b.contactEmail}</p>
                    </td>
                    <td className="py-3 text-xs">
                      <p className="font-semibold">{b.package?.title}</p>
                      <p className="text-slate-500">{formatDate(b.departureDate)}</p>
                    </td>
                    <td className="py-3 text-xs">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <select
                            value={b.hotelBooking?.partnerType || 'Hotel'}
                            onChange={(e) =>
                              handleHotelBookingChange(b._id, {
                                hotelBookingPartnerType: e.target.value,
                              })
                            }
                            aria-label="OYO or Hotel partner"
                            className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold border ${
                              b.hotelBooking?.partnerType === 'OYO'
                                ? 'border-rose-200 bg-rose-50 text-rose-700'
                                : 'border-teal-200 bg-[#E6F7F5] text-[#123B5D]'
                            }`}
                          >
                            <option value="OYO">OYO</option>
                            <option value="Hotel">Hotel</option>
                          </select>
                          <select
                            value={b.hotelBooking?.status || 'Pending'}
                            onChange={(e) =>
                              handleHotelBookingChange(b._id, {
                                hotelBookingStatus: e.target.value,
                              })
                            }
                            aria-label="OYO or Hotel stay status"
                            className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-semibold"
                          >
                            {['Pending', 'Confirmed', 'Cancelled'].map((hs) => (
                              <option key={hs} value={hs}>{hs}</option>
                            ))}
                          </select>
                        </div>
                        <p className="text-[11px] text-slate-600 line-clamp-1">
                          {b.hotelBooking?.hotelName || 'Partner Stay'}{' '}
                          {b.hotelBooking?.voucherCode ? `· ${b.hotelBooking.voucherCode}` : ''}
                        </p>
                      </div>
                    </td>
                    <td className="py-3 font-semibold">{formatINR(b.pricing?.totalAmount)}</td>
                    <td className="py-3 text-xs font-semibold">{b.paymentStatus}</td>
                    <td className="py-3">
                      <select
                        value={b.status}
                        onChange={(e) => handleBookingStatusChange(b._id, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold"
                      >
                        {['Pending', 'Confirmed', 'Cancelled', 'Completed'].map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {bookingTotalPages > 1 && (
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                disabled={bookingPage <= 1}
                onClick={() => setBookingPage((p) => p - 1)}
                className="btn-outline px-3 py-1.5 text-xs"
              >
                Prev
              </button>
              <span className="self-center text-xs text-slate-500">
                Page {bookingPage} of {bookingTotalPages}
              </span>
              <button
                type="button"
                disabled={bookingPage >= bookingTotalPages}
                onClick={() => setBookingPage((p) => p + 1)}
                className="btn-outline px-3 py-1.5 text-xs"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: USERS */}
      {tab === 'users' && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-[#123B5D]">Registered Users</h2>
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search name or email..."
              className="input-field w-auto min-w-[240px] py-2 text-xs"
            />
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                  <th className="py-3">Name</th>
                  <th className="py-3">Email</th>
                  <th className="py-3">Role</th>
                  <th className="py-3">Bookings</th>
                  <th className="py-3">Total Spent</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 font-semibold text-[#123B5D]">{u.name}</td>
                    <td className="py-3 text-xs text-slate-600">{u.email}</td>
                    <td className="py-3 text-xs uppercase font-bold">{u.role}</td>
                    <td className="py-3 text-xs">{u.bookingsCount}</td>
                    <td className="py-3 font-semibold">{formatINR(u.totalSpent)}</td>
                    <td className="py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={async () => {
                          const { data } = await api.get(`/admin/users/${u.id}/bookings`);
                          setSelectedUserBookings({ user: u, bookings: data.bookings || [] });
                        }}
                        className="btn-outline px-2.5 py-1 text-xs"
                      >
                        History
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await api.patch(`/admin/users/${u.id}/toggle-status`);
                            loadUsers();
                          } catch (err) {
                            showToast(getApiErrorMessage(err, 'Failed'), 'error');
                          }
                        }}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Disabled'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: OFFERS */}
      {tab === 'offers' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleCreateCoupon}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3"
          >
            <h2 className="font-display text-lg font-bold text-[#123B5D]">Create Offer Coupon</h2>
            <input
              type="text"
              required
              value={couponForm.code}
              onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
              placeholder="Coupon Code (e.g. SUMMER20)"
              className="input-field uppercase"
            />
            <input
              type="text"
              required
              value={couponForm.title}
              onChange={(e) => setCouponForm({ ...couponForm, title: e.target.value })}
              placeholder="Offer Title"
              className="input-field"
            />
            <input
              type="text"
              value={couponForm.description}
              onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
              placeholder="Short description"
              className="input-field"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={couponForm.discountType}
                onChange={(e) =>
                  setCouponForm({
                    ...couponForm,
                    discountType: e.target.value as 'percentage' | 'flat',
                  })
                }
                className="input-field"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="flat">Flat (₹)</option>
              </select>
              <input
                type="number"
                min={1}
                value={couponForm.discountValue}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, discountValue: Number(e.target.value) })
                }
                placeholder="Value"
                className="input-field"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                value={couponForm.minBookingAmount}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, minBookingAmount: Number(e.target.value) })
                }
                placeholder="Min Booking ₹"
                className="input-field"
              />
              <input
                type="date"
                value={couponForm.expiryDate}
                onChange={(e) => setCouponForm({ ...couponForm, expiryDate: e.target.value })}
                className="input-field"
              />
            </div>
            <button type="submit" className="btn-primary w-full">
              <Plus className="h-4 w-4" />
              Create Coupon
            </button>
          </form>

          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-display text-lg font-bold text-[#123B5D]">Active & Past Coupons</h2>
            <div className="mt-4 space-y-3">
              {coupons.map((c) => (
                <div
                  key={c._id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#123B5D]">{c.code}</span>
                      <span className="rounded-full bg-[#E6F7F5] px-2 py-0.5 text-xs font-semibold text-[#123B5D]">
                        {c.discountType === 'percentage'
                          ? `${c.discountValue}%`
                          : formatINR(c.discountValue)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{c.title}</p>
                    <p className="text-[11px] text-slate-400">
                      Expires {formatDate(c.expiryDate)} · Used {c.usedCount}/{c.usageLimit}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.delete(`/admin/coupons/${c._id}`);
                      loadCoupons();
                    }}
                    className="rounded-lg p-2 text-rose-500 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: REVIEWS */}
      {tab === 'reviews' && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-display text-lg font-bold text-[#123B5D]">Moderate Reviews</h2>
          <div className="mt-4 space-y-3">
            {reviews.map((r) => (
              <div
                key={r._id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-100 bg-[#F8FAFC] p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-xs font-bold text-[#123B5D]">
                    {r.user?.name || 'Traveler'} · {r.rating}★ on{' '}
                    {typeof r.package === 'object' ? r.package.title : 'Package'}
                  </p>
                  <p className="mt-1 text-sm text-slate-700">{r.comment}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleModerateReview(r._id, { isApproved: !r.isApproved })}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      r.isApproved ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    <Check className="mr-1 inline h-3.5 w-3.5" />
                    {r.isApproved ? 'Approved' : 'Hidden'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.delete(`/admin/reviews/${r._id}`);
                      loadReviews();
                    }}
                    className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 8: ENQUIRIES */}
      {tab === 'enquiries' && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-display text-lg font-bold text-[#123B5D]">
            Customer & Honeymoon Enquiries ({enquiries.length})
          </h2>
          <div className="mt-4 space-y-3">
            {enquiries.length === 0 ? (
              <p className="text-sm text-slate-500">No enquiries received yet.</p>
            ) : (
              enquiries.map((enq) => (
                <div
                  key={enq._id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-100 bg-[#F8FAFC] p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          enq.enquiryType === 'Honeymoon'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-[#E6F7F5] text-[#123B5D]'
                        }`}
                      >
                        {enq.enquiryType || 'General'}
                      </span>
                      <span className="text-xs font-bold text-[#123B5D]">{enq.subject}</span>
                      <span className="text-[11px] text-slate-400">
                        {formatDate(enq.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      <strong>{enq.name}</strong> ({enq.email}
                      {enq.phone ? ` · ${enq.phone}` : ''})
                      {enq.destination ? ` · Dest: ${enq.destination}` : ''}
                      {enq.budget ? ` · Budget: ${enq.budget}` : ''}
                      {enq.travelDate ? ` · Dates: ${enq.travelDate}` : ''}
                    </p>
                    <p className="text-sm text-slate-700">{enq.message}</p>
                  </div>
                  <select
                    value={enq.status}
                    onChange={async (e) => {
                      await api.patch(`/admin/messages/${enq._id}`, { status: e.target.value });
                      showToast('Enquiry status updated', 'success');
                      loadEnquiries();
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold"
                  >
                    {['New', 'In Review', 'Resolved'].map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Destination Modal */}
      {destModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSaveDestination}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#123B5D]">
                {editingDest ? 'Edit Destination' : 'Add Destination'}
              </h3>
              <button type="button" onClick={() => setDestModalOpen(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <input
              type="text"
              required
              value={destForm.name}
              onChange={(e) => setDestForm({ ...destForm, name: e.target.value })}
              placeholder="Destination Name"
              className="input-field"
            />
            <input
              type="text"
              value={destForm.tagline}
              onChange={(e) => setDestForm({ ...destForm, tagline: e.target.value })}
              placeholder="Short Tagline"
              className="input-field"
            />
            <textarea
              rows={3}
              required
              value={destForm.description}
              onChange={(e) => setDestForm({ ...destForm, description: e.target.value })}
              placeholder="Destination description"
              className="input-field"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={destForm.region}
                onChange={(e) => setDestForm({ ...destForm, region: e.target.value })}
                className="input-field"
              >
                {['Himalayas', 'North India', 'South India', 'West India', 'East India', 'Islands', 'International'].map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
              <select
                value={destForm.category}
                onChange={(e) => setDestForm({ ...destForm, category: e.target.value })}
                className="input-field"
              >
                {['Mountains', 'Beaches', 'Heritage', 'Adventure', 'Spiritual', 'Backwaters', 'Honeymoon'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={destForm.image}
                onChange={(e) => setDestForm({ ...destForm, image: e.target.value })}
                placeholder="Image URL or upload"
                className="input-field flex-1"
              />
              <label className="btn-outline cursor-pointer px-3 py-2 text-xs">
                <Upload className="h-4 w-4" />
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleImageUpload(f, (url) => setDestForm({ ...destForm, image: url }));
                  }}
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                required
                value={destForm.startingPrice}
                onChange={(e) => setDestForm({ ...destForm, startingPrice: Number(e.target.value) })}
                placeholder="Starting Price"
                className="input-field"
              />
              <input
                type="text"
                required
                value={destForm.bestTimeToVisit}
                onChange={(e) => setDestForm({ ...destForm, bestTimeToVisit: e.target.value })}
                placeholder="Best Time to Visit"
                className="input-field"
              />
            </div>
            <input
              type="text"
              value={destForm.popularAttractions}
              onChange={(e) => setDestForm({ ...destForm, popularAttractions: e.target.value })}
              placeholder="Popular attractions (comma-separated)"
              className="input-field"
            />
            <button type="submit" className="btn-primary w-full">
              Save Destination
            </button>
          </form>
        </div>
      )}

      {/* Package Modal */}
      {pkgModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSavePackage}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#123B5D]">
                {editingPkg ? 'Edit Package' : 'Create Package'}
              </h3>
              <button type="button" onClick={() => setPkgModalOpen(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={pkgForm.title}
                onChange={(e) => setPkgForm({ ...pkgForm, title: e.target.value })}
                placeholder="Package Title"
                className="input-field"
              />
              <select
                value={pkgForm.destination}
                onChange={(e) => setPkgForm({ ...pkgForm, destination: e.target.value })}
                className="input-field"
              >
                {destinations.map((d) => (
                  <option key={d._id} value={d._id}>{d.name}</option>
                ))}
              </select>
            </div>
            <textarea
              rows={2}
              required
              value={pkgForm.description}
              onChange={(e) => setPkgForm({ ...pkgForm, description: e.target.value })}
              placeholder="Package description"
              className="input-field"
            />
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={pkgForm.image}
                onChange={(e) => setPkgForm({ ...pkgForm, image: e.target.value })}
                placeholder="Primary Image URL"
                className="input-field flex-1"
              />
              <label className="btn-outline cursor-pointer px-3 py-2 text-xs">
                <Upload className="h-4 w-4" />
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleImageUpload(f, (url) => setPkgForm({ ...pkgForm, image: url }));
                  }}
                />
              </label>
            </div>
            <div className="grid grid-cols-4 gap-3">
              <input
                type="number"
                min={1}
                value={pkgForm.days}
                onChange={(e) => setPkgForm({ ...pkgForm, days: Number(e.target.value) })}
                placeholder="Days"
                className="input-field"
              />
              <input
                type="number"
                min={0}
                value={pkgForm.nights}
                onChange={(e) => setPkgForm({ ...pkgForm, nights: Number(e.target.value) })}
                placeholder="Nights"
                className="input-field"
              />
              <input
                type="number"
                min={500}
                value={pkgForm.pricePerPerson}
                onChange={(e) => setPkgForm({ ...pkgForm, pricePerPerson: Number(e.target.value) })}
                placeholder="Price ₹"
                className="input-field"
              />
              <input
                type="number"
                min={1}
                value={pkgForm.availableSeats}
                onChange={(e) =>
                  setPkgForm({
                    ...pkgForm,
                    availableSeats: Number(e.target.value),
                    totalSeats: Number(e.target.value),
                  })
                }
                placeholder="Seats"
                className="input-field"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <select
                value={pkgForm.hotelCategory}
                onChange={(e) => setPkgForm({ ...pkgForm, hotelCategory: e.target.value })}
                className="input-field"
              >
                {['3-Star', '4-Star', '5-Star', 'Boutique Resort', 'Luxury Camp'].map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
              <select
                value={pkgForm.hotelBookingPartner}
                onChange={(e) => setPkgForm({ ...pkgForm, hotelBookingPartner: e.target.value })}
                className="input-field"
              >
                {['OYO Rooms', 'OYO Townhouse', 'Direct Hotel Partner', 'Boutique Hotel', 'Luxury Resort'].map((hp) => (
                  <option key={hp} value={hp}>{hp}</option>
                ))}
              </select>
              <select
                value={pkgForm.packageType}
                onChange={(e) => setPkgForm({ ...pkgForm, packageType: e.target.value })}
                className="input-field"
              >
                {[
                  'Adventure',
                  'Family',
                  'Honeymoon',
                  'Luxury',
                  'Weekend Getaway',
                  'Custom',
                  'Budget',
                  'Group Tour',
                  'Cultural',
                ].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <select
                value={pkgForm.travelScope}
                onChange={(e) => setPkgForm({ ...pkgForm, travelScope: e.target.value })}
                className="input-field"
              >
                <option value="Domestic">Domestic</option>
                <option value="International">International</option>
              </select>
              <input
                type="number"
                min={0}
                value={pkgForm.originalPrice}
                onChange={(e) => setPkgForm({ ...pkgForm, originalPrice: Number(e.target.value) })}
                placeholder="Original Price (Discount)"
                className="input-field"
              />
              <input
                type="date"
                value={pkgForm.departureDate}
                onChange={(e) => setPkgForm({ ...pkgForm, departureDate: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={pkgForm.hotelName}
                onChange={(e) => setPkgForm({ ...pkgForm, hotelName: e.target.value })}
                placeholder="Hotel Name"
                className="input-field"
              />
              <input
                type="text"
                required
                value={pkgForm.mealsIncluded}
                onChange={(e) => setPkgForm({ ...pkgForm, mealsIncluded: e.target.value })}
                placeholder="Meals Included"
                className="input-field"
              />
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-xs font-semibold text-[#123B5D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={pkgForm.isHoneymoonSpecial}
                  onChange={(e) => setPkgForm({ ...pkgForm, isHoneymoonSpecial: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-rose-600"
                />
                Honeymoon Special Collection
              </label>
              <input
                type="text"
                value={pkgForm.honeymoonPerks}
                onChange={(e) => setPkgForm({ ...pkgForm, honeymoonPerks: e.target.value })}
                placeholder="Honeymoon perks (comma-separated, e.g. Candlelight Dinner, Couple Spa)"
                className="input-field flex-1 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#123B5D]">
                Day-wise Itinerary (one day per line: Title | Description)
              </label>
              <textarea
                rows={3}
                value={pkgForm.itineraryText}
                onChange={(e) => setPkgForm({ ...pkgForm, itineraryText: e.target.value })}
                placeholder="Arrival & Check-in | Welcome drink and evening sunset walk"
                className="input-field text-xs"
              />
            </div>
            <button type="submit" className="btn-primary w-full">
              Save Package
            </button>
          </form>
        </div>
      )}

      {/* User Booking History Modal */}
      {selectedUserBookings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display text-lg font-bold text-[#123B5D]">
                Bookings for {selectedUserBookings.user.name}
              </h3>
              <button type="button" onClick={() => setSelectedUserBookings(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="mt-4 max-h-80 space-y-2.5 overflow-y-auto">
              {selectedUserBookings.bookings.length === 0 ? (
                <p className="text-sm text-slate-500">No bookings placed by this user.</p>
              ) : (
                selectedUserBookings.bookings.map((b) => (
                  <div key={b._id} className="rounded-xl bg-[#F8FAFC] p-3 text-xs">
                    <div className="flex justify-between font-bold text-[#123B5D]">
                      <span>{b.bookingId}</span>
                      <span>{formatINR(b.pricing?.totalAmount)}</span>
                    </div>
                    <p className="mt-1 text-slate-600">
                      {b.package?.title} · {b.status}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
