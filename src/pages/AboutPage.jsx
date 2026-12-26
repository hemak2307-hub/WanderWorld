import EditorialHeader from '../components/common/EditorialHeader';
import Button from '../components/common/Button';
import { EDITORIAL_MEDIA } from '../data/destinations';

const PRINCIPLES = [
  {
    index: '01',
    title: 'Calm Over Clutter',
    copy: 'Most travel websites shout with flashing discounts and pop-ups. WANDERWORLD gives geography, light, and thoughtful planning room to breathe.',
  },
  {
    index: '02',
    title: 'Honest Engineering',
    copy: 'No fabricated reviews, invented ticket prices, or synthetic community accounts. Every feature clearly reflects whether it is live or scheduled for Step 2.',
  },
  {
    index: '03',
    title: 'Security by Architecture',
    copy: 'External credentials — Supabase service-role keys, Gemini, and SerpApi — belong strictly on the server, never inside client-side bundles.',
  },
];

export default function AboutPage() {
  return (
    <>
      <EditorialHeader
        eyebrow="Our Vision"
        title={
          <>
            About <span className="italic text-[#E9D9B8]">WANDERWORLD</span>
          </>
        }
        description="Discover the world. Plan your journey. Share your story. Designed as a timeless editorial home for discerning explorers."
        image={EDITORIAL_MEDIA.aboutHeader.image}
        alt={EDITORIAL_MEDIA.aboutHeader.alt}
      />

      <section className="bg-[#0E0E0F] py-20 lg:py-28">
        <div className="mx-auto max-w-5xl px-6 lg:px-12">
          <div className="max-w-3xl">
            <p className="text-[0.68rem] uppercase tracking-[0.28em] text-[#C8A45D]">
              Manifesto
            </p>
            <h2 className="mt-4 font-serif text-3xl leading-[1.2] text-[#F3EBDD] sm:text-4xl">
              Travel deserves the quiet elegance of a well-bound monograph.
            </h2>
            <p className="mt-6 text-[0.98rem] leading-[1.85] text-[#C2B8A8]">
              WANDERWORLD begins with a simple conviction: planning a journey should feel like anticipating it, not wrestling a spreadsheet. Step 1 establishes our visual language, editorial pacing, accessible navigation, and resilient frontend architecture.
            </p>
            <p className="mt-5 text-[0.98rem] leading-[1.85] text-[#C2B8A8]">
              Step 2 will thoughtfully connect secure backend services — Supabase Authentication &amp; Database, server-side Gemini AI trip guidance, server-side SerpApi flight lookup, and curated Wikimedia Commons imagery — while preserving the stillness you experience today.
            </p>
          </div>

          <div className="mt-20 grid gap-12 border-t border-[#F3EBDD]/14 pt-14 md:grid-cols-3">
            {PRINCIPLES.map((item) => (
              <div key={item.index}>
                <span className="text-[0.68rem] uppercase tracking-[0.26em] text-[#C8A45D]">
                  {item.index}
                </span>
                <h3 className="mt-3 font-serif text-2xl text-[#F3EBDD]">{item.title}</h3>
                <p className="mt-3 text-sm leading-[1.8] text-[#C2B8A8]">{item.copy}</p>
              </div>
            ))}
          </div>

          <div className="mt-20 flex flex-wrap gap-4 border-t border-[#F3EBDD]/14 pt-12">
            <Button to="/explore" variant="primary">
              Explore Destinations
            </Button>
            <Button to="/contact" variant="secondary">
              Contact the Team
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
