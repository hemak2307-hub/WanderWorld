import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  Calendar,
  Check,
  CheckCircle2,
  Compass,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  NotebookPen,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import EditorialHeader from '../components/common/EditorialHeader';
import SmartImage from '../components/common/SmartImage';
import Button from '../components/common/Button';
import { EDITORIAL_MEDIA } from '../data/destinations';
import { useAuth } from '../context/AuthContext';
import {
  fetchWishlist,
  removeWishlistItem,
  updateWishlistNotes,
} from '../services/wishlist';
import {
  fetchVisitedDestinations,
  moveWishlistToVisited,
  removeVisitedDestination,
  updateVisitedDestination,
} from '../services/visited';
import {
  addTripItem,
  createTrip,
  deleteTrip,
  deleteTripItem,
  fetchTrips,
  updateTripStatus,
} from '../services/trips';
import { buildDestinationDetailUrl } from '../services/nominatim';

function formatVisitedDate(dateStr) {
  if (!dateStr) return 'Date not set';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getDetailUrl(d) {
  return buildDestinationDetailUrl({
    slug: d.slug,
    name: d.name,
    country: d.country,
    region: d.region,
    placeType: d.place_type,
    displayName: d.display_name,
    lat: d.latitude,
    lon: d.longitude,
    osmType: d.osm_type,
    osmId: d.osm_id,
  });
}

export default function MyTripsPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('trips');
  const [trips, setTrips] = useState([]);
  const [tripsUnavailable, setTripsUnavailable] = useState(false);
  const [tripFormOpen, setTripFormOpen] = useState(false);
  const [tripForm, setTripForm] = useState({
    title: '',
    destinationName: '',
    destinationCountry: '',
    startDate: '',
    endDate: '',
    travellers: '2',
    budgetAmount: '',
    budgetCurrency: 'USD',
    status: 'planning',
    notes: '',
  });
  const [itemDraftByTrip, setItemDraftByTrip] = useState({});

  const [wishlist, setWishlist] = useState([]);
  const [visited, setVisited] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState(null);

  // Inline note editing state for wishlist
  const [editingWishlistId, setEditingWishlistId] = useState(null);
  const [wishlistNoteDraft, setWishlistNoteDraft] = useState('');

  // Inline editing state for visited entries
  const [editingVisitedId, setEditingVisitedId] = useState(null);
  const [visitedDraft, setVisitedDraft] = useState({
    visitedOn: '',
    rating: '',
    notes: '',
  });

  useEffect(() => {
    if (!user) return undefined;
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      fetchWishlist(user.id),
      fetchVisitedDestinations(user.id),
      fetchTrips(user.id).catch(() => {
        if (active) setTripsUnavailable(true);
        return [];
      }),
    ])
      .then(([wishRows, visitedRows, tripRows]) => {
        if (!active) return;
        setWishlist(wishRows);
        setVisited(visitedRows);
        setTrips(tripRows);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load your saved trips.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const countriesVisited = useMemo(() => {
    const set = new Set();
    for (const row of visited) {
      const country = row.destination?.country?.trim();
      if (country) set.add(country.toLowerCase());
    }
    return set.size;
  }, [visited]);

  const todayIso = new Date().toISOString().slice(0, 10);

  const handleRemoveWishlist = async (itemId) => {
    if (!user) return;
    setBusyId(itemId);
    setError('');
    setNotice('');
    try {
      await removeWishlistItem(user.id, itemId);
      setWishlist((prev) => prev.filter((item) => item.id !== itemId));
      setNotice('Removed destination from your wishlist.');
    } catch (err) {
      setError(err.message || 'Could not remove destination from wishlist.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveWishlistNote = async (itemId) => {
    if (!user) return;
    setBusyId(itemId);
    setError('');
    setNotice('');
    try {
      const updated = await updateWishlistNotes(user.id, itemId, wishlistNoteDraft);
      setWishlist((prev) =>
        prev.map((item) =>
          item.id === itemId ? { ...item, notes: updated.notes, updated_at: updated.updated_at } : item
        )
      );
      setEditingWishlistId(null);
      setNotice('Wishlist notes saved.');
    } catch (err) {
      setError(err.message || 'Could not update notes.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMoveToVisited = async (row) => {
    if (!user) return;
    setBusyId(row.id);
    setError('');
    setNotice('');
    try {
      const res = await moveWishlistToVisited(user.id, row, {
        visitedOn: todayIso,
        notes: row.notes || '',
      });
      setWishlist((prev) => prev.filter((item) => item.id !== row.id));
      if (res.item) {
        setVisited((prev) => {
          const exists = prev.some((v) => v.id === res.item.id);
          return exists ? prev : [res.item, ...prev];
        });
      }
      setNotice(
        res.alreadyVisited
          ? `${row.destination.name} was already in your visited list and was removed from wishlist.`
          : `Moved ${row.destination.name} to your visited destinations.`
      );
    } catch (err) {
      setError(err.message || 'Could not move destination to visited list.');
    } finally {
      setBusyId(null);
    }
  };

  const handleStartEditVisited = (row) => {
    setEditingVisitedId(row.id);
    setVisitedDraft({
      visitedOn: row.visited_on || '',
      rating: row.rating ? String(row.rating) : '',
      notes: row.notes || '',
    });
  };

  const handleSaveVisited = async (itemId) => {
    if (!user) return;
    setBusyId(itemId);
    setError('');
    setNotice('');
    try {
      const updated = await updateVisitedDestination(user.id, itemId, {
        visitedOn: visitedDraft.visitedOn || null,
        rating: visitedDraft.rating ? Number(visitedDraft.rating) : null,
        notes: visitedDraft.notes,
      });
      setVisited((prev) =>
        prev.map((item) =>
          item.id === itemId
            ? {
                ...item,
                visited_on: updated.visited_on,
                rating: updated.rating,
                notes: updated.notes,
                updated_at: updated.updated_at,
              }
            : item
        )
      );
      setEditingVisitedId(null);
      setNotice('Visited destination details saved.');
    } catch (err) {
      setError(err.message || 'Could not update visited destination.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveVisited = async (itemId) => {
    if (!user) return;
    setBusyId(itemId);
    setError('');
    setNotice('');
    try {
      await removeVisitedDestination(user.id, itemId);
      setVisited((prev) => prev.filter((item) => item.id !== itemId));
      setNotice('Removed destination from your visited list.');
    } catch (err) {
      setError(err.message || 'Could not remove visited destination.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateTrip = async (e) => {
    e.preventDefault();
    if (!user) return;
    setBusyId('create-trip');
    setError('');
    setNotice('');
    try {
      const created = await createTrip(user.id, tripForm);
      setTrips((prev) => [created, ...prev]);
      setTripForm({
        title: '',
        destinationName: '',
        destinationCountry: '',
        startDate: '',
        endDate: '',
        travellers: '2',
        budgetAmount: '',
        budgetCurrency: 'USD',
        status: 'planning',
        notes: '',
      });
      setTripFormOpen(false);
      setNotice(`Created trip "${created.title}".`);
    } catch (err) {
      setError(err.message || 'Could not create trip.');
    } finally {
      setBusyId(null);
    }
  };

  const handleTripStatus = async (tripId, status) => {
    if (!user) return;
    try {
      await updateTripStatus(user.id, tripId, status);
      setTrips((prev) => prev.map((t) => (t.id === tripId ? { ...t, status } : t)));
    } catch (err) {
      setError(err.message || 'Could not update trip status.');
    }
  };

  const handleDeleteTrip = async (trip) => {
    if (!user || !window.confirm(`Delete "${trip.title}" and all its itinerary items?`)) return;
    try {
      await deleteTrip(user.id, trip.id);
      setTrips((prev) => prev.filter((t) => t.id !== trip.id));
      setNotice(`Deleted trip "${trip.title}".`);
    } catch (err) {
      setError(err.message || 'Could not delete trip.');
    }
  };

  const handleAddTripItem = async (e, tripId) => {
    e.preventDefault();
    if (!user) return;
    const draft = itemDraftByTrip[tripId] || { title: '', itemType: 'activity' };
    try {
      const added = await addTripItem(user.id, tripId, draft);
      setTrips((prev) =>
        prev.map((t) => (t.id === tripId ? { ...t, items: [...t.items, added] } : t))
      );
      setItemDraftByTrip((prev) => ({
        ...prev,
        [tripId]: { title: '', dayNumber: '', itemType: 'activity', location: '', scheduledTime: '' },
      }));
    } catch (err) {
      setError(err.message || 'Could not add itinerary item.');
    }
  };

  const handleDeleteTripItem = async (tripId, itemId) => {
    if (!user) return;
    try {
      await deleteTripItem(user.id, itemId);
      setTrips((prev) =>
        prev.map((t) =>
          t.id === tripId ? { ...t, items: t.items.filter((i) => i.id !== itemId) } : t
        )
      );
    } catch (err) {
      setError(err.message || 'Could not remove itinerary item.');
    }
  };

  return (
    <>
      <EditorialHeader
        eyebrow="Personal Workspace"
        title={
          <>
            My <span className="italic text-[#E9D9B8]">Trips</span>
          </>
        }
        description="Track every destination you dream of exploring and every place you have already visited — synced securely to Supabase."
        image={EDITORIAL_MEDIA.roadTrip.image}
        alt={EDITORIAL_MEDIA.roadTrip.alt}
      />

      <section className="bg-[#0E0E0F] py-16 lg:py-24">
        <div className="mx-auto max-w-6xl px-6 lg:px-12">
          {/* Summary Stats */}
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="border border-[#F3EBDD]/12 bg-[#141416] p-6">
              <p className="flex items-center gap-2 text-[0.65rem] uppercase tracking-[0.24em] text-[#C8A45D]">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Trip Plans</span>
              </p>
              <p className="mt-2 font-serif text-3xl text-[#F3EBDD]">{trips.length}</p>
            </div>
            <div className="border border-[#F3EBDD]/12 bg-[#141416] p-6">
              <p className="flex items-center gap-2 text-[0.65rem] uppercase tracking-[0.24em] text-[#C8A45D]">
                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Wishlist</span>
              </p>
              <p className="mt-2 font-serif text-3xl text-[#F3EBDD]">{wishlist.length}</p>
            </div>
            <div className="border border-[#F3EBDD]/12 bg-[#141416] p-6">
              <p className="flex items-center gap-2 text-[0.65rem] uppercase tracking-[0.24em] text-[#A8684A]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Visited</span>
              </p>
              <p className="mt-2 font-serif text-3xl text-[#F3EBDD]">{visited.length}</p>
            </div>
            <div className="border border-[#F3EBDD]/12 bg-[#141416] p-6">
              <p className="flex items-center gap-2 text-[0.65rem] uppercase tracking-[0.24em] text-[#C8A45D]">
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Countries Visited</span>
              </p>
              <p className="mt-2 font-serif text-3xl text-[#F3EBDD]">{countriesVisited}</p>
            </div>
          </div>

          {/* Tabs & Actions */}
          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-b border-[#F3EBDD]/14 pb-5">
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Trip collections">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'trips'}
                onClick={() => setActiveTab('trips')}
                className={`inline-flex items-center gap-2 border px-5 py-2.5 text-[0.7rem] uppercase tracking-[0.22em] transition-colors cursor-pointer ${
                  activeTab === 'trips'
                    ? 'border-[#C8A45D] bg-[#C8A45D] text-[#0E0E0F]'
                    : 'border-[#F3EBDD]/18 text-[#C2B8A8] hover:border-[#C8A45D]/60 hover:text-[#F3EBDD]'
                }`}
              >
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Trips ({trips.length})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'wishlist'}
                onClick={() => setActiveTab('wishlist')}
                className={`inline-flex items-center gap-2 border px-5 py-2.5 text-[0.7rem] uppercase tracking-[0.22em] transition-colors cursor-pointer ${
                  activeTab === 'wishlist'
                    ? 'border-[#C8A45D] bg-[#C8A45D] text-[#0E0E0F]'
                    : 'border-[#F3EBDD]/18 text-[#C2B8A8] hover:border-[#C8A45D]/60 hover:text-[#F3EBDD]'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Wishlist ({wishlist.length})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'visited'}
                onClick={() => setActiveTab('visited')}
                className={`inline-flex items-center gap-2 border px-5 py-2.5 text-[0.7rem] uppercase tracking-[0.22em] transition-colors cursor-pointer ${
                  activeTab === 'visited'
                    ? 'border-[#A8684A] bg-[#A8684A] text-[#0E0E0F]'
                    : 'border-[#F3EBDD]/18 text-[#C2B8A8] hover:border-[#A8684A]/60 hover:text-[#F3EBDD]'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Visited ({visited.length})</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button to="/explore" variant="primary" size="sm">
                Discover More
              </Button>
              <Button to="/profile" variant="secondary" size="sm">
                Edit Profile
              </Button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-8 flex items-start gap-3 border border-[#A8684A]/60 bg-[#1B1412] p-5 text-sm text-[#E8B298]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#A8684A]" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {notice && !error && (
            <div
              role="status"
              className="mt-8 flex items-center gap-3 border border-[#C8A45D]/40 bg-[#171614] px-5 py-3.5 text-xs text-[#F3EBDD]"
            >
              <Check className="h-4 w-4 shrink-0 text-[#C8A45D]" aria-hidden="true" />
              <span>{notice}</span>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-24">
              <Loader2 className="h-6 w-6 animate-spin text-[#C8A45D]" aria-hidden="true" />
            </div>
          ) : activeTab === 'trips' ? (
            <div className="mt-10 space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-[#C2B8A8]">
                  Organize upcoming itineraries, dates, budgets, and day-by-day plans.
                </p>
                {!tripsUnavailable && (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => setTripFormOpen((prev) => !prev)}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tripFormOpen ? 'Close Form' : 'New Trip'}</span>
                  </Button>
                )}
              </div>

              {tripsUnavailable ? (
                <div className="border border-[#A8684A]/50 bg-[#1B1412] p-6 text-sm text-[#E8B298]">
                  Trip planning requires running <code className="text-[#F3EBDD]">supabase/migrations/0003_trips_community_ai_and_flights.sql</code> in your Supabase SQL Editor.
                </div>
              ) : (
                <>
                  {tripFormOpen && (
                    <form
                      onSubmit={handleCreateTrip}
                      className="grid gap-5 border border-[#C8A45D]/40 bg-[#141416] p-7 sm:grid-cols-2"
                    >
                      <div className="sm:col-span-2">
                        <label className="block text-[0.65rem] uppercase tracking-[0.22em] text-[#C8A45D]">
                          Trip Title
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={120}
                          value={tripForm.title}
                          onChange={(e) => setTripForm((p) => ({ ...p, title: e.target.value }))}
                          placeholder="Autumn in Japan"
                          className="mt-2 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-2.5 text-sm text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[0.65rem] uppercase tracking-[0.22em] text-[#C8A45D]">
                          Destination
                        </label>
                        <input
                          type="text"
                          value={tripForm.destinationName}
                          onChange={(e) =>
                            setTripForm((p) => ({ ...p, destinationName: e.target.value }))
                          }
                          placeholder="Kyoto & Tokyo"
                          className="mt-2 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-2.5 text-sm text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[0.65rem] uppercase tracking-[0.22em] text-[#C8A45D]">
                          Country
                        </label>
                        <input
                          type="text"
                          value={tripForm.destinationCountry}
                          onChange={(e) =>
                            setTripForm((p) => ({ ...p, destinationCountry: e.target.value }))
                          }
                          placeholder="Japan"
                          className="mt-2 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-2.5 text-sm text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[0.65rem] uppercase tracking-[0.22em] text-[#C8A45D]">
                          Start Date
                        </label>
                        <input
                          type="date"
                          value={tripForm.startDate}
                          onChange={(e) => setTripForm((p) => ({ ...p, startDate: e.target.value }))}
                          className="mt-2 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-2.5 text-sm text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[0.65rem] uppercase tracking-[0.22em] text-[#C8A45D]">
                          End Date
                        </label>
                        <input
                          type="date"
                          min={tripForm.startDate || undefined}
                          value={tripForm.endDate}
                          onChange={(e) => setTripForm((p) => ({ ...p, endDate: e.target.value }))}
                          className="mt-2 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-2.5 text-sm text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[0.65rem] uppercase tracking-[0.22em] text-[#C8A45D]">
                          Budget
                        </label>
                        <div className="mt-2 flex gap-2">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={tripForm.budgetAmount}
                            onChange={(e) =>
                              setTripForm((p) => ({ ...p, budgetAmount: e.target.value }))
                            }
                            placeholder="2500"
                            className="flex-1 border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-2.5 text-sm text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                          />
                          <input
                            type="text"
                            maxLength={3}
                            value={tripForm.budgetCurrency}
                            onChange={(e) =>
                              setTripForm((p) => ({
                                ...p,
                                budgetCurrency: e.target.value.toUpperCase(),
                              }))
                            }
                            className="w-20 border border-[#F3EBDD]/18 bg-[#0E0E0F] px-3 py-2.5 text-center font-mono text-xs uppercase text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[0.65rem] uppercase tracking-[0.22em] text-[#C8A45D]">
                          Travellers
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="30"
                          value={tripForm.travellers}
                          onChange={(e) => setTripForm((p) => ({ ...p, travellers: e.target.value }))}
                          className="mt-2 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-2.5 text-sm text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[0.65rem] uppercase tracking-[0.22em] text-[#C8A45D]">
                          Notes
                        </label>
                        <textarea
                          rows={2}
                          value={tripForm.notes}
                          onChange={(e) => setTripForm((p) => ({ ...p, notes: e.target.value }))}
                          placeholder="Flight preferences, neighborhood stays, visa reminders..."
                          className="mt-2 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-2.5 text-sm text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                        />
                      </div>
                      <div className="flex justify-end gap-3 sm:col-span-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setTripFormOpen(false)}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          variant="primary"
                          size="sm"
                          disabled={busyId === 'create-trip'}
                        >
                          {busyId === 'create-trip' ? 'Saving...' : 'Create Trip'}
                        </Button>
                      </div>
                    </form>
                  )}

                  {trips.length === 0 ? (
                    <div className="border border-[#F3EBDD]/14 bg-[#141416] p-12 text-center">
                      <Calendar className="mx-auto h-8 w-8 stroke-[1.2] text-[#C8A45D]" aria-hidden="true" />
                      <h3 className="mt-4 font-serif text-2xl text-[#F3EBDD]">No trips planned yet</h3>
                      <p className="mt-2 text-sm text-[#C2B8A8]">
                        Create your first itinerary above to organize dates, budgets, and daily stops.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {trips.map((trip) => {
                        const draft = itemDraftByTrip[trip.id] || {
                          title: '',
                          dayNumber: '',
                          itemType: 'activity',
                          location: '',
                          scheduledTime: '',
                        };
                        return (
                          <article
                            key={trip.id}
                            className="border border-[#F3EBDD]/14 bg-[#141416] p-6 sm:p-8"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F3EBDD]/10 pb-5">
                              <div>
                                {(trip.destination_name || trip.destination_country) && (
                                  <p className="inline-flex items-center gap-1.5 text-[0.65rem] uppercase tracking-[0.22em] text-[#C8A45D]">
                                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>
                                      {[trip.destination_name, trip.destination_country]
                                        .filter(Boolean)
                                        .join(', ')}
                                    </span>
                                  </p>
                                )}
                                <h3 className="mt-1.5 font-serif text-2xl text-[#F3EBDD]">
                                  {trip.title}
                                </h3>
                                <p className="mt-1 text-xs text-[#9A9082]">
                                  {trip.start_date ? formatVisitedDate(trip.start_date) : 'Flexible start'}
                                  {trip.end_date ? ` → ${formatVisitedDate(trip.end_date)}` : ''} ·{' '}
                                  {trip.travellers}{' '}
                                  {trip.travellers === 1 ? 'traveller' : 'travellers'}
                                  {trip.budget_amount !== null
                                    ? ` · Budget ${trip.budget_currency} ${Number(trip.budget_amount).toLocaleString()}`
                                    : ''}
                                </p>
                              </div>

                              <div className="flex items-center gap-3">
                                <select
                                  aria-label={`Status for ${trip.title}`}
                                  value={trip.status}
                                  onChange={(e) => handleTripStatus(trip.id, e.target.value)}
                                  className="border border-[#C8A45D]/40 bg-[#0E0E0F] px-3 py-1.5 text-[0.68rem] uppercase tracking-[0.18em] text-[#C8A45D] focus:outline-none"
                                >
                                  <option value="planning">Planning</option>
                                  <option value="booked">Booked</option>
                                  <option value="completed">Completed</option>
                                  <option value="cancelled">Cancelled</option>
                                </select>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTrip(trip)}
                                  aria-label={`Delete ${trip.title}`}
                                  className="text-[#9A9082] hover:text-[#E29876] cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                                </button>
                              </div>
                            </div>

                            {trip.notes && (
                              <p className="mt-4 text-xs leading-relaxed text-[#C2B8A8]">
                                {trip.notes}
                              </p>
                            )}

                            {/* Itinerary Items */}
                            <div className="mt-6 space-y-3">
                              <p className="text-[0.64rem] uppercase tracking-[0.22em] text-[#9A9082]">
                                Itinerary ({trip.items.length})
                              </p>
                              {trip.items.length > 0 && (
                                <ul className="space-y-2">
                                  {trip.items.map((item) => (
                                    <li
                                      key={item.id}
                                      className="flex flex-wrap items-center justify-between gap-3 border border-[#F3EBDD]/10 bg-[#0E0E0F] px-4 py-3 text-xs"
                                    >
                                      <div className="flex flex-wrap items-center gap-3">
                                        {item.day_number && (
                                          <span className="border border-[#C8A45D]/40 px-2 py-0.5 text-[0.62rem] uppercase tracking-[0.18em] text-[#C8A45D]">
                                            Day {item.day_number}
                                          </span>
                                        )}
                                        <span className="text-[0.62rem] uppercase tracking-[0.16em] text-[#A8684A]">
                                          {item.item_type}
                                        </span>
                                        <span className="font-medium text-[#F3EBDD]">
                                          {item.title}
                                        </span>
                                        {item.location && (
                                          <span className="text-[#9A9082]">{item.location}</span>
                                        )}
                                        {item.scheduled_time && (
                                          <span className="text-[#C2B8A8]">{item.scheduled_time}</span>
                                        )}
                                        {item.booking_url && (
                                          <a
                                            href={item.booking_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 text-[#C8A45D] hover:underline"
                                          >
                                            <span>Link</span>
                                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                          </a>
                                        )}
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteTripItem(trip.id, item.id)}
                                        aria-label={`Remove ${item.title}`}
                                        className="text-[#9A9082] hover:text-[#E29876] cursor-pointer"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                      </button>
                                    </li>
                                  ))}
                                </ul>
                              )}

                              <form
                                onSubmit={(e) => handleAddTripItem(e, trip.id)}
                                className="grid gap-2 pt-2 sm:grid-cols-12"
                              >
                                <input
                                  type="number"
                                  min="1"
                                  max="365"
                                  placeholder="Day"
                                  value={draft.dayNumber || ''}
                                  onChange={(e) =>
                                    setItemDraftByTrip((prev) => ({
                                      ...prev,
                                      [trip.id]: { ...draft, dayNumber: e.target.value },
                                    }))
                                  }
                                  className="border border-[#F3EBDD]/16 bg-[#0E0E0F] px-3 py-2 text-xs text-[#F3EBDD] sm:col-span-2"
                                />
                                <select
                                  value={draft.itemType || 'activity'}
                                  onChange={(e) =>
                                    setItemDraftByTrip((prev) => ({
                                      ...prev,
                                      [trip.id]: { ...draft, itemType: e.target.value },
                                    }))
                                  }
                                  className="border border-[#F3EBDD]/16 bg-[#0E0E0F] px-2.5 py-2 text-xs text-[#F3EBDD] sm:col-span-2"
                                >
                                  <option value="activity">Activity</option>
                                  <option value="flight">Flight</option>
                                  <option value="stay">Stay</option>
                                  <option value="dining">Dining</option>
                                  <option value="transport">Transport</option>
                                  <option value="note">Note</option>
                                </select>
                                <input
                                  type="text"
                                  required
                                  placeholder="Add stop, flight, or reservation..."
                                  value={draft.title || ''}
                                  onChange={(e) =>
                                    setItemDraftByTrip((prev) => ({
                                      ...prev,
                                      [trip.id]: { ...draft, title: e.target.value },
                                    }))
                                  }
                                  className="border border-[#F3EBDD]/16 bg-[#0E0E0F] px-3 py-2 text-xs text-[#F3EBDD] sm:col-span-4"
                                />
                                <input
                                  type="text"
                                  placeholder="Location / time"
                                  value={draft.location || ''}
                                  onChange={(e) =>
                                    setItemDraftByTrip((prev) => ({
                                      ...prev,
                                      [trip.id]: { ...draft, location: e.target.value },
                                    }))
                                  }
                                  className="border border-[#F3EBDD]/16 bg-[#0E0E0F] px-3 py-2 text-xs text-[#F3EBDD] sm:col-span-2"
                                />
                                <button
                                  type="submit"
                                  className="bg-[#C8A45D] px-3 py-2 text-[0.65rem] font-medium uppercase tracking-[0.18em] text-[#0E0E0F] cursor-pointer sm:col-span-2"
                                >
                                  + Add
                                </button>
                              </form>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          ) : activeTab === 'wishlist' ? (
            wishlist.length === 0 ? (
              <div className="mt-12 border border-[#F3EBDD]/14 bg-[#141416] p-12 text-center sm:p-16">
                <Compass className="mx-auto h-8 w-8 stroke-[1.2] text-[#C8A45D]" aria-hidden="true" />
                <h3 className="mt-5 font-serif text-2xl text-[#F3EBDD]">
                  Your wishlist is currently empty
                </h3>
                <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#C2B8A8]">
                  Search any country, city, island, or landmark on Explore and save it here to begin planning your future journeys.
                </p>
                <Button to="/explore" variant="primary" className="mt-8">
                  <span>Explore Worldwide</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            ) : (
              <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {wishlist.map((row) => {
                  const d = row.destination;
                  const detailUrl = getDetailUrl(d);
                  const isEditing = editingWishlistId === row.id;

                  return (
                    <article
                      key={row.id}
                      className="group flex flex-col border border-[#F3EBDD]/14 bg-[#141416]"
                    >
                      <Link to={detailUrl} className="block">
                        <SmartImage
                          src={d.image_url}
                          alt={d.name}
                          eager
                          fallbackTitle={d.name}
                          className="aspect-[16/10] w-full"
                          imgClassName="transition-transform duration-700 group-hover:scale-[1.04]"
                        />
                      </Link>

                      <div className="flex flex-1 flex-col p-6">
                        <p className="text-[0.65rem] uppercase tracking-[0.24em] text-[#C8A45D]">
                          {d.country || d.place_type || 'Destination'}
                        </p>
                        <Link to={detailUrl}>
                          <h3 className="mt-2 font-serif text-2xl text-[#F3EBDD] transition-colors group-hover:text-[#E9D9B8]">
                            {d.name}
                          </h3>
                        </Link>

                        {isEditing ? (
                          <div className="mt-4 space-y-3">
                            <label className="block text-[0.65rem] uppercase tracking-[0.2em] text-[#C8A45D]">
                              Trip Notes
                            </label>
                            <textarea
                              rows={3}
                              maxLength={500}
                              value={wishlistNoteDraft}
                              onChange={(e) => setWishlistNoteDraft(e.target.value)}
                              placeholder="Ideal season, must-see spots, companions..."
                              className="w-full resize-y border border-[#F3EBDD]/20 bg-[#0E0E0F] px-3 py-2 text-xs text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={busyId === row.id}
                                onClick={() => handleSaveWishlistNote(row.id)}
                                className="inline-flex items-center gap-1.5 bg-[#C8A45D] px-3 py-1.5 text-[0.65rem] font-medium uppercase tracking-[0.18em] text-[#0E0E0F] cursor-pointer disabled:opacity-50"
                              >
                                <Check className="h-3 w-3" aria-hidden="true" />
                                <span>Save</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingWishlistId(null)}
                                className="inline-flex items-center gap-1 border border-[#F3EBDD]/18 px-3 py-1.5 text-[0.65rem] uppercase tracking-[0.18em] text-[#C2B8A8] cursor-pointer"
                              >
                                <X className="h-3 w-3" aria-hidden="true" />
                                <span>Cancel</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="mt-3 flex-1">
                            {row.notes ? (
                              <p className="text-xs leading-relaxed text-[#E9D9B8]">
                                {row.notes}
                              </p>
                            ) : d.summary ? (
                              <p className="line-clamp-3 text-xs leading-relaxed text-[#C2B8A8]">
                                {d.summary}
                              </p>
                            ) : (
                              <p className="text-xs italic text-[#9A9082]">
                                No personal notes yet.
                              </p>
                            )}
                          </div>
                        )}

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#F3EBDD]/10 pt-4 text-xs">
                          <button
                            type="button"
                            disabled={busyId === row.id}
                            onClick={() => handleMoveToVisited(row)}
                            className="inline-flex items-center gap-1.5 text-[#C8A45D] hover:text-[#E9D9B8] cursor-pointer disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Mark Visited</span>
                          </button>

                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingWishlistId(row.id);
                                setWishlistNoteDraft(row.notes || '');
                              }}
                              className="inline-flex items-center gap-1 text-[#C2B8A8] hover:text-[#F3EBDD] cursor-pointer"
                              aria-label={`Edit notes for ${d.name}`}
                            >
                              <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Notes</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyId === row.id}
                              onClick={() => handleRemoveWishlist(row.id)}
                              className="inline-flex items-center gap-1 text-[#C2B8A8] hover:text-[#E29876] cursor-pointer disabled:opacity-50"
                              aria-label={`Remove ${d.name} from wishlist`}
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{busyId === row.id ? '...' : 'Remove'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )
          ) : visited.length === 0 ? (
            <div className="mt-12 border border-[#F3EBDD]/14 bg-[#141416] p-12 text-center sm:p-16">
              <CheckCircle2 className="mx-auto h-8 w-8 stroke-[1.2] text-[#A8684A]" aria-hidden="true" />
              <h3 className="mt-5 font-serif text-2xl text-[#F3EBDD]">
                No visited destinations logged yet
              </h3>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#C2B8A8]">
                Mark destinations as visited from any destination detail page or move saved places directly from your wishlist.
              </p>
              <Button to="/explore" variant="primary" className="mt-8">
                <span>Explore Worldwide</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          ) : (
            <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {visited.map((row) => {
                const d = row.destination;
                const detailUrl = getDetailUrl(d);
                const isEditing = editingVisitedId === row.id;

                return (
                  <article
                    key={row.id}
                    className="group flex flex-col border border-[#A8684A]/28 bg-[#141416]"
                  >
                    <Link to={detailUrl} className="block">
                      <SmartImage
                        src={d.image_url}
                        alt={d.name}
                        eager
                        fallbackTitle={d.name}
                        className="aspect-[16/10] w-full"
                        imgClassName="transition-transform duration-700 group-hover:scale-[1.04]"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col p-6">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[0.65rem] uppercase tracking-[0.24em] text-[#A8684A]">
                          {d.country || d.place_type || 'Destination'}
                        </p>
                        {row.rating && !isEditing && (
                          <span
                            className="inline-flex items-center gap-0.5 text-[#C8A45D]"
                            aria-label={`Rated ${row.rating} out of 5`}
                          >
                            {Array.from({ length: row.rating }).map((_, idx) => (
                              <Star
                                key={idx}
                                className="h-3 w-3 fill-[#C8A45D]"
                                aria-hidden="true"
                              />
                            ))}
                          </span>
                        )}
                      </div>

                      <Link to={detailUrl}>
                        <h3 className="mt-2 font-serif text-2xl text-[#F3EBDD] transition-colors group-hover:text-[#E9D9B8]">
                          {d.name}
                        </h3>
                      </Link>

                      {isEditing ? (
                        <div className="mt-4 space-y-3">
                          <div>
                            <label className="block text-[0.65rem] uppercase tracking-[0.2em] text-[#C8A45D]">
                              Date Visited
                            </label>
                            <input
                              type="date"
                              max={todayIso}
                              min="1900-01-01"
                              value={visitedDraft.visitedOn}
                              onChange={(e) =>
                                setVisitedDraft((prev) => ({
                                  ...prev,
                                  visitedOn: e.target.value,
                                }))
                              }
                              className="mt-1 w-full border border-[#F3EBDD]/20 bg-[#0E0E0F] px-3 py-2 text-xs text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[0.65rem] uppercase tracking-[0.2em] text-[#C8A45D]">
                              Rating (1–5)
                            </label>
                            <select
                              value={visitedDraft.rating}
                              onChange={(e) =>
                                setVisitedDraft((prev) => ({
                                  ...prev,
                                  rating: e.target.value,
                                }))
                              }
                              className="mt-1 w-full border border-[#F3EBDD]/20 bg-[#0E0E0F] px-3 py-2 text-xs text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                            >
                              <option value="">No rating</option>
                              <option value="5">5 — Unforgettable</option>
                              <option value="4">4 — Wonderful</option>
                              <option value="3">3 — Memorable</option>
                              <option value="2">2 — Mixed</option>
                              <option value="1">1 — Underwhelming</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[0.65rem] uppercase tracking-[0.2em] text-[#C8A45D]">
                              Reflection Notes
                            </label>
                            <textarea
                              rows={3}
                              maxLength={1000}
                              value={visitedDraft.notes}
                              onChange={(e) =>
                                setVisitedDraft((prev) => ({
                                  ...prev,
                                  notes: e.target.value,
                                }))
                              }
                              placeholder="Favorite memories, cafés, neighborhoods..."
                              className="mt-1 w-full resize-y border border-[#F3EBDD]/20 bg-[#0E0E0F] px-3 py-2 text-xs text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busyId === row.id}
                              onClick={() => handleSaveVisited(row.id)}
                              className="inline-flex items-center gap-1.5 bg-[#C8A45D] px-3 py-1.5 text-[0.65rem] font-medium uppercase tracking-[0.18em] text-[#0E0E0F] cursor-pointer disabled:opacity-50"
                            >
                              <Check className="h-3 w-3" aria-hidden="true" />
                              <span>Save</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingVisitedId(null)}
                              className="inline-flex items-center gap-1 border border-[#F3EBDD]/18 px-3 py-1.5 text-[0.65rem] uppercase tracking-[0.18em] text-[#C2B8A8] cursor-pointer"
                            >
                              <X className="h-3 w-3" aria-hidden="true" />
                              <span>Cancel</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="mt-3 flex-1 space-y-2.5">
                          <p className="inline-flex items-center gap-1.5 text-[0.7rem] text-[#C2B8A8]">
                            <Calendar className="h-3.5 w-3.5 text-[#A8684A]" aria-hidden="true" />
                            <span>{formatVisitedDate(row.visited_on)}</span>
                          </p>
                          {row.notes ? (
                            <p className="text-xs leading-relaxed text-[#E9D9B8]">
                              {row.notes}
                            </p>
                          ) : (
                            <p className="text-xs italic text-[#9A9082]">
                              Add your memories, date, and rating.
                            </p>
                          )}
                        </div>
                      )}

                      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#F3EBDD]/10 pt-4 text-xs">
                        <button
                          type="button"
                          onClick={() => handleStartEditVisited(row)}
                          className="inline-flex items-center gap-1.5 text-[#C8A45D] hover:text-[#E9D9B8] cursor-pointer"
                        >
                          <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit Entry</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === row.id}
                          onClick={() => handleRemoveVisited(row.id)}
                          className="inline-flex items-center gap-1 text-[#C2B8A8] hover:text-[#E29876] cursor-pointer disabled:opacity-50"
                          aria-label={`Remove ${d.name} from visited`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{busyId === row.id ? '...' : 'Remove'}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
