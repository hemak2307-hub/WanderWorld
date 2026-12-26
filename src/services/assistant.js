import { SUPABASE_CONFIG_MESSAGE, isSupabaseConfigured, supabase } from '../lib/supabase';

export async function sendAssistantMessage({ messages, interests = '' }) {
  if (!isSupabaseConfigured || !supabase) {
    const err = new Error(SUPABASE_CONFIG_MESSAGE);
    err.code = 'MISSING_SUPABASE';
    throw err;
  }

  const { data, error } = await supabase.functions.invoke('ai-assistant', {
    body: {
      messages: messages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
      interests: interests.trim(),
    },
  });

  if (error) {
    let detailed = error.message || 'Unable to reach the AI Travel Assistant.';
    let code = 'FUNCTION_ERROR';
    try {
      if (error.context && typeof error.context.json === 'function') {
        const parsed = await error.context.json();
        if (parsed?.error) detailed = parsed.error;
        if (parsed?.code) code = parsed.code;
      }
    } catch {
      // Keep default error
    }
    if (error.status === 404 || /not found/i.test(detailed)) {
      code = 'FUNCTION_NOT_DEPLOYED';
      detailed =
        'The ai-assistant Supabase Edge Function is not deployed yet. Deploy supabase/functions/ai-assistant and set GEMINI_API_KEY in Edge Function secrets.';
    }
    const err = new Error(detailed);
    err.code = code;
    throw err;
  }

  if (data?.error) {
    const err = new Error(data.error);
    err.code = data.code || 'PROVIDER_ERROR';
    throw err;
  }

  return data;
}

export async function fetchConversations(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return [];
  const { data, error } = await supabase
    .from('ai_conversations')
    .select('id, title, created_at, updated_at')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .limit(30);
  if (error) throw error;
  return data || [];
}

export async function fetchConversationMessages(userId, conversationId) {
  if (!isSupabaseConfigured || !supabase || !userId || !conversationId) return [];
  const { data, error } = await supabase
    .from('ai_messages')
    .select('id, role, content, model, created_at')
    .eq('user_id', userId)
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function createConversation(userId, title) {
  if (!isSupabaseConfigured || !supabase || !userId) return null;
  const cleanTitle = (title || 'Travel Planning').trim().slice(0, 120);
  const { data, error } = await supabase
    .from('ai_conversations')
    .insert({ user_id: userId, title: cleanTitle })
    .select('id, title, created_at, updated_at')
    .single();
  if (error) throw error;
  return data;
}

export async function appendConversationMessage(userId, conversationId, { role, content, model = null }) {
  if (!isSupabaseConfigured || !supabase || !userId || !conversationId) return null;
  const { data, error } = await supabase
    .from('ai_messages')
    .insert({
      user_id: userId,
      conversation_id: conversationId,
      role,
      content: content.slice(0, 12000),
      model,
    })
    .select('id, role, content, model, created_at')
    .single();
  if (error) throw error;

  await supabase
    .from('ai_conversations')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', conversationId)
    .eq('user_id', userId);

  return data;
}

export async function deleteConversation(userId, conversationId) {
  if (!isSupabaseConfigured || !supabase || !userId || !conversationId) return;
  const { error } = await supabase
    .from('ai_conversations')
    .delete()
    .eq('id', conversationId)
    .eq('user_id', userId);
  if (error) throw error;
}
