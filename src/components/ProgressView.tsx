import { useMemo, useState } from 'react';
import { Camera, Check, Columns2, ShieldAlert, SlidersHorizontal, Sparkles } from 'lucide-react';
import {
  addDaysToDateKey,
  formatShortDate,
  getChallengeDayNumber,
} from '../lib/challengeUtils';
import type { Challenge, ChallengeMember, CheckInPost, DailyPhoto } from '../lib/types';
import { STATUS_META } from '../lib/validation';
import { Avatar } from './Avatar';

interface ProgressViewProps {
  challenge: Challenge;
  members: ChallengeMember[];
  currentMember: ChallengeMember;
  posts: CheckInPost[];
  photos: DailyPhoto[];
  onOpenCheckIn: (dayNumber?: number) => void;
}

export function ProgressView({
  challenge,
  members,
  currentMember,
  posts,
  photos,
  onOpenCheckIn,
}: ProgressViewProps) {
  const [selectedTimelineUserId, setSelectedTimelineUserId] = useState<string>(
    currentMember.userId,
  );
  const [compareMode, setCompareMode] = useState<'slider' | 'side_by_side'>('slider');
  const [sliderPos, setSliderPos] = useState(50);
  const [beforeDayOverride, setBeforeDayOverride] = useState<number | null>(null);
  const [afterDayOverride, setAfterDayOverride] = useState<number | null>(null);

  const currentDay = getChallengeDayNumber(challenge.startDate, challenge.durationDays);

  const userPostsByDay = useMemo(() => {
    const map = new Map<number, CheckInPost>();
    for (const p of posts) {
      if (p.authorId === currentMember.userId) {
        map.set(p.dayNumber, p);
      }
    }
    return map;
  }, [posts, currentMember.userId]);

  const userPhotosByDay = useMemo(() => {
    const map = new Map<number, DailyPhoto>();
    for (const ph of photos) {
      if (ph.authorId === currentMember.userId) {
        map.set(ph.dayNumber, ph);
      }
    }
    return map;
  }, [photos, currentMember.userId]);

  const timelinePhotos = useMemo(() => {
    return photos
      .filter((ph) => ph.authorId === selectedTimelineUserId)
      .sort((a, b) => a.dayNumber - b.dayNumber);
  }, [photos, selectedTimelineUserId]);

  const selectedTimelineMember =
    members.find((m) => m.userId === selectedTimelineUserId) || currentMember;

  const firstPhoto =
    timelinePhotos.find((p) => p.dayNumber === beforeDayOverride) || timelinePhotos[0] || null;
  const lastPhoto =
    timelinePhotos.find((p) => p.dayNumber === afterDayOverride) ||
    timelinePhotos[timelinePhotos.length - 1] ||
    null;

  const canCompare = timelinePhotos.length >= 2 && firstPhoto && lastPhoto;

  const completionPct = Math.round(
    (currentMember.cleanDays / Math.max(1, challenge.durationDays)) * 100,
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12 space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E3E7DF]">
        <div>
          <p className="text-xs font-medium text-[#5A675E] mb-1 tabular-nums">
            Dia {currentDay} de {challenge.durationDays}
            <span className="mx-2" aria-hidden="true">·</span>
            {completionPct}% concluído
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#16211A]">
            Seu progresso e linha do tempo
          </h1>
          {currentMember.motivation && (
            <p className="text-sm text-[#5A675E] mt-1 max-w-2xl">
              Motivo: {currentMember.motivation}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenCheckIn(currentDay)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#176B4B] hover:bg-[#11533A] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Camera className="w-4 h-4 shrink-0" />
          <span>Registrar Dia {currentDay}</span>
        </button>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E3E7DF] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#5A675E]">Dias sem açúcar</p>
          <p className="font-mono text-3xl font-semibold text-[#16211A] mt-1.5 tabular-nums">
            {currentMember.cleanDays}
            <span className="text-base font-normal text-[#5A675E]">
              /{challenge.durationDays}
            </span>
          </p>
        </div>
        <div className="bg-white border border-[#E3E7DF] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#5A675E]">Sequência atual</p>
          <p className="font-mono text-3xl font-semibold text-[#16211A] mt-1.5 tabular-nums">
            {currentMember.currentStreak}
            <span className="text-base font-normal text-[#5A675E]"> dias</span>
          </p>
        </div>
        <div className="bg-white border border-[#E3E7DF] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#5A675E]">Melhor sequência</p>
          <p className="font-mono text-3xl font-semibold text-[#16211A] mt-1.5 tabular-nums">
            {currentMember.bestStreak}
            <span className="text-base font-normal text-[#5A675E]"> dias</span>
          </p>
        </div>
        <div className="bg-white border border-[#E3E7DF] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#5A675E]">Fotos na linha do tempo</p>
          <p className="font-mono text-3xl font-semibold text-[#16211A] mt-1.5 tabular-nums">
            {userPhotosByDay.size}
            <span className="text-base font-normal text-[#5A675E]"> registros</span>
          </p>
        </div>
      </div>

      {/* Photo Timeline & Before/After Comparison */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#16211A]">
              Linha do tempo de fotos
            </h2>
            <p className="text-sm text-[#5A675E] mt-0.5">
              Compare o começo com os dias mais recentes para ver a evolução ao longo dos{' '}
              {challenge.durationDays} dias.
            </p>
          </div>

          {/* Switch member timeline */}
          {members.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {members.map((m) => {
                const count = photos.filter((p) => p.authorId === m.userId).length;
                const active = m.userId === selectedTimelineUserId;
                return (
                  <button
                    key={m.userId}
                    type="button"
                    onClick={() => {
                      setSelectedTimelineUserId(m.userId);
                      setBeforeDayOverride(null);
                      setAfterDayOverride(null);
                    }}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 min-h-[40px] rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#16211A] border-[#16211A] text-white'
                        : 'bg-white border-[#E3E7DF] text-[#5A675E] hover:text-[#16211A]'
                    }`}
                  >
                    <Avatar name={m.displayName} photoUrl={m.photoUrl} size="sm" />
                    <span>{m.userId === currentMember.userId ? 'Você' : m.displayName.split(' ')[0]}</span>
                    <span className="font-mono tabular-nums opacity-75">{count}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {timelinePhotos.length === 0 ? (
          <div className="bg-white border border-[#E3E7DF] rounded-2xl p-8 sm:p-10 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#E6F2EC] text-[#176B4B] flex items-center justify-center mx-auto mb-3">
              <Camera className="w-6 h-6" />
            </div>
            <h3 className="font-display text-lg font-semibold text-[#16211A] mb-1.5">
              {selectedTimelineUserId === currentMember.userId
                ? 'Sua linha do tempo ainda está vazia'
                : `${selectedTimelineMember.displayName} ainda não postou fotos`}
            </h3>
            <p className="text-sm text-[#5A675E] max-w-md mx-auto mb-5">
              Tire uma foto por dia ao fazer check-in — pode ser uma selfie, seu rosto de manhã ou
              sua refeição. Quando tiver 2 ou mais fotos, liberamos o comparativo de antes e depois.
            </p>
            {selectedTimelineUserId === currentMember.userId && (
              <button
                type="button"
                onClick={() => onOpenCheckIn(currentDay)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#176B4B] hover:bg-[#11533A] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Tirar foto do Dia {currentDay}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Before / After Comparison */}
            {canCompare && (
              <div className="bg-white border border-[#E3E7DF] rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#16211A]">
                      Comparativo: Dia {firstPhoto.dayNumber} vs. Dia {lastPhoto.dayNumber}
                    </h3>
                    <p className="text-xs text-[#5A675E] tabular-nums">
                      Diferença de {Math.abs(lastPhoto.dayNumber - firstPhoto.dayNumber)}{' '}
                      {Math.abs(lastPhoto.dayNumber - firstPhoto.dayNumber) === 1 ? 'dia' : 'dias'}
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-1 p-1 bg-[#EEF0EB] rounded-xl self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setCompareMode('slider')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        compareMode === 'slider'
                          ? 'bg-white text-[#16211A] shadow-sm'
                          : 'text-[#5A675E] hover:text-[#16211A]'
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>Deslizar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCompareMode('side_by_side')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        compareMode === 'side_by_side'
                          ? 'bg-white text-[#16211A] shadow-sm'
                          : 'text-[#5A675E] hover:text-[#16211A]'
                      }`}
                    >
                      <Columns2 className="w-3.5 h-3.5" />
                      <span>Lado a lado</span>
                    </button>
                  </div>
                </div>

                {/* Day pickers */}
                {timelinePhotos.length > 2 && (
                  <div className="grid grid-cols-2 gap-3 max-w-md">
                    <div>
                      <label htmlFor="compare-before" className="block text-xs text-[#5A675E] mb-1">
                        Início
                      </label>
                      <select
                        id="compare-before"
                        value={firstPhoto.dayNumber}
                        onChange={(e) => setBeforeDayOverride(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl border border-[#E3E7DF] bg-[#F6F7F4] text-xs font-medium text-[#16211A] tabular-nums"
                      >
                        {timelinePhotos.map((p) => (
                          <option key={p.id} value={p.dayNumber}>
                            Dia {p.dayNumber} ({formatShortDate(p.dateKey)})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="compare-after" className="block text-xs text-[#5A675E] mb-1">
                        Depois
                      </label>
                      <select
                        id="compare-after"
                        value={lastPhoto.dayNumber}
                        onChange={(e) => setAfterDayOverride(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl border border-[#E3E7DF] bg-[#F6F7F4] text-xs font-medium text-[#16211A] tabular-nums"
                      >
                        {timelinePhotos.map((p) => (
                          <option key={p.id} value={p.dayNumber}>
                            Dia {p.dayNumber} ({formatShortDate(p.dateKey)})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {compareMode === 'slider' ? (
                  <div className="space-y-3">
                    <div className="relative w-full max-w-2xl aspect-[4/3] mx-auto rounded-2xl overflow-hidden border border-[#E3E7DF] bg-[#16211A] select-none">
                      {/* After image (base layer) */}
                      <img
                        src={lastPhoto.imageDataUrl}
                        alt={`Depois - Dia ${lastPhoto.dayNumber}`}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      {/* Before image (clipped layer) */}
                      <div
                        className="absolute inset-0 overflow-hidden"
                        style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                      >
                        <img
                          src={firstPhoto.imageDataUrl}
                          alt={`Início - Dia ${firstPhoto.dayNumber}`}
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                      </div>

                      {/* Divider line */}
                      <div
                        aria-hidden="true"
                        className="absolute top-0 bottom-0 w-0.5 bg-white shadow"
                        style={{ left: `${sliderPos}%` }}
                      />

                      {/* Corner date labels */}
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#16211A]/75 text-white text-xs font-medium tabular-nums backdrop-blur-sm">
                        Dia {firstPhoto.dayNumber}
                      </span>
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-[#176B4B]/85 text-white text-xs font-medium tabular-nums backdrop-blur-sm">
                        Dia {lastPhoto.dayNumber}
                      </span>

                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={sliderPos}
                        aria-label="Comparar foto inicial e atual"
                        onChange={(e) => setSliderPos(Number(e.target.value))}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
                      />
                    </div>
                    <p className="text-center text-xs text-[#5A675E]">
                      Arraste sobre a foto para comparar o início e o depois.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <figure className="space-y-2">
                      <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E3E7DF] bg-[#EEF0EB]">
                        <img
                          src={firstPhoto.imageDataUrl}
                          alt={`Início - Dia ${firstPhoto.dayNumber}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <figcaption className="text-xs text-[#5A675E] tabular-nums">
                        <strong className="text-[#16211A]">Dia {firstPhoto.dayNumber}</strong> ·{' '}
                        {formatShortDate(firstPhoto.dateKey)}
                        {firstPhoto.caption ? ` · ${firstPhoto.caption}` : ''}
                      </figcaption>
                    </figure>
                    <figure className="space-y-2">
                      <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E3E7DF] bg-[#EEF0EB]">
                        <img
                          src={lastPhoto.imageDataUrl}
                          alt={`Depois - Dia ${lastPhoto.dayNumber}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <figcaption className="text-xs text-[#5A675E] tabular-nums">
                        <strong className="text-[#16211A]">Dia {lastPhoto.dayNumber}</strong> ·{' '}
                        {formatShortDate(lastPhoto.dateKey)}
                        {lastPhoto.caption ? ` · ${lastPhoto.caption}` : ''}
                      </figcaption>
                    </figure>
                  </div>
                )}
              </div>
            )}

            {/* Single photo hint */}
            {timelinePhotos.length === 1 && selectedTimelineUserId === currentMember.userId && (
              <div className="bg-[#E6F2EC]/60 border border-[#C5E0D3] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#16211A]">
                    Primeira foto registrada!
                  </h3>
                  <p className="text-xs text-[#11533A] mt-0.5">
                    Registre mais uma foto nos próximos dias para desbloquear o comparativo de antes e
                    depois.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenCheckIn(currentDay)}
                  className="px-4 py-2 min-h-[40px] rounded-xl bg-[#176B4B] hover:bg-[#11533A] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Adicionar foto
                </button>
              </div>
            )}

            {/* Chronological Photo Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {timelinePhotos.map((ph) => {
                const isOwn = ph.authorId === currentMember.userId;
                return (
                  <button
                    key={ph.id}
                    type="button"
                    onClick={() => {
                      if (isOwn) onOpenCheckIn(ph.dayNumber);
                    }}
                    className={`group text-left bg-white border border-[#E3E7DF] rounded-2xl overflow-hidden transition-colors ${
                      isOwn ? 'cursor-pointer hover:border-[#176B4B]/50' : 'cursor-default'
                    }`}
                  >
                    <div className="aspect-[4/3] bg-[#EEF0EB] overflow-hidden">
                      <img
                        src={ph.imageDataUrl}
                        alt={`Foto do Dia ${ph.dayNumber}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-3">
                      <p className="text-xs font-semibold text-[#16211A] tabular-nums">
                        Dia {ph.dayNumber}
                        <span className="font-normal text-[#5A675E] mx-1.5" aria-hidden="true">·</span>
                        <span className="font-normal text-[#5A675E]">
                          {formatShortDate(ph.dateKey)}
                        </span>
                      </p>
                      {ph.caption && (
                        <p className="text-xs text-[#5A675E] mt-1 line-clamp-2">{ph.caption}</p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* 30-Day Calendar Matrix */}
      <section className="bg-white border border-[#E3E7DF] rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="font-display text-xl font-bold text-[#16211A]">
              Calendário dos {challenge.durationDays} dias
            </h2>
            <p className="text-xs text-[#5A675E] mt-0.5">
              Toque em qualquer dia para registrar, editar ou adicionar a foto daquele dia.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5A675E]">
            <span>Sem açúcar</span>
            <span aria-hidden="true">·</span>
            <span>Resisti</span>
            <span aria-hidden="true">·</span>
            <span>Escorreguei</span>
          </div>
        </div>

        <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-10 gap-2.5">
          {Array.from({ length: challenge.durationDays }, (_, idx) => idx + 1).map((day) => {
            const post = userPostsByDay.get(day);
            const hasPhoto = userPhotosByDay.has(day);
            const isToday = day === currentDay;
            const dateKey = addDaysToDateKey(challenge.startDate, day - 1);

            let surface = 'bg-[#F6F7F4] border-[#E3E7DF] text-[#5A675E] hover:border-[#176B4B]/40';
            if (post) {
              surface = `${STATUS_META[post.status].surfaceClass} ${STATUS_META[post.status].textClass}`;
            } else if (isToday) {
              surface = 'bg-white border-[#176B4B] text-[#16211A] ring-1 ring-[#176B4B]/20';
            }

            return (
              <button
                key={day}
                type="button"
                onClick={() => onOpenCheckIn(day)}
                className={`relative rounded-xl border p-2.5 min-h-[72px] flex flex-col items-start justify-between text-left transition-colors cursor-pointer ${surface}`}
              >
                <div className="w-full flex items-center justify-between gap-1">
                  <span className="font-mono text-xs font-semibold tabular-nums">{day}</span>
                  <div className="flex items-center gap-1">
                    {hasPhoto && <Camera className="w-3 h-3 opacity-80" aria-label="Com foto" />}
                    {post?.status === 'clean' && <Check className="w-3 h-3" />}
                    {post?.status === 'resisted' && <Sparkles className="w-3 h-3" />}
                    {post?.status === 'slipped' && <ShieldAlert className="w-3 h-3" />}
                  </div>
                </div>
                <span className="text-[11px] opacity-80 truncate w-full tabular-nums">
                  {post ? STATUS_META[post.status].shortLabel : isToday ? 'Hoje' : formatShortDate(dateKey)}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
