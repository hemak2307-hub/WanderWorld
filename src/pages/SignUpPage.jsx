import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, UserPlus } from 'lucide-react';
import SmartImage from '../components/common/SmartImage';
import Button from '../components/common/Button';
import SupabaseSetupBanner from '../components/common/SupabaseSetupBanner';
import { FEATURED_DESTINATIONS } from '../data/destinations';
import { useAuth } from '../context/AuthContext';

export default function SignUpPage() {
  const { signUp, user, isConfigured } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      navigate('/profile', { replace: true });
    }
  }, [user, navigate]);

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setSubmitError('');
    setSuccessMessage('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (form.name.trim().length < 2) {
      nextErrors.name = 'Please enter your full name.';
    }
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (form.password.length < 8) {
      nextErrors.password = 'Use at least 8 characters for your password.';
    }
    if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setSubmitError('');
      setSuccessMessage('');
      return;
    }

    setErrors({});
    setSubmitError('');
    setSuccessMessage('');
    setSubmitting(true);

    try {
      const data = await signUp({
        fullName: form.name,
        email: form.email,
        password: form.password,
      });

      if (data?.session) {
        navigate('/profile', { replace: true });
      } else {
        setSuccessMessage(
          `Account created for ${form.email.trim()}. Please check your inbox to confirm your email address, then sign in.`
        );
        setForm({ name: '', email: '', password: '', confirmPassword: '' });
      }
    } catch (err) {
      setSubmitError(err.message || 'Unable to create account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const photo = FEATURED_DESTINATIONS[4]; // Marrakech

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
              A private home for every place you dream of returning to.
            </p>
          </div>
        </SmartImage>
      </div>

      {/* Form Side */}
      <div className="flex items-center justify-center px-6 py-16 lg:col-span-6 lg:px-16">
        <div className="w-full max-w-md">
          <p className="flex items-center gap-2 text-[0.68rem] uppercase tracking-[0.28em] text-[#C8A45D]">
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Join WANDERWORLD</span>
          </p>
          <h1 className="mt-4 font-serif text-4xl text-[#F3EBDD]">Create Account</h1>
          <p className="mt-3 text-sm leading-relaxed text-[#C2B8A8]">
            Save destinations worldwide, manage your profile, and sync your travel wishlist via Supabase.
          </p>

          {!isConfigured && (
            <div className="mt-6">
              <SupabaseSetupBanner compact />
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="signup-name"
                className="block text-[0.68rem] uppercase tracking-[0.24em] text-[#C8A45D]"
              >
                Full Name
              </label>
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                value={form.name}
                onChange={handleChange('name')}
                placeholder="Your full name"
                className="mt-2 w-full border border-[#F3EBDD]/18 bg-[#141416] px-4 py-3 text-sm text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
              />
              {errors.name && (
                <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-[#E29876]">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{errors.name}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="signup-email"
                className="block text-[0.68rem] uppercase tracking-[0.24em] text-[#C8A45D]"
              >
                Email Address
              </label>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={handleChange('email')}
                placeholder="you@example.com"
                className="mt-2 w-full border border-[#F3EBDD]/18 bg-[#141416] px-4 py-3 text-sm text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
              />
              {errors.email && (
                <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-[#E29876]">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{errors.email}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="signup-password"
                className="block text-[0.68rem] uppercase tracking-[0.24em] text-[#C8A45D]"
              >
                Password
              </label>
              <div className="relative mt-2">
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={handleChange('password')}
                  placeholder="Minimum 8 characters"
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

            <div>
              <label
                htmlFor="signup-confirm"
                className="block text-[0.68rem] uppercase tracking-[0.24em] text-[#C8A45D]"
              >
                Confirm Password
              </label>
              <input
                id="signup-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={handleChange('confirmPassword')}
                placeholder="Re-enter your password"
                className="mt-2 w-full border border-[#F3EBDD]/18 bg-[#141416] px-4 py-3 text-sm text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
              />
              {errors.confirmPassword && (
                <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-[#E29876]">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{errors.confirmPassword}</span>
                </p>
              )}
            </div>

            <p className="text-xs leading-relaxed text-[#9A9082]">
              By creating an account, you acknowledge our{' '}
              <Link to="/terms" className="text-[#C2B8A8] underline underline-offset-4 hover:text-[#F3EBDD]">
                Terms (Placeholder)
              </Link>{' '}
              and{' '}
              <Link to="/privacy" className="text-[#C2B8A8] underline underline-offset-4 hover:text-[#F3EBDD]">
                Privacy Policy (Placeholder)
              </Link>
              .
            </p>

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 border border-[#A8684A]/60 bg-[#1B1412] p-4 text-xs leading-relaxed text-[#E8B298]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#A8684A]" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-start gap-2.5 border border-[#C8A45D]/45 bg-[#171614] p-4 text-xs leading-relaxed text-[#F3EBDD]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A45D]" aria-hidden="true" />
                <span>{successMessage}</span>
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
                  <span>Creating Account...</span>
                </>
              ) : (
                <span>Create Account</span>
              )}
            </Button>
          </form>

          <p className="mt-8 border-t border-[#F3EBDD]/12 pt-6 text-sm text-[#C2B8A8]">
            Already have an account?{' '}
            <Link to="/login" className="text-[#C8A45D] underline-offset-4 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
