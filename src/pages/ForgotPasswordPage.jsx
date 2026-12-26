import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound, Loader2 } from 'lucide-react';
import EditorialHeader from '../components/common/EditorialHeader';
import Button from '../components/common/Button';
import SupabaseSetupBanner from '../components/common/SupabaseSetupBanner';
import { useAuth } from '../context/AuthContext';

export default function ForgotPasswordPage() {
  const { requestPasswordReset, isConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      await requestPasswordReset(email);
      setSuccess(
        `If an account exists for ${email.trim()}, a password recovery link has been sent. Open it to set a new password.`
      );
    } catch (err) {
      setError(err.message || 'Unable to send recovery email. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <EditorialHeader
        eyebrow="Account Recovery"
        title={
          <>
            Reset <span className="italic text-[#E9D9B8]">Password</span>
          </>
        }
        description="Enter your account email and we will send a secure Supabase recovery link."
        minHeight="min-h-[36vh]"
      />
      <section className="bg-[#0E0E0F] py-16 lg:py-24">
        <div className="mx-auto max-w-md px-6">
          {!isConfigured && (
            <div className="mb-6">
              <SupabaseSetupBanner compact />
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-6 border border-[#F3EBDD]/14 bg-[#141416] p-8"
          >
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-[#C8A45D]">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              <span>Recovery Request</span>
            </div>

            <div>
              <label
                htmlFor="forgot-email"
                className="block text-[0.68rem] uppercase tracking-[0.24em] text-[#C8A45D]"
              >
                Email Address
              </label>
              <input
                id="forgot-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                  setSuccess('');
                }}
                placeholder="you@example.com"
                className="mt-2.5 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-3 text-sm text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
              />
            </div>

            {error && (
              <div role="alert" className="flex items-start gap-2.5 border border-[#A8684A]/60 bg-[#1B1412] p-3.5 text-xs text-[#E8B298]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#A8684A]" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div role="status" className="flex items-start gap-2.5 border border-[#C8A45D]/45 bg-[#171614] p-3.5 text-xs leading-relaxed text-[#F3EBDD]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A45D]" aria-hidden="true" />
                <span>{success}</span>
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
                  <span>Sending Link...</span>
                </>
              ) : (
                <span>Send Recovery Link</span>
              )}
            </Button>

            <Link
              to="/login"
              className="inline-flex items-center gap-2 text-xs text-[#C2B8A8] hover:text-[#C8A45D]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Return to Sign In</span>
            </Link>
          </form>
        </div>
      </section>
    </>
  );
}
