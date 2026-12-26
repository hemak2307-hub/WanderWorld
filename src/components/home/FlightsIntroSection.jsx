import { motion } from 'framer-motion';
import { ArrowRight, Plane } from 'lucide-react';
import { EDITORIAL_MEDIA } from '../../data/destinations';
import Button from '../common/Button';
import SmartImage from '../common/SmartImage';

export default function FlightsIntroSection() {
  return (
    <section
      aria-labelledby="flights-intro-heading"
      className="border-t border-[#F3EBDD]/12 bg-[#0E0E0F] py-24 lg:py-32"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-12">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <div className="relative">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-4 -left-4 hidden h-full w-full border border-[#C8A45D]/25 sm:block"
              />
              <SmartImage
                src={EDITORIAL_MEDIA.flights.image}
                alt={EDITORIAL_MEDIA.flights.alt}
                eager
                fallbackTitle="Flights Desk"
                className="relative aspect-[4/3] w-full"
              />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.5, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <p className="flex items-center gap-3 text-[0.7rem] font-medium uppercase tracking-[0.28em] text-[#C8A45D]">
              <Plane className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Flight Planning</span>
            </p>
            <h2
              id="flights-intro-heading"
              className="mt-5 font-serif text-3xl leading-[1.14] text-[#F3EBDD] sm:text-4xl lg:text-5xl"
            >
              Thoughtful routes, <span className="italic text-[#E9D9B8]">uncluttered</span> arrivals.
            </h2>
            <p className="mt-6 text-[0.96rem] leading-[1.8] text-[#C2B8A8]">
              Begin mapping your departure in our dedicated Flights workspace. Designed without noisy fare walls or artificial urgency, it will connect directly to live global schedules in Step 2 through secure server-side search.
            </p>

            <div className="mt-8 border-l border-[#A8684A] pl-5 text-sm leading-relaxed text-[#C2B8A8]">
              Live fares, carriers, and timetables are intentionally withheld until our verified flight provider integration goes live — no invented prices or mock schedules.
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-5">
              <Button to="/flights" variant="primary">
                <span>Open Flights Desk</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button to="/assistant" variant="secondary">
                <span>Plan With AI Assistant</span>
              </Button>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
