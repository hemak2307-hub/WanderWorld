import { motion } from 'framer-motion';
import { ArrowRight, Camera, Feather } from 'lucide-react';
import { EDITORIAL_MEDIA } from '../../data/destinations';
import Button from '../common/Button';
import SmartImage from '../common/SmartImage';

export default function CommunityIntroSection() {
  return (
    <section
      aria-labelledby="community-intro-heading"
      className="border-t border-[#F3EBDD]/12 bg-[#141312] py-24 lg:py-32"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-12">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="order-2 lg:order-1 lg:col-span-6"
          >
            <p className="text-[0.7rem] font-medium uppercase tracking-[0.28em] text-[#C8A45D]">
              The Travel Journal
            </p>
            <h2
              id="community-intro-heading"
              className="mt-5 font-serif text-3xl leading-[1.14] text-[#F3EBDD] sm:text-4xl lg:text-5xl"
            >
              Stories worth keeping, <span className="italic text-[#E9D9B8]">quietly shared.</span>
            </h2>
            <p className="mt-6 text-[0.96rem] leading-[1.8] text-[#C2B8A8]">
              Every journey leaves behind more than coordinates. The WANDERWORLD Community is being built as a calm editorial space for field notes, long-form reflections, and unhurried travel photography — free from algorithmic noise.
            </p>

            <div className="mt-8 grid gap-6 border-t border-[#F3EBDD]/12 pt-8 sm:grid-cols-2">
              <div className="flex items-start gap-3.5">
                <Feather
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A45D]"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="font-sans text-xs font-medium uppercase tracking-[0.2em] text-[#F3EBDD]">
                    Field Notes &amp; Essays
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#C2B8A8]">
                    Document itineraries, reflections, and local discoveries in your own voice.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <Camera
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#A8684A]"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="font-sans text-xs font-medium uppercase tracking-[0.2em] text-[#F3EBDD]">
                    Curated Photography
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#C2B8A8]">
                    High-resolution galleries prepared for authentic traveller contributions in Step 2.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-5">
              <Button to="/community" variant="secondary">
                <span>Visit Community Journal</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button to="/signup" variant="ghost">
                <span>Create an Account</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.5, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="order-1 lg:order-2 lg:col-span-6"
          >
            <SmartImage
              src={EDITORIAL_MEDIA.community.image}
              alt={EDITORIAL_MEDIA.community.alt}
              eager
              fallbackTitle="Travel Journal"
              className="aspect-[4/3] w-full"
            />
            <p className="mt-4 text-right text-[0.68rem] uppercase tracking-[0.22em] text-[#9A9082]">
              No seeded posts or synthetic profiles — ready for real stories in Step 2.
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
