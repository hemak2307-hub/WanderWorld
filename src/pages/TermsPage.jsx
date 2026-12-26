import { AlertTriangle } from 'lucide-react';
import EditorialHeader from '../components/common/EditorialHeader';

const SECTIONS = [
  {
    title: '1. Scope of This Preview (Placeholder)',
    body: 'WANDERWORLD is currently presented as Step 1: Foundation & Cinematic UI. Travel search, flight inquiry, account forms, and the AI assistant composer operate purely as frontend demonstrations with no live bookings or financial transactions.',
  },
  {
    title: '2. Accuracy & External Sources (Placeholder)',
    body: 'Curated destination descriptions and photographs are provided for editorial presentation. When live flight and AI services connect in Step 2, travellers remain responsible for verifying visas, fares, and schedules directly with carriers.',
  },
  {
    title: '3. Community Contributions (Placeholder)',
    body: 'Future community stories and photography uploaded by members must respect copyright, authenticity, and community standards. Final moderation terms will be published alongside Step 2 launch.',
  },
  {
    title: '4. Final Legal Review Required (Placeholder)',
    body: 'These Terms of Service are placeholder text and are not legally binding in their current draft form. Replace with finalized terms reviewed by qualified legal counsel before public release.',
  },
];

export default function TermsPage() {
  return (
    <>
      <EditorialHeader
        eyebrow="Legal · Placeholder Draft"
        title="Terms of Service"
        description="Placeholder text provided for structural completeness in Step 1. Replace with finalized legal counsel copy before production launch."
        minHeight="min-h-[36vh] lg:min-h-[40vh]"
      />

      <section className="bg-[#0E0E0F] py-16 lg:py-24">
        <div className="mx-auto max-w-3xl px-6 lg:px-12">
          <div className="mb-12 flex items-start gap-3.5 border border-[#A8684A]/50 bg-[#181412] p-5 text-sm text-[#E8C0AA]">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#A8684A]" aria-hidden="true" />
            <p className="leading-relaxed">
              <strong>Placeholder Legal Notice:</strong> This page is intentionally labeled as unfinished placeholder content for Step 1 development and must be reviewed and finalized prior to launch.
            </p>
          </div>

          <div className="space-y-10">
            {SECTIONS.map((item) => (
              <article key={item.title} className="border-t border-[#F3EBDD]/12 pt-7">
                <h2 className="font-serif text-2xl text-[#F3EBDD]">{item.title}</h2>
                <p className="mt-3 text-sm leading-[1.85] text-[#C2B8A8]">{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
