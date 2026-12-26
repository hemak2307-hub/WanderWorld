import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import EditorialHeader from '../components/common/EditorialHeader';
import { EDITORIAL_MEDIA } from '../data/destinations';
import { useAuth } from '../context/AuthContext';
import {
  appendConversationMessage,
  createConversation,
  deleteConversation,
  fetchConversationMessages,
  fetchConversations,
  sendAssistantMessage,
} from '../services/assistant';

const SAMPLE_PROMPTS = [
  'Design a calm 7-day autumn itinerary across Kyoto and Naoshima.',
  'Suggest Mediterranean coastal towns suited for late September with a moderate budget.',
  'Plan a 5-day route through Iceland’s South Coast and packing checklist.',
];

// Safe inline bold renderer (no dangerouslySetInnerHTML)
function renderInline(text) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={idx} className="font-semibold text-[#F3EBDD]">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

function FormattedResponse({ content }) {
  const lines = content.split(/\r?\n/);
  return (
    <div className="space-y-2 text-sm leading-[1.75] text-[#D8CFBF]">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        if (/^#{1,4}\s+/.test(trimmed)) {
          return (
            <h4
              key={idx}
              className="pt-2 font-serif text-lg text-[#E9D9B8]"
            >
              {trimmed.replace(/^#{1,4}\s+/, '')}
            </h4>
          );
        }
        if (/^[-*•]\s+/.test(trimmed)) {
          return (
            <p key={idx} className="flex gap-2.5 pl-1">
              <span aria-hidden="true" className="text-[#C8A45D]">
                •
              </span>
              <span>{renderInline(trimmed.replace(/^[-*•]\s+/, ''))}</span>
            </p>
          );
        }
        return <p key={idx}>{renderInline(trimmed)}</p>;
      })}
    </div>
  );
}

export default function AssistantPage() {
  const { user, isConfigured } = useAuth();
  const scrollEndRef = useRef(null);

  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [historyError, setHistoryError] = useState('');
  const [messages, setMessages] = useState([]);
  const [prompt, setPrompt] = useState('');
  const [interests, setInterests] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);

  // Load saved conversation list for signed-in users
  useEffect(() => {
    if (!user || !isConfigured) {
      setConversations([]);
      setActiveConvId(null);
      return undefined;
    }
    let active = true;
    fetchConversations(user.id)
      .then((rows) => {
        if (active) {
          setConversations(rows);
          setHistoryError('');
        }
      })
      .catch(() => {
        // Non-blocking: tables may not be migrated yet
        if (active) {
          setHistoryError('Conversation history will save once database migration 0003 is run.');
        }
      });
    return () => {
      active = false;
    };
  }, [user, isConfigured]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  const handleSelectConversation = async (convId) => {
    if (!user) return;
    setActiveConvId(convId);
    setError(null);
    try {
      const rows = await fetchConversationMessages(user.id, convId);
      setMessages(rows);
    } catch (err) {
      setError({ message: err.message || 'Could not load conversation messages.' });
    }
  };

  const handleNewConversation = () => {
    setActiveConvId(null);
    setMessages([]);
    setError(null);
    setPrompt('');
  };

  const handleDeleteConversation = async (convId) => {
    if (!user) return;
    try {
      await deleteConversation(user.id, convId);
      setConversations((prev) => prev.filter((c) => c.id !== convId));
      if (activeConvId === convId) {
        setActiveConvId(null);
        setMessages([]);
      }
    } catch (err) {
      setError({ message: err.message || 'Could not delete conversation.' });
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const cleaned = prompt.trim();
    if (!cleaned || sending) {
      if (!cleaned) {
        setError({ message: 'Enter a travel question or choose a starter prompt.' });
      }
      return;
    }

    setError(null);
    const userMsg = {
      id: `local-u-${Date.now()}`,
      role: 'user',
      content: cleaned,
      created_at: new Date().toISOString(),
    };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setPrompt('');
    setSending(true);

    let convId = activeConvId;

    // Best-effort persistence for signed-in users
    if (user && isConfigured && !historyError) {
      try {
        if (!convId) {
          const created = await createConversation(user.id, cleaned.slice(0, 70));
          if (created) {
            convId = created.id;
            setActiveConvId(created.id);
            setConversations((prev) => [created, ...prev]);
          }
        }
        if (convId) {
          await appendConversationMessage(user.id, convId, {
            role: 'user',
            content: cleaned,
          });
        }
      } catch {
        // Do not block AI reply if persistence table isn't ready yet
      }
    }

    try {
      const data = await sendAssistantMessage({
        messages: nextMessages,
        interests,
      });

      const assistantMsg = {
        id: `local-a-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        model: data.model || 'gemini',
        created_at: data.generatedAt || new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);

      if (user && isConfigured && convId && !historyError) {
        appendConversationMessage(user.id, convId, {
          role: 'assistant',
          content: data.reply,
          model: data.model || null,
        }).catch(() => {});
      }
    } catch (err) {
      setError({
        message: err.message || 'Unable to generate a response right now.',
        code: err.code || 'ERROR',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <EditorialHeader
        eyebrow="Private Concierge"
        title={
          <>
            AI Travel <span className="italic text-[#E9D9B8]">Assistant</span>
          </>
        }
        description="A calm, conversational planning partner for itineraries, budgets, routes, and preparation — backed securely by Gemini via a Supabase Edge Function."
        image={EDITORIAL_MEDIA.assistantHeader.image}
        alt={EDITORIAL_MEDIA.assistantHeader.alt}
      />

      <section className="bg-[#0E0E0F] py-14 lg:py-20">
        <div className="mx-auto max-w-6xl px-6 lg:px-12">
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Conversation Sidebar */}
            <aside className="lg:col-span-3">
              <div className="border border-[#F3EBDD]/14 bg-[#141416] p-5">
                <button
                  type="button"
                  onClick={handleNewConversation}
                  className="flex w-full items-center justify-center gap-2 border border-[#C8A45D]/60 px-4 py-2.5 text-[0.7rem] uppercase tracking-[0.2em] text-[#C8A45D] transition-colors hover:bg-[#C8A45D] hover:text-[#0E0E0F] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>New Chat</span>
                </button>

                <div className="mt-6">
                  <p className="text-[0.62rem] uppercase tracking-[0.24em] text-[#9A9082]">
                    Saved History
                  </p>
                  {!user ? (
                    <p className="mt-3 text-xs leading-relaxed text-[#9A9082]">
                      <Link to="/login?next=/assistant" className="text-[#C8A45D] underline">
                        Sign in
                      </Link>{' '}
                      to save your trip conversations across sessions.
                    </p>
                  ) : historyError ? (
                    <p className="mt-3 text-xs leading-relaxed text-[#9A9082]">
                      {historyError}
                    </p>
                  ) : conversations.length === 0 ? (
                    <p className="mt-3 text-xs text-[#9A9082]">
                      No saved conversations yet.
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-1.5">
                      {conversations.map((conv) => (
                        <li
                          key={conv.id}
                          className={`group flex items-center justify-between gap-2 border px-3 py-2 text-xs transition-colors ${
                            activeConvId === conv.id
                              ? 'border-[#C8A45D]/55 bg-[#1B1915] text-[#F3EBDD]'
                              : 'border-transparent text-[#C2B8A8] hover:bg-[#1A1A1D] hover:text-[#F3EBDD]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectConversation(conv.id)}
                            className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                          >
                            <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[#C8A45D]" aria-hidden="true" />
                            <span className="truncate">{conv.title}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteConversation(conv.id)}
                            aria-label={`Delete conversation ${conv.title}`}
                            className="opacity-60 hover:text-[#E29876] hover:opacity-100 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Interests / Travel Style */}
                <div className="mt-6 border-t border-[#F3EBDD]/10 pt-5">
                  <label
                    htmlFor="assistant-interests"
                    className="block text-[0.62rem] uppercase tracking-[0.22em] text-[#C8A45D]"
                  >
                    Your Travel Interests
                  </label>
                  <input
                    id="assistant-interests"
                    type="text"
                    maxLength={300}
                    value={interests}
                    onChange={(e) => setInterests(e.target.value)}
                    placeholder="Architecture, slow food, hiking..."
                    className="mt-2 w-full border border-[#F3EBDD]/16 bg-[#0E0E0F] px-3 py-2 text-xs text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
                  />
                </div>
              </div>
            </aside>

            {/* Chat Workspace */}
            <div className="lg:col-span-9">
              <div className="flex min-h-[600px] flex-col border border-[#F3EBDD]/14 bg-[#141416]">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3EBDD]/12 px-6 py-4">
                  <div className="flex items-center gap-3">
                    <Sparkles className="h-4 w-4 text-[#C8A45D]" aria-hidden="true" />
                    <span className="text-[0.7rem] uppercase tracking-[0.24em] text-[#F3EBDD]">
                      WANDERWORLD Concierge
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-2 border border-[#C8A45D]/35 px-3 py-1 text-[0.62rem] uppercase tracking-[0.18em] text-[#C8A45D]">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    <span>AI-Generated Suggestions · Verify Live Info</span>
                  </span>
                </div>

                {/* Messages Area */}
                <div className="flex-1 space-y-6 overflow-y-auto px-6 py-8 sm:px-8">
                  {messages.length === 0 ? (
                    <div>
                      <p className="font-serif text-2xl text-[#F3EBDD]">
                        How would you like to shape your next departure?
                      </p>
                      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#C2B8A8]">
                        Ask about destinations, things to do, day-by-day itineraries, budget planning, trip duration, routes, or packing preparation. All replies are clearly labeled as AI-generated suggestions and never claim live flight fares or schedules.
                      </p>

                      <div className="mt-8 grid gap-3 sm:grid-cols-3">
                        {SAMPLE_PROMPTS.map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => {
                              setPrompt(item);
                              setError(null);
                            }}
                            className="border border-[#F3EBDD]/14 bg-[#0E0E0F] p-4 text-left text-xs leading-relaxed text-[#C2B8A8] transition-colors hover:border-[#C8A45D]/70 hover:text-[#F3EBDD] cursor-pointer"
                          >
                            {item}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    messages.map((msg) => (
                      <article
                        key={msg.id}
                        className={`border p-5 ${
                          msg.role === 'user'
                            ? 'ml-auto max-w-2xl border-[#C8A45D]/35 bg-[#1B1914]'
                            : 'mr-auto max-w-3xl border-[#F3EBDD]/12 bg-[#0E0E0F]'
                        }`}
                      >
                        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[0.62rem] uppercase tracking-[0.22em]">
                          <span
                            className={
                              msg.role === 'user' ? 'text-[#C8A45D]' : 'text-[#A8684A]'
                            }
                          >
                            {msg.role === 'user' ? 'You' : 'AI-Generated Suggestion'}
                          </span>
                          {msg.role === 'assistant' && (
                            <span className="text-[#9A9082]">
                              Verify prices, visas &amp; hours independently
                            </span>
                          )}
                        </div>
                        {msg.role === 'user' ? (
                          <p className="text-sm leading-relaxed text-[#F3EBDD] whitespace-pre-wrap">
                            {msg.content}
                          </p>
                        ) : (
                          <FormattedResponse content={msg.content} />
                        )}
                      </article>
                    ))
                  )}

                  {sending && (
                    <div className="mr-auto flex max-w-sm items-center gap-3 border border-[#F3EBDD]/12 bg-[#0E0E0F] px-5 py-4 text-xs uppercase tracking-[0.2em] text-[#C8A45D]">
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Composing itinerary...</span>
                    </div>
                  )}

                  {error && (
                    <div
                      role="alert"
                      className="flex items-start gap-3 border border-[#A8684A]/60 bg-[#1B1412] p-4 text-xs leading-relaxed text-[#E8B298]"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#A8684A]" aria-hidden="true" />
                      <span>{error.message}</span>
                    </div>
                  )}

                  <div ref={scrollEndRef} />
                </div>

                {/* Composer */}
                <form
                  onSubmit={handleSubmit}
                  className="border-t border-[#F3EBDD]/12 bg-[#0E0E0F] p-4 sm:p-6"
                >
                  <label htmlFor="assistant-prompt" className="sr-only">
                    Travel planning prompt
                  </label>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                    <textarea
                      id="assistant-prompt"
                      rows={2}
                      maxLength={4000}
                      value={prompt}
                      onChange={(e) => {
                        setPrompt(e.target.value);
                        if (error) setError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSubmit(e);
                        }
                      }}
                      placeholder="Ask about destinations, itineraries, budgets, or travel preparation..."
                      className="w-full resize-none border border-[#F3EBDD]/18 bg-[#141416] px-4 py-3 text-sm text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={sending}
                      className="inline-flex shrink-0 items-center justify-center gap-2 bg-[#C8A45D] px-6 py-3.5 text-[0.72rem] font-medium uppercase tracking-[0.22em] text-[#0E0E0F] transition-colors hover:bg-[#D9BC82] cursor-pointer disabled:opacity-60"
                    >
                      {sending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{sending ? 'Sending...' : 'Send'}</span>
                    </button>
                  </div>
                  <p className="mt-3 text-[0.66rem] text-[#9A9082]">
                    AI responses are suggestions only — not live flight prices, availability, or official advisories. GEMINI_API_KEY stays strictly server-side in Supabase Edge Function secrets.
                  </p>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
