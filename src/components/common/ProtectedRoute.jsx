import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import EditorialHeader from './EditorialHeader';
import SupabaseSetupBanner from './SupabaseSetupBanner';
import Button from './Button';

export default function ProtectedRoute({ children, pageTitle = 'Account Area' }) {
  const { user, loading, isConfigured } = useAuth();
  const location = useLocation();

  if (!isConfigured) {
    return (
      <>
        <EditorialHeader
          eyebrow="Member Area"
          title={pageTitle}
          description="This protected workspace connects directly to your Supabase project."
          minHeight="min-h-[36vh]"
        />
        <section className="bg-[#0E0E0F] py-16 lg:py-24">
          <div className="mx-auto max-w-3xl px-6 lg:px-12 space-y-6">
            <SupabaseSetupBanner />
            <div className="flex flex-wrap gap-4">
              <Button to="/explore" variant="primary">
                Explore Destinations
              </Button>
              <Button to="/login" variant="secondary">
                Sign In Page
              </Button>
            </div>
          </div>
        </section>
      </>
    );
  }

  if (loading) {
    return (
      <section className="flex min-h-[70vh] items-center justify-center bg-[#0E0E0F] px-6 pt-28">
        <div className="flex flex-col items-center gap-4 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#C8A45D]" aria-hidden="true" />
          <p className="text-xs uppercase tracking-[0.24em] text-[#C2B8A8]">
            Verifying session...
          </p>
        </div>
      </section>
    );
  }

  if (!user) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`);
    return (
      <Navigate
        to={`/login?next=${next}`}
        state={{ from: location.pathname, reason: 'auth-required' }}
        replace
      />
    );
  }

  return children;
}
