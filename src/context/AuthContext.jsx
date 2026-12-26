import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  SUPABASE_CONFIG_MESSAGE,
  isSupabaseConfigured,
  supabase,
} from '../lib/supabase';

const AuthContext = createContext(null);

const ALLOWED_AVATAR_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB

function extractStoragePathFromUrl(url) {
  if (!url) return null;
  const marker = '/storage/v1/object/public/avatars/';
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(url.slice(idx + marker.length).split('?')[0]);
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [authEvent, setAuthEvent] = useState(null);

  const loadProfile = useCallback(async (userId) => {
    if (!supabase || !userId) {
      setProfile(null);
      return null;
    }
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, bio, avatar_url, created_at, updated_at')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      return null;
    }

    // If profile row doesn't exist yet (e.g., user existed before migration), create it safely
    if (!data) {
      const { data: userData } = await supabase.auth.getUser();
      const metaName = userData?.user?.user_metadata?.full_name || '';
      const { data: created } = await supabase
        .from('profiles')
        .upsert({ id: userId, full_name: metaName }, { onConflict: 'id' })
        .select('id, full_name, bio, avatar_url, created_at, updated_at')
        .maybeSingle();
      setProfile(created || null);
      return created || null;
    }

    setProfile(data);
    return data;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return undefined;
    }

    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const currentSession = data?.session || null;
      setSession(currentSession);
      setUser(currentSession?.user || null);
      if (currentSession?.user) {
        loadProfile(currentSession.user.id).finally(() => {
          if (active) setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      setAuthEvent(event);
      setSession(nextSession);
      setUser(nextSession?.user || null);
      if (nextSession?.user) {
        const uid = nextSession.user.id;
        // Defer profile query outside the synchronous auth callback to prevent v2 deadlocks
        setTimeout(() => {
          if (active) loadProfile(uid);
        }, 0);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, [loadProfile]);

  const requireClient = () => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error(SUPABASE_CONFIG_MESSAGE);
    }
    return supabase;
  };

  const signUp = useCallback(async ({ fullName, email, password }) => {
    const client = requireClient();
    const { data, error } = await client.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
        },
        emailRedirectTo: `${window.location.origin}/profile`,
      },
    });
    if (error) throw error;
    return data;
  }, []);

  const signIn = useCallback(async ({ email, password }) => {
    const client = requireClient();
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw error;
    return data;
  }, []);

  const signOut = useCallback(async () => {
    const client = requireClient();
    const { error } = await client.auth.signOut();
    if (error) throw error;
    setProfile(null);
    setSession(null);
    setUser(null);
  }, []);

  const requestPasswordReset = useCallback(async (email) => {
    const client = requireClient();
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  }, []);

  const updatePassword = useCallback(async (newPassword) => {
    const client = requireClient();
    const { error } = await client.auth.updateUser({ password: newPassword });
    if (error) throw error;
  }, []);

  const updateProfile = useCallback(
    async ({ fullName, bio }) => {
      const client = requireClient();
      if (!user) throw new Error('You must be signed in to update your profile.');

      const payload = {
        id: user.id,
        full_name: fullName.trim().slice(0, 120),
        bio: bio.trim().slice(0, 600),
      };

      const { data, error } = await client
        .from('profiles')
        .upsert(payload, { onConflict: 'id' })
        .select('id, full_name, bio, avatar_url, created_at, updated_at')
        .single();

      if (error) throw error;
      setProfile(data);
      return data;
    },
    [user]
  );

  const uploadAvatar = useCallback(
    async (file) => {
      const client = requireClient();
      if (!user) throw new Error('You must be signed in to upload a profile photograph.');
      if (!file) throw new Error('Please choose an image file.');
      if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
        throw new Error('Please upload a JPG, PNG, or WebP photograph.');
      }
      if (file.size > MAX_AVATAR_BYTES) {
        throw new Error('Profile photographs must be 5 MB or smaller.');
      }

      const extMap = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
      };
      const ext = extMap[file.type] || 'jpg';
      const filePath = `${user.id}/avatar-${Date.now()}.${ext}`;

      const { error: uploadError } = await client.storage
        .from('avatars')
        .upload(filePath, file, {
          cacheControl: '3600',
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = client.storage
        .from('avatars')
        .getPublicUrl(filePath);
      const publicUrl = publicUrlData?.publicUrl;
      if (!publicUrl) {
        throw new Error('Unable to generate public avatar URL.');
      }

      const previousPath = extractStoragePathFromUrl(profile?.avatar_url);

      const { data: updated, error: updateError } = await client
        .from('profiles')
        .upsert({ id: user.id, avatar_url: publicUrl }, { onConflict: 'id' })
        .select('id, full_name, bio, avatar_url, created_at, updated_at')
        .single();

      if (updateError) {
        // Remove the newly uploaded file so failed profile updates do not leave orphans
        client.storage.from('avatars').remove([filePath]).catch(() => {});
        throw updateError;
      }
      setProfile(updated);

      // Best-effort cleanup of previous avatar file owned by this user
      if (previousPath && previousPath.startsWith(`${user.id}/`)) {
        client.storage.from('avatars').remove([previousPath]).catch(() => {});
      }

      return updated;
    },
    [user, profile?.avatar_url]
  );

  const refreshProfile = useCallback(() => loadProfile(user?.id), [loadProfile, user?.id]);

  const value = useMemo(
    () => ({
      session,
      user,
      profile,
      loading,
      authEvent,
      isConfigured: isSupabaseConfigured,
      signUp,
      signIn,
      signOut,
      requestPasswordReset,
      updatePassword,
      updateProfile,
      uploadAvatar,
      refreshProfile,
    }),
    [
      session,
      user,
      profile,
      loading,
      authEvent,
      signUp,
      signIn,
      signOut,
      requestPasswordReset,
      updatePassword,
      updateProfile,
      uploadAvatar,
      refreshProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }
  return ctx;
}
