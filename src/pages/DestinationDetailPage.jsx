import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Camera,
  Check,
  CheckCircle2,
  Compass,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  Plane,
  X,
} from 'lucide-react';
import SmartImage from '../components/common/SmartImage';
import Button from '../components/common/Button';
import { ALL_DESTINATIONS } from '../data/destinations';
import {
  buildDestinationDetailUrl,
  searchGlobalDestinations,
  slugifyDestination,
} from '../services/nominatim';
import {
  fetchNearbyAttractions,
  fetchWikimediaPhotos,
  fetchWikipediaOverview,
  fetchWikivoyageGuide,
} from '../services/wikimedia';
import {
  checkDestinationSaved,
  removeWishlistItem,
  saveDestinationToWishlist,
} from '../services/wishlist';
import {
  checkDestinationVisited,
  markDestinationVisited,
  removeVisitedDestination,
} from '../services/visited';
import { useAuth } from '../context/AuthContext';

function formatCoords(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(4)}° ${ns}, ${Math.abs(lon).toFixed(4)}° ${ew}`;
}

export default function DestinationDetailPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isConfigured } = useAuth();

  // Base destination resolved from query params or curated catalog
  const curatedMatch = useMemo(
    () =>
      ALL_DESTINATIONS.find(
        (d) =>
          slugifyDestination(d.id) === slug ||
          slugifyDestination(d.name) === slug ||
          slugifyDestination(`${d.name}-${d.country}`) === slug
      ) || null,
    [slug]
  );

  const initialPlace = useMemo(() => {
    const qName = searchParams.get('name');
    const qCountry = searchParams.get('country');
    const qRegion = searchParams.get('region');
    const qType = searchParams.get('type');
    const qDisplay = searchParams.get('display');
    const qLat = searchParams.get('lat');
    const qLon = searchParams.get('lon');
    const qOsmType = searchParams.get('osmType');
    const qOsmId = searchParams.get('osmId');

    if (qName) {
      return {
        slug,
        name: qName,
        country: qCountry || '',
        region: qRegion || '',
        placeType: qType || 'Destination',
        displayName: qDisplay || [qName, qRegion, qCountry].filter(Boolean).join(', '),
        lat: qLat !== null && Number.isFinite(Number(qLat)) ? Number(qLat) : null,
        lon: qLon !== null && Number.isFinite(Number(qLon)) ? Number(qLon) : null,
        osmType: qOsmType || null,
        osmId: qOsmId || null,
        fallbackImage: curatedMatch?.image || null,
        curated: curatedMatch,
      };
    }

    if (curatedMatch) {
      return {
        slug,
        name: curatedMatch.name,
        country: curatedMatch.country,
        region: curatedMatch.region,
        placeType: 'Destination',
        displayName: `${curatedMatch.name}, ${curatedMatch.country}`,
        lat: null,
        lon: null,
        osmType: null,
        osmId: null,
        fallbackImage: curatedMatch.image,
        curated: curatedMatch,
      };
    }

    return null;
  }, [slug, searchParams, curatedMatch]);

  const [place, setPlace] = useState(initialPlace);
  const [resolvingPlace, setResolvingPlace] = useState(!initialPlace);
  const [resolveError, setResolveError] = useState('');

  const [overview, setOverview] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(false);

  const [photos, setPhotos] = useState([]);
  const [photosLoading, setPhotosLoading] = useState(false);
  const [photosError, setPhotosError] = useState('');
  const [lightboxPhoto, setLightboxPhoto] = useState(null);

  const [attractions, setAttractions] = useState([]);
  const [attractionsLoading, setAttractionsLoading] = useState(false);

  const [voyageGuide, setVoyageGuide] = useState(null);
  const [voyageLoading, setVoyageLoading] = useState(false);

  // Wishlist state
  const [wishlistState, setWishlistState] = useState({
    saved: false,
    itemId: null,
    checking: false,
    busy: false,
    message: '',
    error: '',
    needsAuth: false,
  });

  // Visited state
  const [visitedState, setVisitedState] = useState({
    visited: false,
    itemId: null,
    checking: false,
    busy: false,
  });

  // Sync place when route slug or query changes
  useEffect(() => {
    setPlace(initialPlace);
    setResolvingPlace(!initialPlace);
    setResolveError('');
    setOverview(null);
    setPhotos([]);
    setPhotosError('');
    setAttractions([]);
    setVoyageGuide(null);
    setLightboxPhoto(null);
    setWishlistState((prev) => ({
      ...prev,
      message: '',
      error: '',
      needsAuth: false,
    }));
  }, [initialPlace]);

  // If user opened /destination/paris-france directly with no query params & not curated, resolve via Nominatim
  useEffect(() => {
    if (place || !slug) return undefined;
    const controller = new AbortController();
    setResolvingPlace(true);
    setResolveError('');

    const readableQuery = decodeURIComponent(slug).replace(/-/g, ' ').trim();
    searchGlobalDestinations(readableQuery, { limit: 1, signal: controller.signal })
      .then((results) => {
        if (results.length === 0) {
          setResolveError(`We could not locate “${readableQuery}” on OpenStreetMap.`);
        } else {
          const hit = results[0];
          setPlace({ ...hit, slug, fallbackImage: null, curated: null });
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setResolveError(err.message || 'Unable to resolve destination details.');
        }
      })
      .finally(() => setResolvingPlace(false));

    return () => controller.abort();
  }, [place, slug]);

  // Fetch Wikipedia overview, Wikimedia Commons gallery, and nearby attractions in parallel
  useEffect(() => {
    if (!place?.name) return undefined;
    const controller = new AbortController();

    setOverviewLoading(true);
    fetchWikipediaOverview({
      name: place.name,
      country: place.country,
      signal: controller.signal,
    })
      .then((data) => {
        setOverview(data);
        if (data?.coordinates && (!Number.isFinite(place.lat) || !Number.isFinite(place.lon))) {
          setPlace((prev) =>
            prev
              ? {
                  ...prev,
                  lat: prev.lat ?? data.coordinates.lat,
                  lon: prev.lon ?? data.coordinates.lon,
                }
              : prev
          );
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setOverview(null);
      })
      .finally(() => setOverviewLoading(false));

    setPhotosLoading(true);
    setPhotosError('');
    fetchWikimediaPhotos({
      name: place.name,
      country: place.country,
      limit: 8,
      signal: controller.signal,
    })
      .then((data) => setPhotos(data))
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setPhotosError('Unable to load Wikimedia Commons photographs right now.');
        }
      })
      .finally(() => setPhotosLoading(false));

    setAttractionsLoading(true);
    fetchNearbyAttractions({
      name: place.name,
      country: place.country,
      lat: place.lat,
      lon: place.lon,
      limit: 8,
      signal: controller.signal,
    })
      .then((data) => setAttractions(data))
      .catch((err) => {
        if (err.name !== 'AbortError') setAttractions([]);
      })
      .finally(() => setAttractionsLoading(false));

    setVoyageLoading(true);
    fetchWikivoyageGuide({
      name: place.name,
      country: place.country,
      signal: controller.signal,
    })
      .then((data) => setVoyageGuide(data))
      .catch((err) => {
        if (err.name !== 'AbortError') setVoyageGuide(null);
      })
      .finally(() => setVoyageLoading(false));

    return () => controller.abort();
  }, [place?.name, place?.country]);

  // Check if destination is already in the user's Supabase wishlist or visited list
  useEffect(() => {
    if (!isConfigured || !user || !place?.slug) {
      setWishlistState((prev) => ({
        ...prev,
        saved: false,
        itemId: null,
        checking: false,
      }));
      setVisitedState((prev) => ({
        ...prev,
        visited: false,
        itemId: null,
        checking: false,
      }));
      return undefined;
    }

    let active = true;
    setWishlistState((prev) => ({ ...prev, checking: true }));
    setVisitedState((prev) => ({ ...prev, checking: true }));

    Promise.all([
      checkDestinationSaved(user.id, place.slug),
      checkDestinationVisited(user.id, place.slug),
    ])
      .then(([savedRes, visitedRes]) => {
        if (!active) return;
        setWishlistState((prev) => ({
          ...prev,
          saved: savedRes.saved,
          itemId: savedRes.itemId,
          checking: false,
        }));
        setVisitedState((prev) => ({
          ...prev,
          visited: visitedRes.visited,
          itemId: visitedRes.itemId,
          checking: false,
        }));
      })
      .catch(() => {
        if (!active) return;
        setWishlistState((prev) => ({ ...prev, checking: false }));
        setVisitedState((prev) => ({ ...prev, checking: false }));
      });

    return () => {
      active = false;
    };
  }, [user, isConfigured, place?.slug]);

  // Close lightbox on Escape
  useEffect(() => {
    if (!lightboxPhoto) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxPhoto(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxPhoto]);

  const handleWishlistToggle = async () => {
    if (!place) return;
    if (!isConfigured) {
      setWishlistState((prev) => ({
        ...prev,
        error:
          'Configure VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env to enable saving destinations.',
        message: '',
        needsAuth: false,
      }));
      return;
    }

    if (!user) {
      setWishlistState((prev) => ({
        ...prev,
        needsAuth: true,
        error: '',
        message: '',
      }));
      return;
    }

    setWishlistState((prev) => ({ ...prev, busy: true, error: '', message: '' }));

    try {
      if (wishlistState.saved && wishlistState.itemId) {
        await removeWishlistItem(user.id, wishlistState.itemId);
        setWishlistState((prev) => ({
          ...prev,
          saved: false,
          itemId: null,
          busy: false,
          message: `Removed ${place.name} from your wishlist.`,
        }));
      } else {
        const primaryPhoto = photos[0];
        const res = await saveDestinationToWishlist(user.id, {
          slug: place.slug,
          name: place.name,
          country: place.country,
          region: place.region,
          placeType: place.placeType,
          displayName: place.displayName,
          lat: place.lat,
          lon: place.lon,
          osmType: place.osmType,
          osmId: place.osmId,
          imageUrl: primaryPhoto?.url || place.fallbackImage || overview?.thumbnail || null,
          imageCredit: primaryPhoto?.photographer || null,
          imageLicense: primaryPhoto?.license || null,
          summary: overview?.extract || place.curated?.description || '',
        });
        setWishlistState((prev) => ({
          ...prev,
          saved: true,
          itemId: res.item?.id || prev.itemId,
          busy: false,
          message: res.alreadySaved
            ? `${place.name} is already saved in your wishlist.`
            : `${place.name} saved to your wishlist.`,
        }));
      }
    } catch (err) {
      setWishlistState((prev) => ({
        ...prev,
        busy: false,
        error: err.message || 'Could not update your wishlist. Please try again.',
      }));
    }
  };

  const handleVisitedToggle = async () => {
    if (!place) return;
    if (!isConfigured) {
      setWishlistState((prev) => ({
        ...prev,
        error:
          'Configure VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env to track visited destinations.',
        message: '',
        needsAuth: false,
      }));
      return;
    }

    if (!user) {
      setWishlistState((prev) => ({
        ...prev,
        needsAuth: true,
        error: '',
        message: '',
      }));
      return;
    }

    setVisitedState((prev) => ({ ...prev, busy: true }));
    setWishlistState((prev) => ({ ...prev, error: '', message: '' }));

    try {
      if (visitedState.visited && visitedState.itemId) {
        await removeVisitedDestination(user.id, visitedState.itemId);
        setVisitedState((prev) => ({
          ...prev,
          visited: false,
          itemId: null,
          busy: false,
        }));
        setWishlistState((prev) => ({
          ...prev,
          message: `Removed ${place.name} from your visited list.`,
        }));
      } else {
        const primaryPhoto = photos[0];
        const res = await markDestinationVisited(
          user.id,
          {
            slug: place.slug,
            name: place.name,
            country: place.country,
            region: place.region,
            placeType: place.placeType,
            displayName: place.displayName,
            lat: place.lat,
            lon: place.lon,
            osmType: place.osmType,
            osmId: place.osmId,
            imageUrl: primaryPhoto?.url || place.fallbackImage || overview?.thumbnail || null,
            imageCredit: primaryPhoto?.photographer || null,
            imageLicense: primaryPhoto?.license || null,
            summary: overview?.extract || place.curated?.description || '',
          },
          { visitedOn: new Date().toISOString().slice(0, 10) }
        );
        setVisitedState((prev) => ({
          ...prev,
          visited: true,
          itemId: res.item?.id || prev.itemId,
          busy: false,
        }));
        setWishlistState((prev) => ({
          ...prev,
          message: res.alreadyVisited
            ? `${place.name} is already marked as visited.`
            : `${place.name} marked as visited.`,
        }));
      }
    } catch (err) {
      setVisitedState((prev) => ({ ...prev, busy: false }));
      setWishlistState((prev) => ({
        ...prev,
        error: err.message || 'Could not update your visited destinations.',
      }));
    }
  };

  // Pick related curated destinations when country/region matches, otherwise additional attractions
  const relatedCurated = useMemo(() => {
    if (!place) return [];
    const countryLower = (place.country || '').toLowerCase();
    const regionLower = (place.region || '').toLowerCase();
    return ALL_DESTINATIONS.filter(
      (d) =>
        d.name.toLowerCase() !== place.name.toLowerCase() &&
        ((countryLower && d.country.toLowerCase() === countryLower) ||
          (regionLower && d.region.toLowerCase() === regionLower))
    ).slice(0, 3);
  }, [place]);

  const heroPhoto = photos[0] || null;
  const heroImageUrl =
    heroPhoto?.url || place?.fallbackImage || overview?.thumbnail || null;
  const coordsLabel = formatCoords(place?.lat, place?.lon);
  const topAttractions = attractions.slice(0, 6);
  const extraExplore = attractions.slice(6);

  if (resolvingPlace) {
    return (
      <section className="flex min-h-[75vh] items-center justify-center bg-[#0E0E0F] px-6 pt-28">
        <div className="flex flex-col items-center gap-4 text-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#C8A45D]" aria-hidden="true" />
          <p className="text-xs uppercase tracking-[0.26em] text-[#C2B8A8]">
            Locating destination worldwide...
          </p>
        </div>
      </section>
    );
  }

  if (resolveError || !place) {
    return (
      <section className="flex min-h-[75vh] items-center justify-center bg-[#0E0E0F] px-6 pt-28 text-center">
        <div className="max-w-lg border border-[#F3EBDD]/14 bg-[#141416] p-10">
          <Compass className="mx-auto h-8 w-8 stroke-[1.25] text-[#C8A45D]" aria-hidden="true" />
          <h1 className="mt-5 font-serif text-3xl text-[#F3EBDD]">
            Destination Not Found
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#C2B8A8]">
            {resolveError || 'We could not load details for this destination.'}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Button to="/explore" variant="primary" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Search Worldwide</span>
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      {/* Hero Banner */}
      <section className="relative flex min-h-[62vh] w-full items-end overflow-hidden border-b border-[#F3EBDD]/12 pt-32 pb-14 lg:min-h-[70vh] lg:pb-20">
        <div className="absolute inset-0">
          <SmartImage
            src={heroImageUrl}
            alt={
              heroPhoto?.title
                ? `${heroPhoto.title} — ${place.name}`
                : `${place.name}${place.country ? `, ${place.country}` : ''}`
            }
            priority
            showLoadingLabel={false}
            fallbackTitle={place.name}
            fallbackSubtitle={
              photosLoading ? 'Loading Wikimedia photography' : 'No photograph available'
            }
            className="h-full w-full"
          >
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0E0E0F] via-[#0E0E0F]/55 to-[#0E0E0F]/45"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#0E0E0F]/75 via-[#0E0E0F]/20 to-transparent"
            />
          </SmartImage>
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 lg:px-12">
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.24em] text-[#F3EBDD]/80 transition-colors hover:text-[#C8A45D]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Explore</span>
          </Link>

          <motion.div
            initial={{ opacity: 0.1, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between"
          >
            <div className="max-w-3xl">
              <p className="flex flex-wrap items-center gap-3 text-[0.7rem] font-medium uppercase tracking-[0.26em] text-[#C8A45D]">
                <span>{place.placeType || 'Destination'}</span>
                {place.country && (
                  <>
                    <span aria-hidden="true" className="text-[#F3EBDD]/30">/</span>
                    <span>{place.country}</span>
                  </>
                )}
              </p>
              <h1 className="mt-3 font-serif text-4xl leading-[1.06] text-[#F3EBDD] sm:text-5xl lg:text-6xl">
                {place.name}
              </h1>
              {overview?.subtitle && (
                <p className="mt-3 font-serif text-lg italic text-[#E9D9B8]">
                  {overview.subtitle}
                </p>
              )}
              {heroPhoto && (
                <p className="mt-5 text-[0.68rem] tracking-[0.12em] text-[#C2B8A8]">
                  Photo:{' '}
                  <a
                    href={heroPhoto.commonsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:text-[#F3EBDD]"
                  >
                    {heroPhoto.photographer}
                  </a>{' '}
                  &middot;{' '}
                  {heroPhoto.licenseUrl ? (
                    <a
                      href={heroPhoto.licenseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-2 hover:text-[#F3EBDD]"
                    >
                      {heroPhoto.license}
                    </a>
                  ) : (
                    <span>{heroPhoto.license}</span>
                  )}{' '}
                  (Wikimedia Commons)
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3.5 shrink-0">
              <button
                type="button"
                onClick={handleWishlistToggle}
                disabled={wishlistState.busy || wishlistState.checking}
                className={`inline-flex items-center justify-center gap-2.5 border px-6 py-3.5 text-[0.72rem] font-medium uppercase tracking-[0.2em] transition-all cursor-pointer disabled:opacity-60 ${
                  wishlistState.saved
                    ? 'border-[#C8A45D] bg-[#C8A45D] text-[#0E0E0F] hover:bg-[#D9BC82]'
                    : 'border-[#F3EBDD]/45 bg-[#0E0E0F]/55 text-[#F3EBDD] backdrop-blur-sm hover:border-[#C8A45D] hover:text-[#C8A45D]'
                }`}
              >
                {wishlistState.busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : wishlistState.saved ? (
                  <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{wishlistState.saved ? 'Saved in Wishlist' : 'Save to Wishlist'}</span>
              </button>

              <button
                type="button"
                onClick={handleVisitedToggle}
                disabled={visitedState.busy || visitedState.checking}
                className={`inline-flex items-center justify-center gap-2.5 border px-6 py-3.5 text-[0.72rem] font-medium uppercase tracking-[0.2em] transition-all cursor-pointer disabled:opacity-60 ${
                  visitedState.visited
                    ? 'border-[#A8684A] bg-[#A8684A] text-[#0E0E0F] hover:bg-[#BE7C5C]'
                    : 'border-[#F3EBDD]/45 bg-[#0E0E0F]/55 text-[#F3EBDD] backdrop-blur-sm hover:border-[#A8684A] hover:text-[#E29876]'
                }`}
              >
                {visitedState.busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{visitedState.visited ? 'Visited' : 'Mark Visited'}</span>
              </button>

              <Button
                to={`/flights?to=${encodeURIComponent(place.name)}`}
                variant="secondary"
                className="bg-[#0E0E0F]/55 backdrop-blur-sm"
              >
                <Plane className="h-4 w-4" aria-hidden="true" />
                <span>Plan Flight</span>
              </Button>
            </div>
          </motion.div>

          {/* Wishlist inline feedback */}
          <AnimatePresence>
            {(wishlistState.needsAuth || wishlistState.message || wishlistState.error) && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                role={wishlistState.error ? 'alert' : 'status'}
                className={`mt-6 flex flex-wrap items-center justify-between gap-4 border px-5 py-3.5 text-xs ${
                  wishlistState.error
                    ? 'border-[#A8684A]/60 bg-[#1B1412]/95 text-[#E8B298]'
                    : 'border-[#C8A45D]/45 bg-[#171614]/95 text-[#F3EBDD]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {wishlistState.error ? (
                    <AlertCircle className="h-4 w-4 shrink-0 text-[#A8684A]" aria-hidden="true" />
                  ) : (
                    <Check className="h-4 w-4 shrink-0 text-[#C8A45D]" aria-hidden="true" />
                  )}
                  <span>
                    {wishlistState.needsAuth
                      ? 'Please sign in to save this destination to your personal wishlist.'
                      : wishlistState.error || wishlistState.message}
                  </span>
                </span>
                {wishlistState.needsAuth && (
                  <Button
                    to={`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`}
                    variant="primary"
                    size="sm"
                  >
                    Sign In
                  </Button>
                )}
                {wishlistState.saved && wishlistState.message && (
                  <Link
                    to="/my-trips"
                    className="text-[0.68rem] uppercase tracking-[0.2em] text-[#C8A45D] hover:underline"
                  >
                    View My Trips &rarr;
                  </Link>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* Main Content */}
      <section className="bg-[#0E0E0F] py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          <div className="grid gap-14 lg:grid-cols-12">
            {/* Editorial Overview */}
            <div className="lg:col-span-8">
              <p className="text-[0.68rem] uppercase tracking-[0.28em] text-[#C8A45D]">
                Overview
              </p>
              <h2 className="mt-3 font-serif text-3xl text-[#F3EBDD] sm:text-4xl">
                About {place.name}
              </h2>

              {overviewLoading ? (
                <div className="mt-6 space-y-3" aria-busy="true">
                  <div className="h-4 w-full animate-pulse bg-[#19191C]" />
                  <div className="h-4 w-11/12 animate-pulse bg-[#19191C]" />
                  <div className="h-4 w-4/5 animate-pulse bg-[#19191C]" />
                </div>
              ) : overview?.extract ? (
                <div className="mt-6 space-y-5">
                  <p className="text-[1rem] leading-[1.9] text-[#D8CFBF]">
                    {overview.extract}
                  </p>
                  <div className="flex flex-wrap items-center gap-6 text-xs text-[#9A9082]">
                    <span>Source: Wikipedia summary (no generated facts)</span>
                    {overview.wikipediaUrl && (
                      <a
                        href={overview.wikipediaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#C8A45D] hover:underline"
                      >
                        <span>Read full article</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              ) : place.curated?.description ? (
                <p className="mt-6 text-[1rem] leading-[1.9] text-[#D8CFBF]">
                  {place.curated.description}
                </p>
              ) : (
                <p className="mt-6 text-sm leading-relaxed text-[#C2B8A8]">
                  A verified Wikipedia overview was not available for this exact location name. Location coordinates and OpenStreetMap classification remain shown alongside.
                </p>
              )}

              {/* Wikivoyage Travel Guide */}
              {(voyageLoading || voyageGuide) && (
                <div className="mt-16 border-t border-[#F3EBDD]/12 pt-14">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="flex items-center gap-2 text-[0.68rem] uppercase tracking-[0.28em] text-[#C8A45D]">
                        <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Wikivoyage Field Guide</span>
                      </p>
                      <h2 className="mt-3 font-serif text-3xl text-[#F3EBDD]">
                        Traveller Notes for {place.name}
                      </h2>
                    </div>
                    {voyageGuide?.url && (
                      <a
                        href={voyageGuide.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[0.68rem] uppercase tracking-[0.2em] text-[#C8A45D] hover:underline"
                      >
                        <span>Full Wikivoyage Guide</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>

                  {voyageLoading ? (
                    <div className="mt-6 grid gap-4 sm:grid-cols-2">
                      <div className="h-28 animate-pulse border border-[#F3EBDD]/10 bg-[#141416]" />
                      <div className="h-28 animate-pulse border border-[#F3EBDD]/10 bg-[#141416]" />
                    </div>
                  ) : voyageGuide ? (
                    <div className="mt-6 space-y-6">
                      {voyageGuide.intro && (
                        <p className="text-sm leading-[1.85] text-[#D8CFBF]">
                          {voyageGuide.intro}
                        </p>
                      )}
                      {voyageGuide.sections.length > 0 && (
                        <div className="grid gap-5 sm:grid-cols-2">
                          {voyageGuide.sections.map((section) => (
                            <article
                              key={section.heading}
                              className="border border-[#F3EBDD]/12 bg-[#141416] p-5"
                            >
                              <h3 className="text-[0.68rem] font-medium uppercase tracking-[0.24em] text-[#C8A45D]">
                                {section.heading}
                              </h3>
                              <p className="mt-2.5 text-xs leading-[1.75] text-[#C2B8A8]">
                                {section.excerpt}
                                {section.excerpt.length >= 380 ? '…' : ''}
                              </p>
                            </article>
                          ))}
                        </div>
                      )}
                      <p className="text-[0.68rem] text-[#9A9082]">
                        Source: Wikivoyage contributors (CC BY-SA). Verify hours, transit, and advisories locally before travelling.
                      </p>
                    </div>
                  ) : null}
                </div>
              )}

              {/* Wikimedia Commons Gallery */}
              <div className="mt-16 border-t border-[#F3EBDD]/12 pt-14">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="flex items-center gap-2 text-[0.68rem] uppercase tracking-[0.28em] text-[#C8A45D]">
                      <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Wikimedia Commons Archive</span>
                    </p>
                    <h2 className="mt-3 font-serif text-3xl text-[#F3EBDD]">
                      Photographs of {place.name}
                    </h2>
                  </div>
                  <p className="text-[0.68rem] uppercase tracking-[0.18em] text-[#9A9082]">
                    Live API &middot; Attributed
                  </p>
                </div>

                {photosLoading ? (
                  <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div
                        key={i}
                        className="aspect-[4/3] animate-pulse border border-[#F3EBDD]/10 bg-[#171614]"
                      />
                    ))}
                  </div>
                ) : photosError ? (
                  <div className="mt-8 border border-[#A8684A]/45 bg-[#191412] p-6 text-sm text-[#E8C0AA]">
                    <p>{photosError}</p>
                    <p className="mt-1.5 text-xs text-[#C2B8A8]">
                      Wikimedia Commons could not be reached. Please refresh to retry.
                    </p>
                  </div>
                ) : photos.length === 0 ? (
                  <div className="mt-8 flex flex-col items-center border border-[#F3EBDD]/12 bg-[#141416] px-6 py-14 text-center">
                    <Camera className="h-7 w-7 stroke-[1.2] text-[#C8A45D]" aria-hidden="true" />
                    <p className="mt-4 font-serif text-xl text-[#F3EBDD]">
                      No Wikimedia photographs matched this query
                    </p>
                    <p className="mt-2 max-w-md text-xs leading-relaxed text-[#C2B8A8]">
                      Try exploring nearby landmarks or searching a broader city or region name.
                    </p>
                  </div>
                ) : (
                  <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {photos.map((photo) => (
                      <figure key={photo.id} className="group flex flex-col">
                        <button
                          type="button"
                          onClick={() => setLightboxPhoto(photo)}
                          className="block w-full overflow-hidden text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C8A45D]"
                          aria-label={`Open full view of ${photo.title}`}
                        >
                          <SmartImage
                            src={photo.url}
                            alt={photo.description || photo.title}
                            eager
                            fallbackTitle={photo.title}
                            fallbackSubtitle="Wikimedia photo unavailable"
                            className="aspect-[4/3] w-full"
                            imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                          />
                        </button>
                        <figcaption className="mt-3 space-y-1 border-b border-[#F3EBDD]/10 pb-3 text-[0.7rem] leading-relaxed text-[#C2B8A8]">
                          <p className="line-clamp-1 font-medium text-[#F3EBDD]">
                            {photo.title}
                          </p>
                          <p className="line-clamp-1">
                            By{' '}
                            <a
                              href={photo.commonsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline-offset-2 hover:text-[#C8A45D] hover:underline"
                            >
                              {photo.photographer}
                            </a>
                          </p>
                          <p className="text-[0.65rem] text-[#9A9082]">
                            {photo.licenseUrl ? (
                              <a
                                href={photo.licenseUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:text-[#C8A45D] hover:underline"
                              >
                                {photo.license}
                              </a>
                            ) : (
                              photo.license
                            )}
                          </p>
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Sidebar: Location Facts */}
            <aside className="lg:col-span-4">
              <div className="sticky top-28 border border-[#F3EBDD]/14 bg-[#141416] p-7">
                <p className="text-[0.68rem] uppercase tracking-[0.26em] text-[#C8A45D]">
                  Geographic Dossier
                </p>
                <dl className="mt-6 space-y-5 text-sm">
                  <div className="border-b border-[#F3EBDD]/10 pb-4">
                    <dt className="text-[0.66rem] uppercase tracking-[0.22em] text-[#9A9082]">
                      Location
                    </dt>
                    <dd className="mt-1.5 leading-relaxed text-[#F3EBDD]">
                      {place.displayName || place.name}
                    </dd>
                  </div>
                  {place.country && (
                    <div className="border-b border-[#F3EBDD]/10 pb-4">
                      <dt className="text-[0.66rem] uppercase tracking-[0.22em] text-[#9A9082]">
                        Country
                      </dt>
                      <dd className="mt-1.5 text-[#F3EBDD]">{place.country}</dd>
                    </div>
                  )}
                  {place.region && (
                    <div className="border-b border-[#F3EBDD]/10 pb-4">
                      <dt className="text-[0.66rem] uppercase tracking-[0.22em] text-[#9A9082]">
                        Region / State
                      </dt>
                      <dd className="mt-1.5 text-[#F3EBDD]">{place.region}</dd>
                    </div>
                  )}
                  <div className="border-b border-[#F3EBDD]/10 pb-4">
                    <dt className="text-[0.66rem] uppercase tracking-[0.22em] text-[#9A9082]">
                      Classification
                    </dt>
                    <dd className="mt-1.5 text-[#F3EBDD]">
                      {place.placeType || 'Destination'}
                    </dd>
                  </div>
                  {coordsLabel && (
                    <div className="border-b border-[#F3EBDD]/10 pb-4">
                      <dt className="text-[0.66rem] uppercase tracking-[0.22em] text-[#9A9082]">
                        Coordinates
                      </dt>
                      <dd className="mt-1.5 font-mono text-xs text-[#E9D9B8]">
                        {coordsLabel}
                      </dd>
                    </div>
                  )}
                  {place.curated?.season && (
                    <div className="border-b border-[#F3EBDD]/10 pb-4">
                      <dt className="text-[0.66rem] uppercase tracking-[0.22em] text-[#9A9082]">
                        Editorial Season Note
                      </dt>
                      <dd className="mt-1.5 text-[#F3EBDD]">{place.curated.season}</dd>
                    </div>
                  )}
                </dl>

                <div className="mt-7 space-y-3">
                  <Button
                    to={`/flights?to=${encodeURIComponent(place.name)}`}
                    variant="primary"
                    className="w-full"
                  >
                    <Plane className="h-4 w-4" aria-hidden="true" />
                    <span>Explore Routes</span>
                  </Button>
                  <Button
                    to="/assistant"
                    variant="secondary"
                    className="w-full"
                  >
                    <span>Plan with AI Assistant</span>
                  </Button>
                  {coordsLabel && (
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${place.lat}&mlon=${place.lon}#map=11/${place.lat}/${place.lon}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-center gap-2 py-2.5 text-[0.7rem] uppercase tracking-[0.2em] text-[#C2B8A8] transition-colors hover:text-[#C8A45D]"
                    >
                      <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>View on OpenStreetMap</span>
                    </a>
                  )}
                </div>

                <p className="mt-6 border-t border-[#F3EBDD]/10 pt-4 text-[0.66rem] leading-relaxed text-[#9A9082]">
                  Location data &copy;{' '}
                  <a
                    href="https://www.openstreetmap.org/copyright"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-[#F3EBDD]"
                  >
                    OpenStreetMap contributors
                  </a>
                  . Imagery via Wikimedia Commons.
                </p>
              </div>
            </aside>
          </div>

          {/* Popular Attractions & Things to Explore */}
          <div className="mt-20 border-t border-[#F3EBDD]/12 pt-16">
            <p className="text-[0.68rem] uppercase tracking-[0.28em] text-[#C8A45D]">
              Nearby &amp; Notable
            </p>
            <h2 className="mt-3 font-serif text-3xl text-[#F3EBDD] sm:text-4xl">
              Popular Attractions &amp; Things to Explore
            </h2>
            <p className="mt-3 max-w-2xl text-sm text-[#C2B8A8]">
              Retrieved directly from Wikipedia geosearch and destination records around {place.name}.
            </p>

            {attractionsLoading ? (
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-44 animate-pulse border border-[#F3EBDD]/10 bg-[#141416]"
                  />
                ))}
              </div>
            ) : topAttractions.length === 0 ? (
              <p className="mt-8 border border-[#F3EBDD]/12 bg-[#141416] p-8 text-sm text-[#C2B8A8]">
                No nearby Wikipedia attraction entries were returned for these coordinates.
              </p>
            ) : (
              <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {topAttractions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      navigate(
                        buildDestinationDetailUrl({
                          name: item.name,
                          country: item.country || place.country,
                          placeType: 'Attraction',
                          lat: item.lat,
                          lon: item.lon,
                          displayName: [item.name, place.country].filter(Boolean).join(', '),
                        })
                      )
                    }
                    className="group flex flex-col border border-[#F3EBDD]/12 bg-[#141416] text-left transition-colors hover:border-[#C8A45D]/55 cursor-pointer"
                  >
                    <SmartImage
                      src={item.thumbnail}
                      alt={item.name}
                      fallbackTitle={item.name}
                      fallbackSubtitle="Wikipedia attraction"
                      className="aspect-[16/10] w-full"
                      imgClassName="transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="font-serif text-xl text-[#F3EBDD] group-hover:text-[#C8A45D] transition-colors">
                        {item.name}
                      </h3>
                      {item.description && (
                        <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-[#C2B8A8]">
                          {item.description}
                        </p>
                      )}
                      <span className="mt-4 inline-flex items-center gap-1.5 text-[0.66rem] uppercase tracking-[0.22em] text-[#C8A45D]">
                        <span>Explore Place</span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Related Destinations */}
          {(relatedCurated.length > 0 || extraExplore.length > 0) && (
            <div className="mt-20 border-t border-[#F3EBDD]/12 pt-16">
              <p className="text-[0.68rem] uppercase tracking-[0.28em] text-[#C8A45D]">
                Continue Exploring
              </p>
              <h2 className="mt-3 font-serif text-3xl text-[#F3EBDD]">
                Related Destinations
              </h2>

              <div className="mt-8 grid gap-6 md:grid-cols-3">
                {relatedCurated.map((dest) => (
                  <Link
                    key={dest.id}
                    to={buildDestinationDetailUrl({
                      slug: slugifyDestination(`${dest.name}-${dest.country}`),
                      name: dest.name,
                      country: dest.country,
                      region: dest.region,
                      placeType: 'Destination',
                    })}
                    className="group block border border-[#F3EBDD]/12 bg-[#141416] transition-colors hover:border-[#C8A45D]/55"
                  >
                    <SmartImage
                      src={dest.image}
                      alt={dest.alt}
                      fallbackTitle={dest.name}
                      className="aspect-[16/10] w-full"
                      imgClassName="transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                    <div className="p-5">
                      <p className="text-[0.65rem] uppercase tracking-[0.24em] text-[#C8A45D]">
                        {dest.country}
                      </p>
                      <h3 className="mt-2 font-serif text-xl text-[#F3EBDD]">
                        {dest.name}
                      </h3>
                    </div>
                  </Link>
                ))}

                {relatedCurated.length === 0 &&
                  extraExplore.map((item) => (
                    <a
                      key={item.id}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-start justify-between gap-4 border border-[#F3EBDD]/12 bg-[#141416] p-5 transition-colors hover:border-[#C8A45D]/55"
                    >
                      <div>
                        <p className="font-serif text-lg text-[#F3EBDD]">{item.name}</p>
                        {item.description && (
                          <p className="mt-1.5 text-xs text-[#C2B8A8]">{item.description}</p>
                        )}
                      </div>
                      <ExternalLink
                        className="mt-1 h-4 w-4 shrink-0 text-[#C8A45D]"
                        aria-hidden="true"
                      />
                    </a>
                  ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Lightbox Modal for Full Photo View */}
      <AnimatePresence>
        {lightboxPhoto && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={lightboxPhoto.title}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90 p-6 backdrop-blur-sm"
            onClick={() => setLightboxPhoto(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[90vh] w-full max-w-5xl overflow-y-auto border border-[#F3EBDD]/18 bg-[#0E0E0F] p-5 sm:p-6"
            >
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                aria-label="Close photograph preview"
                className="absolute right-4 top-4 z-10 inline-flex h-10 w-10 items-center justify-center border border-[#F3EBDD]/25 bg-[#0E0E0F]/85 text-[#F3EBDD] hover:border-[#C8A45D] hover:text-[#C8A45D] cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
              <img
                src={lightboxPhoto.fullUrl || lightboxPhoto.url}
                alt={lightboxPhoto.description || lightboxPhoto.title}
                className="mx-auto max-h-[68vh] w-auto object-contain"
              />
              <div className="mt-5 flex flex-col gap-2 border-t border-[#F3EBDD]/12 pt-4 text-xs text-[#C2B8A8] sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-serif text-lg text-[#F3EBDD]">{lightboxPhoto.title}</p>
                  <p className="mt-1">
                    Photographer: <span className="text-[#F3EBDD]">{lightboxPhoto.photographer}</span>{' '}
                    &middot; License:{' '}
                    {lightboxPhoto.licenseUrl ? (
                      <a
                        href={lightboxPhoto.licenseUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#C8A45D] underline"
                      >
                        {lightboxPhoto.license}
                      </a>
                    ) : (
                      <span>{lightboxPhoto.license}</span>
                    )}
                  </p>
                </div>
                <a
                  href={lightboxPhoto.commonsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1.5 text-[0.68rem] uppercase tracking-[0.2em] text-[#C8A45D] hover:underline"
                >
                  <span>Wikimedia Commons</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
