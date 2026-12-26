import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { DISCOVER_CATEGORIES } from '../../data/destinations';
import SectionIntro from '../common/SectionIntro';
import SmartImage from '../common/SmartImage';

const reveal = {
  initial: { opacity: 0.08, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.05 },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
};

export default function DiscoverSection() {
  const [mountains, beaches, culture, adventure, hiddenGems] = DISCOVER_CATEGORIES;

  return (
    <section
      aria-labelledby="discover-heading"
      className="border-t border-[#F3EBDD]/12 bg-[#121214] py-24 lg:py-32"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-12">
        <SectionIntro
          eyebrow="By Spirit & Landscape"
          title={
            <span id="discover-heading">
              Discover by <span className="italic text-[#E9D9B8]">Horizon</span>
            </span>
          }
          description="Five distinct ways to move through the world — from high alpine silence to sunlit archipelagos and lesser-known valleys."
        />

        {/* 01: Full-width Cinematic Banner — Mountains */}
        <motion.article {...reveal} className="mt-14">
          <Link
            to={mountains.to}
            className="group relative block aspect-[16/9] w-full overflow-hidden sm:aspect-[21/9]"
          >
            <SmartImage
              src={mountains.image}
              alt={mountains.alt}
              eager
              fallbackTitle={mountains.title}
              className="h-full w-full"
              imgClassName="transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]"
            >
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-[#0E0E0F]/88 via-[#0E0E0F]/45 to-transparent"
              />
              <div className="absolute inset-0 flex flex-col justify-end p-7 sm:p-10 lg:p-14">
                <p className="text-[0.68rem] font-medium uppercase tracking-[0.28em] text-[#C8A45D]">
                  {mountains.eyebrow}
                </p>
                <h3 className="mt-3 font-serif text-3xl text-[#F3EBDD] sm:text-5xl">
                  {mountains.title}
                </h3>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-[#F3EBDD]/84 sm:text-[0.95rem]">
                  {mountains.description}
                </p>
                <span className="mt-6 inline-flex items-center gap-2.5 text-[0.7rem] uppercase tracking-[0.24em] text-[#C8A45D] transition-transform duration-300 group-hover:translate-x-1">
                  <span>Explore {mountains.title}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
            </SmartImage>
          </Link>
        </motion.article>

        {/* 02 & 03: Asymmetric 7 / 5 Diptych — Beaches & Culture */}
        <div className="mt-10 grid gap-10 lg:grid-cols-12">
          <motion.article {...reveal} className="lg:col-span-7">
            <Link to={beaches.to} className="group block">
              <SmartImage
                src={beaches.image}
                alt={beaches.alt}
                eager
                fallbackTitle={beaches.title}
                className="aspect-[16/10] w-full"
                imgClassName="transition-transform duration-[1100ms] ease-out group-hover:scale-[1.04]"
              />
              <div className="flex flex-col justify-between gap-4 border-b border-[#F3EBDD]/14 py-6 sm:flex-row sm:items-end">
                <div>
                  <p className="text-[0.66rem] uppercase tracking-[0.26em] text-[#C8A45D]">
                    {beaches.eyebrow}
                  </p>
                  <h3 className="mt-2 font-serif text-3xl text-[#F3EBDD]">
                    {beaches.title}
                  </h3>
                  <p className="mt-2 max-w-md text-sm leading-relaxed text-[#C2B8A8]">
                    {beaches.description}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-2 text-[0.7rem] uppercase tracking-[0.22em] text-[#C8A45D] transition-transform duration-300 group-hover:translate-x-1">
                  <span>Discover</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          </motion.article>

          <motion.article
            {...reveal}
            transition={{ ...reveal.transition, delay: 0.08 }}
            className="lg:col-span-5"
          >
            <Link to={culture.to} className="group block">
              <SmartImage
                src={culture.image}
                alt={culture.alt}
                eager
                fallbackTitle={culture.title}
                className="aspect-[4/3] w-full lg:aspect-[5/4]"
                imgClassName="transition-transform duration-[1100ms] ease-out group-hover:scale-[1.04]"
              />
              <div className="border-b border-[#F3EBDD]/14 py-6">
                <p className="text-[0.66rem] uppercase tracking-[0.26em] text-[#C8A45D]">
                  {culture.eyebrow}
                </p>
                <div className="mt-2 flex items-end justify-between gap-4">
                  <h3 className="font-serif text-3xl text-[#F3EBDD]">
                    {culture.title}
                  </h3>
                  <span className="inline-flex shrink-0 items-center gap-2 text-[0.7rem] uppercase tracking-[0.22em] text-[#C8A45D] transition-transform duration-300 group-hover:translate-x-1">
                    <span>Discover</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#C2B8A8]">
                  {culture.description}
                </p>
              </div>
            </Link>
          </motion.article>
        </div>

        {/* 04: Split Feature Block (Text Left, Image Right) — Adventure */}
        <motion.article
          {...reveal}
          className="mt-16 grid items-center gap-8 border border-[#F3EBDD]/12 bg-[#0E0E0F] lg:grid-cols-12 lg:gap-0"
        >
          <div className="order-2 p-8 sm:p-12 lg:order-1 lg:col-span-5">
            <p className="text-[0.68rem] font-medium uppercase tracking-[0.28em] text-[#A8684A]">
              {adventure.eyebrow}
            </p>
            <h3 className="mt-4 font-serif text-3xl text-[#F3EBDD] sm:text-4xl">
              {adventure.title}
            </h3>
            <p className="mt-4 text-[0.94rem] leading-[1.8] text-[#C2B8A8]">
              {adventure.description}
            </p>
            <div className="mt-8">
              <Link
                to={adventure.to}
                className="editorial-link text-[0.7rem] uppercase tracking-[0.24em] text-[#C8A45D] transition-colors hover:text-[#F3EBDD]"
              >
                <span>Explore {adventure.title}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <Link
            to={adventure.to}
            className="group order-1 block lg:order-2 lg:col-span-7"
          >
            <SmartImage
              src={adventure.image}
              alt={adventure.alt}
              eager
              fallbackTitle={adventure.title}
              className="aspect-[16/10] w-full"
              imgClassName="transition-transform duration-[1100ms] ease-out group-hover:scale-[1.04]"
            />
          </Link>
        </motion.article>

        {/* 05: Left Metadata Rail + Offset Wide Image — Hidden Gems */}
        <motion.article
          {...reveal}
          className="mt-16 grid items-end gap-8 lg:grid-cols-12 lg:gap-12"
        >
          <div className="lg:col-span-4 lg:pb-4">
            <span aria-hidden="true" className="block h-px w-12 bg-[#C8A45D]" />
            <p className="mt-6 text-[0.68rem] font-medium uppercase tracking-[0.28em] text-[#C8A45D]">
              {hiddenGems.eyebrow}
            </p>
            <h3 className="mt-3 font-serif text-3xl text-[#F3EBDD] sm:text-4xl">
              {hiddenGems.title}
            </h3>
            <p className="mt-4 text-[0.94rem] leading-[1.8] text-[#C2B8A8]">
              {hiddenGems.description}
            </p>
            <div className="mt-7">
              <Link
                to={hiddenGems.to}
                className="editorial-link text-[0.7rem] uppercase tracking-[0.24em] text-[#C8A45D] transition-colors hover:text-[#F3EBDD]"
              >
                <span>Uncover Hidden Gems</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <Link to={hiddenGems.to} className="group block lg:col-span-8">
            <SmartImage
              src={hiddenGems.image}
              alt={hiddenGems.alt}
              eager
              fallbackTitle={hiddenGems.title}
              className="aspect-[16/9] w-full"
              imgClassName="transition-transform duration-[1100ms] ease-out group-hover:scale-[1.04]"
            />
          </Link>
        </motion.article>
      </div>
    </section>
  );
}
