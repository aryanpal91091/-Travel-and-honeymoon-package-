import { NavLink, useLocation } from 'react-router-dom';
import { Bot, Briefcase, Compass, Home, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function MobileBottomNav() {
  const { user } = useAuth();
  const location = useLocation();

  const openAiAssistant = () => {
    window.dispatchEvent(new CustomEvent('open-wanderwise-ai'));
  };

  const navItems = [
    { label: 'Home', to: '/', icon: Home, end: true },
    { label: 'Explore', to: '/packages', icon: Compass, end: false },
    { label: 'Bookings', to: user ? '/my-bookings' : '/login', icon: Briefcase, end: false },
  ];

  const profilePath = user ? '/profile' : '/login';
  const isExploreActive =
    location.pathname.startsWith('/packages') || location.pathname.startsWith('/destinations');

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/95 backdrop-blur-lg lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto grid h-16 max-w-lg grid-cols-5 items-center px-1">
        {navItems.map((item) => {
          const active =
            item.to === '/packages'
              ? isExploreActive
              : item.end
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);
          return (
            <NavLink
              key={item.label}
              to={item.to}
              className="flex flex-col items-center justify-center gap-0.5 py-1 text-[11px]"
            >
              <span
                className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors ${
                  active ? 'bg-[#E6F7F5] text-[#123B5D]' : 'text-slate-500'
                }`}
              >
                <item.icon className={`h-5 w-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
              </span>
              <span
                className={`leading-none ${
                  active ? 'font-bold text-[#123B5D]' : 'font-medium text-slate-500'
                }`}
              >
                {item.label}
              </span>
            </NavLink>
          );
        })}

        <button
          type="button"
          onClick={openAiAssistant}
          className="flex flex-col items-center justify-center gap-0.5 py-1 text-[11px]"
        >
          <span className="flex h-8 w-14 items-center justify-center rounded-full bg-[#123B5D]/10 text-[#123B5D] transition active:scale-95">
            <Bot className="h-5 w-5 text-[#20B8A9]" />
          </span>
          <span className="font-semibold leading-none text-[#123B5D]">AI</span>
        </button>

        <NavLink
          to={profilePath}
          className="flex flex-col items-center justify-center gap-0.5 py-1 text-[11px]"
        >
          {({ isActive }) => (
            <>
              <span
                className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors ${
                  isActive || location.pathname === '/profile'
                    ? 'bg-[#E6F7F5] text-[#123B5D]'
                    : 'text-slate-500'
                }`}
              >
                <User
                  className={`h-5 w-5 ${
                    isActive || location.pathname === '/profile'
                      ? 'stroke-[2.4]'
                      : 'stroke-[1.9]'
                  }`}
                />
              </span>
              <span
                className={`leading-none ${
                  isActive || location.pathname === '/profile'
                    ? 'font-bold text-[#123B5D]'
                    : 'font-medium text-slate-500'
                }`}
              >
                Profile
              </span>
            </>
          )}
        </NavLink>
      </div>
    </nav>
  );
}
