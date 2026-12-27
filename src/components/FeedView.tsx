import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Flame,
  Hand,
  HeartHandshake,
  MessageCircle,
  Pencil,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatRelativeTime,
  formatShortDate,
  getChallengeDayNumber,
  getRawDayOffset,
} from '../lib/challengeUtils';
import {
  addPostComment,
  deleteCheckInPost,
  deletePostComment,
  togglePostReaction,
} from '../lib/challengeService';
import type {
  AppTab,
  Challenge,
  ChallengeMember,
  CheckInPost,
  CheckInStatus,
  DailyPhoto,
  PostComment,
  PostReaction,
  ReactionType,
} from '../lib/types';
import {
  LIMITS,
  MOOD_LABELS,
  QUICK_REPLIES,
  REACTION_META,
  STATUS_META,
  TAG_LABELS,
} from '../lib/validation';
import { SUGAR_FREE_TIPS } from '../lib/tipsData';
import { Avatar } from './Avatar';

interface FeedViewProps {
  challenge: Challenge;
  members: ChallengeMember[];
  currentMember: ChallengeMember;
  posts: CheckInPost[];
  photos: DailyPhoto[];
  comments: PostComment[];
  reactions: PostReaction[];
  onOpenCheckIn: (dayNumber?: number) => void;
  onCopyInvite: () => void;
  copiedInvite: boolean;
  onNavigateTab: (tab: AppTab) => void;
}

type FeedFilter = 'all' | CheckInStatus;

const REACTION_ORDER: ReactionType[] = ['forca', 'foco', 'boa', 'tmj'];

function ReactionIcon({ type, className = 'w-3.5 h-3.5' }: { type: ReactionType; className?: string }) {
  switch (type) {
    case 'forca':
      return <Flame className={className} />;
    case 'foco':
      return <Sparkles className={className} />;
    case 'boa':
      return <Hand className={className} />;
    case 'tmj':
      return <HeartHandshake className={className} />;
  }
}

export function FeedView({
  challenge,
  members,
  currentMember,
  posts,
  photos,
  comments,
  reactions,
  onOpenCheckIn,
  onCopyInvite,
  copiedInvite,
  onNavigateTab,
}: FeedViewProps) {
  const [filter, setFilter] = useState<FeedFilter>('all');
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [busyAction, setBusyAction] = useState<string>('');
  const [actionError, setActionError] = useState('');
  const [lightboxPhoto, setLightboxPhoto] = useState<DailyPhoto | null>(null);

  const photosByPostId = useMemo(() => {
    const map = new Map<string, DailyPhoto>();
    for (const ph of photos) {
      map.set(ph.postId, ph);
    }
    return map;
  }, [photos]);

  const rawDay = getRawDayOffset(challenge.startDate);
  const currentDay = getChallengeDayNumber(challenge.startDate, challenge.durationDays);
  const hasStarted = rawDay >= 1;
  const isFinished = rawDay > challenge.durationDays;

  const userPosts = useMemo(
    () => posts.filter((p) => p.authorId === currentMember.userId),
    [posts, currentMember.userId],
  );
  const todayUserPost = userPosts.find((p) => p.dayNumber === currentDay);

  const checkedInTodayCount = useMemo(
    () => new Set(posts.filter((p) => p.dayNumber === currentDay).map((p) => p.authorId)).size,
    [posts, currentDay],
  );

  const groupCleanTotal = useMemo(
    () => members.reduce((sum, m) => sum + m.cleanDays, 0),
    [members],
  );

  const commentsByPost = useMemo(() => {
    const map = new Map<string, PostComment[]>();
    for (const c of comments) {
      const list = map.get(c.postId) || [];
      list.push(c);
      map.set(c.postId, list);
    }
    for (const [, list] of map) {
      list.sort((a, b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0));
    }
    return map;
  }, [comments]);

  const reactionsByPost = useMemo(() => {
    const map = new Map<string, PostReaction[]>();
    for (const r of reactions) {
      const list = map.get(r.postId) || [];
      list.push(r);
      map.set(r.postId, list);
    }
    return map;
  }, [reactions]);

  const filteredPosts = useMemo(() => {
    if (filter === 'all') return posts;
    return posts.filter((p) => p.status === filter);
  }, [posts, filter]);

  const handleToggleReaction = async (postId: string, type: ReactionType) => {
    const postReactions = reactionsByPost.get(postId) || [];
    const mine = postReactions.find((r) => r.userId === currentMember.userId);
    setBusyAction(`react_${postId}_${type}`);
    setActionError('');
    try {
      await togglePostReaction({
        challengeId: challenge.id,
        postId,
        member: currentMember,
        type,
        existingReactionType: mine?.type,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Erro ao enviar reação.');
    } finally {
      setBusyAction('');
    }
  };

  const handleSendComment = async (postId: string, textOverride?: string) => {
    const text = (textOverride ?? commentDrafts[postId] ?? '').trim();
    if (!text) return;
    setBusyAction(`comment_${postId}`);
    setActionError('');
    try {
      await addPostComment({
        challengeId: challenge.id,
        postId,
        member: currentMember,
        text,
      });
      setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
      setOpenComments((prev) => ({ ...prev, [postId]: true }));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Erro ao enviar comentário.');
    } finally {
      setBusyAction('');
    }
  };

  const handleDeletePost = async (post: CheckInPost) => {
    setBusyAction(`delete_${post.id}`);
    setActionError('');
    try {
      await deleteCheckInPost({
        challengeId: challenge.id,
        post,
        currentUserId: currentMember.userId,
        existingUserPosts: userPosts,
        hasPhotoDoc: photosByPostId.has(post.id),
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Erro ao apagar post.');
    } finally {
      setBusyAction('');
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    setBusyAction(`delc_${commentId}`);
    try {
      await deletePostComment(challenge.id, commentId);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Erro ao apagar comentário.');
    } finally {
      setBusyAction('');
    }
  };

  const dayLabel = !hasStarted
    ? `Começa em ${formatShortDate(challenge.startDate)}`
    : isFinished
      ? `${challenge.durationDays} dias concluídos`
      : `Dia ${currentDay} de ${challenge.durationDays}`;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12">
      {/* Compact Group Banner */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E3E7DF]">
        <div>
          <p className="text-xs font-medium text-[#5A675E] mb-1.5 tabular-nums">
            <span>{dayLabel}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>{members.length} {members.length === 1 ? 'pessoa' : 'amigos'}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>{checkedInTodayCount}/{members.length} já postaram hoje</span>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#16211A]">
            {challenge.title}
          </h1>
          {challenge.description && (
            <p className="text-sm text-[#5A675E] mt-1 max-w-2xl">{challenge.description}</p>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenCheckIn(currentDay)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#176B4B] hover:bg-[#11533A] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>{todayUserPost ? `Atualizar Dia ${currentDay}` : `Postar Dia ${currentDay}`}</span>
        </button>
      </div>

      {actionError && (
        <div className="mb-5 px-4 py-3 rounded-xl bg-[#F9EAEA] border border-[#E8CACA] text-sm text-[#8F2D2D]" role="alert">
          {actionError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Feed Column */}
        <div className="lg:col-span-8 space-y-5">
          {/* Today's prompt strip */}
          {!todayUserPost && (
            <div className="bg-[#E6F2EC]/70 border border-[#C5E0D3] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#16211A]">
                  Como está indo o seu Dia {currentDay}?
                </h2>
                <p className="text-sm text-[#11533A]/90 mt-0.5">
                  Mesmo um relato rápido motiva o resto da turma a segurar firme hoje.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenCheckIn(currentDay)}
                className="px-4 py-2.5 min-h-[42px] rounded-xl bg-[#176B4B] hover:bg-[#11533A] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Fazer check-in
              </button>
            </div>
          )}

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 p-1 bg-[#EEF0EB] rounded-xl overflow-x-auto">
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'clean', label: 'Sem açúcar' },
                { id: 'resisted', label: 'Venceram vontade' },
                { id: 'slipped', label: 'Precisam de força' },
              ] as { id: FeedFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab.id
                    ? 'bg-white text-[#16211A] shadow-sm'
                    : 'text-[#5A675E] hover:text-[#16211A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Posts list */}
          {filteredPosts.length === 0 ? (
            <div className="bg-white border border-[#E3E7DF] rounded-2xl p-10 text-center">
              <h3 className="font-display text-lg font-semibold text-[#16211A] mb-2">
                {posts.length === 0
                  ? 'Nenhum check-in por aqui ainda'
                  : 'Nenhum post nesse filtro'}
              </h3>
              <p className="text-sm text-[#5A675E] max-w-sm mx-auto mb-6">
                {posts.length === 0
                  ? 'Seja o primeiro a contar como está sendo começar os 30 dias sem açúcar e convide seus amigos.'
                  : 'Tente mudar o filtro acima para ver as outras atualizações da turma.'}
              </p>
              {posts.length === 0 ? (
                <button
                  type="button"
                  onClick={() => onOpenCheckIn(currentDay)}
                  className="inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] rounded-xl bg-[#176B4B] hover:bg-[#11533A] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  Fazer primeiro check-in
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className="inline-flex items-center justify-center px-4 py-2 min-h-[40px] rounded-xl border border-[#E3E7DF] text-sm font-medium text-[#16211A] hover:bg-[#EEF0EB] transition-colors cursor-pointer"
                >
                  Ver todos os posts
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredPosts.map((post) => {
                const statusMeta = STATUS_META[post.status];
                const postComments = commentsByPost.get(post.id) || [];
                const postReactions = reactionsByPost.get(post.id) || [];
                const myReaction = postReactions.find((r) => r.userId === currentMember.userId);
                const commentsVisible = openComments[post.id] ?? postComments.length > 0;
                const canDelete =
                  post.authorId === currentMember.userId || currentMember.role === 'owner';
                const canEdit = post.authorId === currentMember.userId;

                return (
                  <article
                    key={post.id}
                    className="bg-white border border-[#E3E7DF] rounded-2xl p-5 sm:p-6"
                  >
                    {/* Post header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar name={post.authorName} photoUrl={post.authorPhotoUrl} size="md" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-x-2">
                            <span className="text-sm font-semibold text-[#16211A] truncate">
                              {post.authorName}
                            </span>
                            <span className="text-xs text-[#5A675E] tabular-nums">
                              Dia {post.dayNumber}
                            </span>
                          </div>
                          <p className="text-xs text-[#5A675E] mt-0.5 tabular-nums">
                            {formatShortDate(post.dateKey)}
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            {formatRelativeTime(post.updatedAt?.toMillis?.() || post.createdAt?.toMillis?.())}
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            {MOOD_LABELS[post.mood]}
                          </p>
                        </div>
                      </div>

                      {(canEdit || canDelete) && (
                        <div className="flex items-center gap-1 shrink-0">
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => onOpenCheckIn(post.dayNumber)}
                              aria-label={`Editar check-in do Dia ${post.dayNumber}`}
                              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5A675E] hover:text-[#16211A] hover:bg-[#EEF0EB] transition-colors cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              disabled={busyAction === `delete_${post.id}`}
                              onClick={() => void handleDeletePost(post)}
                              aria-label={`Apagar check-in do Dia ${post.dayNumber}`}
                              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5A675E] hover:text-[#8F2D2D] hover:bg-[#F9EAEA] transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Status headline (clean surface line, no badge sandwich) */}
                    <div
                      className={`mt-4 inline-flex items-center gap-2 text-sm font-semibold ${statusMeta.textClass}`}
                    >
                      {post.status === 'clean' && <Check className="w-4 h-4 shrink-0" />}
                      {post.status === 'resisted' && <Sparkles className="w-4 h-4 shrink-0" />}
                      {post.status === 'slipped' && <ShieldAlert className="w-4 h-4 shrink-0" />}
                      <span>{statusMeta.label}</span>
                    </div>

                    {/* Note */}
                    {post.note && (
                      <p className="mt-2 text-[15px] text-[#16211A] leading-relaxed whitespace-pre-line">
                        {post.note}
                      </p>
                    )}

                    {/* Daily progress photo */}
                    {photosByPostId.get(post.id) && (
                      <div className="mt-3.5">
                        <button
                          type="button"
                          onClick={() => setLightboxPhoto(photosByPostId.get(post.id) || null)}
                          className="block w-full rounded-xl overflow-hidden border border-[#E3E7DF] bg-[#EEF0EB] cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176B4B]"
                        >
                          <img
                            src={photosByPostId.get(post.id)!.imageDataUrl}
                            alt={`Registro de ${post.authorName} no Dia ${post.dayNumber}`}
                            className="w-full max-h-[380px] object-cover"
                          />
                        </button>
                        {photosByPostId.get(post.id)!.caption && (
                          <p className="mt-1.5 text-xs text-[#5A675E]">
                            {photosByPostId.get(post.id)!.caption}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Clean unboxed metadata tags */}
                    {post.tags && post.tags.length > 0 && (
                      <p className="mt-3 text-xs text-[#5A675E]">
                        {post.tags.map((t, i) => (
                          <span key={t}>
                            {i > 0 && (
                              <span className="mx-2" aria-hidden="true">·</span>
                            )}
                            {TAG_LABELS[t]}
                          </span>
                        ))}
                      </p>
                    )}

                    {/* Reactions & comment trigger */}
                    <div className="mt-5 pt-4 border-t border-[#E3E7DF] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {REACTION_ORDER.map((type) => {
                          const count = postReactions.filter((r) => r.type === type).length;
                          const active = myReaction?.type === type;
                          return (
                            <button
                              key={type}
                              type="button"
                              disabled={busyAction.startsWith(`react_${post.id}`)}
                              onClick={() => void handleToggleReaction(post.id, type)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                                active
                                  ? 'bg-[#E6F2EC] border-[#176B4B]/40 text-[#11533A]'
                                  : 'bg-[#F6F7F4] border-transparent text-[#5A675E] hover:text-[#16211A] hover:border-[#E3E7DF]'
                              }`}
                            >
                              <ReactionIcon type={type} />
                              <span>{REACTION_META[type].label}</span>
                              {count > 0 && <span className="font-mono tabular-nums">{count}</span>}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setOpenComments((prev) => ({
                            ...prev,
                            [post.id]: !commentsVisible,
                          }))
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium text-[#5A675E] hover:text-[#16211A] hover:bg-[#EEF0EB] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span className="tabular-nums">
                          {postComments.length > 0
                            ? `${postComments.length} ${postComments.length === 1 ? 'apoio' : 'apoios'}`
                            : 'Comentar'}
                        </span>
                      </button>
                    </div>

                    {/* Comments area */}
                    {commentsVisible && (
                      <div className="mt-4 pt-4 border-t border-[#E3E7DF]/70 space-y-3">
                        {postComments.map((comment) => {
                          const canDelComment =
                            comment.authorId === currentMember.userId ||
                            currentMember.role === 'owner';
                          return (
                            <div key={comment.id} className="flex items-start gap-2.5">
                              <Avatar
                                name={comment.authorName}
                                photoUrl={comment.authorPhotoUrl}
                                size="sm"
                              />
                              <div className="flex-1 min-w-0 bg-[#F6F7F4] rounded-xl px-3.5 py-2.5">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-baseline gap-2 min-w-0">
                                    <span className="text-xs font-semibold text-[#16211A] truncate">
                                      {comment.authorName}
                                    </span>
                                    <span className="text-[11px] text-[#5A675E] tabular-nums shrink-0">
                                      {formatRelativeTime(comment.createdAt?.toMillis?.())}
                                    </span>
                                  </div>
                                  {canDelComment && (
                                    <button
                                      type="button"
                                      disabled={busyAction === `delc_${comment.id}`}
                                      onClick={() => void handleDeleteComment(comment.id)}
                                      aria-label="Apagar comentário"
                                      className="text-[#5A675E] hover:text-[#8F2D2D] p-1 rounded cursor-pointer"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                                <p className="text-sm text-[#16211A] mt-0.5 leading-snug">
                                  {comment.text}
                                </p>
                              </div>
                            </div>
                          );
                        })}

                        {/* Quick replies when commenting on a friend's post */}
                        {post.authorId !== currentMember.userId && postComments.length === 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {QUICK_REPLIES.slice(0, 3).map((reply) => (
                              <button
                                key={reply}
                                type="button"
                                disabled={busyAction === `comment_${post.id}`}
                                onClick={() => void handleSendComment(post.id, reply)}
                                className="px-2.5 py-1.5 rounded-lg border border-[#E3E7DF] bg-white hover:bg-[#E6F2EC] hover:border-[#C5E0D3] text-xs text-[#5A675E] hover:text-[#11533A] transition-colors cursor-pointer"
                              >
                                {reply}
                              </button>
                            ))}
                          </div>
                        )}

                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            void handleSendComment(post.id);
                          }}
                          className="flex items-center gap-2"
                        >
                          <input
                            type="text"
                            maxLength={LIMITS.commentMax}
                            value={commentDrafts[post.id] || ''}
                            onChange={(e) =>
                              setCommentDrafts((prev) => ({
                                ...prev,
                                [post.id]: e.target.value,
                              }))
                            }
                            placeholder="Escreva uma mensagem de incentivo..."
                            className="flex-1 min-w-0 px-3.5 py-2 min-h-[40px] rounded-xl border border-[#E3E7DF] bg-[#F6F7F4] text-sm text-[#16211A] placeholder:text-[#5A675E]/70 focus:outline-none focus:ring-2 focus:ring-[#176B4B]"
                          />
                          <button
                            type="submit"
                            disabled={
                              busyAction === `comment_${post.id}` ||
                              !(commentDrafts[post.id] || '').trim()
                            }
                            aria-label="Enviar comentário"
                            className="w-10 h-10 rounded-xl bg-[#176B4B] hover:bg-[#11533A] disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                          >
                            <Send className="w-4 h-4" />
                          </button>
                        </form>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Companion Sidebar (Desktop) */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
          {/* Group Score Summary */}
          <div className="bg-white border border-[#E3E7DF] rounded-2xl p-5">
            <h2 className="font-display text-base font-semibold text-[#16211A] mb-4">
              Ritmo do grupo
            </h2>
            <div className="grid grid-cols-2 gap-4 pb-4 border-b border-[#E3E7DF]">
              <div>
                <p className="font-mono text-2xl font-semibold text-[#16211A] tabular-nums">
                  {groupCleanTotal}
                </p>
                <p className="text-xs text-[#5A675E] mt-0.5">Dias sem açúcar somados</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold text-[#16211A] tabular-nums">
                  {currentMember.currentStreak}
                </p>
                <p className="text-xs text-[#5A675E] mt-0.5">Sua sequência atual</p>
              </div>
            </div>

            <div className="pt-4">
              <div className="flex items-center justify-between text-xs text-[#5A675E] mb-2">
                <span>Andamento do desafio</span>
                <span className="font-mono tabular-nums">
                  {Math.round((currentDay / challenge.durationDays) * 100)}%
                </span>
              </div>
              <div className="h-2 bg-[#EEF0EB] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#176B4B] rounded-full transition-transform duration-300"
                  style={{ width: `${Math.min(100, (currentDay / challenge.durationDays) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Invite friends card */}
          <div className="bg-white border border-[#E3E7DF] rounded-2xl p-5">
            <h2 className="font-display text-base font-semibold text-[#16211A] mb-1">
              Chame mais amigos
            </h2>
            <p className="text-xs text-[#5A675E] leading-relaxed mb-4">
              Compartilhe o código ou link para a turma entrar e postar junto.
            </p>
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#F6F7F4] border border-[#E3E7DF]">
              <span className="font-mono text-base font-semibold tracking-widest text-[#16211A]">
                {challenge.inviteCode}
              </span>
              <button
                type="button"
                onClick={onCopyInvite}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E3E7DF] hover:bg-[#EEF0EB] text-xs font-medium text-[#16211A] transition-colors whitespace-nowrap cursor-pointer"
              >
                {copiedInvite ? <Check className="w-3.5 h-3.5 text-[#176B4B]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedInvite ? 'Copiado' : 'Copiar link'}</span>
              </button>
            </div>
          </div>

          {/* Today's friends status */}
          <div className="bg-white border border-[#E3E7DF] rounded-2xl p-5">
            <h2 className="font-display text-base font-semibold text-[#16211A] mb-3">
              Turma no Dia {currentDay}
            </h2>
            <ul className="divide-y divide-[#E3E7DF]">
              {members.map((m) => {
                const postToday = posts.find(
                  (p) => p.authorId === m.userId && p.dayNumber === currentDay,
                );
                return (
                  <li key={m.userId} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={m.displayName} photoUrl={m.photoUrl} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#16211A] truncate">
                          {m.displayName}
                          {m.userId === currentMember.userId ? ' (você)' : ''}
                        </p>
                        <p className="text-xs text-[#5A675E] tabular-nums">
                          {m.cleanDays} {m.cleanDays === 1 ? 'dia limpo' : 'dias limpos'}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                        postToday ? STATUS_META[postToday.status].textClass : 'text-[#5A675E]'
                      }`}
                    >
                      {postToday ? STATUS_META[postToday.status].shortLabel : 'Pendente'}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Daily tip shortcut */}
          {(() => {
            const tip = SUGAR_FREE_TIPS[(currentDay - 1) % SUGAR_FREE_TIPS.length];
            return (
              <div className="bg-[#E6F2EC]/60 border border-[#C5E0D3] rounded-2xl p-5">
                <p className="text-xs font-medium text-[#11533A] mb-1">Troca do dia</p>
                <h2 className="font-display text-base font-semibold text-[#16211A]">
                  {tip.swapTo}
                </h2>
                <p className="text-xs text-[#5A675E] leading-relaxed mt-1.5">
                  No lugar de {tip.swapFrom.toLowerCase()}. {tip.whyItWorks}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateTab('tips')}
                  className="mt-3 text-xs font-semibold text-[#176B4B] hover:text-[#11533A] underline underline-offset-4 cursor-pointer"
                >
                  Ver todas as dicas sem açúcar
                </button>
              </div>
            );
          })()}

          {/* Rules summary */}
          {challenge.rules && (
            <div className="px-1">
              <h3 className="text-xs font-semibold text-[#16211A] mb-1.5">Combinados da turma</h3>
              <p className="text-xs text-[#5A675E] leading-relaxed whitespace-pre-line">
                {challenge.rules}
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* Photo Lightbox */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-[#16211A]/85 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="relative max-w-2xl w-full bg-white rounded-2xl overflow-hidden border border-[#E3E7DF]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxPhoto(null)}
              aria-label="Fechar foto"
              className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-[#16211A]/75 hover:bg-[#16211A] text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxPhoto.imageDataUrl}
              alt={`Foto de ${lightboxPhoto.authorName} no Dia ${lightboxPhoto.dayNumber}`}
              className="w-full max-h-[75vh] object-contain bg-[#16211A]"
            />
            <div className="px-5 py-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#16211A]">
                  {lightboxPhoto.authorName} · Dia {lightboxPhoto.dayNumber}
                </p>
                {lightboxPhoto.caption && (
                  <p className="text-xs text-[#5A675E] mt-0.5">{lightboxPhoto.caption}</p>
                )}
              </div>
              <span className="text-xs text-[#5A675E] tabular-nums shrink-0">
                {formatShortDate(lightboxPhoto.dateKey)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
