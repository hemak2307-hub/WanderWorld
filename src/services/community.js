import { SUPABASE_CONFIG_MESSAGE, isSupabaseConfigured, supabase } from '../lib/supabase';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_PHOTO_BYTES = 8 * 1024 * 1024; // 8 MB
const MAX_PHOTOS_PER_POST = 6;

const EXT_MAP = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(SUPABASE_CONFIG_MESSAGE);
  }
  return supabase;
}

export function validateCommunityPhoto(file) {
  if (!file) return 'No file selected.';
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return `"${file.name}" must be a JPG, PNG, or WebP image.`;
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return `"${file.name}" exceeds the 8 MB limit.`;
  }
  return null;
}

async function fetchPublicProfilesMap(client, userIds) {
  const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));
  if (uniqueIds.length === 0) return new Map();

  const { data, error } = await client
    .from('public_profiles')
    .select('id, display_name, avatar_url')
    .in('id', uniqueIds);

  if (error || !data) return new Map();
  return new Map(data.map((p) => [p.id, p]));
}

export async function fetchCommunityPosts({ userId = null } = {}) {
  const client = requireClient();

  const { data: posts, error } = await client
    .from('community_posts')
    .select('id, user_id, title, destination_name, destination_country, body, photos, tags, created_at, updated_at')
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) throw error;
  if (!posts || posts.length === 0) return [];

  const postIds = posts.map((p) => p.id);

  const [likesRes, commentsRes] = await Promise.all([
    client.from('post_likes').select('post_id, user_id').in('post_id', postIds),
    client
      .from('post_comments')
      .select('id, post_id, user_id, body, created_at, updated_at')
      .in('post_id', postIds)
      .order('created_at', { ascending: true }),
  ]);

  const likes = likesRes.data || [];
  const comments = commentsRes.data || [];

  const allAuthorIds = [
    ...posts.map((p) => p.user_id),
    ...comments.map((c) => c.user_id),
  ];
  const profileMap = await fetchPublicProfilesMap(client, allAuthorIds);

  const likeCountMap = new Map();
  const likedByMeSet = new Set();
  for (const like of likes) {
    likeCountMap.set(like.post_id, (likeCountMap.get(like.post_id) || 0) + 1);
    if (userId && like.user_id === userId) likedByMeSet.add(like.post_id);
  }

  const commentsByPost = new Map();
  for (const c of comments) {
    const list = commentsByPost.get(c.post_id) || [];
    list.push({
      ...c,
      author: profileMap.get(c.user_id) || { id: c.user_id, display_name: 'Traveller', avatar_url: null },
    });
    commentsByPost.set(c.post_id, list);
  }

  return posts.map((p) => ({
    ...p,
    photos: Array.isArray(p.photos) ? p.photos : [],
    tags: Array.isArray(p.tags) ? p.tags : [],
    author: profileMap.get(p.user_id) || { id: p.user_id, display_name: 'Traveller', avatar_url: null },
    likeCount: likeCountMap.get(p.id) || 0,
    likedByMe: likedByMeSet.has(p.id),
    comments: commentsByPost.get(p.id) || [],
  }));
}

export async function uploadCommunityPhotos(userId, files) {
  const client = requireClient();
  if (!userId) throw new Error('Please sign in to upload photos.');
  const list = Array.from(files || []);
  if (list.length === 0) return [];
  if (list.length > MAX_PHOTOS_PER_POST) {
    throw new Error(`You can upload up to ${MAX_PHOTOS_PER_POST} photos per post.`);
  }

  for (const file of list) {
    const validationErr = validateCommunityPhoto(file);
    if (validationErr) throw new Error(validationErr);
  }

  const uploaded = [];
  try {
    for (let i = 0; i < list.length; i += 1) {
      const file = list[i];
      const ext = EXT_MAP[file.type] || 'jpg';
      const rand = Math.random().toString(36).slice(2, 8);
      const path = `${userId}/post-${Date.now()}-${i}-${rand}.${ext}`;

      const { error: uploadErr } = await client.storage
        .from('community-photos')
        .upload(path, file, {
          cacheControl: '3600',
          contentType: file.type,
          upsert: false,
        });

      if (uploadErr) throw uploadErr;

      const { data: urlData } = client.storage.from('community-photos').getPublicUrl(path);
      uploaded.push({
        path,
        url: urlData.publicUrl,
        caption: '',
      });
    }
    return uploaded;
  } catch (err) {
    // Cleanup any photos uploaded earlier in this failed batch
    if (uploaded.length > 0) {
      client.storage
        .from('community-photos')
        .remove(uploaded.map((u) => u.path))
        .catch(() => {});
    }
    throw err;
  }
}

export async function createCommunityPost(userId, { title, destinationName, destinationCountry, body, tags, files }) {
  const client = requireClient();
  if (!userId) throw new Error('Please sign in to publish a story.');

  const cleanTitle = (title || '').trim();
  const cleanBody = (body || '').trim();
  if (cleanTitle.length < 2) throw new Error('Post title must be at least 2 characters.');
  if (cleanBody.length < 10) throw new Error('Story text must be at least 10 characters.');

  const parsedTags = (tags || '')
    .split(',')
    .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
    .filter(Boolean)
    .slice(0, 8);

  const uploadedPhotos = await uploadCommunityPhotos(userId, files);

  const { data, error } = await client
    .from('community_posts')
    .insert({
      user_id: userId,
      title: cleanTitle.slice(0, 160),
      destination_name: (destinationName || '').trim().slice(0, 160),
      destination_country: (destinationCountry || '').trim().slice(0, 120),
      body: cleanBody.slice(0, 5000),
      tags: parsedTags,
      photos: uploadedPhotos,
    })
    .select('id, user_id, title, destination_name, destination_country, body, photos, tags, created_at, updated_at')
    .single();

  if (error) {
    if (uploadedPhotos.length > 0) {
      client.storage
        .from('community-photos')
        .remove(uploadedPhotos.map((u) => u.path))
        .catch(() => {});
    }
    throw error;
  }

  return data;
}

export async function updateCommunityPost(userId, postId, { title, destinationName, destinationCountry, body, tags }) {
  const client = requireClient();
  if (!userId) throw new Error('Please sign in first.');

  const cleanTitle = (title || '').trim();
  const cleanBody = (body || '').trim();
  if (cleanTitle.length < 2) throw new Error('Post title must be at least 2 characters.');
  if (cleanBody.length < 10) throw new Error('Story text must be at least 10 characters.');

  const parsedTags = Array.isArray(tags)
    ? tags
    : (tags || '')
        .split(',')
        .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
        .filter(Boolean)
        .slice(0, 8);

  const { data, error } = await client
    .from('community_posts')
    .update({
      title: cleanTitle.slice(0, 160),
      destination_name: (destinationName || '').trim().slice(0, 160),
      destination_country: (destinationCountry || '').trim().slice(0, 120),
      body: cleanBody.slice(0, 5000),
      tags: parsedTags,
    })
    .eq('id', postId)
    .eq('user_id', userId)
    .select('id, title, destination_name, destination_country, body, tags, updated_at')
    .single();

  if (error) throw error;
  return data;
}

export async function deleteCommunityPost(userId, post) {
  const client = requireClient();
  if (!userId) throw new Error('Please sign in first.');

  const { error } = await client
    .from('community_posts')
    .delete()
    .eq('id', post.id)
    .eq('user_id', userId);

  if (error) throw error;

  // Best-effort cleanup of owned photos in storage
  const paths = (post.photos || [])
    .map((p) => p?.path)
    .filter((p) => typeof p === 'string' && p.startsWith(`${userId}/`));
  if (paths.length > 0) {
    client.storage.from('community-photos').remove(paths).catch(() => {});
  }
}

export async function togglePostLike(userId, postId, currentlyLiked) {
  const client = requireClient();
  if (!userId) throw new Error('Please sign in to like stories.');

  if (currentlyLiked) {
    const { error } = await client
      .from('post_likes')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', userId);
    if (error) throw error;
    return false;
  }

  const { error } = await client
    .from('post_likes')
    .insert({ post_id: postId, user_id: userId });

  if (error && error.code !== '23505') throw error;
  return true;
}

export async function addPostComment(userId, postId, body) {
  const client = requireClient();
  if (!userId) throw new Error('Please sign in to comment.');
  const clean = (body || '').trim();
  if (!clean) throw new Error('Comment cannot be empty.');

  const { data, error } = await client
    .from('post_comments')
    .insert({
      post_id: postId,
      user_id: userId,
      body: clean.slice(0, 1200),
    })
    .select('id, post_id, user_id, body, created_at, updated_at')
    .single();

  if (error) throw error;
  return data;
}

export async function deletePostComment(userId, commentId) {
  const client = requireClient();
  if (!userId) throw new Error('Please sign in first.');
  const { error } = await client
    .from('post_comments')
    .delete()
    .eq('id', commentId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function reportCommunityPost(userId, postId, { reason, details = '' }) {
  const client = requireClient();
  if (!userId) throw new Error('Please sign in to report content.');

  const { error } = await client.from('post_reports').insert({
    post_id: postId,
    reporter_id: userId,
    reason,
    details: (details || '').trim().slice(0, 800),
  });

  if (error) {
    if (error.code === '23505') {
      throw new Error('You have already submitted a report for this post.');
    }
    throw error;
  }
}
