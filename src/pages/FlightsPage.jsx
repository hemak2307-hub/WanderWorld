import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  ExternalLink,
  Filter,
  Info,
  Loader2,
  MapPin,
  Plane,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import EditorialHeader from '../components/common/EditorialHeader';
import Button from '../components/common/Button';
import { EDITORIAL_MEDIA } from '../data/destinations';
import {
  CURRENCIES,
  fetchBookingOptions,
  fetchReturnFlights,
  formatDuration,
  formatFlightDate,
  formatFlightTime,
  formatPrice,
  searchFlights,
} from '../services/flights';

function getTodayLocalISO() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function parseSortableTime(raw = '') {
  if (!raw) return Number.MAX_SAFE_INTEGER;
  const parsed = Date.parse(raw.replace(' ', 'T'));
  return Number.isFinite(parsed) ? parsed : Number.MAX_SAFE_INTEGER;
}

function FlightCard({
  flight,
  currency,
  actionLabel,
  onSelect,
  disabled = false,
  selected = false,
}) {
  return (
    <article
      className={`border bg-[#141416] p-6 transition-colors ${
        selected ? 'border-[#C8A45D]' : 'border-[#F3EBDD]/14 hover:border-[#C8A45D]/45'
      }`}
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Airline & Route */}
        <div className="flex-1 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            {flight.airlineLogo ? (
              <img
                src={flight.airlineLogo}
                alt={flight.primaryAirline}
                className="h-7 w-7 rounded-sm bg-white/95 object-contain p-0.5"
                loading="lazy"
              />
            ) : (
              <span className="inline-flex h-7 w-7 items-center justify-center border border-[#C8A45D]/35 text-[#C8A45D]">
                <Plane className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            )}
            <p className="text-sm font-medium text-[#F3EBDD]">
              {flight.airlines.join(' · ') || 'Airline unavailable'}
            </p>
            {flight.flightNumbers.length > 0 && (
              <span className="border border-[#F3EBDD]/14 px-2 py-0.5 font-mono text-[0.65rem] text-[#C2B8A8]">
                {flight.flightNumbers.join(', ')}
              </span>
            )}
            {flight.group === 'best' && (
              <span className="border border-[#C8A45D]/45 bg-[#1B1914] px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.2em] text-[#C8A45D]">
                Top Option
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 items-center gap-4">
            <div>
              <p className="font-serif text-2xl text-[#F3EBDD]">
                {formatFlightTime(flight.departureAirport.time)}
              </p>
              <p className="mt-0.5 font-mono text-xs text-[#C8A45D]">
                {flight.departureAirport.id || '—'}
              </p>
              <p className="line-clamp-1 text-[0.68rem] text-[#9A9082]">
                {flight.departureAirport.name}
              </p>
              <p className="text-[0.65rem] text-[#9A9082]">
                {formatFlightDate(flight.departureAirport.time)}
              </p>
            </div>

            <div className="text-center">
              <p className="text-[0.68rem] text-[#C2B8A8]">
                {formatDuration(flight.totalDurationMinutes)}
              </p>
              <div className="my-2 flex items-center gap-2">
                <span className="h-px flex-1 bg-[#F3EBDD]/20" />
                <Plane className="h-3 w-3 text-[#C8A45D]" aria-hidden="true" />
                <span className="h-px flex-1 bg-[#F3EBDD]/20" />
              </div>
              <p className="text-[0.68rem] uppercase tracking-[0.16em] text-[#C8A45D]">
                {flight.stops === 0
                  ? 'Nonstop'
                  : `${flight.stops} ${flight.stops === 1 ? 'Stop' : 'Stops'}`}
              </p>
            </div>

            <div className="text-right">
              <p className="font-serif text-2xl text-[#F3EBDD]">
                {formatFlightTime(flight.arrivalAirport.time)}
              </p>
              <p className="mt-0.5 font-mono text-xs text-[#C8A45D]">
                {flight.arrivalAirport.id || '—'}
              </p>
              <p className="line-clamp-1 text-[0.68rem] text-[#9A9082]">
                {flight.arrivalAirport.name}
              </p>
              <p className="text-[0.65rem] text-[#9A9082]">
                {formatFlightDate(flight.arrivalAirport.time)}
              </p>
            </div>
          </div>

          {(flight.layovers.length > 0 || flight.carbonEmissionsKg !== null) && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#F3EBDD]/10 pt-3 text-[0.7rem] text-[#9A9082]">
              {flight.layovers.map((l, idx) => (
                <span key={`${l.id}-${idx}`}>
                  Layover: {l.id || l.name}
                  {l.durationMinutes ? ` (${formatDuration(l.durationMinutes)})` : ''}
                  {l.overnight ? ' · Overnight' : ''}
                </span>
              ))}
              {flight.carbonEmissionsKg !== null && (
                <span>Est. {flight.carbonEmissionsKg} kg CO₂</span>
              )}
            </div>
          )}
        </div>

        {/* Fare & Action */}
        <div className="flex flex-row items-center justify-between gap-4 border-t border-[#F3EBDD]/10 pt-4 lg:w-48 lg:flex-col lg:items-end lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <div className="lg:text-right">
            <p className="font-serif text-2xl text-[#E9D9B8]">
              {formatPrice(flight.price, currency)}
            </p>
            {flight.type && (
              <p className="mt-0.5 text-[0.65rem] uppercase tracking-[0.18em] text-[#9A9082]">
                {flight.type}
              </p>
            )}
          </div>
          {onSelect && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={disabled}
              onClick={onSelect}
              className="shrink-0"
            >
              <span>{actionLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

export default function FlightsPage() {
  const [searchParams] = useSearchParams();
  const todayISO = getTodayLocalISO();

  const initialTo = (searchParams.get('to') || '').trim();
  const initialToIata = /^[A-Za-z]{3}$/.test(initialTo) ? initialTo.toUpperCase() : '';

  const [tripType, setTripType] = useState('round-trip');
  const [form, setForm] = useState({
    origin: '',
    destination: initialToIata,
    departDate: searchParams.get('depart') || '',
    returnDate: searchParams.get('return') || '',
    travellers: searchParams.get('travellers') || '1',
    cabin: 'Economy',
    currency: 'USD',
  });
  const [errors, setErrors] = useState({});

  // Search state
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [activeQuery, setActiveQuery] = useState(null);
  const [resultsMeta, setResultsMeta] = useState(null);
  const [outboundFlights, setOutboundFlights] = useState([]);

  // Deferred selection: return flights & booking options
  const [selectedOutbound, setSelectedOutbound] = useState(null);
  const [returnFlights, setReturnFlights] = useState([]);
  const [returnLoading, setReturnLoading] = useState(false);
  const [selectedReturn, setSelectedReturn] = useState(null);
  const [bookingOptions, setBookingOptions] = useState([]);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingMeta, setBookingMeta] = useState(null);

  // Sort & filters
  const [sortBy, setSortBy] = useState('price');
  const [stopsFilter, setStopsFilter] = useState('all');
  const [airlineFilter, setAirlineFilter] = useState('all');

  const handleChange = (field) => (event) => {
    const value =
      field === 'origin' || field === 'destination'
        ? event.target.value.toUpperCase()
        : event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  const resetSelectionState = () => {
    setSelectedOutbound(null);
    setReturnFlights([]);
    setSelectedReturn(null);
    setBookingOptions([]);
    setBookingMeta(null);
    setStopsFilter('all');
    setAirlineFilter('all');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    const origin = form.origin.trim().toUpperCase();
    const destination = form.destination.trim().toUpperCase();
    const travellersNum = Number(form.travellers);

    if (!/^[A-Z]{3}$/.test(origin)) {
      nextErrors.origin = 'Enter a 3-letter IATA airport code (e.g. LHR, JFK, DEL).';
    }
    if (!/^[A-Z]{3}$/.test(destination)) {
      nextErrors.destination = 'Enter a 3-letter IATA airport code (e.g. HND, CDG, DXB).';
    }
    if (origin && destination && origin === destination) {
      nextErrors.destination = 'Destination must differ from departure.';
    }
    if (!form.departDate) {
      nextErrors.departDate = 'Choose a departure date.';
    } else if (form.departDate < todayISO) {
      nextErrors.departDate = 'Departure date cannot be in the past.';
    }
    if (tripType === 'round-trip') {
      if (!form.returnDate) {
        nextErrors.returnDate = 'Choose a return date.';
      } else if (form.departDate && form.returnDate < form.departDate) {
        nextErrors.returnDate = 'Return date must be on or after departure.';
      }
    }
    if (!Number.isInteger(travellersNum) || travellersNum < 1 || travellersNum > 9) {
      nextErrors.travellers = 'Passengers must be between 1 and 9.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setApiError(null);
    resetSelectionState();
    setLoading(true);

    const queryPayload = {
      origin,
      destination,
      departDate: form.departDate,
      returnDate: tripType === 'round-trip' ? form.returnDate : null,
      tripType,
      adults: travellersNum,
      cabin: form.cabin,
      currency: form.currency,
    };
    setActiveQuery(queryPayload);

    try {
      const data = await searchFlights(queryPayload);
      setOutboundFlights(data.flights || []);
      setResultsMeta({
        retrievedAt: data.retrievedAt,
        cached: Boolean(data.cached),
        currency: data.currency || form.currency,
        priceInsights: data.priceInsights || null,
        googleFlightsUrl: data.googleFlightsUrl || null,
      });
    } catch (err) {
      setOutboundFlights([]);
      setResultsMeta(null);
      setApiError({
        message: err.message || 'Unable to retrieve live flight results.',
        code: err.code || 'ERROR',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOutbound = async (flight) => {
    if (!activeQuery) return;
    setSelectedOutbound(flight);
    setSelectedReturn(null);
    setBookingOptions([]);
    setBookingMeta(null);
    setApiError(null);

    if (activeQuery.tripType === 'round-trip' && flight.departureToken) {
      setReturnLoading(true);
      try {
        const data = await fetchReturnFlights({
          ...activeQuery,
          departureToken: flight.departureToken,
        });
        setReturnFlights(data.flights || []);
        setResultsMeta((prev) => ({
          ...prev,
          retrievedAt: data.retrievedAt || prev?.retrievedAt,
          cached: Boolean(data.cached),
          googleFlightsUrl: data.googleFlightsUrl || prev?.googleFlightsUrl,
        }));
      } catch (err) {
        setApiError({
          message: err.message || 'Could not load return flights for the selected leg.',
          code: err.code || 'ERROR',
        });
      } finally {
        setReturnLoading(false);
      }
      return;
    }

    if (flight.bookingToken) {
      setBookingLoading(true);
      try {
        const data = await fetchBookingOptions({
          ...activeQuery,
          bookingToken: flight.bookingToken,
        });
        setBookingOptions(data.bookingOptions || []);
        setBookingMeta({
          retrievedAt: data.retrievedAt,
          cached: Boolean(data.cached),
          googleFlightsUrl: data.googleFlightsUrl || resultsMeta?.googleFlightsUrl,
        });
      } catch (err) {
        setApiError({
          message: err.message || 'Could not retrieve booking options.',
          code: err.code || 'ERROR',
        });
      } finally {
        setBookingLoading(false);
      }
    }
  };

  const handleSelectReturn = async (flight) => {
    if (!activeQuery) return;
    setSelectedReturn(flight);
    setBookingOptions([]);
    setBookingMeta(null);
    setApiError(null);

    if (!flight.bookingToken) return;
    setBookingLoading(true);
    try {
      const data = await fetchBookingOptions({
        ...activeQuery,
        bookingToken: flight.bookingToken,
      });
      setBookingOptions(data.bookingOptions || []);
      setBookingMeta({
        retrievedAt: data.retrievedAt,
        cached: Boolean(data.cached),
        googleFlightsUrl: data.googleFlightsUrl || resultsMeta?.googleFlightsUrl,
      });
    } catch (err) {
      setApiError({
        message: err.message || 'Could not retrieve booking options.',
        code: err.code || 'ERROR',
      });
    } finally {
      setBookingLoading(false);
    }
  };

  const showingReturnList =
    Boolean(selectedOutbound) && activeQuery?.tripType === 'round-trip' && !selectedReturn;
  const activeList = showingReturnList ? returnFlights : outboundFlights;

  const availableAirlines = useMemo(() => {
    const set = new Set();
    for (const f of activeList) {
      for (const a of f.airlines || []) set.add(a);
    }
    return Array.from(set).sort();
  }, [activeList]);

  const displayedFlights = useMemo(() => {
    const filtered = activeList.filter((f) => {
      if (stopsFilter === 'nonstop' && f.stops !== 0) return false;
      if (stopsFilter === '1' && f.stops !== 1) return false;
      if (stopsFilter === '2+' && f.stops < 2) return false;
      if (airlineFilter !== 'all' && !(f.airlines || []).includes(airlineFilter)) {
        return false;
      }
      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sortBy === 'duration') {
        return (a.totalDurationMinutes ?? 999999) - (b.totalDurationMinutes ?? 999999);
      }
      if (sortBy === 'departure') {
        return (
          parseSortableTime(a.departureAirport.time) -
          parseSortableTime(b.departureAirport.time)
        );
      }
      return (a.price ?? 999999999) - (b.price ?? 999999999);
    });
    return sorted;
  }, [activeList, stopsFilter, airlineFilter, sortBy]);

  return (
    <>
      <EditorialHeader
        eyebrow="Flight Desk"
        title={
          <>
            Live Route <span className="italic text-[#E9D9B8]">Search</span>
          </>
        }
        description="Real Google Flights itineraries fetched securely via a Supabase Edge Function backed by SerpApi — with caching, quota protection, sorting, and filters."
        image={EDITORIAL_MEDIA.flights.image}
        alt={EDITORIAL_MEDIA.flights.alt}
      />

      <section className="bg-[#0E0E0F] py-16 lg:py-24">
        <div className="mx-auto max-w-6xl px-6 lg:px-12">
          {initialTo && !initialToIata && (
            <div className="mb-6 flex items-start gap-3 border border-[#C8A45D]/35 bg-[#171614] p-4 text-xs text-[#E9D9B8]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A45D]" aria-hidden="true" />
              <span>
                You came from <strong>{initialTo}</strong>. Enter its 3-letter airport IATA code in <strong>To</strong> (for example: HND for Tokyo, CDG for Paris, DEL for Delhi, FCO for Rome).
              </span>
            </div>
          )}

          {/* Trip Type Tabs */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#F3EBDD]/14">
            <div className="flex items-center gap-6">
              {[
                { id: 'round-trip', label: 'Round Trip' },
                { id: 'one-way', label: 'One Way' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTripType(item.id);
                    setErrors({});
                    resetSelectionState();
                    setOutboundFlights([]);
                    setResultsMeta(null);
                    setActiveQuery(null);
                    setApiError(null);
                  }}
                  className={`border-b-2 pb-4 text-[0.72rem] uppercase tracking-[0.24em] transition-colors cursor-pointer ${
                    tripType === item.id
                      ? 'border-[#C8A45D] text-[#C8A45D]'
                      : 'border-transparent text-[#C2B8A8] hover:text-[#F3EBDD]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="pb-3">
              <label htmlFor="flight-currency" className="sr-only">
                Currency
              </label>
              <select
                id="flight-currency"
                value={form.currency}
                onChange={handleChange('currency')}
                className="border border-[#F3EBDD]/18 bg-[#141416] px-3 py-1.5 text-xs text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
              >
                {CURRENCIES.map((cur) => (
                  <option key={cur} value={cur}>
                    {cur}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Search Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="border border-[#F3EBDD]/14 bg-[#141416] p-7 sm:p-10"
          >
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <div>
                <label
                  htmlFor="flight-origin"
                  className="flex items-center gap-2 text-[0.68rem] uppercase tracking-[0.24em] text-[#C8A45D]"
                >
                  <Plane className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>From (IATA Code)</span>
                </label>
                <input
                  id="flight-origin"
                  type="text"
                  maxLength={3}
                  value={form.origin}
                  onChange={handleChange('origin')}
                  placeholder="e.g. LHR, JFK, DEL"
                  className="mt-2.5 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-3 font-mono text-sm uppercase text-[#F3EBDD] placeholder:font-sans placeholder:normal-case placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
                />
                {errors.origin && (
                  <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-[#E29876]">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{errors.origin}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="flight-destination"
                  className="flex items-center gap-2 text-[0.68rem] uppercase tracking-[0.24em] text-[#C8A45D]"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>To (IATA Code)</span>
                </label>
                <input
                  id="flight-destination"
                  type="text"
                  maxLength={3}
                  value={form.destination}
                  onChange={handleChange('destination')}
                  placeholder="e.g. HND, CDG, DXB"
                  className="mt-2.5 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-3 font-mono text-sm uppercase text-[#F3EBDD] placeholder:font-sans placeholder:normal-case placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
                />
                {errors.destination && (
                  <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-[#E29876]">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{errors.destination}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="flight-depart"
                  className="flex items-center gap-2 text-[0.68rem] uppercase tracking-[0.24em] text-[#C8A45D]"
                >
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Departure Date</span>
                </label>
                <input
                  id="flight-depart"
                  type="date"
                  min={todayISO}
                  value={form.departDate}
                  onChange={handleChange('departDate')}
                  className="mt-2.5 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-3 text-sm text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                />
                {errors.departDate && (
                  <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-[#E29876]">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{errors.departDate}</span>
                  </p>
                )}
              </div>

              {tripType === 'round-trip' ? (
                <div>
                  <label
                    htmlFor="flight-return"
                    className="flex items-center gap-2 text-[0.68rem] uppercase tracking-[0.24em] text-[#C8A45D]"
                  >
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Return Date</span>
                  </label>
                  <input
                    id="flight-return"
                    type="date"
                    min={form.departDate || todayISO}
                    value={form.returnDate}
                    onChange={handleChange('returnDate')}
                    className="mt-2.5 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-3 text-sm text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                  />
                  {errors.returnDate && (
                    <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-[#E29876]">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{errors.returnDate}</span>
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex items-center border border-dashed border-[#F3EBDD]/14 px-4 py-3 text-xs text-[#9A9082]">
                  One-way itinerary selected — no return leg required.
                </div>
              )}

              <div>
                <label
                  htmlFor="flight-travellers"
                  className="flex items-center gap-2 text-[0.68rem] uppercase tracking-[0.24em] text-[#C8A45D]"
                >
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Passengers</span>
                </label>
                <input
                  id="flight-travellers"
                  type="number"
                  min="1"
                  max="9"
                  value={form.travellers}
                  onChange={handleChange('travellers')}
                  className="mt-2.5 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-3 text-sm text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                />
                {errors.travellers && (
                  <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-[#E29876]">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{errors.travellers}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="flight-cabin"
                  className="block text-[0.68rem] uppercase tracking-[0.24em] text-[#C8A45D]"
                >
                  Cabin Class
                </label>
                <select
                  id="flight-cabin"
                  value={form.cabin}
                  onChange={handleChange('cabin')}
                  className="mt-2.5 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-3 text-sm text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                >
                  <option value="Economy">Economy</option>
                  <option value="Premium Economy">Premium Economy</option>
                  <option value="Business">Business</option>
                  <option value="First">First</option>
                </select>
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-4 border-t border-[#F3EBDD]/12 pt-7 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-2 text-xs text-[#C2B8A8]">
                <ShieldCheck className="h-4 w-4 text-[#C8A45D]" aria-hidden="true" />
                <span>SERPAPI_API_KEY lives strictly in Supabase Edge Function secrets.</span>
              </p>
              <Button type="submit" variant="primary" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Searching Live Fares...</span>
                  </>
                ) : (
                  <>
                    <span>Search Flights</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </Button>
            </div>
          </form>

          {/* Error Notice */}
          {apiError && (
            <div
              role="alert"
              className="mt-8 flex items-start gap-3.5 border border-[#A8684A]/60 bg-[#1B1412] p-6 text-sm text-[#E8B298]"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#A8684A]" aria-hidden="true" />
              <div className="space-y-1.5">
                <p className="text-[0.68rem] uppercase tracking-[0.24em] text-[#E29876]">
                  {apiError.code === 'MISSING_SECRET' || apiError.code === 'FUNCTION_NOT_DEPLOYED'
                    ? 'Server Configuration Required'
                    : apiError.code === 'RATE_LIMITED'
                    ? 'Search Limit Reached'
                    : 'Flight Search Error'}
                </p>
                <p className="leading-relaxed">{apiError.message}</p>
              </div>
            </div>
          )}

          {/* Price Disclaimer & Retrieval Metadata */}
          {resultsMeta && (
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border border-[#C8A45D]/35 bg-[#171614] px-6 py-4 text-xs text-[#C2B8A8]">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5 text-[#F3EBDD]">
                  <Clock className="h-3.5 w-3.5 text-[#C8A45D]" aria-hidden="true" />
                  <span>
                    Retrieved{' '}
                    {new Date(resultsMeta.retrievedAt).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </span>
                <span className="border border-[#F3EBDD]/16 px-2 py-0.5 text-[0.62rem] uppercase tracking-[0.2em] text-[#C8A45D]">
                  {resultsMeta.cached ? 'Cached Result' : 'Live SerpApi Result'}
                </span>
                {resultsMeta.priceInsights?.priceLevel && (
                  <span className="inline-flex items-center gap-1 text-[#E9D9B8]">
                    <Sparkles className="h-3 w-3 text-[#C8A45D]" aria-hidden="true" />
                    <span>Price level: {resultsMeta.priceInsights.priceLevel}</span>
                  </span>
                )}
              </div>
              <p className="text-[0.68rem] text-[#9A9082]">
                Flight prices and availability can change at any time. Verify directly with the airline before booking.
              </p>
            </div>
          )}

          {/* Selected Outbound Summary */}
          {selectedOutbound && (
            <div className="mt-8 border border-[#C8A45D]/45 bg-[#141416] p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-[0.65rem] uppercase tracking-[0.24em] text-[#C8A45D]">
                    Selected Outbound Flight
                  </p>
                  <p className="mt-1 font-serif text-xl text-[#F3EBDD]">
                    {selectedOutbound.primaryAirline} · {selectedOutbound.departureAirport.id} →{' '}
                    {selectedOutbound.arrivalAirport.id} ·{' '}
                    {formatPrice(selectedOutbound.price, resultsMeta?.currency)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOutbound(null);
                    setReturnFlights([]);
                    setSelectedReturn(null);
                    setBookingOptions([]);
                    setBookingMeta(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-[#C2B8A8] hover:text-[#C8A45D] cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Change Outbound</span>
                </button>
              </div>
              {selectedReturn && (
                <div className="mt-4 border-t border-[#F3EBDD]/10 pt-4">
                  <p className="text-[0.65rem] uppercase tracking-[0.24em] text-[#A8684A]">
                    Selected Return Flight
                  </p>
                  <p className="mt-1 font-serif text-lg text-[#F3EBDD]">
                    {selectedReturn.primaryAirline} · {selectedReturn.departureAirport.id} →{' '}
                    {selectedReturn.arrivalAirport.id} ·{' '}
                    {formatPrice(selectedReturn.price, resultsMeta?.currency)}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Booking Options Panel */}
          {(bookingLoading || bookingOptions.length > 0 || (selectedReturn && !bookingLoading)) && (
            <div className="mt-8 border border-[#F3EBDD]/14 bg-[#141416] p-7">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-[0.68rem] uppercase tracking-[0.26em] text-[#C8A45D]">
                    Booking Options
                  </p>
                  <h2 className="mt-1 font-serif text-2xl text-[#F3EBDD]">
                    Where to Book This Itinerary
                  </h2>
                </div>
                {(bookingMeta?.googleFlightsUrl || resultsMeta?.googleFlightsUrl) && (
                  <a
                    href={bookingMeta?.googleFlightsUrl || resultsMeta?.googleFlightsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-[#C8A45D] hover:underline"
                  >
                    <span>Open on Google Flights</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>

              {bookingLoading ? (
                <div className="flex items-center justify-center py-10">
                  <Loader2 className="h-5 w-5 animate-spin text-[#C8A45D]" aria-hidden="true" />
                </div>
              ) : bookingOptions.length === 0 ? (
                <p className="mt-4 text-sm text-[#C2B8A8]">
                  Direct booking links were not returned for this itinerary. Use the Google Flights link above or book directly with the carrier.
                </p>
              ) : (
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {bookingOptions.map((opt, idx) => (
                    <div
                      key={`${opt.bookWith}-${idx}`}
                      className="flex items-center justify-between gap-4 border border-[#F3EBDD]/12 bg-[#0E0E0F] p-5"
                    >
                      <div>
                        <p className="font-medium text-[#F3EBDD]">{opt.bookWith}</p>
                        <p className="mt-0.5 text-[0.68rem] text-[#9A9082]">
                          {opt.airline ? 'Airline direct' : 'Booking partner'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-serif text-xl text-[#E9D9B8]">
                          {formatPrice(opt.price, resultsMeta?.currency)}
                        </p>
                        {opt.url ? (
                          <a
                            href={opt.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 inline-flex items-center gap-1 text-[0.66rem] uppercase tracking-[0.18em] text-[#C8A45D] hover:underline"
                          >
                            <span>Book</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="text-[0.66rem] text-[#9A9082]">Link unavailable</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Flights List with Sorting & Filters */}
          {loading || returnLoading ? (
            <div className="mt-10 flex flex-col items-center justify-center gap-3 py-20 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#C8A45D]" aria-hidden="true" />
              <p className="text-xs uppercase tracking-[0.22em] text-[#C2B8A8]">
                {returnLoading ? 'Fetching return-flight options...' : 'Querying Google Flights...'}
              </p>
            </div>
          ) : activeList.length > 0 && !selectedReturn ? (
            <div className="mt-10">
              <div className="mb-6 flex flex-col gap-4 border-b border-[#F3EBDD]/12 pb-5 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-[0.66rem] uppercase tracking-[0.24em] text-[#C8A45D]">
                    {showingReturnList ? 'Step 2 of 2 · Return Leg' : 'Outbound Options'}
                  </p>
                  <h2 className="mt-1 font-serif text-2xl text-[#F3EBDD]">
                    {displayedFlights.length}{' '}
                    {displayedFlights.length === 1 ? 'Flight' : 'Flights'} Shown
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 text-[0.66rem] uppercase tracking-[0.2em] text-[#9A9082]">
                    <Filter className="h-3.5 w-3.5 text-[#C8A45D]" aria-hidden="true" />
                    <span>Filter &amp; Sort</span>
                  </span>

                  <select
                    aria-label="Filter by stops"
                    value={stopsFilter}
                    onChange={(e) => setStopsFilter(e.target.value)}
                    className="border border-[#F3EBDD]/18 bg-[#141416] px-3 py-2 text-xs text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                  >
                    <option value="all">All stops</option>
                    <option value="nonstop">Nonstop only</option>
                    <option value="1">1 stop</option>
                    <option value="2+">2+ stops</option>
                  </select>

                  <select
                    aria-label="Filter by airline"
                    value={airlineFilter}
                    onChange={(e) => setAirlineFilter(e.target.value)}
                    className="border border-[#F3EBDD]/18 bg-[#141416] px-3 py-2 text-xs text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                  >
                    <option value="all">All airlines</option>
                    {availableAirlines.map((airline) => (
                      <option key={airline} value={airline}>
                        {airline}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Sort flights"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="border border-[#F3EBDD]/18 bg-[#141416] px-3 py-2 text-xs text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                  >
                    <option value="price">Sort: Lowest Price</option>
                    <option value="duration">Sort: Shortest Duration</option>
                    <option value="departure">Sort: Earliest Departure</option>
                  </select>
                </div>
              </div>

              {displayedFlights.length === 0 ? (
                <div className="border border-[#F3EBDD]/12 bg-[#141416] p-10 text-center text-sm text-[#C2B8A8]">
                  No flights match your current filters. Clear the stop or airline filter to view all results.
                </div>
              ) : (
                <div className="space-y-4">
                  {displayedFlights.map((flight) => (
                    <FlightCard
                      key={flight.id}
                      flight={flight}
                      currency={resultsMeta?.currency || form.currency}
                      actionLabel={
                        showingReturnList
                          ? flight.bookingToken
                            ? 'View Booking'
                            : 'Select'
                          : activeQuery?.tripType === 'round-trip' && flight.departureToken
                          ? 'Select Return'
                          : 'View Booking'
                      }
                      onSelect={() =>
                        showingReturnList
                          ? handleSelectReturn(flight)
                          : handleSelectOutbound(flight)
                      }
                      selected={
                        selectedOutbound?.id === flight.id || selectedReturn?.id === flight.id
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          ) : activeQuery && !apiError && !selectedReturn ? (
            <div className="mt-10 border border-[#F3EBDD]/12 bg-[#141416] p-12 text-center">
              <Plane className="mx-auto h-7 w-7 stroke-[1.2] text-[#C8A45D]" aria-hidden="true" />
              <h3 className="mt-4 font-serif text-2xl text-[#F3EBDD]">No flights returned</h3>
              <p className="mt-2 text-sm text-[#C2B8A8]">
                No itineraries were returned for {activeQuery.origin} → {activeQuery.destination} on{' '}
                {activeQuery.departDate}. Try nearby dates or major hub airports.
              </p>
            </div>
          ) : null}

          {/* Honest Architecture Summary */}
          <div className="mt-16 grid gap-8 border-t border-[#F3EBDD]/12 pt-12 md:grid-cols-3">
            <div>
              <p className="text-[0.66rem] uppercase tracking-[0.26em] text-[#C8A45D]">
                01 / Zero Mock Fares
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-[#C2B8A8]">
                Every airline, flight number, schedule, and fare shown comes directly from SerpApi Google Flights responses.
              </p>
            </div>
            <div>
              <p className="text-[0.66rem] uppercase tracking-[0.26em] text-[#C8A45D]">
                02 / Quota Protection
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-[#C2B8A8]">
                Identical searches are cached in both browser session storage and PostgreSQL, with per-user hourly rate limits.
              </p>
            </div>
            <div>
              <p className="text-[0.66rem] uppercase tracking-[0.26em] text-[#C8A45D]">
                03 / Deferred Details
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-[#C2B8A8]">
                Return legs and booking options are fetched only after you pick a flight to preserve your API quota.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
