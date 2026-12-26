import { Link } from 'react-router-dom';

export default function BrandMark({ className = '', showTagline = false, to = '/' }) {
  const content = (
    <span className={`inline-flex items-center gap-3 group ${className}`}>
      <svg
        width="30"
        height="30"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0 transition-transform duration-700 ease-out group-hover:rotate-45"
      >
        <circle cx="18" cy="18" r="14.5" stroke="#C8A45D" strokeWidth="1" opacity="0.9" />
        <ellipse cx="18" cy="18" rx="6.5" ry="14.5" stroke="#C8A45D" strokeWidth="0.85" opacity="0.7" />
        <line x1="3.5" y1="18" x2="32.5" y2="18" stroke="#C8A45D" strokeWidth="0.85" opacity="0.7" />
        <circle cx="18" cy="18" r="1.8" fill="#F3EBDD" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="font-serif text-[1.12rem] tracking-[0.24em] text-[#F3EBDD] uppercase">
          Wanderworld
        </span>
        {showTagline && (
          <span className="mt-1.5 text-[0.65rem] tracking-[0.22em] text-[#C8A45D] uppercase">
            Discover · Plan · Share
          </span>
        )}
      </span>
    </span>
  );

  if (!to) {
    return content;
  }

  return (
    <Link
      to={to}
      className="inline-flex items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A45D]"
      aria-label="WANDERWORLD home"
    >
      {content}
    </Link>
  );
}
