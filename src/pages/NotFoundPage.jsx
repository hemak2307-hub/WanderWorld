import { ArrowLeft, Compass } from 'lucide-react';
import Button from '../components/common/Button';

export default function NotFoundPage() {
  return (
    <section className="relative flex min-h-[82vh] items-center justify-center overflow-hidden bg-[#0E0E0F] px-6 pt-28 pb-20 text-center">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,#221C16_0%,#0E0E0F_62%)]"
      />
      <div className="relative z-10 max-w-xl">
        <span className="mx-auto inline-flex h-14 w-14 items-center justify-center border border-[#C8A45D]/40 text-[#C8A45D]">
          <Compass className="h-6 w-6 stroke-[1.2]" aria-hidden="true" />
        </span>
        <p className="mt-6 text-[0.7rem] uppercase tracking-[0.3em] text-[#C8A45D]">
          Error 404 · Off the Map
        </p>
        <h1 className="mt-4 font-serif text-5xl text-[#F3EBDD] sm:text-6xl">
          Coordinates <span className="italic text-[#E9D9B8]">unfound.</span>
        </h1>
        <p className="mt-5 text-sm leading-[1.8] text-[#C2B8A8]">
          The route you followed does not appear on our current atlas. Return to the main collection or begin a fresh journey from home.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Button to="/" variant="primary">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Return Home</span>
          </Button>
          <Button to="/explore" variant="secondary">
            <span>Explore Destinations</span>
          </Button>
        </div>
      </div>
    </section>
  );
}
