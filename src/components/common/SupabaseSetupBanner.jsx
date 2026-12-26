import { Info } from 'lucide-react';
import { SUPABASE_CONFIG_MESSAGE } from '../../lib/supabase';

export default function SupabaseSetupBanner({ compact = false }) {
  return (
    <div
      role="status"
      className={`flex items-start gap-3.5 border border-[#C8A45D]/40 bg-[#171614] text-left ${
        compact ? 'p-4 text-xs' : 'p-6 text-sm'
      }`}
    >
      <Info
        className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A45D]"
        aria-hidden="true"
      />
      <div className="space-y-1.5 leading-relaxed">
        <p className="text-[0.68rem] font-medium uppercase tracking-[0.24em] text-[#C8A45D]">
          Supabase Connection Required
        </p>
        <p className="text-[#F3EBDD]/90">{SUPABASE_CONFIG_MESSAGE}</p>
        {!compact && (
          <p className="text-xs text-[#C2B8A8]">
            Then run{' '}
            <code className="bg-[#0E0E0F] px-1.5 py-0.5 text-[#D9BC82]">
              supabase/migrations/0001_wanderworld_schema.sql
            </code>
            ,{' '}
            <code className="bg-[#0E0E0F] px-1.5 py-0.5 text-[#D9BC82]">
              0002_visited_destinations.sql
            </code>
            , and{' '}
            <code className="bg-[#0E0E0F] px-1.5 py-0.5 text-[#D9BC82]">
              0003_trips_community_ai_and_flights.sql
            </code>{' '}
            in your Supabase SQL Editor.
          </p>
        )}
      </div>
    </div>
  );
}
