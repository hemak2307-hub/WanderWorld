import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Camera,
  Check,
  Feather,
  Flag,
  Heart,
  Loader2,
  MapPin,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
  User,
  X,
} from 'lucide-react';
import EditorialHeader from '../components/common/EditorialHeader';
import Button from '../components/common/Button';
import { EDITORIAL_MEDIA } from '../data/destinations';
import { useAuth } from '../context/AuthContext';
import {
  addPostComment,
  createCommunityPost,
  deleteCommunityPost,
  deletePostComment,
  fetchCommunityPosts,
  reportCommunityPost,
  togglePostLike,
  updateCommunityPost,
  validateCommunityPhoto,
} from '../services/community';

const REPORT_REASONS = [
  { value: 'spam', label: 'Spam or advertising' },
  { value: 'harassment', label: 'Harassment or abusive behavior' },
  { value: 'misinformation', label: 'Misleading travel information' },
  { value: 'inappropriate', label: 'Inappropriate content' },
  { value: 'copyright', label: 'Copyright violation' },
  { value: 'other', label: 'Other' },
];

function formatPostDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function CommunityPage() {
  const { user, profile, isConfigured } = useAuth();
  const fileInputRef = useRef(null);

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Create Post form
  const [composerOpen, setComposerOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    destinationName: '',
    destinationCountry: '',
    body: '',
    tags: '',
  });
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [publishing, setPublishing] = useState(false);

  // Edit Post state
  const [editingPostId, setEditingPostId] = useState(null);
  const [editDraft, setEditDraft] = useState({
    title: '',
    destinationName: '',
    destinationCountry: '',
    body: '',
    tags: '',
  });

  // Comments
  const [openCommentsFor, setOpenCommentsFor] = useState({});
  const [commentDrafts, setCommentDrafts] = useState({});
  const [commentBusyId, setCommentBusyId] = useState(null);

  // Report modal
  const [reportingPost, setReportingPost] = useState(null);
  const [reportReason, setReportReason] = useState('spam');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);

  const refreshPosts = async () => {
    if (!isConfigured) {
      setLoading(false);
      setLoadError('Configure Supabase in .env and run migrations 0001–0003 to enable Community.');
      return;
    }
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchCommunityPosts({ userId: user?.id || null });
      setPosts(data);
    } catch (err) {
      setLoadError(
        err.message ||
          'Unable to load community stories. Ensure SQL migration 0003 has been executed in Supabase.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshPosts();
  }, [user?.id, isConfigured]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.destination_name.toLowerCase().includes(q) ||
        p.destination_country.toLowerCase().includes(q) ||
        p.body.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [posts, searchQuery]);

  const handleFilePick = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const combined = [...selectedFiles, ...files];
    if (combined.length > 6) {
      setFeedback({ type: 'error', text: 'You can attach up to 6 photos per post.' });
      e.target.value = '';
      return;
    }

    for (const f of files) {
      const err = validateCommunityPhoto(f);
      if (err) {
        setFeedback({ type: 'error', text: err });
        e.target.value = '';
        return;
      }
    }

    setFeedback({ type: '', text: '' });
    setSelectedFiles(combined);
    e.target.value = '';
  };

  const handlePublish = async (e) => {
    e.preventDefault();
    if (!user) return;
    setPublishing(true);
    setFeedback({ type: '', text: '' });
    try {
      await createCommunityPost(user.id, {
        ...form,
        files: selectedFiles,
      });
      setForm({
        title: '',
        destinationName: '',
        destinationCountry: '',
        body: '',
        tags: '',
      });
      setSelectedFiles([]);
      setComposerOpen(false);
      setFeedback({ type: 'success', text: 'Your travel story has been published.' });
      await refreshPosts();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Could not publish story.' });
    } finally {
      setPublishing(false);
    }
  };

  const handleStartEdit = (post) => {
    setEditingPostId(post.id);
    setEditDraft({
      title: post.title,
      destinationName: post.destination_name || '',
      destinationCountry: post.destination_country || '',
      body: post.body,
      tags: (post.tags || []).join(', '),
    });
  };

  const handleSaveEdit = async (postId) => {
    if (!user) return;
    setFeedback({ type: '', text: '' });
    try {
      const updated = await updateCommunityPost(user.id, postId, editDraft);
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, ...updated } : p))
      );
      setEditingPostId(null);
      setFeedback({ type: 'success', text: 'Post updated.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Could not update post.' });
    }
  };

  const handleDeletePost = async (post) => {
    if (!user) return;
    if (!window.confirm(`Delete "${post.title}" permanently?`)) return;
    setFeedback({ type: '', text: '' });
    try {
      await deleteCommunityPost(user.id, post);
      setPosts((prev) => prev.filter((p) => p.id !== post.id));
      setFeedback({ type: 'success', text: 'Post deleted.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Could not delete post.' });
    }
  };

  const handleLikeToggle = async (post) => {
    if (!user) {
      setFeedback({ type: 'error', text: 'Please sign in to like community stories.' });
      return;
    }
    try {
      const nowLiked = await togglePostLike(user.id, post.id, post.likedByMe);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id
            ? {
                ...p,
                likedByMe: nowLiked,
                likeCount: Math.max(0, p.likeCount + (nowLiked ? 1 : -1)),
              }
            : p
        )
      );
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Could not update like.' });
    }
  };

  const handleAddComment = async (postId) => {
    if (!user) {
      setFeedback({ type: 'error', text: 'Please sign in to post a comment.' });
      return;
    }
    const text = (commentDrafts[postId] || '').trim();
    if (!text) return;
    setCommentBusyId(postId);
    setFeedback({ type: '', text: '' });
    try {
      const added = await addPostComment(user.id, postId, text);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                comments: [
                  ...p.comments,
                  {
                    ...added,
                    author: {
                      id: user.id,
                      display_name: profile?.full_name || 'Traveller',
                      avatar_url: profile?.avatar_url || null,
                    },
                  },
                ],
              }
            : p
        )
      );
      setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Could not post comment.' });
    } finally {
      setCommentBusyId(null);
    }
  };

  const handleDeleteComment = async (postId, commentId) => {
    if (!user) return;
    try {
      await deletePostComment(user.id, commentId);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, comments: p.comments.filter((c) => c.id !== commentId) }
            : p
        )
      );
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Could not delete comment.' });
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!user || !reportingPost) return;
    setReportSubmitting(true);
    setFeedback({ type: '', text: '' });
    try {
      await reportCommunityPost(user.id, reportingPost.id, {
        reason: reportReason,
        details: reportDetails,
      });
      setReportingPost(null);
      setReportDetails('');
      setReportReason('spam');
      setFeedback({ type: 'success', text: 'Report submitted for moderation review.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Could not submit report.' });
    } finally {
      setReportSubmitting(false);
    }
  };

  return (
    <>
      <EditorialHeader
        eyebrow="The Journal"
        title={
          <>
            Community <span className="italic text-[#E9D9B8]">Stories</span>
          </>
        }
        description="Authentic travel dispatches, photographs, and route notes shared directly by WANDERWORLD members — zero synthetic posts, backed by Supabase."
        image={EDITORIAL_MEDIA.community.image}
        alt={EDITORIAL_MEDIA.community.alt}
      />

      <section className="bg-[#0E0E0F] py-16 lg:py-24">
        <div className="mx-auto max-w-5xl px-6 lg:px-12">
          {/* Toolbar */}
          <div className="flex flex-col gap-4 border-b border-[#F3EBDD]/14 pb-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C8A45D]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter stories, places, or tags..."
                className="w-full border border-[#F3EBDD]/16 bg-[#141416] py-2.5 pl-10 pr-4 text-xs text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
              />
            </div>

            {user ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => setComposerOpen((prev) => !prev)}
              >
                {composerOpen ? (
                  <>
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Close Composer</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Share Story</span>
                  </>
                )}
              </Button>
            ) : (
              <Button to="/login?next=/community" variant="secondary" size="sm">
                <span>Sign In to Post</span>
              </Button>
            )}
          </div>

          {/* Feedback */}
          {feedback.text && (
            <div
              role={feedback.type === 'error' ? 'alert' : 'status'}
              className={`mt-6 flex items-center gap-3 border px-5 py-3.5 text-xs ${
                feedback.type === 'error'
                  ? 'border-[#A8684A]/60 bg-[#1B1412] text-[#E8B298]'
                  : 'border-[#C8A45D]/45 bg-[#171614] text-[#F3EBDD]'
              }`}
            >
              {feedback.type === 'error' ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-[#A8684A]" aria-hidden="true" />
              ) : (
                <Check className="h-4 w-4 shrink-0 text-[#C8A45D]" aria-hidden="true" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* Create Post Composer */}
          {composerOpen && user && (
            <form
              onSubmit={handlePublish}
              className="mt-8 space-y-5 border border-[#C8A45D]/40 bg-[#141416] p-7 sm:p-9"
            >
              <p className="flex items-center gap-2 text-[0.68rem] uppercase tracking-[0.26em] text-[#C8A45D]">
                <Feather className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New Travel Dispatch</span>
              </p>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-[0.65rem] uppercase tracking-[0.22em] text-[#C8A45D]">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={form.title}
                    onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="Dawn above the terraced valleys of Chiang Dao"
                    className="mt-2 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-3 text-sm text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[0.65rem] uppercase tracking-[0.22em] text-[#C8A45D]">
                    Destination / City
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={form.destinationName}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, destinationName: e.target.value }))
                    }
                    placeholder="Kyoto"
                    className="mt-2 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-3 text-sm text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[0.65rem] uppercase tracking-[0.22em] text-[#C8A45D]">
                    Country
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={form.destinationCountry}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, destinationCountry: e.target.value }))
                    }
                    placeholder="Japan"
                    className="mt-2 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-3 text-sm text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[0.65rem] uppercase tracking-[0.22em] text-[#C8A45D]">
                  Your Story
                </label>
                <textarea
                  rows={5}
                  required
                  maxLength={5000}
                  value={form.body}
                  onChange={(e) => setForm((prev) => ({ ...prev, body: e.target.value }))}
                  placeholder="Share routes, quiet spots, seasonal insights, or moments worth remembering..."
                  className="mt-2 w-full resize-y border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-3 text-sm text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[0.65rem] uppercase tracking-[0.22em] text-[#C8A45D]">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={form.tags}
                  onChange={(e) => setForm((prev) => ({ ...prev, tags: e.target.value }))}
                  placeholder="autumn, mountains, slow-travel"
                  className="mt-2 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-3 text-sm text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
                />
              </div>

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFilePick}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-4">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add Photos ({selectedFiles.length}/6)</span>
                  </Button>
                  <span className="text-[0.68rem] text-[#9A9082]">
                    JPG, PNG, or WebP · Max 8 MB each
                  </span>
                </div>

                {selectedFiles.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-3">
                    {selectedFiles.map((file, idx) => (
                      <div
                        key={`${file.name}-${idx}`}
                        className="flex items-center gap-2 border border-[#F3EBDD]/16 bg-[#0E0E0F] px-3 py-1.5 text-xs text-[#C2B8A8]"
                      >
                        <span className="max-w-[160px] truncate">{file.name}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedFiles((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={`Remove ${file.name}`}
                          className="text-[#9A9082] hover:text-[#E29876] cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 border-t border-[#F3EBDD]/10 pt-5">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setComposerOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={publishing}>
                  {publishing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      <span>Publishing...</span>
                    </>
                  ) : (
                    <span>Publish Story</span>
                  )}
                </Button>
              </div>
            </form>
          )}

          {/* Error / Loading / Empty / Feed */}
          {loadError ? (
            <div
              role="alert"
              className="mt-10 flex items-start gap-3 border border-[#A8684A]/55 bg-[#1B1412] p-6 text-sm text-[#E8B298]"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#A8684A]" aria-hidden="true" />
              <p>{loadError}</p>
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center py-24">
              <Loader2 className="h-6 w-6 animate-spin text-[#C8A45D]" aria-hidden="true" />
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="mt-12 border border-[#F3EBDD]/14 bg-[#141416] p-12 text-center sm:p-16">
              <Feather className="mx-auto h-7 w-7 stroke-[1.2] text-[#C8A45D]" aria-hidden="true" />
              <h2 className="mt-5 font-serif text-3xl text-[#F3EBDD]">
                {posts.length === 0
                  ? 'No community stories published yet'
                  : 'No stories match your filter'}
              </h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#C2B8A8]">
                {posts.length === 0
                  ? 'We never publish fake profiles or seeded posts. Sign in and share the very first real travel story.'
                  : 'Try another destination, tag, or clear the search input.'}
              </p>
              {!user && posts.length === 0 && (
                <div className="mt-8 flex flex-wrap justify-center gap-4">
                  <Button to="/signup" variant="primary">
                    Create Member Account
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-10 space-y-10">
              {filteredPosts.map((post) => {
                const isOwner = user?.id === post.user_id;
                const isEditing = editingPostId === post.id;
                const commentsOpen = Boolean(openCommentsFor[post.id]);

                return (
                  <article
                    key={post.id}
                    className="border border-[#F3EBDD]/14 bg-[#141416] p-6 sm:p-9"
                  >
                    {/* Author Row */}
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F3EBDD]/10 pb-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 overflow-hidden rounded-full border border-[#C8A45D]/40 bg-[#0E0E0F]">
                          {post.author?.avatar_url ? (
                            <img
                              src={post.author.avatar_url}
                              alt={post.author.display_name || 'Traveller'}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[#C8A45D]">
                              <User className="h-4 w-4" aria-hidden="true" />
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-[#F3EBDD]">
                            {post.author?.display_name || 'WANDERWORLD Traveller'}
                          </p>
                          <p className="text-[0.68rem] text-[#9A9082]">
                            {formatPostDate(post.created_at)}
                            {post.updated_at && post.updated_at !== post.created_at ? ' · Edited' : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        {isOwner && !isEditing && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleStartEdit(post)}
                              className="inline-flex items-center gap-1 text-[0.68rem] uppercase tracking-[0.18em] text-[#C2B8A8] hover:text-[#C8A45D] cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePost(post)}
                              className="inline-flex items-center gap-1 text-[0.68rem] uppercase tracking-[0.18em] text-[#C2B8A8] hover:text-[#E29876] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Delete</span>
                            </button>
                          </>
                        )}
                        {!isOwner && user && (
                          <button
                            type="button"
                            onClick={() => setReportingPost(post)}
                            className="inline-flex items-center gap-1 text-[0.66rem] uppercase tracking-[0.18em] text-[#9A9082] hover:text-[#E29876] cursor-pointer"
                          >
                            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Report</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Content or Edit Form */}
                    {isEditing ? (
                      <div className="mt-5 space-y-4">
                        <input
                          type="text"
                          value={editDraft.title}
                          onChange={(e) =>
                            setEditDraft((prev) => ({ ...prev, title: e.target.value }))
                          }
                          className="w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-2.5 text-sm text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                        />
                        <div className="grid gap-3 sm:grid-cols-2">
                          <input
                            type="text"
                            placeholder="Destination"
                            value={editDraft.destinationName}
                            onChange={(e) =>
                              setEditDraft((prev) => ({
                                ...prev,
                                destinationName: e.target.value,
                              }))
                            }
                            className="border border-[#F3EBDD]/18 bg-[#0E0E0F] px-3 py-2 text-xs text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                          />
                          <input
                            type="text"
                            placeholder="Country"
                            value={editDraft.destinationCountry}
                            onChange={(e) =>
                              setEditDraft((prev) => ({
                                ...prev,
                                destinationCountry: e.target.value,
                              }))
                            }
                            className="border border-[#F3EBDD]/18 bg-[#0E0E0F] px-3 py-2 text-xs text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                          />
                        </div>
                        <textarea
                          rows={4}
                          value={editDraft.body}
                          onChange={(e) =>
                            setEditDraft((prev) => ({ ...prev, body: e.target.value }))
                          }
                          className="w-full resize-y border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-2.5 text-sm text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                        />
                        <input
                          type="text"
                          placeholder="Tags (comma-separated)"
                          value={editDraft.tags}
                          onChange={(e) =>
                            setEditDraft((prev) => ({ ...prev, tags: e.target.value }))
                          }
                          className="w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-3 py-2 text-xs text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
                        />
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={() => handleSaveEdit(post.id)}
                          >
                            Save Changes
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => setEditingPostId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-5">
                        {(post.destination_name || post.destination_country) && (
                          <p className="inline-flex items-center gap-1.5 text-[0.68rem] uppercase tracking-[0.22em] text-[#C8A45D]">
                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {[post.destination_name, post.destination_country]
                                .filter(Boolean)
                                .join(', ')}
                            </span>
                          </p>
                        )}
                        <h2 className="mt-2 font-serif text-3xl text-[#F3EBDD]">
                          {post.title}
                        </h2>
                        <p className="mt-4 whitespace-pre-wrap text-sm leading-[1.85] text-[#D8CFBF]">
                          {post.body}
                        </p>

                        {post.photos.length > 0 && (
                          <div
                            className={`mt-6 grid gap-3 ${
                              post.photos.length === 1
                                ? 'grid-cols-1'
                                : 'sm:grid-cols-2 lg:grid-cols-3'
                            }`}
                          >
                            {post.photos.map((photo, idx) => (
                              <a
                                key={`${photo.url}-${idx}`}
                                href={photo.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block overflow-hidden border border-[#F3EBDD]/10 bg-[#0E0E0F]"
                              >
                                <img
                                  src={photo.url}
                                  alt={photo.caption || `${post.title} photo ${idx + 1}`}
                                  loading="lazy"
                                  className={`w-full object-cover ${
                                    post.photos.length === 1 ? 'max-h-[480px]' : 'aspect-[4/3]'
                                  }`}
                                />
                              </a>
                            ))}
                          </div>
                        )}

                        {post.tags.length > 0 && (
                          <div className="mt-5 flex flex-wrap gap-2">
                            {post.tags.map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => setSearchQuery(tag)}
                                className="border border-[#F3EBDD]/14 px-2.5 py-1 text-[0.65rem] tracking-[0.14em] text-[#C2B8A8] hover:border-[#C8A45D] hover:text-[#C8A45D] cursor-pointer"
                              >
                                #{tag}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Engagement Bar */}
                    <div className="mt-6 flex flex-wrap items-center gap-6 border-t border-[#F3EBDD]/10 pt-4 text-xs">
                      <button
                        type="button"
                        onClick={() => handleLikeToggle(post)}
                        className={`inline-flex items-center gap-2 transition-colors cursor-pointer ${
                          post.likedByMe
                            ? 'text-[#E29876]'
                            : 'text-[#C2B8A8] hover:text-[#E29876]'
                        }`}
                      >
                        <Heart
                          className={`h-4 w-4 ${post.likedByMe ? 'fill-[#E29876]' : ''}`}
                          aria-hidden="true"
                        />
                        <span>
                          {post.likeCount} {post.likeCount === 1 ? 'Like' : 'Likes'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setOpenCommentsFor((prev) => ({
                            ...prev,
                            [post.id]: !prev[post.id],
                          }))
                        }
                        className="inline-flex items-center gap-2 text-[#C2B8A8] transition-colors hover:text-[#C8A45D] cursor-pointer"
                      >
                        <MessageSquare className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {post.comments.length}{' '}
                          {post.comments.length === 1 ? 'Comment' : 'Comments'}
                        </span>
                      </button>
                    </div>

                    {/* Comments Section */}
                    {commentsOpen && (
                      <div className="mt-5 space-y-4 border-t border-[#F3EBDD]/10 pt-5">
                        {post.comments.length === 0 ? (
                          <p className="text-xs italic text-[#9A9082]">
                            No comments yet. Start the conversation.
                          </p>
                        ) : (
                          <ul className="space-y-3">
                            {post.comments.map((comment) => (
                              <li
                                key={comment.id}
                                className="flex items-start justify-between gap-3 border border-[#F3EBDD]/8 bg-[#0E0E0F] p-3.5 text-xs"
                              >
                                <div className="space-y-1">
                                  <p className="font-medium text-[#E9D9B8]">
                                    {comment.author?.display_name || 'Traveller'}{' '}
                                    <span className="ml-2 font-normal text-[#9A9082]">
                                      {formatPostDate(comment.created_at)}
                                    </span>
                                  </p>
                                  <p className="leading-relaxed text-[#D8CFBF]">
                                    {comment.body}
                                  </p>
                                </div>
                                {user?.id === comment.user_id && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteComment(post.id, comment.id)}
                                    aria-label="Delete comment"
                                    className="text-[#9A9082] hover:text-[#E29876] cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}

                        {user ? (
                          <div className="flex gap-2">
                            <input
                              type="text"
                              maxLength={1200}
                              value={commentDrafts[post.id] || ''}
                              onChange={(e) =>
                                setCommentDrafts((prev) => ({
                                  ...prev,
                                  [post.id]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddComment(post.id);
                                }
                              }}
                              placeholder="Write a comment..."
                              className="flex-1 border border-[#F3EBDD]/16 bg-[#0E0E0F] px-3.5 py-2 text-xs text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={commentBusyId === post.id}
                              onClick={() => handleAddComment(post.id)}
                              className="inline-flex items-center gap-1.5 bg-[#C8A45D] px-4 py-2 text-[0.68rem] font-medium uppercase tracking-[0.18em] text-[#0E0E0F] cursor-pointer disabled:opacity-50"
                            >
                              <Send className="h-3 w-3" aria-hidden="true" />
                              <span>Post</span>
                            </button>
                          </div>
                        ) : (
                          <p className="text-xs text-[#9A9082]">
                            <Link to="/login?next=/community" className="text-[#C8A45D] underline">
                              Sign in
                            </Link>{' '}
                            to add a comment.
                          </p>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Report Modal */}
      {reportingPost && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Report post"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-6 backdrop-blur-sm"
          onClick={() => setReportingPost(null)}
        >
          <form
            onSubmit={handleReportSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-5 border border-[#F3EBDD]/18 bg-[#141416] p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[0.65rem] uppercase tracking-[0.24em] text-[#E29876]">
                  Moderation Report
                </p>
                <h2 className="mt-1 font-serif text-2xl text-[#F3EBDD]">
                  Report Story
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReportingPost(null)}
                aria-label="Close report dialog"
                className="text-[#C2B8A8] hover:text-[#F3EBDD] cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <p className="text-xs text-[#C2B8A8]">
              Reporting: <strong className="text-[#F3EBDD]">{reportingPost.title}</strong>
            </p>

            <div>
              <label className="block text-[0.65rem] uppercase tracking-[0.22em] text-[#C8A45D]">
                Reason
              </label>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="mt-2 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-3 py-2.5 text-sm text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[0.65rem] uppercase tracking-[0.22em] text-[#C8A45D]">
                Additional Details (optional)
              </label>
              <textarea
                rows={3}
                maxLength={800}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                className="mt-2 w-full resize-y border border-[#F3EBDD]/18 bg-[#0E0E0F] px-3 py-2 text-xs text-[#F3EBDD] focus:border-[#C8A45D] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setReportingPost(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={reportSubmitting}
              >
                {reportSubmitting ? 'Submitting...' : 'Submit Report'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
