import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Compass,
  Globe,
  Loader2,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import EditorialHeader from '../components/common/EditorialHeader';
import SmartImage from '../components/common/SmartImage';
import Button from '../components/common/Button';
import { ALL_DESTINATIONS, EDITORIAL_MEDIA } from '../data/destinations';
import {
  buildDestinationDetailUrl,
  searchGlobalDestinations,
  slugifyDestination,
} from '../services/nominatim';

const CATEGORY_FILTERS = [
  { id: 'all', label: 'All Regions' },
  { id: 'mountains', label: 'Mountains' },
  { id: 'beaches', label: 'Beaches' },
  { id: 'culture', label: 'Culture' },
  { id: 'adventure', label: 'Adventure' },
  { id: 'hidden-gems', label: 'Hidden Gems' },
];

const GLOBAL_SUGGESTIONS = [
  'India',
  'Japan',
  'France',
  'Switzerland',
  'Brazil',
  'Egypt',
  'Australia',
  'New York',
];

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get('category') || 'all';
  const queryParam = searchParams.get('q') || '';

  const [queryInput, setQueryInput] = useState(queryParam);
  const [globalResults, setGlobalResults] = useState([]);
  const [globalLoading, setGlobalLoading] = useState(false);
  const [globalError, setGlobalError] = useState('');
  const [hasSearchedGlobal, setHasSearchedGlobal] = useState(false);

  // Sync local input if URL query param changes externally
  useEffect(() => {
    setQueryInput(queryParam);
  }, [queryParam]);

  // Debounced global search via OpenStreetMap Nominatim
  useEffect(() => {
    const trimmed = queryInput.trim();
    if (trimmed.length < 2) {
      setGlobalResults([]);
      setGlobalLoading(false);
      setGlobalError('');
      setHasSearchedGlobal(false);
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setGlobalLoading(true);
      setGlobalError('');
      searchGlobalDestinations(trimmed, { limit: 8, signal: controller.signal })
        .then((results) => {
          setGlobalResults(results);
          setHasSearchedGlobal(true);
        })
        .catch((err) => {
          if (err.name === 'AbortError') return;
          setGlobalError(
            err.message || 'Could not reach OpenStreetMap Nominatim right now.'
          );
          setGlobalResults([]);
          setHasSearchedGlobal(true);
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setGlobalLoading(false);
          }
        });
    }, 500);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [queryInput]);

  const filteredCurated = useMemo(() => {
    const normalized = queryInput.trim().toLowerCase();
    return ALL_DESTINATIONS.filter((dest) => {
      const matchesCategory =
        activeCategory === 'all' || dest.category === activeCategory;
      const matchesQuery =
        !normalized ||
        dest.name.toLowerCase().includes(normalized) ||
        dest.country.toLowerCase().includes(normalized) ||
        dest.region.toLowerCase().includes(normalized) ||
        dest.category.toLowerCase().includes(normalized) ||
        dest.tagline.toLowerCase().includes(normalized);
      return matchesCategory && matchesQuery;
    });
  }, [activeCategory, queryInput]);

  const setCategory = (categoryId) => {
    const next = new URLSearchParams(searchParams);
    if (categoryId === 'all') {
      next.delete('category');
    } else {
      next.set('category', categoryId);
    }
    setSearchParams(next, { replace: true });
  };

  const updateQuery = (value) => {
    setQueryInput(value);
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set('q', value);
    } else {
      next.delete('q');
    }
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setQueryInput('');
    setSearchParams({}, { replace: true });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateQuery(queryInput.trim());
  };

  return (
    <>
      <EditorialHeader
        eyebrow="Global Atlas"
        title={
          <>
            Explore the <span className="italic text-[#E9D9B8]">World</span>
          </>
        }
        description="Search any country, city, region, island, or landmark worldwide via OpenStreetMap Nominatim, complete with live Wikimedia Commons photography and verified destination summaries."
        image={EDITORIAL_MEDIA.exploreHeader.image}
        alt={EDITORIAL_MEDIA.exploreHeader.alt}
      />

      <section className="bg-[#0E0E0F] py-14 lg:py-20">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          {/* Worldwide Search Panel */}
          <form
            onSubmit={handleSearchSubmit}
            className="border border-[#C8A45D]/30 bg-[#141416] p-6 sm:p-8"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <label
                htmlFor="global-destination-search"
                className="flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.26em] text-[#C8A45D]"
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Worldwide Destination Search</span>
              </label>
              <span className="text-[0.68rem] text-[#9A9082]">
                Data &copy;{' '}
                <a
                  href="https://www.openstreetmap.org/copyright"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-[#F3EBDD]"
                >
                  OpenStreetMap contributors
                </a>
              </span>
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C8A45D]"
                  aria-hidden="true"
                />
                <input
                  id="global-destination-search"
                  type="search"
                  value={queryInput}
                  onChange={(e) => updateQuery(e.target.value)}
                  placeholder="Search any country, city, island, or landmark (e.g. India, Paris, Tokyo, Brazil)..."
                  className="w-full border border-[#F3EBDD]/20 bg-[#0E0E0F] py-3.5 pl-11 pr-10 text-sm text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
                />
                {queryInput && (
                  <button
                    type="button"
                    onClick={() => updateQuery('')}
                    aria-label="Clear search query"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#C2B8A8] hover:text-[#F3EBDD] cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              <Button type="submit" variant="primary" className="shrink-0">
                <span>Search Globe</span>
              </Button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[0.65rem] uppercase tracking-[0.22em] text-[#9A9082]">
                Try:
              </span>
              {GLOBAL_SUGGESTIONS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => updateQuery(term)}
                  className="border border-[#F3EBDD]/14 px-3 py-1 text-[0.68rem] tracking-[0.12em] text-[#C2B8A8] transition-colors hover:border-[#C8A45D] hover:text-[#C8A45D] cursor-pointer"
                >
                  {term}
                </button>
              ))}
            </div>
          </form>

          {/* Live Global Results Section */}
          {queryInput.trim().length >= 2 && (
            <div className="mt-10 border-b border-[#F3EBDD]/14 pb-12" aria-live="polite">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif text-2xl text-[#F3EBDD] sm:text-3xl">
                  Global Matches for{' '}
                  <span className="italic text-[#E9D9B8]">“{queryInput.trim()}”</span>
                </h2>
                {globalLoading && (
                  <span className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#C8A45D]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Searching OpenStreetMap...</span>
                  </span>
                )}
              </div>

              {globalError ? (
                <div
                  role="alert"
                  className="flex items-start gap-3 border border-[#A8684A]/55 bg-[#1B1412] p-5 text-sm text-[#E8C0AA]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#A8684A]" aria-hidden="true" />
                  <span>{globalError}</span>
                </div>
              ) : globalLoading && globalResults.length === 0 ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-32 animate-pulse border border-[#F3EBDD]/10 bg-[#141416]"
                    />
                  ))}
                </div>
              ) : hasSearchedGlobal && globalResults.length === 0 ? (
                <div className="border border-[#F3EBDD]/12 bg-[#141416] p-8 text-center text-sm text-[#C2B8A8]">
                  No global locations matched “{queryInput.trim()}”. Check spelling or try a broader country, city, or region name.
                </div>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {globalResults.map((place) => (
                    <Link
                      key={place.id}
                      to={buildDestinationDetailUrl(place)}
                      className="group flex flex-col justify-between border border-[#F3EBDD]/14 bg-[#141416] p-5 transition-all hover:border-[#C8A45D]/70 hover:bg-[#19181A]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[0.65rem] uppercase tracking-[0.22em]">
                          <span className="text-[#C8A45D]">{place.placeType}</span>
                          {place.countryCode && (
                            <span className="text-[#9A9082]">{place.countryCode}</span>
                          )}
                        </div>
                        <h3 className="mt-2.5 font-serif text-xl text-[#F3EBDD] transition-colors group-hover:text-[#E9D9B8]">
                          {place.name}
                        </h3>
                        <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-[#C2B8A8]">
                          <MapPin
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A8684A]"
                            aria-hidden="true"
                          />
                          <span className="line-clamp-2">{place.displayName}</span>
                        </p>
                      </div>
                      <span className="mt-5 inline-flex items-center gap-1.5 text-[0.68rem] uppercase tracking-[0.22em] text-[#C8A45D]">
                        <span>Open Destination</span>
                        <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Curated Editorial Collection */}
          <div className="mt-14">
            <div className="flex flex-col gap-6 border-b border-[#F3EBDD]/14 pb-8 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-[0.68rem] uppercase tracking-[0.26em] text-[#C8A45D]">
                  Curated Highlights
                </p>
                <h2 className="mt-2 font-serif text-3xl text-[#F3EBDD]">
                  Editorial Collection
                </h2>
              </div>

              <div
                role="tablist"
                aria-label="Filter curated destinations by category"
                className="flex flex-wrap items-center gap-2"
              >
                {CATEGORY_FILTERS.map((cat) => {
                  const isActive = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setCategory(cat.id)}
                      className={`border px-4 py-2 text-[0.7rem] uppercase tracking-[0.2em] transition-colors cursor-pointer ${
                        isActive
                          ? 'border-[#C8A45D] bg-[#C8A45D] font-medium text-[#0E0E0F]'
                          : 'border-[#F3EBDD]/16 text-[#C2B8A8] hover:border-[#C8A45D]/70 hover:text-[#F3EBDD]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredCurated.length === 0 ? (
              <div className="mt-12 flex flex-col items-center border border-[#F3EBDD]/12 bg-[#141416] px-6 py-16 text-center">
                <Compass className="h-7 w-7 stroke-[1.2] text-[#C8A45D]" aria-hidden="true" />
                <p className="mt-4 font-serif text-xl text-[#F3EBDD]">
                  No curated highlight matches “{queryInput.trim()}”
                </p>
                <p className="mt-2 max-w-md text-xs leading-relaxed text-[#C2B8A8]">
                  Select any live global match above to view its Wikimedia Commons photographs, Wikipedia overview, and nearby attractions.
                </p>
                <Button onClick={resetFilters} variant="secondary" size="sm" className="mt-6">
                  Reset Filters
                </Button>
              </div>
            ) : (
              <div className="mt-12 grid gap-x-10 gap-y-16 md:grid-cols-2 lg:grid-cols-3">
                {filteredCurated.map((dest, idx) => {
                  const detailUrl = buildDestinationDetailUrl({
                    slug: slugifyDestination(`${dest.name}-${dest.country}`),
                    name: dest.name,
                    country: dest.country,
                    region: dest.region,
                    placeType: 'Destination',
                    displayName: `${dest.name}, ${dest.country}`,
                  });

                  return (
                    <motion.article
                      key={dest.id}
                      initial={{ opacity: 0.92, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      className="group flex flex-col"
                    >
                      <Link to={detailUrl} className="block">
                        <SmartImage
                          src={dest.image}
                          alt={dest.alt}
                          eager
                          priority={idx < 3}
                          fallbackTitle={`${dest.name}, ${dest.country}`}
                          className={`${dest.cardAspect || 'aspect-[4/3]'} w-full`}
                          imgClassName="transition-transform duration-[1000ms] ease-out group-hover:scale-[1.04]"
                        />
                      </Link>

                      <div className="mt-5 flex flex-1 flex-col border-b border-[#F3EBDD]/12 pb-6">
                        <div className="flex items-center justify-between gap-3 text-[0.66rem] uppercase tracking-[0.24em]">
                          <span className="text-[#C8A45D]">{dest.country}</span>
                          <span className="text-[#9A9082]">{dest.region}</span>
                        </div>
                        <Link to={detailUrl}>
                          <h3 className="mt-2.5 font-serif text-2xl text-[#F3EBDD] transition-colors group-hover:text-[#E9D9B8]">
                            {dest.name}
                          </h3>
                        </Link>
                        <p className="mt-3 flex-1 text-sm leading-[1.75] text-[#C2B8A8]">
                          {dest.description}
                        </p>
                        <div className="mt-5 flex items-center justify-between gap-4 pt-3 text-xs">
                          <span className="text-[#9A9082]">{dest.season}</span>
                          <Link
                            to={detailUrl}
                            className="editorial-link text-[0.68rem] uppercase tracking-[0.22em] text-[#C8A45D] hover:text-[#F3EBDD]"
                          >
                            <span>View Details</span>
                            <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
