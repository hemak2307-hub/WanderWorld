import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  DESTINATION_SELECT_FIELDS,
  ensureDestinationRecord,
  ensureSupabaseClient,
  removeWishlistItem,
} from './wishlist';

function normalizeVisitedDate(value) {
  if (!value) return null;
  const trimmed = String(value).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    throw new Error('Visit date must use YYYY-MM-DD format.');
  }
  const today = new Date().toISOString().slice(0, 10);
  if (trimmed < '1900-01-01' || trimmed > today) {
    throw new Error('Visit date must be between 1900-01-01 and today.');
  }
  return trimmed;
}

function normalizeRating(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1 || num > 5) {
    throw new Error('Rating must be a whole number between 1 and 5.');
  }
  return num;
}

export async function fetchVisitedDestinations(userId) {
  const client = ensureSupabaseClient();
  if (!userId) return [];

  const { data, error } = await client
    .from('visited_destinations')
    .select(
      `
      id,
      visited_on,
      rating,
      notes,
      created_at,
      updated_at,
      destination:saved_destinations (
        ${DESTINATION_SELECT_FIELDS}
      )
    `
    )
    .eq('user_id', userId)
    .order('visited_on', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []).filter((row) => row.destination);
}

export async function checkDestinationVisited(userId, slug) {
  if (!isSupabaseConfigured || !supabase || !userId || !slug) {
    return { visited: false, itemId: null, destinationId: null };
  }

  const { data: dest } = await supabase
    .from('saved_destinations')
    .select('id')
    .eq('slug', slug)
    .maybeSingle();

  if (!dest) {
    return { visited: false, itemId: null, destinationId: null };
  }

  const { data: item } = await supabase
    .from('visited_destinations')
    .select('id, visited_on, rating, notes')
    .eq('user_id', userId)
    .eq('destination_id', dest.id)
    .maybeSingle();

  return {
    visited: Boolean(item),
    itemId: item?.id || null,
    destinationId: dest.id,
    item: item || null,
  };
}

export async function markDestinationVisited(userId, destination, details = {}) {
  const client = ensureSupabaseClient();
  if (!userId) throw new Error('Please sign in to log visited destinations.');

  const destRow = destination.id && destination.slug && destination._isSavedRecord
    ? { id: destination.id, slug: destination.slug }
    : await ensureDestinationRecord(destination);

  const visitedOn = normalizeVisitedDate(details.visitedOn);
  const rating = normalizeRating(details.rating);
  const notes = (details.notes || '').trim().slice(0, 1000);

  const { data: row, error } = await client
    .from('visited_destinations')
    .insert({
      user_id: userId,
      destination_id: destRow.id,
      visited_on: visitedOn,
      rating,
      notes,
    })
    .select(
      `
      id,
      visited_on,
      rating,
      notes,
      created_at,
      updated_at,
      destination:saved_destinations (
        ${DESTINATION_SELECT_FIELDS}
      )
    `
    )
    .single();

  if (error) {
    if (error.code === '23505') {
      const { data: existing } = await client
        .from('visited_destinations')
        .select(
          `
          id,
          visited_on,
          rating,
          notes,
          created_at,
          updated_at,
          destination:saved_destinations (
            ${DESTINATION_SELECT_FIELDS}
          )
        `
        )
        .eq('user_id', userId)
        .eq('destination_id', destRow.id)
        .maybeSingle();
      return { item: existing, destinationId: destRow.id, alreadyVisited: true };
    }
    throw error;
  }

  return { item: row, destinationId: destRow.id, alreadyVisited: false };
}

export async function updateVisitedDestination(userId, visitedItemId, updates = {}) {
  const client = ensureSupabaseClient();
  if (!userId) throw new Error('Please sign in first.');

  const payload = {};
  if ('visitedOn' in updates) {
    payload.visited_on = normalizeVisitedDate(updates.visitedOn);
  }
  if ('rating' in updates) {
    payload.rating = normalizeRating(updates.rating);
  }
  if ('notes' in updates) {
    payload.notes = (updates.notes || '').trim().slice(0, 1000);
  }

  const { data, error } = await client
    .from('visited_destinations')
    .update(payload)
    .eq('id', visitedItemId)
    .eq('user_id', userId)
    .select('id, visited_on, rating, notes, updated_at')
    .single();

  if (error) throw error;
  return data;
}

export async function removeVisitedDestination(userId, visitedItemId) {
  const client = ensureSupabaseClient();
  if (!userId) throw new Error('Please sign in first.');

  const { error } = await client
    .from('visited_destinations')
    .delete()
    .eq('id', visitedItemId)
    .eq('user_id', userId);

  if (error) throw error;
}

export async function moveWishlistToVisited(userId, wishlistRow, details = {}) {
  const res = await markDestinationVisited(
    userId,
    { ...wishlistRow.destination, _isSavedRecord: true },
    {
      visitedOn: details.visitedOn || new Date().toISOString().slice(0, 10),
      rating: details.rating ?? null,
      notes: details.notes ?? wishlistRow.notes ?? '',
    }
  );
  await removeWishlistItem(userId, wishlistRow.id);
  return res;
}
