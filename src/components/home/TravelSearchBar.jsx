import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Info,
  MapPin,
  Search,
  Users,
  X,
} from 'lucide-react';

function getTodayLocalISO() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function TravelSearchBar() {
  const todayISO = getTodayLocalISO();
  const [form, setForm] = useState({
    destination: '',
    startDate: '',
    endDate: '',
    travellers: '2',
  });
  const [errors, setErrors] = useState({});
  const [submittedPlan, setSubmittedPlan] = useState(null);

  const validate = (values) => {
    const nextErrors = {};
    const dest = values.destination.trim();
    const travellersNum = Number(values.travellers);

    if (!dest) {
      nextErrors.destination = 'Please enter a destination to begin.';
    }

    if (!values.startDate) {
      nextErrors.startDate = 'Select a departure date.';
    } else if (values.startDate < todayISO) {
      nextErrors.startDate = 'Departure date cannot be in the past.';
    }

    if (!values.endDate) {
      nextErrors.endDate = 'Select a return date.';
    } else if (values.endDate < todayISO) {
      nextErrors.endDate = 'Return date cannot be in the past.';
    } else if (values.startDate && values.endDate < values.startDate) {
      nextErrors.endDate = 'Return date must be on or after departure.';
    }

    if (
      !values.travellers ||
      !Number.isInteger(travellersNum) ||
      travellersNum < 1
    ) {
      nextErrors.travellers = 'Enter at least 1 traveller.';
    } else if (travellersNum > 16) {
      nextErrors.travellers = 'For groups over 16, please use Contact.';
    }

    return nextErrors;
  };

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
    if (submittedPlan) setSubmittedPlan(null);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const validationErrors = validate(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSubmittedPlan(null);
      return;
    }

    setErrors({});
    setSubmittedPlan({
      destination: form.destination.trim(),
      startDate: form.startDate,
      endDate: form.endDate,
      travellers: Number(form.travellers),
    });
  };

  return (
    <section
      id="travel-search"
      aria-labelledby="travel-search-heading"
      className="relative z-20 border-b border-[#F3EBDD]/12 bg-[#121214] py-14 lg:py-16 scroll-mt-20"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-12">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[0.68rem] font-medium uppercase tracking-[0.28em] text-[#C8A45D]">
              Journey Inquiry
            </p>
            <h2
              id="travel-search-heading"
              className="mt-2 font-serif text-2xl text-[#F3EBDD] sm:text-3xl"
            >
              Where will your story unfold next?
            </h2>
          </div>
          <p className="max-w-sm text-xs leading-relaxed text-[#C2B8A8]">
            Search any destination worldwide via OpenStreetMap, Wikipedia, Wikivoyage, and Wikimedia Commons, or check live flights.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="border border-[#F3EBDD]/16 bg-[#0E0E0F]"
        >
          <div className="grid grid-cols-1 divide-y divide-[#F3EBDD]/12 md:grid-cols-2 md:divide-y-0 lg:grid-cols-12 lg:divide-x">
            {/* Destination */}
            <div className="p-5 md:border-b md:border-[#F3EBDD]/12 lg:col-span-4 lg:border-b-0">
              <label
                htmlFor="search-destination"
                className="flex items-center gap-2 text-[0.68rem] font-medium uppercase tracking-[0.24em] text-[#C8A45D]"
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Destination</span>
              </label>
              <input
                id="search-destination"
                type="text"
                name="destination"
                value={form.destination}
                onChange={handleChange('destination')}
                placeholder="Kyoto, Dolomites, Petra..."
                autoComplete="off"
                aria-invalid={Boolean(errors.destination)}
                aria-describedby={errors.destination ? 'error-destination' : undefined}
                className="mt-3 w-full bg-transparent text-[0.95rem] text-[#F3EBDD] placeholder:text-[#9A9082] focus:outline-none"
              />
              {errors.destination && (
                <p
                  id="error-destination"
                  role="alert"
                  className="mt-2 flex items-center gap-1.5 text-xs text-[#E29876]"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.destination}</span>
                </p>
              )}
            </div>

            {/* Start Date */}
            <div className="p-5 md:border-b md:border-l md:border-[#F3EBDD]/12 lg:col-span-2 lg:border-b-0 lg:border-l-0">
              <label
                htmlFor="search-start-date"
                className="flex items-center gap-2 text-[0.68rem] font-medium uppercase tracking-[0.24em] text-[#C8A45D]"
              >
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Start Date</span>
              </label>
              <input
                id="search-start-date"
                type="date"
                name="startDate"
                min={todayISO}
                value={form.startDate}
                onChange={handleChange('startDate')}
                aria-invalid={Boolean(errors.startDate)}
                aria-describedby={errors.startDate ? 'error-start-date' : undefined}
                className="mt-3 w-full bg-transparent text-[0.92rem] text-[#F3EBDD] focus:outline-none"
              />
              {errors.startDate && (
                <p
                  id="error-start-date"
                  role="alert"
                  className="mt-2 flex items-center gap-1.5 text-xs text-[#E29876]"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.startDate}</span>
                </p>
              )}
            </div>

            {/* End Date */}
            <div className="p-5 lg:col-span-2">
              <label
                htmlFor="search-end-date"
                className="flex items-center gap-2 text-[0.68rem] font-medium uppercase tracking-[0.24em] text-[#C8A45D]"
              >
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>End Date</span>
              </label>
              <input
                id="search-end-date"
                type="date"
                name="endDate"
                min={form.startDate || todayISO}
                value={form.endDate}
                onChange={handleChange('endDate')}
                aria-invalid={Boolean(errors.endDate)}
                aria-describedby={errors.endDate ? 'error-end-date' : undefined}
                className="mt-3 w-full bg-transparent text-[0.92rem] text-[#F3EBDD] focus:outline-none"
              />
              {errors.endDate && (
                <p
                  id="error-end-date"
                  role="alert"
                  className="mt-2 flex items-center gap-1.5 text-xs text-[#E29876]"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.endDate}</span>
                </p>
              )}
            </div>

            {/* Travellers */}
            <div className="p-5 md:border-l md:border-[#F3EBDD]/12 lg:col-span-2 lg:border-l-0">
              <label
                htmlFor="search-travellers"
                className="flex items-center gap-2 text-[0.68rem] font-medium uppercase tracking-[0.24em] text-[#C8A45D]"
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Travellers</span>
              </label>
              <input
                id="search-travellers"
                type="number"
                name="travellers"
                min="1"
                max="16"
                step="1"
                value={form.travellers}
                onChange={handleChange('travellers')}
                aria-invalid={Boolean(errors.travellers)}
                aria-describedby={errors.travellers ? 'error-travellers' : undefined}
                className="mt-3 w-full bg-transparent text-[0.95rem] text-[#F3EBDD] focus:outline-none"
              />
              {errors.travellers && (
                <p
                  id="error-travellers"
                  role="alert"
                  className="mt-2 flex items-center gap-1.5 text-xs text-[#E29876]"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.travellers}</span>
                </p>
              )}
            </div>

            {/* Submit */}
            <div className="flex items-stretch lg:col-span-2 md:col-span-2">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2.5 bg-[#C8A45D] px-6 py-5 text-[0.74rem] font-medium uppercase tracking-[0.22em] text-[#0E0E0F] transition-colors duration-300 hover:bg-[#D9BC82] cursor-pointer"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>Search</span>
              </button>
            </div>
          </div>
        </form>

        {/* Honest Step 1 Response Panel (No Fake Live Results) */}
        <AnimatePresence>
          {submittedPlan && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              role="status"
              aria-live="polite"
              className="mt-6 flex flex-col gap-5 border border-[#C8A45D]/40 bg-[#171614] p-6 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="flex items-start gap-4">
                <Info
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#C8A45D]"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-[0.68rem] font-medium uppercase tracking-[0.26em] text-[#C8A45D]">
                    Journey Parameters Validated
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[#F3EBDD]">
                    <span className="font-medium">{submittedPlan.destination}</span>{' '}
                    &middot; {submittedPlan.startDate} to {submittedPlan.endDate}{' '}
                    &middot; {submittedPlan.travellers}{' '}
                    {submittedPlan.travellers === 1 ? 'traveller' : 'travellers'}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#C2B8A8]">
                    Explore matching worldwide locations, Wikivoyage notes, and Wikimedia Commons photography, or jump straight to live flight search.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 shrink-0">
                <Link
                  to={`/explore?q=${encodeURIComponent(submittedPlan.destination)}`}
                  className="inline-flex items-center gap-2 border border-[#C8A45D] px-5 py-2.5 text-[0.72rem] uppercase tracking-[0.2em] text-[#C8A45D] transition-colors hover:bg-[#C8A45D] hover:text-[#0E0E0F]"
                >
                  <span>Explore Matches</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  to={`/flights?to=${encodeURIComponent(submittedPlan.destination)}&depart=${encodeURIComponent(submittedPlan.startDate)}&return=${encodeURIComponent(submittedPlan.endDate)}&travellers=${submittedPlan.travellers}`}
                  className="inline-flex items-center gap-2 text-[0.72rem] uppercase tracking-[0.2em] text-[#F3EBDD]/85 transition-colors hover:text-[#C8A45D]"
                >
                  <span>Flight Desk</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => setSubmittedPlan(null)}
                  aria-label="Dismiss validation notice"
                  className="p-1.5 text-[#C2B8A8] transition-colors hover:text-[#F3EBDD] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
