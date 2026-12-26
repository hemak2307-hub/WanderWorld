import { AlertTriangle } from 'lucide-react';
import EditorialHeader from '../components/common/EditorialHeader';

const SECTIONS = [
  {
    title: '1. Overview (Placeholder)',
    body: 'This Privacy Policy draft outlines intended data practices for WANDERWORLD. During Step 1 (Foundation & Cinematic UI), no backend database, user authentication, cookies, or third-party tracking scripts are active.',
  },
  {
    title: '2. Information We Plan to Collect in Step 2 (Placeholder)',
    body: 'When Supabase Authentication and persistent trip storage are enabled, WANDERWORLD may store account email addresses, user-submitted profile details, saved itineraries, and community stories expressly created by the member.',
  },
  {
    title: '3. Third-Party Services & API Security (Placeholder)',
    body: 'Future integrations with Gemini (AI Travel Assistant) and SerpApi (flight discovery) will be routed exclusively through secure server-side functions. Secret API keys will never be exposed in client-side code.',
  },
  {
    title: '4. Your Rights & Revisions (Placeholder)',
    body: 'This document is unfinished placeholder text and does not constitute legal advice. It must be reviewed, completed with jurisdiction-specific disclosures (GDPR/CCPA as applicable), and updated before public launch.',
  },
];

export default function PrivacyPage() {
  return (
    <>
      <EditorialHeader
        eyebrow="Legal · Placeholder Draft"
        title="Privacy Policy"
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
