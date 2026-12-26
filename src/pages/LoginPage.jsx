import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import SmartImage from '../components/common/SmartImage';
import Button from '../components/common/Button';
import SupabaseSetupBanner from '../components/common/SupabaseSetupBanner';
import { FEATURED_DESTINATIONS } from '../data/destinations';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { signIn, user, isConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const nextUrl = searchParams.get('next') || '/profile';
  const safeNext = nextUrl.startsWith('/') && !nextUrl.startsWith('//') ? nextUrl : '/profile';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      navigate(safeNext, { replace: true });
    }
  }, [user, navigate, safeNext]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!password) {
      nextErrors.password = 'Please enter your password.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setSubmitError('');
      return;
    }

    setErrors({});
    setSubmitError('');
    setSubmitting(true);

    try {
      await signIn({ email, password });
      navigate(safeNext, { replace: true });
    } catch (err) {
      setSubmitError(err.message || 'Invalid email or password. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const photo = FEATURED_DESTINATIONS[0];
  const authRequiredNotice = location.state?.reason === 'auth-required';

  return (
    <section className="grid min-h-screen bg-[#0E0E0F] pt-20 lg:grid-cols-12">
      {/* Editorial Photo Side */}
      <div className="relative hidden lg:col-span-6 lg:block">
        <SmartImage
          src={photo.image}
          alt={photo.alt}
          priority
          fallbackTitle={photo.name}
          className="h-full w-full"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0E0E0F]/90 via-[#0E0E0F]/25 to-[#0E0E0F]/45"
          />
          <div className="absolute inset-x-0 bottom-0 p-12">
            <p className="text-[0.68rem] uppercase tracking-[0.28em] text-[#C8A45D]">
              {photo.name}, {photo.country}
            </p>
            <p className="mt-3 max-w-md font-serif text-3xl leading-snug text-[#F3EBDD]">
              Return to the journeys you are quietly shaping.
            </p>
          </div>
        </SmartImage>
      </div>

      {/* Form Side */}
      <div className="flex items-center justify-center px-6 py-16 lg:col-span-6 lg:px-16">
        <div className="w-full max-w-md">
          <p className="flex items-center gap-2 text-[0.68rem] uppercase tracking-[0.28em] text-[#C8A45D]">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Member Access</span>
          </p>
          <h1 className="mt-4 font-serif text-4xl text-[#F3EBDD]">Sign In</h1>
          <p className="mt-3 text-sm leading-relaxed text-[#C2B8A8]">
            Access your saved destinations, profile, and personal travel wishlist.
          </p>

          {!isConfigured && (
            <div className="mt-6">
              <SupabaseSetupBanner compact />
            </div>
          )}

          {authRequiredNotice && isConfigured && (
            <div
              role="status"
              className="mt-6 border border-[#C8A45D]/40 bg-[#171614] p-4 text-xs text-[#F3EBDD]"
            >
              Please sign in to access your protected account page.
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-6">
            <div>
              <label
                htmlFor="login-email"
                className="block text-[0.68rem] uppercase tracking-[0.24em] text-[#C8A45D]"
              >
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrors((prev) => ({ ...prev, email: undefined }));
                  setSubmitError('');
                }}
                placeholder="you@example.com"
                className="mt-2.5 w-full border border-[#F3EBDD]/18 bg-[#141416] px-4 py-3 text-sm text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
              />
              {errors.email && (
                <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-[#E29876]">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{errors.email}</span>
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-[0.68rem] uppercase tracking-[0.24em] text-[#C8A45D]"
                >
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs text-[#C2B8A8] underline-offset-4 hover:text-[#C8A45D] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative mt-2.5">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrors((prev) => ({ ...prev, password: undefined }));
                    setSubmitError('');
                  }}
                  placeholder="Enter your password"
                  className="w-full border border-[#F3EBDD]/18 bg-[#141416] px-4 py-3 pr-11 text-sm text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#C2B8A8] hover:text-[#F3EBDD] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-[#E29876]">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{errors.password}</span>
                </p>
              )}
            </div>

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 border border-[#A8684A]/60 bg-[#1B1412] p-4 text-xs leading-relaxed text-[#E8B298]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#A8684A]" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              disabled={submitting || !isConfigured}
              className="w-full disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Signing In...</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </Button>
          </form>

          <p className="mt-8 border-t border-[#F3EBDD]/12 pt-6 text-sm text-[#C2B8A8]">
            New to WANDERWORLD?{' '}
            <Link to="/signup" className="text-[#C8A45D] underline-offset-4 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
