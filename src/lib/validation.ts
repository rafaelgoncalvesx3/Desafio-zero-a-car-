import type { CheckInMood, CheckInStatus, CheckInTag, ReactionType } from './types';

export const LIMITS = {
  idMax: 128,
  displayNameMin: 1,
  displayNameMax: 60,
  photoUrlMax: 500,
  emailMax: 120,
  motivationMax: 240,
  titleMin: 2,
  titleMax: 80,
  descriptionMax: 300,
  rulesMax: 500,
  noteMax: 600,
  commentMin: 1,
  commentMax: 300,
  tagsMax: 3,
  photoCaptionMax: 140,
  photoDataUrlMax: 240000,
  durationMin: 7,
  durationMax: 90,
  cheersMax: 5000,
} as const;

export const PATTERNS = {
  id: /^[a-zA-Z0-9_-]+$/,
  inviteCode: /^[A-Z0-9]{6}$/,
  dateKey: /^\d{4}-\d{2}-\d{2}$/,
} as const;

export const ALLOWED_TAGS: CheckInTag[] = [
  'cafe_sem_acucar',
  'fruta_no_lugar',
  'agua_com_gas',
  'festa_evento',
  'recompensa',
  'dica_boa',
];

export const TAG_LABELS: Record<CheckInTag, string> = {
  cafe_sem_acucar: 'Café sem açúcar',
  fruta_no_lugar: 'Fruta no lugar',
  agua_com_gas: 'Água com gás',
  festa_evento: 'Festa / evento',
  recompensa: 'Vitória do dia',
  dica_boa: 'Dica boa',
};

export const STATUS_META: Record<
  CheckInStatus,
  { label: string; shortLabel: string; description: string; surfaceClass: string; textClass: string }
> = {
  clean: {
    label: 'Dia sem açúcar',
    shortLabel: 'Sem açúcar',
    description: 'Cumpri 100% do desafio hoje',
    surfaceClass: 'bg-[#E6F2EC] border-[#C5E0D3]',
    textClass: 'text-[#11533A]',
  },
  resisted: {
    label: 'Venci a vontade',
    shortLabel: 'Resisti',
    description: 'Bateu vontade forte, mas segurei firme',
    surfaceClass: 'bg-[#FBF1DF] border-[#EBD5AE]',
    textClass: 'text-[#8C5A0D]',
  },
  slipped: {
    label: 'Escorreguei hoje',
    shortLabel: 'Escorreguei',
    description: 'Comi açúcar, mas continuo no grupo amanhã',
    surfaceClass: 'bg-[#F9EAEA] border-[#E8CACA]',
    textClass: 'text-[#8F2D2D]',
  },
};

export const MOOD_LABELS: Record<CheckInMood, string> = {
  great: 'Ótimo',
  calm: 'Tranquilo',
  tough: 'Desafiador',
  tempted: 'Tentado',
};

export const REACTION_META: Record<ReactionType, { label: string; verb: string }> = {
  forca: { label: 'Força', verb: 'mandou força' },
  foco: { label: 'Foco', verb: 'mandou foco' },
  boa: { label: 'Boa!', verb: 'aplaudiu' },
  tmj: { label: 'Tmj', verb: 'tá junto' },
};

export const QUICK_REPLIES = [
  'Boa demais! Segue firme.',
  'Aguenta firme, amanhã melhora.',
  'Água com gás e limão salva muito!',
  'Tô nessa com você hoje.',
];

export function sanitizeText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function sanitizeOptionalUrl(value?: string | null): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > LIMITS.photoUrlMax) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function sanitizeTags(tags: CheckInTag[]): CheckInTag[] {
  const unique = Array.from(new Set(tags));
  return unique.filter((t) => ALLOWED_TAGS.includes(t)).slice(0, LIMITS.tagsMax);
}
