import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  addDaysToDateKey,
  computeMemberStats,
  generateInviteCode,
  generateSlugId,
} from './challengeUtils';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  Challenge,
  ChallengeInvite,
  ChallengeMember,
  CheckInMood,
  CheckInPost,
  CheckInStatus,
  CheckInTag,
  ReactionType,
  UserChallengeItem,
  UserProfile,
} from './types';
import {
  LIMITS,
  PATTERNS,
  sanitizeOptionalUrl,
  sanitizeTags,
  sanitizeText,
} from './validation';

export async function ensureUserProfile(
  uid: string,
  displayName: string,
  email?: string | null,
  photoUrl?: string | null,
): Promise<UserProfile> {
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const cleanName = sanitizeText(displayName || 'Amigo', LIMITS.displayNameMax) || 'Amigo';
    const cleanPhoto = sanitizeOptionalUrl(photoUrl);
    const cleanEmail = email ? sanitizeText(email, LIMITS.emailMax) : undefined;
    const payload: Record<string, unknown> = {
      userId: uid,
      displayName: cleanName,
      defaultMotivation: '',
      updatedAt: serverTimestamp(),
    };
    if (cleanPhoto) payload.photoUrl = cleanPhoto;
    if (cleanEmail) payload.email = cleanEmail;
    await setDoc(ref, payload);
    const fresh = await getDoc(ref);
    return fresh.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: { displayName: string; defaultMotivation: string; photoUrl?: string | null },
): Promise<void> {
  const ref = doc(db, 'users', uid);
  const cleanName = sanitizeText(updates.displayName, LIMITS.displayNameMax);
  if (!cleanName) {
    throw new Error('Escolha um nome para aparecer no grupo.');
  }
  const cleanMotivation = sanitizeText(updates.defaultMotivation, LIMITS.motivationMax);
  const cleanPhoto = sanitizeOptionalUrl(updates.photoUrl);
  const payload: Record<string, unknown> = {
    displayName: cleanName,
    defaultMotivation: cleanMotivation,
    updatedAt: serverTimestamp(),
  };
  if (cleanPhoto) payload.photoUrl = cleanPhoto;
  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function fetchUserChallengeList(uid: string): Promise<UserChallengeItem[]> {
  const path = `userChallenges/${uid}/items`;
  try {
    const q = query(collection(db, path), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserChallengeItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createChallengeGroup(params: {
  uid: string;
  displayName: string;
  photoUrl?: string | null;
  motivation: string;
  title: string;
  description: string;
  rules: string;
  startDate: string;
  durationDays?: number;
}): Promise<{ challengeId: string; inviteCode: string }> {
  const cleanTitle = sanitizeText(params.title, LIMITS.titleMax);
  if (cleanTitle.length < LIMITS.titleMin) {
    throw new Error('O nome do desafio precisa ter pelo menos 2 caracteres.');
  }
  if (!PATTERNS.dateKey.test(params.startDate)) {
    throw new Error('Data de início inválida.');
  }
  const durationDays = Math.max(
    LIMITS.durationMin,
    Math.min(LIMITS.durationMax, Math.round(params.durationDays || 30)),
  );
  const cleanDescription = sanitizeText(params.description, LIMITS.descriptionMax);
  const cleanRules = sanitizeText(params.rules, LIMITS.rulesMax);
  const cleanName = sanitizeText(params.displayName || 'Amigo', LIMITS.displayNameMax) || 'Amigo';
  const cleanMotivation = sanitizeText(params.motivation, LIMITS.motivationMax);
  const cleanPhoto = sanitizeOptionalUrl(params.photoUrl);

  // Pick a unique invite code
  let inviteCode = generateInviteCode();
  for (let attempt = 0; attempt < 5; attempt++) {
    const inviteSnap = await getDoc(doc(db, 'challengeInvites', inviteCode));
    if (!inviteSnap.exists()) break;
    inviteCode = generateInviteCode();
  }

  const challengeId = generateSlugId('desafio');
  const batch = writeBatch(db);

  batch.set(doc(db, 'challenges', challengeId), {
    title: cleanTitle,
    description: cleanDescription,
    rules: cleanRules,
    startDate: params.startDate,
    durationDays,
    inviteCode,
    createdBy: params.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'challengeInvites', inviteCode), {
    inviteCode,
    challengeId,
    title: cleanTitle,
    createdBy: params.uid,
    createdAt: serverTimestamp(),
  });

  const memberPayload: Record<string, unknown> = {
    userId: params.uid,
    displayName: cleanName,
    role: 'owner',
    inviteCode,
    motivation: cleanMotivation,
    cleanDays: 0,
    resistedDays: 0,
    slippedDays: 0,
    currentStreak: 0,
    bestStreak: 0,
    totalCheckIns: 0,
    cheersGiven: 0,
    lastCheckInDate: '',
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanPhoto) memberPayload.photoUrl = cleanPhoto;
  batch.set(doc(db, 'challenges', challengeId, 'members', params.uid), memberPayload);

  batch.set(doc(db, 'userChallenges', params.uid, 'items', challengeId), {
    challengeId,
    title: cleanTitle,
    inviteCode,
    role: 'owner',
    startDate: params.startDate,
    joinedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { challengeId, inviteCode };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `challenges/${challengeId}`);
  }
}

export async function lookupChallengeByInvite(rawCode: string): Promise<ChallengeInvite | null> {
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!PATTERNS.inviteCode.test(code)) {
    throw new Error('O código de convite tem 6 letras ou números.');
  }
  try {
    const snap = await getDoc(doc(db, 'challengeInvites', code));
    if (!snap.exists()) return null;
    return snap.data() as ChallengeInvite;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `challengeInvites/${code}`);
  }
}

export async function joinChallengeByInvite(params: {
  uid: string;
  displayName: string;
  photoUrl?: string | null;
  motivation: string;
  inviteCode: string;
}): Promise<{ challengeId: string; title: string }> {
  const code = params.inviteCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const invite = await lookupChallengeByInvite(code);
  if (!invite) {
    throw new Error('Código não encontrado. Confira com quem te convidou.');
  }

  const existingItemRef = doc(db, 'userChallenges', params.uid, 'items', invite.challengeId);
  const existingItemSnap = await getDoc(existingItemRef);
  if (existingItemSnap.exists()) {
    return { challengeId: invite.challengeId, title: invite.title };
  }

  const cleanName = sanitizeText(params.displayName || 'Amigo', LIMITS.displayNameMax) || 'Amigo';
  const cleanMotivation = sanitizeText(params.motivation, LIMITS.motivationMax);
  const cleanPhoto = sanitizeOptionalUrl(params.photoUrl);

  // First create member doc (required by userChallenges rule's existsAfter) and index doc in one batch
  const batch = writeBatch(db);
  const memberPayload: Record<string, unknown> = {
    userId: params.uid,
    displayName: cleanName,
    role: 'member',
    inviteCode: code,
    motivation: cleanMotivation,
    cleanDays: 0,
    resistedDays: 0,
    slippedDays: 0,
    currentStreak: 0,
    bestStreak: 0,
    totalCheckIns: 0,
    cheersGiven: 0,
    lastCheckInDate: '',
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanPhoto) memberPayload.photoUrl = cleanPhoto;
  batch.set(doc(db, 'challenges', invite.challengeId, 'members', params.uid), memberPayload);

  // We need startDate from parent challenge — fetch challenge only after checking invite?
  // Wait: rules allow `get` on challenge only after member exists. We store today as fallback
  // and refresh startDate right after commit!
  const todayFallback = new Date().toISOString().slice(0, 10);
  batch.set(existingItemRef, {
    challengeId: invite.challengeId,
    title: invite.title,
    inviteCode: code,
    role: 'member',
    startDate: todayFallback,
    joinedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    // Now that we are a member, read the parent challenge and sync startDate & title on our index doc
    const challengeSnap = await getDoc(doc(db, 'challenges', invite.challengeId));
    if (challengeSnap.exists()) {
      const ch = challengeSnap.data() as Omit<Challenge, 'id'>;
      await updateDoc(existingItemRef, {
        title: ch.title,
        startDate: ch.startDate,
      });
    }
    return { challengeId: invite.challengeId, title: invite.title };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `challenges/${invite.challengeId}/members/${params.uid}`);
  }
}

export async function updateChallengeDetails(
  challengeId: string,
  uid: string,
  updates: { title: string; description: string; rules: string; startDate: string; durationDays: number },
): Promise<void> {
  const cleanTitle = sanitizeText(updates.title, LIMITS.titleMax);
  if (cleanTitle.length < LIMITS.titleMin) {
    throw new Error('O nome do desafio precisa ter pelo menos 2 caracteres.');
  }
  const cleanDescription = sanitizeText(updates.description, LIMITS.descriptionMax);
  const cleanRules = sanitizeText(updates.rules, LIMITS.rulesMax);
  if (!PATTERNS.dateKey.test(updates.startDate)) {
    throw new Error('Data de início inválida.');
  }
  const durationDays = Math.max(
    LIMITS.durationMin,
    Math.min(LIMITS.durationMax, Math.round(updates.durationDays)),
  );

  const batch = writeBatch(db);
  batch.update(doc(db, 'challenges', challengeId), {
    title: cleanTitle,
    description: cleanDescription,
    rules: cleanRules,
    startDate: updates.startDate,
    durationDays,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'userChallenges', uid, 'items', challengeId), {
    title: cleanTitle,
    startDate: updates.startDate,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `challenges/${challengeId}`);
  }
}

export async function updateMemberProfile(
  challengeId: string,
  uid: string,
  updates: { displayName: string; motivation: string; photoUrl?: string | null },
): Promise<void> {
  const cleanName = sanitizeText(updates.displayName, LIMITS.displayNameMax);
  if (!cleanName) {
    throw new Error('Escolha um nome para aparecer no grupo.');
  }
  const cleanMotivation = sanitizeText(updates.motivation, LIMITS.motivationMax);
  const cleanPhoto = sanitizeOptionalUrl(updates.photoUrl);
  const payload: Record<string, unknown> = {
    displayName: cleanName,
    motivation: cleanMotivation,
    updatedAt: serverTimestamp(),
  };
  if (cleanPhoto) payload.photoUrl = cleanPhoto;
  try {
    await updateDoc(doc(db, 'challenges', challengeId, 'members', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `challenges/${challengeId}/members/${uid}`);
  }
}

export async function leaveChallengeGroup(challengeId: string, uid: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'challenges', challengeId, 'members', uid));
  batch.delete(doc(db, 'userChallenges', uid, 'items', challengeId));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `challenges/${challengeId}/members/${uid}`);
  }
}

export async function saveCheckInPost(params: {
  challenge: Challenge;
  member: ChallengeMember;
  dayNumber: number;
  status: CheckInStatus;
  mood: CheckInMood;
  note: string;
  tags: CheckInTag[];
  existingUserPosts: CheckInPost[];
  photoDataUrl?: string | null;
  photoCaption?: string;
  hadPhotoBefore?: boolean;
  removePhoto?: boolean;
}): Promise<void> {
  const { challenge, member, dayNumber, status, mood, existingUserPosts } = params;
  const clampedDay = Math.max(1, Math.min(challenge.durationDays, Math.round(dayNumber)));
  const dateKey = addDaysToDateKey(challenge.startDate, clampedDay - 1);
  const cleanNote = sanitizeText(params.note, LIMITS.noteMax);
  const cleanTags = sanitizeTags(params.tags);
  const cleanName = sanitizeText(member.displayName, LIMITS.displayNameMax) || 'Amigo';
  const cleanPhoto = sanitizeOptionalUrl(member.photoUrl);
  const cleanCaption = sanitizeText(params.photoCaption || '', LIMITS.photoCaptionMax);

  const postId = `${member.userId}_d${clampedDay}`;
  const existingPost = existingUserPosts.find((p) => p.id === postId || p.dayNumber === clampedDay);

  const validNewPhoto =
    typeof params.photoDataUrl === 'string' &&
    params.photoDataUrl.length >= 32 &&
    params.photoDataUrl.length <= LIMITS.photoDataUrlMax &&
    /^data:image\/(jpeg|webp|png);base64,/.test(params.photoDataUrl)
      ? params.photoDataUrl
      : null;

  const finalHasPhoto = params.removePhoto
    ? false
    : Boolean(validNewPhoto || params.hadPhotoBefore || existingPost?.hasPhoto);

  const syntheticUpdatedPost: CheckInPost = {
    id: postId,
    challengeId: challenge.id,
    authorId: member.userId,
    authorName: cleanName,
    authorPhotoUrl: cleanPhoto,
    dayNumber: clampedDay,
    dateKey,
    status,
    mood,
    note: cleanNote,
    tags: cleanTags,
    hasPhoto: finalHasPhoto,
    createdAt: (existingPost?.createdAt || ({} as Timestamp)),
    updatedAt: ({} as Timestamp),
  };

  const mergedPosts = [
    ...existingUserPosts.filter((p) => p.dayNumber !== clampedDay),
    syntheticUpdatedPost,
  ];
  const stats = computeMemberStats(mergedPosts);

  const batch = writeBatch(db);
  const postRef = doc(db, 'challenges', challenge.id, 'posts', postId);
  const photoRef = doc(db, 'challenges', challenge.id, 'photos', postId);

  if (existingPost) {
    const updatePayload: Record<string, unknown> = {
      authorName: cleanName,
      dateKey,
      status,
      mood,
      note: cleanNote,
      tags: cleanTags,
      hasPhoto: finalHasPhoto,
      updatedAt: serverTimestamp(),
    };
    if (cleanPhoto) updatePayload.authorPhotoUrl = cleanPhoto;
    batch.update(postRef, updatePayload);
  } else {
    const createPayload: Record<string, unknown> = {
      challengeId: challenge.id,
      authorId: member.userId,
      authorName: cleanName,
      dayNumber: clampedDay,
      dateKey,
      status,
      mood,
      note: cleanNote,
      tags: cleanTags,
      hasPhoto: finalHasPhoto,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (cleanPhoto) createPayload.authorPhotoUrl = cleanPhoto;
    batch.set(postRef, createPayload);
  }

  if (params.removePhoto && (params.hadPhotoBefore || existingPost?.hasPhoto)) {
    batch.delete(photoRef);
  } else if (validNewPhoto) {
    if (params.hadPhotoBefore) {
      batch.update(photoRef, {
        authorName: cleanName,
        dateKey,
        imageDataUrl: validNewPhoto,
        caption: cleanCaption,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(photoRef, {
        challengeId: challenge.id,
        postId,
        authorId: member.userId,
        authorName: cleanName,
        dayNumber: clampedDay,
        dateKey,
        imageDataUrl: validNewPhoto,
        caption: cleanCaption,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } else if (params.hadPhotoBefore && params.photoCaption !== undefined) {
    batch.update(photoRef, {
      authorName: cleanName,
      dateKey,
      caption: cleanCaption,
      updatedAt: serverTimestamp(),
    });
  }

  batch.update(doc(db, 'challenges', challenge.id, 'members', member.userId), {
    cleanDays: stats.cleanDays,
    resistedDays: stats.resistedDays,
    slippedDays: stats.slippedDays,
    currentStreak: stats.currentStreak,
    bestStreak: stats.bestStreak,
    totalCheckIns: stats.totalCheckIns,
    lastCheckInDate: stats.lastCheckInDate,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `challenges/${challenge.id}/posts/${postId}`);
  }
}

export async function deleteCheckInPost(params: {
  challengeId: string;
  post: CheckInPost;
  currentUserId: string;
  existingUserPosts: CheckInPost[];
  hasPhotoDoc?: boolean;
}): Promise<void> {
  const { challengeId, post, currentUserId, existingUserPosts, hasPhotoDoc } = params;
  const batch = writeBatch(db);
  batch.delete(doc(db, 'challenges', challengeId, 'posts', post.id));
  if (post.hasPhoto || hasPhotoDoc) {
    batch.delete(doc(db, 'challenges', challengeId, 'photos', post.id));
  }

  if (post.authorId === currentUserId) {
    const remaining = existingUserPosts.filter((p) => p.id !== post.id);
    const stats = computeMemberStats(remaining);
    batch.update(doc(db, 'challenges', challengeId, 'members', currentUserId), {
      cleanDays: stats.cleanDays,
      resistedDays: stats.resistedDays,
      slippedDays: stats.slippedDays,
      currentStreak: stats.currentStreak,
      bestStreak: stats.bestStreak,
      totalCheckIns: stats.totalCheckIns,
      lastCheckInDate: stats.lastCheckInDate,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `challenges/${challengeId}/posts/${post.id}`);
  }
}

export async function togglePostReaction(params: {
  challengeId: string;
  postId: string;
  member: ChallengeMember;
  type: ReactionType;
  existingReactionType?: ReactionType;
}): Promise<void> {
  const { challengeId, postId, member, type, existingReactionType } = params;
  const reactionId = `${postId}_${member.userId}`;
  const reactionRef = doc(db, 'challenges', challengeId, 'reactions', reactionId);
  const memberRef = doc(db, 'challenges', challengeId, 'members', member.userId);
  const cleanName = sanitizeText(member.displayName, LIMITS.displayNameMax) || 'Amigo';

  const batch = writeBatch(db);

  if (existingReactionType === type) {
    batch.delete(reactionRef);
    batch.update(memberRef, {
      cheersGiven: Math.max(0, member.cheersGiven - 1),
      updatedAt: serverTimestamp(),
    });
  } else if (existingReactionType) {
    batch.update(reactionRef, {
      type,
      userName: cleanName,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(reactionRef, {
      challengeId,
      postId,
      userId: member.userId,
      userName: cleanName,
      type,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(memberRef, {
      cheersGiven: Math.min(LIMITS.cheersMax, member.cheersGiven + 1),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `challenges/${challengeId}/reactions/${reactionId}`);
  }
}

export async function addPostComment(params: {
  challengeId: string;
  postId: string;
  member: ChallengeMember;
  text: string;
}): Promise<void> {
  const cleanText = sanitizeText(params.text, LIMITS.commentMax);
  if (!cleanText) {
    throw new Error('Escreva uma mensagem de incentivo.');
  }
  const cleanName = sanitizeText(params.member.displayName, LIMITS.displayNameMax) || 'Amigo';
  const cleanPhoto = sanitizeOptionalUrl(params.member.photoUrl);
  const commentId = generateSlugId('c');
  const commentRef = doc(db, 'challenges', params.challengeId, 'comments', commentId);
  const memberRef = doc(db, 'challenges', params.challengeId, 'members', params.member.userId);

  const payload: Record<string, unknown> = {
    challengeId: params.challengeId,
    postId: params.postId,
    authorId: params.member.userId,
    authorName: cleanName,
    text: cleanText,
    createdAt: serverTimestamp(),
  };
  if (cleanPhoto) payload.authorPhotoUrl = cleanPhoto;

  const batch = writeBatch(db);
  batch.set(commentRef, payload);
  batch.update(memberRef, {
    cheersGiven: Math.min(LIMITS.cheersMax, params.member.cheersGiven + 1),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `challenges/${params.challengeId}/comments/${commentId}`);
  }
}

export async function deletePostComment(challengeId: string, commentId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'challenges', challengeId, 'comments', commentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `challenges/${challengeId}/comments/${commentId}`);
  }
}
