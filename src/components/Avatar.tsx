import { useState } from 'react';
import { getInitials } from '../lib/challengeUtils';

interface AvatarProps {
  name: string;
  photoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
} as const;

const TONE_CLASSES = [
  'bg-[#E6F2EC] text-[#11533A]',
  'bg-[#E7EEF2] text-[#244659]',
  'bg-[#F1EDE4] text-[#5B4A2D]',
  'bg-[#EAEBF2] text-[#353A5E]',
  'bg-[#EBF0E8] text-[#354E2A]',
] as const;

function pickTone(name: string): string {
  let sum = 0;
  for (let i = 0; i < name.length; i++) {
    sum += name.charCodeAt(i);
  }
  return TONE_CLASSES[sum % TONE_CLASSES.length];
}

export function Avatar({ name, photoUrl, size = 'md' }: AvatarProps) {
  const [failed, setFailed] = useState(false);

  if (photoUrl && !failed) {
    return (
      <img
        src={photoUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover shrink-0 border border-[#E3E7DF]`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${SIZE_CLASSES[size]} ${pickTone(name)} rounded-full flex items-center justify-center font-semibold shrink-0 select-none`}
    >
      {getInitials(name)}
    </div>
  );
}
