import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { FEATURED_DESTINATIONS } from '../../data/destinations';
import {
  buildDestinationDetailUrl,
  slugifyDestination,
} from '../../services/nominatim';
import SectionIntro from '../common/SectionIntro';
import SmartImage from '../common/SmartImage';

function detailHref(dest) {
  return buildDestinationDetailUrl({
    slug: slugifyDestination(`${dest.name}-${dest.country}`),
    name: dest.name,
    country: dest.country,
    region: dest.region,
    placeType: 'Destination',
    displayName: `${dest.name}, ${dest.country}`,
  });
}

const reveal = {
  initial: { opacity: 0.08, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.05 },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
};

export default function FeaturedDestinations() {
  const [lead, second, third, ...rest] = FEATURED_DESTINATIONS;

  return (
    <section
      aria-labelledby="featured-destinations-heading"
      className="bg-[#0E0E0F] py-24 lg:py-32"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-12">
        {/* Section Heading Row */}
        <div className="flex flex-col gap-6 border-b border-[#F3EBDD]/14 pb-12 lg:flex-row lg:items-end lg:justify-between">
          <SectionIntro
            eyebrow="Curated Atlas"
            title={
              <span id="featured-destinations-heading">
                Featured <span className="italic text-[#E9D9B8]">Destinations</span>
              </span>
            }
            description="A quiet selection of enduring places across continents — chosen for their light, architecture, landscape, and sense of stillness."
          />
          <Link
            to="/explore"
            className="editorial-link self-start text-[0.72rem] uppercase tracking-[0.24em] text-[#C8A45D] transition-colors hover:text-[#F3EBDD] lg:self-end"
          >
            <span>View Full Collection</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {/* Band 1: Lead Editorial Spread (7 / 5 split) */}
        <motion.article
          {...reveal}
          className="mt-16 grid items-center gap-10 lg:grid-cols-12 lg:gap-14"
        >
          <Link
            to={detailHref(lead)}
            className="group block lg:col-span-7"
          >
            <SmartImage
              src={lead.image}
              alt={lead.alt}
              eager
              fallbackTitle={`${lead.name}, ${lead.country}`}
              className="aspect-[16/10] w-full"
              imgClassName="transition-transform duration-[1100ms] ease-out group-hover:scale-[1.04]"
            />
          </Link>

          <div className="lg:col-span-5">
            <div className="flex items-center gap-4 text-[0.68rem] uppercase tracking-[0.26em] text-[#C8A45D]">
              <span>01</span>
              <span aria-hidden="true" className="h-px w-8 bg-[#C8A45D]/55" />
              <span>{lead.country}</span>
            </div>
            <h3 className="mt-5 font-serif text-4xl leading-tight text-[#F3EBDD] sm:text-5xl">
              {lead.name}
            </h3>
            <p className="mt-3 font-serif text-lg italic text-[#D9BC82]/90">
              {lead.tagline}
            </p>
            <p className="mt-6 text-[0.95rem] leading-[1.8] text-[#C2B8A8]">
              {lead.description}
            </p>
            <dl className="mt-8 grid grid-cols-2 gap-6 border-y border-[#F3EBDD]/12 py-5 text-xs">
              <div>
                <dt className="uppercase tracking-[0.2em] text-[#9A9082]">Coordinates</dt>
                <dd className="mt-1.5 text-[#F3EBDD]">{lead.coordinates}</dd>
              </div>
              <div>
                <dt className="uppercase tracking-[0.2em] text-[#9A9082]">Ideal Season</dt>
                <dd className="mt-1.5 text-[#F3EBDD]">{lead.season}</dd>
              </div>
            </dl>
            <div className="mt-8">
              <Link
                to={detailHref(lead)}
                className="editorial-link text-[0.72rem] uppercase tracking-[0.24em] text-[#C8A45D] transition-colors hover:text-[#F3EBDD]"
              >
                <span>Explore {lead.name}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </motion.article>

        {/* Band 2: Asymmetric Diptych (Tall portrait 5 cols + Offset landscape 7 cols) */}
        <div className="mt-24 grid gap-14 lg:grid-cols-12 lg:gap-12">
          <motion.article {...reveal} className="lg:col-span-5">
            <Link
              to={detailHref(second)}
              className="group block"
            >
              <SmartImage
                src={second.image}
                alt={second.alt}
                eager
                fallbackTitle={`${second.name}, ${second.country}`}
                className="aspect-[4/5] w-full"
                imgClassName="transition-transform duration-[1100ms] ease-out group-hover:scale-[1.04]"
              />
            </Link>
            <div className="mt-6">
              <p className="text-[0.68rem] uppercase tracking-[0.26em] text-[#C8A45D]">
                02 &nbsp;/&nbsp; {second.country}
              </p>
              <h3 className="mt-3 font-serif text-3xl text-[#F3EBDD]">
                {second.name}
              </h3>
              <p className="mt-3 text-[0.93rem] leading-[1.75] text-[#C2B8A8]">
                {second.description}
              </p>
              <div className="mt-5">
                <Link
                  to={detailHref(second)}
                  className="editorial-link text-[0.7rem] uppercase tracking-[0.24em] text-[#C8A45D] transition-colors hover:text-[#F3EBDD]"
                >
                  <span>Explore {second.name}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </motion.article>

          <motion.article
            {...reveal}
            transition={{ ...reveal.transition, delay: 0.1 }}
            className="lg:col-span-7 lg:mt-24"
          >
            <Link
              to={detailHref(third)}
              className="group block"
            >
              <SmartImage
                src={third.image}
                alt={third.alt}
                eager
                fallbackTitle={`${third.name}, ${third.country}`}
                className="aspect-[16/10] w-full"
                imgClassName="transition-transform duration-[1100ms] ease-out group-hover:scale-[1.04]"
              />
            </Link>
            <div className="mt-6 flex flex-col justify-between gap-4 border-t border-[#F3EBDD]/12 pt-6 sm:flex-row sm:items-end">
              <div className="max-w-lg">
                <p className="text-[0.68rem] uppercase tracking-[0.26em] text-[#C8A45D]">
                  03 &nbsp;/&nbsp; {third.country}
                </p>
                <h3 className="mt-3 font-serif text-3xl text-[#F3EBDD]">
                  {third.name}
                </h3>
                <p className="mt-3 text-[0.93rem] leading-[1.75] text-[#C2B8A8]">
                  {third.description}
                </p>
              </div>
              <Link
                to={detailHref(third)}
                className="editorial-link shrink-0 self-start text-[0.7rem] uppercase tracking-[0.24em] text-[#C8A45D] transition-colors hover:text-[#F3EBDD] sm:self-end"
              >
                <span>Explore</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </motion.article>
        </div>

        {/* Band 3: Staggered Editorial Trio */}
        <div className="mt-24 grid gap-12 border-t border-[#F3EBDD]/12 pt-16 md:grid-cols-3 lg:gap-10">
          {rest.map((dest, idx) => (
            <motion.article
              key={dest.id}
              {...reveal}
              transition={{ ...reveal.transition, delay: idx * 0.08 }}
              className={idx === 1 ? 'md:mt-10' : ''}
            >
              <Link
                to={detailHref(dest)}
                className="group block"
              >
                <SmartImage
                  src={dest.image}
                  alt={dest.alt}
                  eager
                  fallbackTitle={`${dest.name}, ${dest.country}`}
                  className={idx === 1 ? 'aspect-[4/5] w-full' : 'aspect-[4/3] w-full'}
                  imgClassName="transition-transform duration-[1100ms] ease-out group-hover:scale-[1.04]"
                />
              </Link>
              <div className="mt-5">
                <p className="text-[0.66rem] uppercase tracking-[0.26em] text-[#C8A45D]">
                  0{idx + 4} &nbsp;/&nbsp; {dest.country}
                </p>
                <h3 className="mt-2.5 font-serif text-2xl text-[#F3EBDD]">
                  {dest.name}
                </h3>
                <p className="mt-2.5 text-[0.9rem] leading-[1.7] text-[#C2B8A8]">
                  {dest.tagline}
                </p>
                <div className="mt-4">
                  <Link
                    to={detailHref(dest)}
                    className="editorial-link text-[0.68rem] uppercase tracking-[0.24em] text-[#C8A45D] transition-colors hover:text-[#F3EBDD]"
                  >
                    <span>Explore {dest.name.split(',')[0]}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
