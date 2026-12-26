import {
  SUPABASE_CONFIG_MESSAGE,
  isSupabaseConfigured,
  supabase,
} from '../lib/supabase';
import { slugifyDestination } from './nominatim';

export function ensureSupabaseClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(SUPABASE_CONFIG_MESSAGE);
  }
  return supabase;
}

export const DESTINATION_SELECT_FIELDS = `
  id,
  slug,
  name,
  country,
  region,
  place_type,
  display_name,
  latitude,
  longitude,
  osm_type,
  osm_id,
  image_url,
  image_credit,
  image_license,
  summary
`;

/**
 * Ensures a normalized row exists in public.saved_destinations without
 * overwriting existing shared metadata (compatible with strict INSERT-only RLS).
 */
export async function ensureDestinationRecord(destination) {
  const client = ensureSupabaseClient();

  const slug =
    destination.slug ||
    slugifyDestination(
      destination.country &&
        destination.country.toLowerCase() !== destination.name.toLowerCase()
        ? `${destination.name}-${destination.country}`
        : destination.name
    );

  // Fast path: destination already exists in shared catalog
  const { data: existing, error: selectError } = await client
    .from('saved_destinations')
    .select('id, slug')
    .eq('slug', slug)
    .maybeSingle();

  if (selectError) throw selectError;
  if (existing) return existing;

  const destinationPayload = {
    slug,
    name: destination.name.slice(0, 200),
    country: (destination.country || '').slice(0, 160),
    region: (destination.region || '').slice(0, 160),
    place_type: (destination.placeType || destination.place_type || '').slice(0, 120),
    display_name: (
      destination.displayName ||
      destination.display_name ||
      destination.name
    ).slice(0, 400),
    latitude: Number.isFinite(Number(destination.lat ?? destination.latitude))
      ? Number(destination.lat ?? destination.latitude)
      : null,
    longitude: Number.isFinite(Number(destination.lon ?? destination.longitude))
      ? Number(destination.lon ?? destination.longitude)
      : null,
    osm_type: destination.osmType || destination.osm_type || null,
    osm_id: destination.osmId || destination.osm_id || null,
    image_url: destination.imageUrl || destination.image_url || destination.image || null,
    image_credit: destination.imageCredit || destination.image_credit || null,
    image_license: destination.imageLicense || destination.image_license || null,
    summary: (destination.summary || destination.description || '').slice(0, 800) || null,
  };

  const { data: inserted, error: insertError } = await client
    .from('saved_destinations')
    .insert(destinationPayload)
    .select('id, slug')
    .single();

  if (insertError) {
    // Handle concurrent insert race gracefully
    if (insertError.code === '23505') {
      const { data: refetched, error: refetchError } = await client
        .from('saved_destinations')
        .select('id, slug')
        .eq('slug', slug)
        .single();
      if (refetchError) throw refetchError;
      return refetched;
    }
    throw insertError;
  }

  return inserted;
}

export async function fetchWishlist(userId) {
  const client = ensureSupabaseClient();
  if (!userId) return [];

  const { data, error } = await client
    .from('wishlist_items')
    .select(
      `
      id,
      notes,
      created_at,
      updated_at,
      destination:saved_destinations (
        ${DESTINATION_SELECT_FIELDS}
      )
    `
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []).filter((row) => row.destination);
}

export async function checkDestinationSaved(userId, slug) {
  if (!isSupabaseConfigured || !supabase || !userId || !slug) {
    return { saved: false, itemId: null, destinationId: null };
  }

  const { data: dest } = await supabase
    .from('saved_destinations')
    .select('id')
    .eq('slug', slug)
    .maybeSingle();

  if (!dest) {
    return { saved: false, itemId: null, destinationId: null };
  }

  const { data: item } = await supabase
    .from('wishlist_items')
    .select('id')
    .eq('user_id', userId)
    .eq('destination_id', dest.id)
    .maybeSingle();

  return {
    saved: Boolean(item),
    itemId: item?.id || null,
    destinationId: dest.id,
  };
}

export async function saveDestinationToWishlist(userId, destination) {
  const client = ensureSupabaseClient();
  if (!userId) throw new Error('Please sign in to save destinations.');

  const destRow = await ensureDestinationRecord(destination);

  const { data: wishlistRow, error: wishlistError } = await client
    .from('wishlist_items')
    .insert({
      user_id: userId,
      destination_id: destRow.id,
      notes: (destination.notes || '').slice(0, 500),
    })
    .select('id, notes, created_at, updated_at')
    .single();

  if (wishlistError) {
    if (wishlistError.code === '23505') {
      const { data: existing } = await client
        .from('wishlist_items')
        .select('id, notes, created_at, updated_at')
        .eq('user_id', userId)
        .eq('destination_id', destRow.id)
        .maybeSingle();
      return { item: existing, destinationId: destRow.id, alreadySaved: true };
    }
    throw wishlistError;
  }

  return { item: wishlistRow, destinationId: destRow.id, alreadySaved: false };
}

export async function updateWishlistNotes(userId, wishlistItemId, notes) {
  const client = ensureSupabaseClient();
  if (!userId) throw new Error('Please sign in first.');

  const { data, error } = await client
    .from('wishlist_items')
    .update({ notes: (notes || '').trim().slice(0, 500) })
    .eq('id', wishlistItemId)
    .eq('user_id', userId)
    .select('id, notes, updated_at')
    .single();

  if (error) throw error;
  return data;
}

export async function removeWishlistItem(userId, wishlistItemId) {
  const client = ensureSupabaseClient();
  if (!userId) throw new Error('Please sign in first.');

  const { error } = await client
    .from('wishlist_items')
    .delete()
    .eq('id', wishlistItemId)
    .eq('user_id', userId);

  if (error) throw error;
}
