import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { HERO_MEDIA } from '../../data/destinations';
import Button from '../common/Button';
import SmartImage from '../common/SmartImage';

export default function HeroSection() {
  const scrollToSearch = (event) => {
    event.preventDefault();
    const target = document.getElementById('travel-search');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      aria-label="Hero"
      className="relative flex min-h-screen min-h-[680px] w-full flex-col justify-end overflow-hidden bg-[#0E0E0F]"
    >
      {/* Background Cinematic Photograph */}
      <motion.div
        initial={{ scale: 1.07 }}
        animate={{ scale: 1 }}
        transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0"
      >
        <SmartImage
          src={HERO_MEDIA.image}
          alt={HERO_MEDIA.alt}
          priority
          fallbackTitle="WANDERWORLD"
          fallbackSubtitle="Above the cloudline"
          className="h-full w-full"
        />
      </motion.div>

      {/* Subtle layered dark editorial overlays */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0E0E0F]/72 via-[#0E0E0F]/38 to-[#0E0E0F]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0E0E0F]/80 via-[#0E0E0F]/30 to-transparent"
      />

      {/* Hero Foreground Content */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col justify-end px-6 pt-36 pb-20 lg:px-12 lg:pb-24">
        <motion.div
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-3xl"
        >
          <p className="mb-6 flex items-center gap-4 text-[0.7rem] font-medium uppercase tracking-[0.32em] text-[#C8A45D]">
            <span aria-hidden="true" className="h-px w-10 bg-[#C8A45D]/70" />
            <span>Discover · Plan · Share</span>
          </p>

          <h1 className="font-serif text-[2.85rem] font-normal leading-[1.03] tracking-[0.01em] text-[#F3EBDD] sm:text-6xl lg:text-[5.25rem]">
            THE WORLD
            <br />
            IS <span className="italic text-[#E9D9B8]">WAITING.</span>
          </h1>

          <p className="mt-7 max-w-xl text-[1.02rem] leading-[1.75] text-[#F3EBDD]/84 sm:text-[1.08rem]">
            Discover extraordinary places, plan unforgettable journeys and share the stories that make every adventure yours.
          </p>

          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
            <Button to="/explore" variant="primary" size="lg">
              <span>Explore Destinations</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              href="#travel-search"
              onClick={scrollToSearch}
              variant="secondary"
              size="lg"
            >
              <span>Plan Your Journey</span>
            </Button>
          </div>
        </motion.div>

        {/* Quiet bottom metadata strip */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.9, delay: 0.55 }}
          className="mt-16 flex flex-col gap-4 border-t border-[#F3EBDD]/14 pt-6 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-[0.7rem] uppercase tracking-[0.26em] text-[#C2B8A8]">
            {HERO_MEDIA.caption}
          </p>
          <a
            href="#travel-search"
            onClick={scrollToSearch}
            className="inline-flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.24em] text-[#C8A45D] transition-colors hover:text-[#F3EBDD]"
          >
            <span>Begin Planning</span>
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </motion.div>
      </div>
    </section>
  );
}
