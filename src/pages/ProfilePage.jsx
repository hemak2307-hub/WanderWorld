import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  Camera,
  CheckCircle2,
  Loader2,
  LogOut,
  Trash2,
  User,
} from 'lucide-react';
import EditorialHeader from '../components/common/EditorialHeader';
import SmartImage from '../components/common/SmartImage';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { fetchWishlist, removeWishlistItem } from '../services/wishlist';
import { fetchVisitedDestinations } from '../services/visited';
import { buildDestinationDetailUrl } from '../services/nominatim';

export default function ProfilePage() {
  const { user, profile, updateProfile, uploadAvatar, signOut } = useAuth();
  const fileInputRef = useRef(null);

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [avatarFeedback, setAvatarFeedback] = useState({ type: '', text: '' });

  const [wishlist, setWishlist] = useState([]);
  const [visitedCount, setVisitedCount] = useState(0);
  const [wishlistLoading, setWishlistLoading] = useState(true);
  const [wishlistError, setWishlistError] = useState('');
  const [removingId, setRemovingId] = useState(null);

  useEffect(() => {
    setFullName(profile?.full_name || '');
    setBio(profile?.bio || '');
  }, [profile?.full_name, profile?.bio]);

  useEffect(() => {
    if (!user) return undefined;
    let active = true;
    setWishlistLoading(true);
    setWishlistError('');
    Promise.all([fetchWishlist(user.id), fetchVisitedDestinations(user.id)])
      .then(([wishRows, visitedRows]) => {
        if (!active) return;
        setWishlist(wishRows);
        setVisitedCount(visitedRows.length);
      })
      .catch((err) => {
        if (active) setWishlistError(err.message || 'Unable to load saved destinations.');
      })
      .finally(() => {
        if (active) setWishlistLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setFeedback({ type: 'error', text: 'Full name must be at least 2 characters.' });
      return;
    }
    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      await updateProfile({ fullName, bio });
      setFeedback({ type: 'success', text: 'Your profile has been saved.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Unable to update profile.' });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setAvatarFeedback({ type: '', text: '' });
    try {
      await uploadAvatar(file);
      setAvatarFeedback({ type: 'success', text: 'Profile photograph updated.' });
    } catch (err) {
      setAvatarFeedback({
        type: 'error',
        text: err.message || 'Unable to upload photograph.',
      });
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleRemoveWishlist = async (itemId) => {
    if (!user) return;
    setRemovingId(itemId);
    try {
      await removeWishlistItem(user.id, itemId);
      setWishlist((prev) => prev.filter((item) => item.id !== itemId));
    } catch (err) {
      setWishlistError(err.message || 'Failed to remove destination.');
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <>
      <EditorialHeader
        eyebrow="Member Profile"
        title={
          <>
            {profile?.full_name || 'Your'}{' '}
            <span className="italic text-[#E9D9B8]">Profile</span>
          </>
        }
        description={`Signed in as ${user?.email || ''}. Update your details, profile photograph, and saved destinations.`}
        minHeight="min-h-[38vh]"
      />

      <section className="bg-[#0E0E0F] py-16 lg:py-24">
        <div className="mx-auto max-w-6xl px-6 lg:px-12">
          <div className="grid gap-12 lg:grid-cols-12">
            {/* Avatar & Identity Card */}
            <aside className="lg:col-span-4">
              <div className="border border-[#F3EBDD]/14 bg-[#141416] p-8 text-center">
                <div className="relative mx-auto h-32 w-32 overflow-hidden border border-[#C8A45D]/40 bg-[#0E0E0F]">
                  {profile?.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt={profile.full_name || 'Member profile photograph'}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[#C8A45D]">
                      <User className="h-10 w-10 stroke-[1.2]" aria-hidden="true" />
                    </div>
                  )}
                </div>

                <h2 className="mt-5 font-serif text-2xl text-[#F3EBDD]">
                  {profile?.full_name || 'WANDERWORLD Member'}
                </h2>
                <p className="mt-1 text-xs text-[#9A9082]">{user?.email}</p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarChange}
                  className="hidden"
                  aria-label="Upload profile photograph"
                />

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-6 w-full"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <>
                      <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Update Photo</span>
                    </>
                  )}
                </Button>
                <p className="mt-2.5 text-[0.66rem] text-[#9A9082]">
                  JPG, PNG, or WebP &middot; Max 5 MB
                </p>

                {avatarFeedback.text && (
                  <p
                    role={avatarFeedback.type === 'error' ? 'alert' : 'status'}
                    className={`mt-4 text-xs ${
                      avatarFeedback.type === 'error' ? 'text-[#E29876]' : 'text-[#C8A45D]'
                    }`}
                  >
                    {avatarFeedback.text}
                  </p>
                )}

                <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[#F3EBDD]/10 pt-5">
                  <div className="border border-[#F3EBDD]/10 bg-[#0E0E0F] p-3">
                    <p className="text-[0.6rem] uppercase tracking-[0.2em] text-[#C8A45D]">
                      Wishlist
                    </p>
                    <p className="mt-1 font-serif text-xl text-[#F3EBDD]">
                      {wishlist.length}
                    </p>
                  </div>
                  <div className="border border-[#F3EBDD]/10 bg-[#0E0E0F] p-3">
                    <p className="text-[0.6rem] uppercase tracking-[0.2em] text-[#A8684A]">
                      Visited
                    </p>
                    <p className="mt-1 font-serif text-xl text-[#F3EBDD]">
                      {visitedCount}
                    </p>
                  </div>
                </div>

                <div className="mt-6 border-t border-[#F3EBDD]/12 pt-6">
                  <button
                    type="button"
                    onClick={() => signOut()}
                    className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#C2B8A8] transition-colors hover:text-[#E29876] cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </aside>

            {/* Profile Edit Form */}
            <div className="space-y-12 lg:col-span-8">
              <form
                onSubmit={handleSaveProfile}
                className="border border-[#F3EBDD]/14 bg-[#141416] p-7 sm:p-10"
              >
                <p className="text-[0.68rem] uppercase tracking-[0.26em] text-[#C8A45D]">
                  Personal Details
                </p>
                <h2 className="mt-2 font-serif text-3xl text-[#F3EBDD]">Edit Profile</h2>

                <div className="mt-7 space-y-6">
                  <div>
                    <label
                      htmlFor="profile-name"
                      className="block text-[0.68rem] uppercase tracking-[0.24em] text-[#C8A45D]"
                    >
                      Full Name
                    </label>
                    <input
                      id="profile-name"
                      type="text"
                      maxLength={120}
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        setFeedback({ type: '', text: '' });
                      }}
                      placeholder="Your name"
                      className="mt-2 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-3 text-sm text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="profile-bio"
                        className="block text-[0.68rem] uppercase tracking-[0.24em] text-[#C8A45D]"
                      >
                        Travel Bio
                      </label>
                      <span className="text-[0.68rem] text-[#9A9082]">
                        {bio.length} / 600
                      </span>
                    </div>
                    <textarea
                      id="profile-bio"
                      rows={4}
                      maxLength={600}
                      value={bio}
                      onChange={(e) => {
                        setBio(e.target.value);
                        setFeedback({ type: '', text: '' });
                      }}
                      placeholder="Share what kind of places inspire your journeys..."
                      className="mt-2 w-full resize-y border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-3 text-sm text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
                    />
                  </div>

                  {feedback.text && (
                    <div
                      role={feedback.type === 'error' ? 'alert' : 'status'}
                      className={`flex items-start gap-2.5 border p-4 text-xs ${
                        feedback.type === 'error'
                          ? 'border-[#A8684A]/60 bg-[#1B1412] text-[#E8B298]'
                          : 'border-[#C8A45D]/45 bg-[#171614] text-[#F3EBDD]'
                      }`}
                    >
                      {feedback.type === 'error' ? (
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#A8684A]" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A45D]" aria-hidden="true" />
                      )}
                      <span>{feedback.text}</span>
                    </div>
                  )}

                  <Button type="submit" variant="primary" disabled={saving}>
                    {saving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Saving Changes...</span>
                      </>
                    ) : (
                      <span>Save Profile</span>
                    )}
                  </Button>
                </div>
              </form>

              {/* Saved Destinations Preview */}
              <div className="border-t border-[#F3EBDD]/12 pt-10">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="flex items-center gap-2 text-[0.68rem] uppercase tracking-[0.26em] text-[#C8A45D]">
                      <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Wishlist</span>
                    </p>
                    <h2 className="mt-2 font-serif text-3xl text-[#F3EBDD]">
                      Saved Destinations
                    </h2>
                  </div>
                  <Link
                    to="/my-trips"
                    className="editorial-link text-[0.7rem] uppercase tracking-[0.22em] text-[#C8A45D] hover:text-[#F3EBDD]"
                  >
                    <span>Open My Trips</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {wishlistError && (
                  <p role="alert" className="mt-4 text-xs text-[#E29876]">
                    {wishlistError}
                  </p>
                )}

                {wishlistLoading ? (
                  <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    <div className="h-48 animate-pulse bg-[#141416]" />
                    <div className="h-48 animate-pulse bg-[#141416]" />
                  </div>
                ) : wishlist.length === 0 ? (
                  <div className="mt-6 border border-[#F3EBDD]/12 bg-[#141416] p-10 text-center">
                    <p className="font-serif text-xl text-[#F3EBDD]">
                      No saved destinations yet
                    </p>
                    <p className="mt-2 text-xs text-[#C2B8A8]">
                      Explore any country, city, or landmark worldwide and save it to build your wishlist.
                    </p>
                    <Button to="/explore" variant="secondary" size="sm" className="mt-6">
                      Explore Worldwide
                    </Button>
                  </div>
                ) : (
                  <div className="mt-6 grid gap-6 sm:grid-cols-2">
                    {wishlist.map((row) => {
                      const d = row.destination;
                      const detailUrl = buildDestinationDetailUrl({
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
                      return (
                        <article
                          key={row.id}
                          className="group flex flex-col border border-[#F3EBDD]/12 bg-[#141416]"
                        >
                          <Link to={detailUrl} className="block">
                            <SmartImage
                              src={d.image_url}
                              alt={d.name}
                              fallbackTitle={d.name}
                              className="aspect-[16/10] w-full"
                              imgClassName="transition-transform duration-700 group-hover:scale-[1.04]"
                            />
                          </Link>
                          <div className="flex flex-1 flex-col p-5">
                            <p className="text-[0.65rem] uppercase tracking-[0.22em] text-[#C8A45D]">
                              {d.country || d.place_type || 'Destination'}
                            </p>
                            <Link to={detailUrl}>
                              <h3 className="mt-1.5 font-serif text-xl text-[#F3EBDD] hover:text-[#E9D9B8]">
                                {d.name}
                              </h3>
                            </Link>
                            <div className="mt-5 flex items-center justify-between border-t border-[#F3EBDD]/10 pt-3.5 text-xs">
                              <Link
                                to={detailUrl}
                                className="text-[#C8A45D] hover:underline"
                              >
                                View details
                              </Link>
                              <button
                                type="button"
                                disabled={removingId === row.id}
                                onClick={() => handleRemoveWishlist(row.id)}
                                className="inline-flex items-center gap-1.5 text-[#C2B8A8] hover:text-[#E29876] cursor-pointer disabled:opacity-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{removingId === row.id ? 'Removing...' : 'Remove'}</span>
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
