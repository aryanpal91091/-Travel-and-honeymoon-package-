import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Compass, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, getApiErrorMessage } from '../services/api';
import { handleImageError } from '../utils/format';

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [forgotMode, setForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  const [googleEnabled, setGoogleEnabled] = useState(false);

  useEffect(() => {
    api
      .get('/auth/config')
      .then(({ data }) => setGoogleEnabled(Boolean(data.googleAuthEnabled)))
      .catch(() => setGoogleEnabled(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setLoading(true);
    try {
      const user = await login({ email: email.trim(), password, rememberMe });
      showToast(`Welcome back, ${user.name}!`, 'success');
      if (from) {
        navigate(from, { replace: true });
      } else if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/my-bookings', { replace: true });
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid email or password'));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: forgotEmail });
      showToast(data.message, 'success');
      setForgotMode(false);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not process request'), 'error');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-[#F8FAFC]">
      {/* Left Split Visual */}
      <div className="relative hidden w-1/2 overflow-hidden bg-[#123B5D] lg:flex lg:flex-col lg:justify-between lg:p-12">
        <img
          src="https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=1400&q=80"
          alt="Kashmir Dal Lake reflection"
          onError={handleImageError}
          className="absolute inset-0 h-full w-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#123B5D] via-[#123B5D]/40 to-transparent" />

        <div className="relative z-10 flex items-center gap-2.5 text-white">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
            <Compass className="h-5 w-5 text-[#20B8A9]" />
          </span>
          <span className="font-display text-xl font-extrabold">WanderWise AI</span>
        </div>

        <div className="relative z-10 max-w-md text-white">
          <p className="font-display text-3xl font-bold leading-snug">
            “Travel is the only thing you buy that makes you richer.”
          </p>
          <p className="mt-4 text-sm text-slate-200">
            Access your saved wishlists, manage upcoming itineraries, download PayzoPlus-verified
            invoices, and plan smarter with AI.
          </p>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-1 items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md rounded-3xl border border-slate-100 bg-white p-8 shadow-card">
          {!forgotMode ? (
            <>
              <div>
                <h1 className="font-display text-2xl font-extrabold text-[#123B5D]">
                  Welcome back
                </h1>
                <p className="mt-1.5 text-sm text-slate-500">
                  Sign in to continue your travel planning
                </p>
              </div>

              {error && (
                <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-[#172B4D]">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      id="login-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="input-field pl-10"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-[#172B4D]">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="input-field pl-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-2.5 rounded-lg p-1 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-[#20B8A9] focus:ring-[#20B8A9]"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => setForgotMode(true)}
                    className="font-semibold text-[#20B8A9] hover:text-[#123B5D]"
                  >
                    Forgot password?
                  </button>
                </div>

                <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                  {loading ? 'Signing in...' : 'Login'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {googleEnabled && (
                <div className="mt-5">
                  <div className="relative flex items-center py-2">
                    <div className="flex-grow border-t border-slate-200" />
                    <span className="mx-3 text-xs text-slate-400">or</span>
                    <div className="flex-grow border-t border-slate-200" />
                  </div>
                  <p className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center text-xs text-slate-600">
                    Google Sign-In is configured on this server. Use Google Identity Services to
                    issue an ID token to <code className="font-mono">/api/auth/google</code>.
                  </p>
                </div>
              )}

              <p className="mt-6 text-center text-sm text-slate-600">
                New to WanderWise AI?{' '}
                <Link to="/register" className="font-bold text-[#20B8A9] hover:text-[#123B5D]">
                  Create Account
                </Link>
              </p>
            </>
          ) : (
            <div>
              <h2 className="font-display text-2xl font-extrabold text-[#123B5D]">
                Reset Password
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Enter your registered email address to initiate a password reset.
              </p>
              <form onSubmit={handleForgotSubmit} className="mt-6 space-y-4">
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-field"
                />
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setForgotMode(false)}
                    className="btn-outline flex-1"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="btn-primary flex-1"
                  >
                    {forgotLoading ? 'Sending...' : 'Send Reset Link'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
