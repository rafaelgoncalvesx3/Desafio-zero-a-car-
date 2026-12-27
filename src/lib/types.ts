import { Timestamp } from 'firebase/firestore';

export type ChallengeRole = 'owner' | 'member';
export type CheckInStatus = 'clean' | 'resisted' | 'slipped';
export type CheckInMood = 'great' | 'calm' | 'tough' | 'tempted';
export type ReactionType = 'forca' | 'foco' | 'boa' | 'tmj';
export type CheckInTag =
  | 'cafe_sem_acucar'
  | 'fruta_no_lugar'
  | 'agua_com_gas'
  | 'festa_evento'
  | 'recompensa'
  | 'dica_boa';

export type AppTab = 'feed' | 'progress' | 'ranking' | 'tips' | 'groups';

export interface UserProfile {
  userId: string;
  displayName: string;
  photoUrl?: string;
  defaultMotivation?: string;
  email?: string;
  updatedAt: Timestamp;
}

export interface UserChallengeItem {
  challengeId: string;
  title: string;
  inviteCode: string;
  role: ChallengeRole;
  startDate: string;
  joinedAt: Timestamp;
}

export interface ChallengeInvite {
  inviteCode: string;
  challengeId: string;
  title: string;
  createdBy: string;
  createdAt: Timestamp;
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  rules: string;
  startDate: string;
  durationDays: number;
  inviteCode: string;
  createdBy: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ChallengeMember {
  userId: string;
  displayName: string;
  photoUrl?: string;
  role: ChallengeRole;
  inviteCode: string;
  motivation: string;
  cleanDays: number;
  resistedDays: number;
  slippedDays: number;
  currentStreak: number;
  bestStreak: number;
  totalCheckIns: number;
  cheersGiven: number;
  lastCheckInDate: string;
  joinedAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CheckInPost {
  id: string;
  challengeId: string;
  authorId: string;
  authorName: string;
  authorPhotoUrl?: string;
  dayNumber: number;
  dateKey: string;
  status: CheckInStatus;
  mood: CheckInMood;
  note: string;
  tags: CheckInTag[];
  hasPhoto?: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface DailyPhoto {
  id: string;
  challengeId: string;
  postId: string;
  authorId: string;
  authorName: string;
  dayNumber: number;
  dateKey: string;
  imageDataUrl: string;
  caption: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface PostComment {
  id: string;
  challengeId: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorPhotoUrl?: string;
  text: string;
  createdAt: Timestamp;
}

export interface PostReaction {
  id: string;
  challengeId: string;
  postId: string;
  userId: string;
  userName: string;
  type: ReactionType;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
