import { useEffect, useRef, useState } from 'react';
import { Compass } from 'lucide-react';

export default function SmartImage({
  src,
  alt,
  className = '',
  imgClassName = '',
  priority = false,
  eager = false,
  showLoadingLabel = true,
  fallbackTitle = 'WANDERWORLD',
  fallbackSubtitle = 'Photograph currently unavailable',
  children,
}) {
  const imgRef = useRef(null);
  const [status, setStatus] = useState(src ? 'loading' : 'error');

  useEffect(() => {
    if (!src) {
      setStatus('error');
      return;
    }

    const img = imgRef.current;
    if (img && img.complete) {
      setStatus(img.naturalWidth > 0 ? 'loaded' : 'error');
      return;
    }

    setStatus('loading');
  }, [src]);

  const hasPosition = /\b(absolute|fixed|sticky)\b/.test(className);
  const loadingMode = priority || eager ? 'eager' : 'lazy';

  return (
    <div
      className={`${hasPosition ? '' : 'relative '}overflow-hidden bg-[#181614] ${className}`}
      data-image-status={status}
    >
      {/* Subtle branded loading plate so containers never appear as dead black boxes */}
      {status === 'loading' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex flex-col items-center justify-center bg-[radial-gradient(circle_at_top,#262018_0%,#171614_60%,#121213_100%)] p-6 text-center"
        >
          {showLoadingLabel && (
            <>
              <div className="mb-3 flex h-10 w-10 items-center justify-center border border-[#C8A45D]/28 text-[#C8A45D]/65 animate-pulse">
                <Compass className="h-4 w-4 stroke-[1.25]" />
              </div>
              <p className="font-serif text-sm tracking-wide text-[#F3EBDD]/70">
                {fallbackTitle}
              </p>
            </>
          )}
        </div>
      )}

      {status !== 'error' && src && (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading={loadingMode}
          decoding={priority ? 'sync' : 'async'}
          fetchPriority={priority ? 'high' : undefined}
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('error')}
          className={`h-full w-full object-cover object-center transition-opacity duration-400 ease-out ${
            status === 'loaded' ? 'opacity-100' : 'opacity-0'
          } ${imgClassName}`}
        />
      )}

      {/* Styled editorial fallback when an image fails to load */}
      {status === 'error' && (
        <div
          role="img"
          aria-label={alt || fallbackTitle}
          className="absolute inset-0 flex flex-col items-center justify-center bg-[radial-gradient(circle_at_top,#2A2118_0%,#171514_58%,#0E0E0F_100%)] p-6 text-center"
        >
          <div className="mb-4 flex h-12 w-12 items-center justify-center border border-[#C8A45D]/45 text-[#C8A45D]">
            <Compass className="h-5 w-5 stroke-[1.25]" aria-hidden="true" />
          </div>
          <p className="font-serif text-lg tracking-wide text-[#F3EBDD]">
            {fallbackTitle}
          </p>
          <p className="mt-1.5 text-[0.68rem] uppercase tracking-[0.22em] text-[#C2B8A8]">
            {fallbackSubtitle}
          </p>
        </div>
      )}

      {children}
    </div>
  );
}
