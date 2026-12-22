import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Phone, User as UserIcon, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import { getPasswordStrength, handleImageError } from '../utils/format';

export default function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strength = getPasswordStrength(form.password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!form.acceptTerms) {
      setError('Please accept the Terms and Conditions to continue.');
      return;
    }

    setLoading(true);
    try {
      await register(form);
      showToast('Welcome to WanderWise AI! Your account is ready.', 'success');
      navigate('/', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed. Please verify your details.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-[#F8FAFC]">
      <div className="relative hidden w-5/12 overflow-hidden bg-[#123B5D] lg:flex lg:flex-col lg:justify-end lg:p-12">
        <img
          src="https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1400&q=80"
          alt="Kerala serene backwaters"
          onError={handleImageError}
          className="absolute inset-0 h-full w-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#123B5D] via-[#123B5D]/40 to-transparent" />
        <div className="relative z-10 text-white">
          <span className="rounded-full bg-[#20B8A9]/25 px-3 py-1 text-xs font-semibold text-[#20B8A9]">
            Free Traveler Account
          </span>
          <h2 className="mt-4 font-display text-3xl font-extrabold">
            Plan, Compare & Book with Confidence
          </h2>
          <p className="mt-3 text-sm text-slate-200">
            Unlock member-only coupon offers, real-time booking tracking, and personalized AI trip
            planning.
          </p>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-lg rounded-3xl border border-slate-100 bg-white p-8 shadow-card">
          <h1 className="font-display text-2xl font-extrabold text-[#123B5D]">
            Create Your Account
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Join WanderWise AI in under a minute
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="reg-name" className="mb-1.5 block text-xs font-semibold text-[#172B4D]">
                Full Name
              </label>
              <div className="relative">
                <UserIcon className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Aarav Sharma"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-email" className="mb-1.5 block text-xs font-semibold text-[#172B4D]">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-phone" className="mb-1.5 block text-xs font-semibold text-[#172B4D]">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    id="reg-phone"
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 9876543210"
                    className="input-field pl-10"
                  />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="mb-1.5 block text-xs font-semibold text-[#172B4D]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Min 8 chars, 1 uppercase, 1 number"
                  className="input-field pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-2.5 rounded-lg p-1 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {form.password && (
                <div className="mt-2">
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4].map((bar) => (
                      <div
                        key={bar}
                        className={`h-1.5 flex-1 rounded-full ${
                          strength.score >= bar ? strength.color : 'bg-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="mt-1 text-[11px] font-medium text-slate-500">
                    Password strength: <span className="font-semibold">{strength.label}</span>
                  </p>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="reg-confirm" className="mb-1.5 block text-xs font-semibold text-[#172B4D]">
                Confirm Password
              </label>
              <input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                required
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="Re-enter your password"
                className="input-field"
              />
              {form.confirmPassword && form.confirmPassword !== form.password && (
                <p className="mt-1 text-xs text-rose-600">Passwords do not match</p>
              )}
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={form.acceptTerms}
                onChange={(e) => setForm({ ...form, acceptTerms: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#20B8A9] focus:ring-[#20B8A9]"
              />
              <span>
                I agree to the{' '}
                <Link to="/contact" className="font-semibold text-[#123B5D] underline">
                  Terms & Conditions
                </Link>{' '}
                and booking cancellation policy.
              </span>
            </label>

            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading ? 'Creating account...' : 'Create Account'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[#20B8A9] hover:text-[#123B5D]">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
