import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, Check, ImagePlus, ShieldAlert, Sparkles, Trash2, X } from 'lucide-react';
import { addDaysToDateKey, formatShortDate, getChallengeDayNumber } from '../lib/challengeUtils';
import { saveCheckInPost } from '../lib/challengeService';
import { compressImageFile } from '../lib/photoUtils';
import type {
  Challenge,
  ChallengeMember,
  CheckInMood,
  CheckInPost,
  CheckInStatus,
  CheckInTag,
  DailyPhoto,
} from '../lib/types';
import {
  ALLOWED_TAGS,
  LIMITS,
  MOOD_LABELS,
  STATUS_META,
  TAG_LABELS,
} from '../lib/validation';

interface CheckInModalProps {
  open: boolean;
  onClose: () => void;
  challenge: Challenge;
  member: ChallengeMember;
  userPosts: CheckInPost[];
  userPhotos: DailyPhoto[];
  initialDay?: number;
}

const STATUS_OPTIONS: CheckInStatus[] = ['clean', 'resisted', 'slipped'];
const MOOD_OPTIONS: CheckInMood[] = ['great', 'calm', 'tough', 'tempted'];

export function CheckInModal({
  open,
  onClose,
  challenge,
  member,
  userPosts,
  userPhotos,
  initialDay,
}: CheckInModalProps) {
  const defaultDay = initialDay || getChallengeDayNumber(challenge.startDate, challenge.durationDays);
  const [dayNumber, setDayNumber] = useState(defaultDay);
  const [status, setStatus] = useState<CheckInStatus>('clean');
  const [mood, setMood] = useState<CheckInMood>('great');
  const [note, setNote] = useState('');
  const [tags, setTags] = useState<CheckInTag[]>([]);

  // Photo state
  const [existingPhoto, setExistingPhoto] = useState<DailyPhoto | null>(null);
  const [newPhotoDataUrl, setNewPhotoDataUrl] = useState<string | null>(null);
  const [photoCaption, setPhotoCaption] = useState('');
  const [removePhoto, setRemovePhoto] = useState(false);
  const [compressing, setCompressing] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const hydrateForDay = (targetDay: number) => {
    const existingPost = userPosts.find((p) => p.dayNumber === targetDay);
    const existingPh = userPhotos.find((ph) => ph.dayNumber === targetDay) || null;
    if (existingPost) {
      setStatus(existingPost.status);
      setMood(existingPost.mood);
      setNote(existingPost.note);
      setTags(existingPost.tags || []);
    } else {
      setStatus('clean');
      setMood('great');
      setNote('');
      setTags([]);
    }
    setExistingPhoto(existingPh);
    setNewPhotoDataUrl(null);
    setPhotoCaption(existingPh?.caption || '');
    setRemovePhoto(false);
    setError('');
  };

  useEffect(() => {
    if (!open) return;
    const targetDay = initialDay || getChallengeDayNumber(challenge.startDate, challenge.durationDays);
    setDayNumber(targetDay);
    hydrateForDay(targetDay);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialDay, challenge.startDate, challenge.durationDays]);

  if (!open) return null;

  const existingForDay = userPosts.find((p) => p.dayNumber === dayNumber);
  const dateKey = addDaysToDateKey(challenge.startDate, dayNumber - 1);
  const previewSrc = newPhotoDataUrl || (!removePhoto ? existingPhoto?.imageDataUrl : null);

  const handleDayChange = (nextDay: number) => {
    const clamped = Math.max(1, Math.min(challenge.durationDays, nextDay));
    setDayNumber(clamped);
    hydrateForDay(clamped);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCompressing(true);
    setError('');
    try {
      const compressed = await compressImageFile(file);
      setNewPhotoDataUrl(compressed);
      setRemovePhoto(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar a foto.');
    } finally {
      setCompressing(false);
    }
  };

  const toggleTag = (tag: CheckInTag) => {
    setTags((prev) => {
      if (prev.includes(tag)) return prev.filter((t) => t !== tag);
      if (prev.length >= LIMITS.tagsMax) return prev;
      return [...prev, tag];
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await saveCheckInPost({
        challenge,
        member,
        dayNumber,
        status,
        mood,
        note,
        tags,
        existingUserPosts: userPosts,
        photoDataUrl: newPhotoDataUrl,
        photoCaption: previewSrc ? photoCaption : undefined,
        hadPhotoBefore: Boolean(existingPhoto),
        removePhoto,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível publicar seu check-in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#16211A]/45 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkin-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-2xl border border-[#E3E7DF] shadow-xl">
        <div className="sm:hidden w-10 h-1 bg-[#D6DBD1] rounded-full mx-auto mt-3" />

        <div className="flex items-center justify-between gap-4 px-6 pt-5 pb-4 border-b border-[#E3E7DF]">
          <div>
            <h2 id="checkin-modal-title" className="font-display text-xl font-bold text-[#16211A]">
              {existingForDay ? `Editar Dia ${dayNumber}` : `Check-in do Dia ${dayNumber}`}
            </h2>
            <p className="text-xs text-[#5A675E] mt-0.5 tabular-nums">
              {formatShortDate(dateKey)} · {challenge.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-[#5A675E] hover:text-[#16211A] hover:bg-[#EEF0EB] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Day selector */}
          <div className="flex items-center justify-between gap-4">
            <label htmlFor="checkin-day-select" className="text-sm font-medium text-[#16211A]">
              Dia do desafio
            </label>
            <select
              id="checkin-day-select"
              value={dayNumber}
              onChange={(e) => handleDayChange(Number(e.target.value))}
              className="px-3 py-2 min-h-[40px] rounded-xl border border-[#E3E7DF] bg-[#F6F7F4] text-sm font-medium text-[#16211A] focus:outline-none focus:ring-2 focus:ring-[#176B4B] tabular-nums"
            >
              {Array.from({ length: challenge.durationDays }, (_, idx) => idx + 1).map((d) => {
                const dk = addDaysToDateKey(challenge.startDate, d - 1);
                const done = userPosts.some((p) => p.dayNumber === d);
                return (
                  <option key={d} value={d}>
                    Dia {d} — {formatShortDate(dk)}
                    {done ? ' (registrado)' : ''}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Status selection */}
          <div>
            <p className="text-sm font-medium text-[#16211A] mb-2.5">Como você foi hoje?</p>
            <div className="grid grid-cols-1 gap-2.5">
              {STATUS_OPTIONS.map((opt) => {
                const meta = STATUS_META[opt];
                const selected = status === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setStatus(opt)}
                    className={`flex items-center justify-between gap-3 px-4 py-3 min-h-[56px] rounded-xl border text-left transition-colors cursor-pointer ${
                      selected
                        ? `${meta.surfaceClass} ${meta.textClass}`
                        : 'bg-[#F6F7F4] border-[#E3E7DF] text-[#16211A] hover:bg-[#EEF0EB]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="shrink-0">
                        {opt === 'clean' && <Check className="w-5 h-5" />}
                        {opt === 'resisted' && <Sparkles className="w-5 h-5" />}
                        {opt === 'slipped' && <ShieldAlert className="w-5 h-5" />}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">{meta.label}</p>
                        <p className="text-xs opacity-80 truncate">{meta.description}</p>
                      </div>
                    </div>
                    <span
                      aria-hidden="true"
                      className={`w-4 h-4 rounded-full border shrink-0 flex items-center justify-center ${
                        selected ? 'border-current bg-current' : 'border-[#C5CCC0]'
                      }`}
                    >
                      {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Daily Progress Photo */}
          <div>
            <div className="flex items-baseline justify-between mb-2">
              <p className="text-sm font-medium text-[#16211A]">
                Foto do Dia {dayNumber}{' '}
                <span className="font-normal text-[#5A675E]">(para sua linha do tempo)</span>
              </p>
            </div>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="user"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />

            {previewSrc ? (
              <div className="space-y-2.5">
                <div className="relative rounded-xl overflow-hidden border border-[#E3E7DF] bg-[#EEF0EB]">
                  <img
                    src={previewSrc}
                    alt={`Prévia da foto do Dia ${dayNumber}`}
                    className="w-full max-h-64 object-cover"
                  />
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="px-2.5 py-1.5 rounded-lg bg-[#16211A]/75 hover:bg-[#16211A] text-white text-xs font-medium backdrop-blur-sm transition-colors cursor-pointer"
                    >
                      Trocar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewPhotoDataUrl(null);
                        setRemovePhoto(true);
                        setPhotoCaption('');
                      }}
                      aria-label="Remover foto"
                      className="p-1.5 rounded-lg bg-[#8F2D2D]/85 hover:bg-[#8F2D2D] text-white backdrop-blur-sm transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  maxLength={LIMITS.photoCaptionMax}
                  value={photoCaption}
                  onChange={(e) => setPhotoCaption(e.target.value)}
                  placeholder="Legenda curta (ex.: selfie da manhã ou café sem açúcar)"
                  className="w-full px-3.5 py-2 min-h-[40px] rounded-xl border border-[#E3E7DF] bg-[#F6F7F4] text-sm text-[#16211A] placeholder:text-[#5A675E]/70 focus:outline-none focus:ring-2 focus:ring-[#176B4B]"
                />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={compressing}
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-1.5 px-4 py-4 min-h-[76px] rounded-xl border border-dashed border-[#C5CCC0] bg-[#F6F7F4] hover:bg-[#E6F2EC]/60 hover:border-[#176B4B]/50 text-[#16211A] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Camera className="w-5 h-5 text-[#176B4B]" />
                  <span className="text-xs font-medium">
                    {compressing ? 'Preparando...' : 'Tirar foto'}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={compressing}
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-1.5 px-4 py-4 min-h-[76px] rounded-xl border border-dashed border-[#C5CCC0] bg-[#F6F7F4] hover:bg-[#E6F2EC]/60 hover:border-[#176B4B]/50 text-[#16211A] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <ImagePlus className="w-5 h-5 text-[#176B4B]" />
                  <span className="text-xs font-medium">
                    {compressing ? 'Preparando...' : 'Escolher da galeria'}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Mood */}
          <div>
            <p className="text-sm font-medium text-[#16211A] mb-2">Como se sentiu?</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {MOOD_OPTIONS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMood(m)}
                  className={`px-3 py-2 min-h-[40px] rounded-xl border text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    mood === m
                      ? 'bg-[#16211A] border-[#16211A] text-white'
                      : 'bg-white border-[#E3E7DF] text-[#5A675E] hover:text-[#16211A] hover:bg-[#F6F7F4]'
                  }`}
                >
                  {MOOD_LABELS[m]}
                </button>
              ))}
            </div>
          </div>

          {/* Note */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="checkin-note" className="text-sm font-medium text-[#16211A]">
                Conte para a turma como foi
              </label>
              <span className="text-xs text-[#5A675E] tabular-nums">
                {note.length}/{LIMITS.noteMax}
              </span>
            </div>
            <textarea
              id="checkin-note"
              rows={3}
              maxLength={LIMITS.noteMax}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                status === 'slipped'
                  ? 'Sem culpa! Conta o que aconteceu e qual é o plano para amanhã...'
                  : 'Ex.: Tomei café puro de manhã e no lanche da tarde fui de manga bem gelada...'
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E7DF] bg-[#F6F7F4] text-sm text-[#16211A] placeholder:text-[#5A675E]/70 focus:outline-none focus:ring-2 focus:ring-[#176B4B] resize-none leading-relaxed"
            />
          </div>

          {/* Tags */}
          <div>
            <p className="text-sm font-medium text-[#16211A] mb-2">
              Destaques do dia <span className="font-normal text-[#5A675E]">(até 3)</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {ALLOWED_TAGS.map((tag) => {
                const active = tags.includes(tag);
                const disabled = !active && tags.length >= LIMITS.tagsMax;
                return (
                  <button
                    key={tag}
                    type="button"
                    disabled={disabled}
                    onClick={() => toggleTag(tag)}
                    className={`px-3 py-1.5 min-h-[36px] rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      active
                        ? 'bg-[#E6F2EC] border-[#176B4B]/40 text-[#11533A]'
                        : 'bg-white border-[#E3E7DF] text-[#5A675E] hover:text-[#16211A]'
                    }`}
                  >
                    {TAG_LABELS[tag]}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p className="text-sm text-[#8F2D2D]" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E3E7DF]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-medium text-[#5A675E] hover:text-[#16211A] hover:bg-[#EEF0EB] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting || compressing}
              className="px-6 py-2.5 min-h-[44px] rounded-xl bg-[#176B4B] hover:bg-[#11533A] disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              {submitting
                ? 'Salvando...'
                : existingForDay
                  ? 'Salvar alterações'
                  : 'Publicar check-in'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
