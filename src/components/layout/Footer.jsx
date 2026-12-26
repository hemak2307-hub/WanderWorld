import { Link } from 'react-router-dom';
import { Globe, Instagram, Mail, Youtube } from 'lucide-react';
import BrandMark from '../common/BrandMark';
import {
  FOOTER_COMPANY_LINKS,
  FOOTER_DISCOVER_LINKS,
  FOOTER_PLATFORM_LINKS,
} from '../../data/navigation';

const SOCIAL_LINKS = [
  { label: 'Instagram', href: 'https://www.instagram.com', icon: Instagram },
  { label: 'YouTube', href: 'https://www.youtube.com', icon: Youtube },
  { label: 'Journal Web', href: '/community', icon: Globe, internal: true },
  { label: 'Contact Email', href: '/contact', icon: Mail, internal: true },
];

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[#F3EBDD]/14 bg-[#0B0B0C] text-[#F3EBDD]">
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-12 lg:py-22">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-5">
            <BrandMark showTagline />
            <p className="mt-6 max-w-sm text-[0.94rem] leading-[1.75] text-[#C2B8A8]">
              Discover the world. Plan your journey. Share your story. An editorial travel sanctuary crafted for thoughtful exploration.
            </p>
            <div className="mt-8 flex items-center gap-3">
              {SOCIAL_LINKS.map((item) => {
                const Icon = item.icon;
                const sharedClass =
                  'inline-flex h-10 w-10 items-center justify-center border border-[#F3EBDD]/16 text-[#F3EBDD]/78 transition-all duration-300 hover:border-[#C8A45D] hover:text-[#C8A45D]';
                return item.internal ? (
                  <Link
                    key={item.label}
                    to={item.href}
                    aria-label={item.label}
                    className={sharedClass}
                  >
                    <Icon className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                  </Link>
                ) : (
                  <a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.label}
                    className={sharedClass}
                  >
                    <Icon className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Link Columns */}
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-7">
            <div>
              <h3 className="font-sans text-[0.68rem] font-medium uppercase tracking-[0.26em] text-[#C8A45D]">
                Discover
              </h3>
              <ul className="mt-5 space-y-3">
                {FOOTER_DISCOVER_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="text-sm text-[#C2B8A8] transition-colors duration-200 hover:text-[#F3EBDD]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-sans text-[0.68rem] font-medium uppercase tracking-[0.26em] text-[#C8A45D]">
                Platform
              </h3>
              <ul className="mt-5 space-y-3">
                {FOOTER_PLATFORM_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="text-sm text-[#C2B8A8] transition-colors duration-200 hover:text-[#F3EBDD]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-sans text-[0.68rem] font-medium uppercase tracking-[0.26em] text-[#C8A45D]">
                House &amp; Legal
              </h3>
              <ul className="mt-5 space-y-3">
                {FOOTER_COMPANY_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="text-sm text-[#C2B8A8] transition-colors duration-200 hover:text-[#F3EBDD]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-16 flex flex-col gap-4 border-t border-[#F3EBDD]/12 pt-8 text-xs text-[#9A9082] sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {year} WANDERWORLD. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link to="/privacy" className="transition-colors hover:text-[#F3EBDD]">
              Privacy
            </Link>
            <Link to="/terms" className="transition-colors hover:text-[#F3EBDD]">
              Terms
            </Link>
            <span className="text-[#C8A45D]/85 uppercase tracking-[0.18em] text-[0.68rem]">
              Foundation Release · Step 1
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
