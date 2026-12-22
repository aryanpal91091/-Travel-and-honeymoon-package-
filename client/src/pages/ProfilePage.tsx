import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  Briefcase,
  ChevronRight,
  Heart,
  HelpCircle,
  LogOut,
  Mail,
  Phone,
  Scale,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, getApiErrorMessage } from '../services/api';

export default function ProfilePage() {
  const { user, logout, refreshUser, wishlistIds } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);

  const [tripAlerts, setTripAlerts] = useState(
    () => localStorage.getItem('ww_pref_alerts') !== 'false'
  );
  const [offerAlerts, setOfferAlerts] = useState(
    () => localStorage.getItem('ww_pref_offers') !== 'false'
  );

  if (!user) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/auth/profile', { name: name.trim(), phone: phone.trim() });
      await refreshUser();
      showToast('Profile updated!', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not update profile'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const togglePref = (key: string, val: boolean, setter: (v: boolean) => void) => {
    localStorage.setItem(key, String(val));
    setter(val);
    showToast('Preference saved', 'info');
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Identity Card */}
      <div className="rounded-[28px] bg-[#123B5D] p-6 text-white shadow-card sm:p-8">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-[#20B8A9] font-display text-2xl font-extrabold text-white shadow-md">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-teal-200">
                {user.role === 'admin' ? 'Administrator' : 'Verified Traveler'}
              </span>
              <h1 className="mt-1 font-display text-2xl font-extrabold">{user.name}</h1>
              <p className="text-xs text-slate-300">{user.email}</p>
            </div>
          </div>

          {user.role === 'admin' && (
            <Link to="/admin" className="btn-secondary">
              <ShieldCheck className="h-4 w-4" />
              Open Admin Console
            </Link>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {/* Edit Account Details */}
        <form onSubmit={handleSaveProfile} className="m3-card p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#123B5D]">
            Personal Information
          </h2>
          <div>
            <label htmlFor="prof-name" className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold">
              <UserIcon className="h-3.5 w-3.5 text-[#20B8A9]" />
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="prof-email" className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold">
              <Mail className="h-3.5 w-3.5 text-[#20B8A9]" />
              Email Address
            </label>
            <input
              id="prof-email"
              type="email"
              disabled
              value={user.email}
              className="input-field opacity-70"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold">
              <Phone className="h-3.5 w-3.5 text-[#20B8A9]" />
              Phone Number
            </label>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 9876543210"
              className="input-field"
            />
          </div>
          <button type="submit" disabled={saving} className="btn-primary w-full">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        {/* Quick Shortcuts & App Preferences */}
        <div className="space-y-6">
          <div className="m3-card p-4 divide-y divide-slate-100">
            {[
              { label: 'My Bookings & Invoices', to: '/my-bookings', icon: Briefcase },
              {
                label: `Saved Wishlist (${wishlistIds.length})`,
                to: '/wishlist',
                icon: Heart,
              },
              { label: 'Compare Packages', to: '/compare', icon: Scale },
              { label: 'Contact & Support Desk', to: '/contact', icon: HelpCircle },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="flex min-h-[48px] items-center justify-between px-2 py-2.5 text-sm font-semibold text-[#172B4D] transition hover:text-[#123B5D]"
              >
                <span className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF2F8] text-[#123B5D]">
                    <item.icon className="h-4 w-4" />
                  </span>
                  {item.label}
                </span>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </Link>
            ))}
          </div>

          <div className="m3-card p-5 space-y-4">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#123B5D]">
              <Bell className="h-4 w-4 text-[#20B8A9]" />
              Notification Preferences
            </h2>
            <label className="flex items-center justify-between text-sm cursor-pointer">
              <span className="text-slate-700">Booking & OYO/Hotel Stay Updates</span>
              <input
                type="checkbox"
                checked={tripAlerts}
                onChange={(e) =>
                  togglePref('ww_pref_alerts', e.target.checked, setTripAlerts)
                }
                className="h-5 w-5 rounded border-slate-300 text-[#20B8A9] focus:ring-[#20B8A9]"
              />
            </label>
            <label className="flex items-center justify-between text-sm cursor-pointer">
              <span className="text-slate-700">Seasonal Deals & Coupon Alerts</span>
              <input
                type="checkbox"
                checked={offerAlerts}
                onChange={(e) =>
                  togglePref('ww_pref_offers', e.target.checked, setOfferAlerts)
                }
                className="h-5 w-5 rounded border-slate-300 text-[#20B8A9] focus:ring-[#20B8A9]"
              />
            </label>

            <button
              type="button"
              onClick={handleLogout}
              className="mt-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-rose-50 text-sm font-semibold text-rose-600 transition hover:bg-rose-100"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
