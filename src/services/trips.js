import { ensureSupabaseClient } from './wishlist';

export async function fetchTrips(userId) {
  const client = ensureSupabaseClient();
  if (!userId) return [];

  const { data: trips, error } = await client
    .from('trips')
    .select(
      'id, title, destination_name, destination_country, start_date, end_date, travellers, budget_amount, budget_currency, status, notes, created_at, updated_at'
    )
    .eq('user_id', userId)
    .order('start_date', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  if (!trips || trips.length === 0) return [];

  const tripIds = trips.map((t) => t.id);
  const { data: items, error: itemsErr } = await client
    .from('trip_items')
    .select(
      'id, trip_id, day_number, item_type, title, location, scheduled_time, cost_amount, cost_currency, booking_url, notes, created_at'
    )
    .eq('user_id', userId)
    .in('trip_id', tripIds)
    .order('day_number', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: true });

  if (itemsErr) throw itemsErr;

  const byTrip = new Map();
  for (const item of items || []) {
    const list = byTrip.get(item.trip_id) || [];
    list.push(item);
    byTrip.set(item.trip_id, list);
  }

  return trips.map((t) => ({
    ...t,
    items: byTrip.get(t.id) || [],
  }));
}

export async function createTrip(userId, payload) {
  const client = ensureSupabaseClient();
  if (!userId) throw new Error('Please sign in to create a trip.');

  const title = (payload.title || '').trim();
  if (!title) throw new Error('Trip title is required.');
  if (payload.startDate && payload.endDate && payload.endDate < payload.startDate) {
    throw new Error('End date must be on or after the start date.');
  }

  const budget =
    payload.budgetAmount !== '' && payload.budgetAmount !== null && payload.budgetAmount !== undefined
      ? Number(payload.budgetAmount)
      : null;
  if (budget !== null && (!Number.isFinite(budget) || budget < 0)) {
    throw new Error('Budget must be a non-negative number.');
  }

  const travellers = Number(payload.travellers || 1);
  if (!Number.isInteger(travellers) || travellers < 1 || travellers > 30) {
    throw new Error('Travellers must be between 1 and 30.');
  }

  const { data, error } = await client
    .from('trips')
    .insert({
      user_id: userId,
      title: title.slice(0, 120),
      destination_name: (payload.destinationName || '').trim().slice(0, 200),
      destination_country: (payload.destinationCountry || '').trim().slice(0, 160),
      start_date: payload.startDate || null,
      end_date: payload.endDate || null,
      travellers,
      budget_amount: budget,
      budget_currency: (payload.budgetCurrency || 'USD').toUpperCase().slice(0, 3),
      status: payload.status || 'planning',
      notes: (payload.notes || '').trim().slice(0, 2000),
    })
    .select(
      'id, title, destination_name, destination_country, start_date, end_date, travellers, budget_amount, budget_currency, status, notes, created_at, updated_at'
    )
    .single();

  if (error) throw error;
  return { ...data, items: [] };
}

export async function updateTripStatus(userId, tripId, status) {
  const client = ensureSupabaseClient();
  const { data, error } = await client
    .from('trips')
    .update({ status })
    .eq('id', tripId)
    .eq('user_id', userId)
    .select('id, status, updated_at')
    .single();
  if (error) throw error;
  return data;
}

export async function deleteTrip(userId, tripId) {
  const client = ensureSupabaseClient();
  const { error } = await client
    .from('trips')
    .delete()
    .eq('id', tripId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function addTripItem(userId, tripId, item) {
  const client = ensureSupabaseClient();
  const title = (item.title || '').trim();
  if (!title) throw new Error('Itinerary item title is required.');

  const dayNumber =
    item.dayNumber !== '' && item.dayNumber !== null && item.dayNumber !== undefined
      ? Number(item.dayNumber)
      : null;
  if (dayNumber !== null && (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > 365)) {
    throw new Error('Day number must be between 1 and 365.');
  }

  const bookingUrl = (item.bookingUrl || '').trim();
  if (bookingUrl && !/^https?:\/\//i.test(bookingUrl)) {
    throw new Error('Booking URL must begin with http:// or https://');
  }

  const { data, error } = await client
    .from('trip_items')
    .insert({
      user_id: userId,
      trip_id: tripId,
      day_number: dayNumber,
      item_type: item.itemType || 'activity',
      title: title.slice(0, 200),
      location: (item.location || '').trim().slice(0, 200),
      scheduled_time: (item.scheduledTime || '').trim().slice(0, 60),
      cost_amount:
        item.costAmount !== '' && item.costAmount !== null && item.costAmount !== undefined
          ? Number(item.costAmount)
          : null,
      cost_currency: (item.costCurrency || 'USD').toUpperCase().slice(0, 3),
      booking_url: bookingUrl || null,
      notes: (item.notes || '').trim().slice(0, 1000),
    })
    .select(
      'id, trip_id, day_number, item_type, title, location, scheduled_time, cost_amount, cost_currency, booking_url, notes, created_at'
    )
    .single();

  if (error) throw error;
  return data;
}

export async function deleteTripItem(userId, itemId) {
  const client = ensureSupabaseClient();
  const { error } = await client
    .from('trip_items')
    .delete()
    .eq('id', itemId)
    .eq('user_id', userId);
  if (error) throw error;
}
