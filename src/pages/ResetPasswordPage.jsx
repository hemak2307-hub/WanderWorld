import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from 'lucide-react';
import EditorialHeader from '../components/common/EditorialHeader';
import Button from '../components/common/Button';
import SupabaseSetupBanner from '../components/common/SupabaseSetupBanner';
import { useAuth } from '../context/AuthContext';

export default function ResetPasswordPage() {
  const { updatePassword, session, authEvent, isConfigured } = useAuth();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const queryParams = new URLSearchParams(window.location.search);
    const linkError =
      hashParams.get('error_description') || queryParams.get('error_description');
    if (linkError) {
      setError(decodeURIComponent(linkError.replace(/\+/g, ' ')));
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      await updatePassword(password);
      setSuccess('Your password has been updated. Redirecting to your profile...');
      setTimeout(() => navigate('/profile', { replace: true }), 1400);
    } catch (err) {
      setError(
        err.message || 'Recovery link may have expired. Please request a new password reset email.'
      );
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
            Choose a New <span className="italic text-[#E9D9B8]">Password</span>
          </>
        }
        description="Complete your password recovery securely after following your emailed Supabase link."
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
              <span>Update Credentials</span>
            </div>

            {isConfigured && authEvent === 'PASSWORD_RECOVERY' && session && (
              <div
                role="status"
                className="flex items-start gap-2.5 border border-[#C8A45D]/45 bg-[#171614] p-3.5 text-xs text-[#F3EBDD]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A45D]" aria-hidden="true" />
                <span>Recovery link verified. Enter a new password below.</span>
              </div>
            )}

            {isConfigured && !session && (
              <div className="border border-[#C8A45D]/35 bg-[#171614] p-3.5 text-xs leading-relaxed text-[#C2B8A8]">
                Open this page from your Supabase password-recovery email link to authenticate the reset session.{' '}
                <Link to="/forgot-password" className="text-[#C8A45D] underline">
                  Request a new link
                </Link>
                .
              </div>
            )}

            <div>
              <label
                htmlFor="reset-password"
                className="block text-[0.68rem] uppercase tracking-[0.24em] text-[#C8A45D]"
              >
                New Password
              </label>
              <input
                id="reset-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                placeholder="Minimum 8 characters"
                className="mt-2 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-3 text-sm text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="reset-confirm"
                className="block text-[0.68rem] uppercase tracking-[0.24em] text-[#C8A45D]"
              >
                Confirm New Password
              </label>
              <input
                id="reset-confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => {
                  setConfirm(e.target.value);
                  setError('');
                }}
                placeholder="Re-enter new password"
                className="mt-2 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-3 text-sm text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
              />
            </div>

            {error && (
              <div role="alert" className="flex items-start gap-2.5 border border-[#A8684A]/60 bg-[#1B1412] p-3.5 text-xs text-[#E8B298]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#A8684A]" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div role="status" className="flex items-start gap-2.5 border border-[#C8A45D]/45 bg-[#171614] p-3.5 text-xs text-[#F3EBDD]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A45D]" aria-hidden="true" />
                <span>{success}</span>
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              disabled={submitting || !isConfigured || !session}
              className="w-full disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Updating...</span>
                </>
              ) : (
                <span>Update Password</span>
              )}
            </Button>
          </form>
        </div>
      </section>
    </>
  );
}
