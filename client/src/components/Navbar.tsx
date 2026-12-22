import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  Briefcase,
  ChevronDown,
  Compass,
  Heart,
  Home,
  Info,
  LogOut,
  MapPin,
  Menu,
  Phone,
  Scale,
  Settings,
  ShieldCheck,
  Tag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCompare } from '../context/CompareContext';
import { api } from '../services/api';
import { Coupon } from '../types';
import BottomSheetModal from './BottomSheetModal';

const navLinks = [
  { label: 'Home', to: '/', icon: Home },
  { label: 'Destinations', to: '/destinations', icon: MapPin },
  { label: 'Packages', to: '/packages', icon: Compass },
  { label: 'Honeymoon', to: '/honeymoon', icon: Heart },
  { label: 'Compare', to: '/compare', icon: Scale },
  { label: 'About Us', to: '/about', icon: Info },
  { label: 'Contact', to: '/contact', icon: Phone },
];

export default function Navbar() {
  const { user, logout, wishlistIds } = useAuth();
  const { compareItems } = useCompare();
  const navigate = useNavigate();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [offers, setOffers] = useState<Coupon[]>([]);

  useEffect(() => {
    api
      .get('/offers')
      .then(({ data }) => setOffers(data.offers || []))
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    setMenuOpen(false);
    setDrawerOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <>
      <header className="no-print sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            {/* Mobile Android Drawer Trigger */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#172B4D] transition hover:bg-slate-100 lg:hidden"
              aria-label="Toggle navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link to="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#123B5D] text-white shadow-sm">
                <Compass className="h-5 w-5 text-[#20B8A9]" />
              </span>
              <div className="flex flex-col leading-none">
                <span className="font-display text-lg font-extrabold tracking-tight text-[#123B5D]">
                  WanderWise <span className="text-[#20B8A9]">AI</span>
                </span>
                <span className="text-[10px] font-medium tracking-wider text-slate-400 uppercase">
                  Smart Travel
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary Navigation">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `relative rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#E6F7F5] text-[#123B5D] font-semibold'
                      : 'text-[#172B4D]/80 hover:bg-[#EBF2F8]/70 hover:text-[#123B5D]'
                  }`
                }
              >
                <span className="inline-flex items-center gap-1.5">
                  {link.label}
                  {link.to === '/compare' && compareItems.length > 0 && (
                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#FF9F43] px-1.5 text-[11px] font-bold text-white">
                      {compareItems.length}
                    </span>
                  )}
                </span>
              </NavLink>
            ))}
          </nav>

          {/* Right Actions (Notifications + Profile/Auth) */}
          <div className="flex items-center gap-2">
            {compareItems.length > 0 && (
              <Link
                to="/compare"
                className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#EBF2F8] text-[#123B5D] lg:hidden"
                aria-label="Compare packages"
              >
                <Scale className="h-4 w-4" />
                <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#FF9F43] text-[10px] font-bold text-white">
                  {compareItems.length}
                </span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label="Notifications"
              className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#123B5D] transition hover:bg-[#EBF2F8]"
            >
              <Bell className="h-5 w-5" />
              {offers.length > 0 && (
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#FF9F43] ring-2 ring-white" />
              )}
            </button>

            <div className="hidden items-center gap-2.5 lg:flex">
              {user ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setMenuOpen((v) => !v)}
                    className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-white py-1 pl-1.5 pr-3 text-sm font-medium text-[#172B4D] transition hover:border-[#20B8A9]"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#123B5D] text-xs font-bold text-white">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                    <span className="max-w-[120px] truncate">{user.name}</span>
                    <ChevronDown className="h-4 w-4 text-slate-400" />
                  </button>

                  {menuOpen && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                      <div className="absolute right-0 z-20 mt-2 w-60 rounded-[24px] border border-slate-100 bg-white p-2 shadow-xl">
                        <div className="border-b border-slate-100 px-3 py-2.5">
                          <p className="truncate text-sm font-semibold text-[#172B4D]">{user.name}</p>
                          <p className="truncate text-xs text-slate-500">{user.email}</p>
                        </div>
                        <Link
                          to="/profile"
                          onClick={() => setMenuOpen(false)}
                          className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-[#172B4D] hover:bg-[#EBF2F8]/70"
                        >
                          <Settings className="h-4 w-4 text-[#123B5D]" />
                          Profile & Settings
                        </Link>
                        <Link
                          to="/my-bookings"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-[#172B4D] hover:bg-[#EBF2F8]/70"
                        >
                          <Briefcase className="h-4 w-4 text-[#20B8A9]" />
                          My Bookings
                        </Link>
                        <Link
                          to="/wishlist"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm text-[#172B4D] hover:bg-[#EBF2F8]/70"
                        >
                          <span className="flex items-center gap-2.5">
                            <Heart className="h-4 w-4 text-rose-500" />
                            Saved Wishlist
                          </span>
                          {wishlistIds.length > 0 && (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                              {wishlistIds.length}
                            </span>
                          )}
                        </Link>
                        {user.role === 'admin' && (
                          <Link
                            to="/admin"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#123B5D] hover:bg-[#E6F7F5]"
                          >
                            <ShieldCheck className="h-4 w-4 text-[#20B8A9]" />
                            Admin Dashboard
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm text-rose-600 hover:bg-rose-50"
                        >
                          <LogOut className="h-4 w-4" />
                          Logout
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="rounded-full px-4 py-2 text-sm font-semibold text-[#123B5D] transition hover:bg-[#EBF2F8]"
                  >
                    Login
                  </Link>
                  <Link to="/register" className="btn-primary">
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Android M3 Modal Navigation Drawer (Mobile / Tablet) */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="no-print fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-[#0C2942]/50 backdrop-blur-[2px]"
            />

            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 320 }}
              aria-label="Navigation Drawer"
              className="relative z-10 flex h-full w-[82%] max-w-[320px] flex-col overflow-y-auto rounded-r-[28px] bg-white p-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <Link
                  to="/"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-2.5"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#123B5D] text-white">
                    <Compass className="h-5 w-5 text-[#20B8A9]" />
                  </span>
                  <span className="font-display text-lg font-extrabold text-[#123B5D]">
                    WanderWise <span className="text-[#20B8A9]">AI</span>
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation drawer"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {user && (
                <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[#EBF2F8]/80 p-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#123B5D] text-sm font-bold text-white">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#123B5D]">{user.name}</p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                  </div>
                </div>
              )}

              <nav className="mt-4 flex-1 space-y-1">
                {navLinks.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.to === '/'}
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between rounded-full px-4 py-3 text-sm font-medium transition ${
                        isActive
                          ? 'bg-[#E6F7F5] text-[#123B5D] font-semibold'
                          : 'text-[#172B4D] hover:bg-slate-50'
                      }`
                    }
                  >
                    <span className="flex items-center gap-3">
                      <link.icon className="h-4 w-4 text-[#20B8A9]" />
                      {link.label}
                    </span>
                    {link.to === '/compare' && compareItems.length > 0 && (
                      <span className="rounded-full bg-[#FF9F43] px-2 py-0.5 text-[11px] font-bold text-white">
                        {compareItems.length}
                      </span>
                    )}
                  </NavLink>
                ))}

                {user && (
                  <div className="mt-3 border-t border-slate-100 pt-3 space-y-1">
                    <NavLink
                      to="/my-bookings"
                      onClick={() => setDrawerOpen(false)}
                      className="flex items-center gap-3 rounded-full px-4 py-3 text-sm font-medium text-[#172B4D] hover:bg-slate-50"
                    >
                      <Briefcase className="h-4 w-4 text-[#20B8A9]" />
                      My Bookings
                    </NavLink>
                    <NavLink
                      to="/wishlist"
                      onClick={() => setDrawerOpen(false)}
                      className="flex items-center justify-between rounded-full px-4 py-3 text-sm font-medium text-[#172B4D] hover:bg-slate-50"
                    >
                      <span className="flex items-center gap-3">
                        <Heart className="h-4 w-4 text-rose-500" />
                        Saved Wishlist
                      </span>
                      {wishlistIds.length > 0 && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold">
                          {wishlistIds.length}
                        </span>
                      )}
                    </NavLink>
                    <NavLink
                      to="/profile"
                      onClick={() => setDrawerOpen(false)}
                      className="flex items-center gap-3 rounded-full px-4 py-3 text-sm font-medium text-[#172B4D] hover:bg-slate-50"
                    >
                      <UserIcon className="h-4 w-4 text-[#123B5D]" />
                      Profile & Settings
                    </NavLink>
                    {user.role === 'admin' && (
                      <NavLink
                        to="/admin"
                        onClick={() => setDrawerOpen(false)}
                        className="flex items-center gap-3 rounded-full bg-[#E6F7F5] px-4 py-3 text-sm font-semibold text-[#123B5D]"
                      >
                        <ShieldCheck className="h-4 w-4 text-[#20B8A9]" />
                        Admin Dashboard
                      </NavLink>
                    )}
                  </div>
                )}
              </nav>

              <div className="border-t border-slate-100 pt-4">
                {user ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-rose-50 py-3 text-sm font-semibold text-rose-600"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <Link
                      to="/login"
                      onClick={() => setDrawerOpen(false)}
                      className="btn-outline w-full"
                    >
                      Login
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setDrawerOpen(false)}
                      className="btn-primary w-full"
                    >
                      Sign Up
                    </Link>
                  </div>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Notifications Bottom Sheet / Dialog */}
      <BottomSheetModal
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        title="Travel Alerts & Offers"
        maxWidthClass="sm:max-w-md"
      >
        <div className="space-y-3">
          {offers.length === 0 ? (
            <p className="text-sm text-slate-500">No new notifications right now.</p>
          ) : (
            offers.map((offer) => (
              <div
                key={offer._id}
                className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-[#F8FAFC] p-3.5"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF4E8] text-[#FF9F43]">
                  <Tag className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#123B5D]">{offer.title}</p>
                    <span className="rounded-lg bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-[#20B8A9]">
                      {offer.code}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">{offer.description}</p>
                </div>
              </div>
            ))
          )}
          <div className="pt-2">
            <Link
              to="/packages"
              onClick={() => setNotifOpen(false)}
              className="btn-primary w-full"
            >
              Explore Packages
            </Link>
          </div>
        </div>
      </BottomSheetModal>
    </>
  );
}
