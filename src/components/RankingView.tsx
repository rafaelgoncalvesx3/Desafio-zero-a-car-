import { useMemo, useState } from 'react';
import { Award, Flame, HeartHandshake } from 'lucide-react';
import type { Challenge, ChallengeMember, CheckInPost, DailyPhoto } from '../lib/types';
import { Avatar } from './Avatar';

interface RankingViewProps {
  challenge: Challenge;
  members: ChallengeMember[];
  currentMember: ChallengeMember;
  posts: CheckInPost[];
  photos: DailyPhoto[];
}

type SortKey = 'cleanDays' | 'currentStreak' | 'cheersGiven';

export function RankingView({
  challenge,
  members,
  currentMember,
  posts,
  photos,
}: RankingViewProps) {
  const [sortBy, setSortBy] = useState<SortKey>('cleanDays');

  const sortedMembers = useMemo(() => {
    return [...members].sort((a, b) => {
      if (b[sortBy] !== a[sortBy]) return b[sortBy] - a[sortBy];
      if (b.cleanDays !== a.cleanDays) return b.cleanDays - a.cleanDays;
      return b.bestStreak - a.bestStreak;
    });
  }, [members, sortBy]);

  const postsByUser = useMemo(() => {
    const map = new Map<string, Map<number, CheckInPost>>();
    for (const p of posts) {
      const userMap = map.get(p.authorId) || new Map<number, CheckInPost>();
      userMap.set(p.dayNumber, p);
      map.set(p.authorId, userMap);
    }
    return map;
  }, [posts]);

  const photoCountByUser = useMemo(() => {
    const map = new Map<string, number>();
    for (const ph of photos) {
      map.set(ph.authorId, (map.get(ph.authorId) || 0) + 1);
    }
    return map;
  }, [photos]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12 space-y-6">
      <div className="pb-6 border-b border-[#E3E7DF] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#5A675E] mb-1 tabular-nums">
            {members.length} {members.length === 1 ? 'participante' : 'participantes'} ·{' '}
            {challenge.durationDays} dias
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#16211A]">
            Ranking amigável da turma
          </h1>
          <p className="text-sm text-[#5A675E] mt-1">
            Aqui vale tanto manter os dias sem açúcar quanto incentivar os amigos.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-[#EEF0EB] rounded-xl self-start sm:self-auto overflow-x-auto">
          <button
            type="button"
            onClick={() => setSortBy('cleanDays')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              sortBy === 'cleanDays'
                ? 'bg-white text-[#16211A] shadow-sm'
                : 'text-[#5A675E] hover:text-[#16211A]'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Dias limpos</span>
          </button>
          <button
            type="button"
            onClick={() => setSortBy('currentStreak')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              sortBy === 'currentStreak'
                ? 'bg-white text-[#16211A] shadow-sm'
                : 'text-[#5A675E] hover:text-[#16211A]'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Sequência</span>
          </button>
          <button
            type="button"
            onClick={() => setSortBy('cheersGiven')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              sortBy === 'cheersGiven'
                ? 'bg-white text-[#16211A] shadow-sm'
                : 'text-[#5A675E] hover:text-[#16211A]'
            }`}
          >
            <HeartHandshake className="w-3.5 h-3.5" />
            <span>Mais apoio</span>
          </button>
        </div>
      </div>

      {/* Leaderboard list */}
      <div className="bg-white border border-[#E3E7DF] rounded-2xl divide-y divide-[#E3E7DF]">
        {sortedMembers.map((member, index) => {
          const isMe = member.userId === currentMember.userId;
          const userDayMap = postsByUser.get(member.userId);
          const photoCount = photoCountByUser.get(member.userId) || 0;
          const primaryValue = member[sortBy];
          const primaryLabel =
            sortBy === 'cleanDays'
              ? `/${challenge.durationDays} dias`
              : sortBy === 'currentStreak'
                ? 'dias seguidos'
                : 'incentivos';

          return (
            <div
              key={member.userId}
              className={`p-5 sm:p-6 flex flex-col gap-4 ${isMe ? 'bg-[#E6F2EC]/35' : ''}`}
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <span
                    className={`w-7 text-center font-mono text-sm font-semibold tabular-nums shrink-0 ${
                      index === 0 ? 'text-[#176B4B]' : 'text-[#5A675E]'
                    }`}
                  >
                    {index + 1}º
                  </span>
                  <Avatar name={member.displayName} photoUrl={member.photoUrl} size="md" />
                  <div className="min-w-0">
                    <p className="text-sm sm:text-base font-semibold text-[#16211A] truncate">
                      {member.displayName}
                      {isMe && (
                        <span className="ml-2 text-xs font-normal text-[#176B4B]">(você)</span>
                      )}
                    </p>
                    <p className="text-xs text-[#5A675E] mt-0.5 tabular-nums truncate">
                      {member.cleanDays} limpos
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {member.bestStreak} melhor seq.
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {photoCount} {photoCount === 1 ? 'foto' : 'fotos'}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="font-mono text-xl sm:text-2xl font-semibold text-[#16211A] tabular-nums">
                    {primaryValue}
                  </p>
                  <p className="text-xs text-[#5A675E]">{primaryLabel}</p>
                </div>
              </div>

              {/* Mini 30-day consistency bar */}
              <div
                className="grid gap-1 pl-0 sm:pl-10"
                style={{
                  gridTemplateColumns: `repeat(${Math.min(30, challenge.durationDays)}, minmax(0, 1fr))`,
                }}
                aria-label={`Consistência de ${member.displayName}`}
              >
                {Array.from({ length: Math.min(30, challenge.durationDays) }, (_, idx) => idx + 1).map(
                  (d) => {
                    const post = userDayMap?.get(d);
                    let color = 'bg-[#EEF0EB]';
                    if (post?.status === 'clean') color = 'bg-[#176B4B]';
                    else if (post?.status === 'resisted') color = 'bg-[#C78A28]';
                    else if (post?.status === 'slipped') color = 'bg-[#B95252]';
                    return (
                      <div
                        key={d}
                        title={`Dia ${d}${post ? `: ${post.status === 'clean' ? 'Sem açúcar' : post.status === 'resisted' ? 'Resisti' : 'Escorreguei'}` : ''}`}
                        className={`h-2.5 rounded-[3px] ${color}`}
                      />
                    );
                  },
                )}
              </div>

              {member.motivation && (
                <p className="text-xs text-[#5A675E] sm:pl-10 leading-relaxed">
                  “{member.motivation}”
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
