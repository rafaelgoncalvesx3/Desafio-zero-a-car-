import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import { CalendarDays, Home, Lightbulb, Trophy, Users } from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ChallengeSetupView } from './components/ChallengeSetupView';
import { CheckInModal } from './components/CheckInModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FeedView } from './components/FeedView';
import { GroupsView } from './components/GroupsView';
import { Header } from './components/Header';
import { LandingView } from './components/LandingView';
import { ProgressView } from './components/ProgressView';
import { RankingView } from './components/RankingView';
import { TipsView } from './components/TipsView';
import { getChallengeDayNumber } from './lib/challengeUtils';
import { db, handleFirestoreError, OperationType } from './lib/firebase';
import type {
  AppTab,
  Challenge,
  ChallengeMember,
  CheckInPost,
  DailyPhoto,
  PostComment,
  PostReaction,
  UserChallengeItem,
} from './lib/types';

const ACTIVE_CHALLENGE_KEY = 'zero30_active_challenge_id';

function readInitialInviteCode(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('convite') || '';
    return code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  } catch {
    return '';
  }
}

function readStoredChallengeId(): string {
  try {
    return localStorage.getItem(ACTIVE_CHALLENGE_KEY) || '';
  } catch {
    return '';
  }
}

function MainApp() {
  const { user, profile, authReady, signingIn, authError, signInWithGoogle, signOutUser } = useAuth();
  const [pendingInviteCode, setPendingInviteCode] = useState<string>(readInitialInviteCode);

  const [activeTab, setActiveTab] = useState<AppTab>('feed');
  const [userChallenges, setUserChallenges] = useState<UserChallengeItem[]>([]);
  const [challengesLoaded, setChallengesLoaded] = useState(false);
  const [activeChallengeId, setActiveChallengeId] = useState<string>(readStoredChallengeId);

  const [activeChallenge, setActiveChallenge] = useState<Challenge | null>(null);
  const [members, setMembers] = useState<ChallengeMember[]>([]);
  const [posts, setPosts] = useState<CheckInPost[]>([]);
  const [photos, setPhotos] = useState<DailyPhoto[]>([]);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [reactions, setReactions] = useState<PostReaction[]>([]);

  const [checkInOpen, setCheckInOpen] = useState(false);
  const [checkInDay, setCheckInDay] = useState<number | undefined>(undefined);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const uid = user?.uid;

  // Persist active challenge choice
  useEffect(() => {
    if (!activeChallengeId) return;
    try {
      localStorage.setItem(ACTIVE_CHALLENGE_KEY, activeChallengeId);
    } catch {
      // Ignore storage errors
    }
  }, [activeChallengeId]);

  // Listen to user's challenge membership index
  useEffect(() => {
    if (!authReady || !uid) {
      setUserChallenges([]);
      setChallengesLoaded(false);
      return;
    }
    const path = `userChallenges/${uid}/items`;
    const q = query(collection(db, path), limit(20));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => d.data() as UserChallengeItem);
        items.sort((a, b) => (b.joinedAt?.toMillis?.() || 0) - (a.joinedAt?.toMillis?.() || 0));
        setUserChallenges(items);
        setChallengesLoaded(true);

        setActiveChallengeId((prev) => {
          if (pendingInviteCode) return prev;
          if (prev && items.some((i) => i.challengeId === prev)) return prev;
          return items[0]?.challengeId || '';
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );
    return unsubscribe;
  }, [authReady, uid, pendingInviteCode]);

  // Check if user is actively in selected challenge before attaching group listeners
  const isSelectedMember = useMemo(
    () => Boolean(activeChallengeId && userChallenges.some((c) => c.challengeId === activeChallengeId)),
    [activeChallengeId, userChallenges],
  );

  // Attach group real-time listeners
  useEffect(() => {
    if (!authReady || !uid || !activeChallengeId || !isSelectedMember) {
      setActiveChallenge(null);
      setMembers([]);
      setPosts([]);
      setPhotos([]);
      setComments([]);
      setReactions([]);
      return;
    }

    const chPath = `challenges/${activeChallengeId}`;
    const unsubChallenge = onSnapshot(
      doc(db, chPath),
      (snap) => {
        if (snap.exists()) {
          setActiveChallenge({ id: snap.id, ...(snap.data() as Omit<Challenge, 'id'>) });
        } else {
          setActiveChallenge(null);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, chPath);
      },
    );

    const membersPath = `challenges/${activeChallengeId}/members`;
    const unsubMembers = onSnapshot(
      query(collection(db, membersPath), limit(50)),
      (snap) => {
        setMembers(snap.docs.map((d) => d.data() as ChallengeMember));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, membersPath);
      },
    );

    const postsPath = `challenges/${activeChallengeId}/posts`;
    const unsubPosts = onSnapshot(
      query(collection(db, postsPath), orderBy('createdAt', 'desc'), limit(100)),
      (snap) => {
        setPosts(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<CheckInPost, 'id'>),
          })),
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, postsPath);
      },
    );

    const photosPath = `challenges/${activeChallengeId}/photos`;
    const unsubPhotos = onSnapshot(
      query(collection(db, photosPath), orderBy('dayNumber', 'asc'), limit(150)),
      (snap) => {
        setPhotos(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<DailyPhoto, 'id'>),
          })),
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, photosPath);
      },
    );

    const commentsPath = `challenges/${activeChallengeId}/comments`;
    const unsubComments = onSnapshot(
      query(collection(db, commentsPath), orderBy('createdAt', 'asc'), limit(200)),
      (snap) => {
        setComments(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<PostComment, 'id'>),
          })),
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, commentsPath);
      },
    );

    const reactionsPath = `challenges/${activeChallengeId}/reactions`;
    const unsubReactions = onSnapshot(
      query(collection(db, reactionsPath), limit(300)),
      (snap) => {
        setReactions(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<PostReaction, 'id'>),
          })),
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, reactionsPath);
      },
    );

    return () => {
      unsubChallenge();
      unsubMembers();
      unsubPosts();
      unsubPhotos();
      unsubComments();
      unsubReactions();
    };
  }, [authReady, uid, activeChallengeId, isSelectedMember]);

  const currentMember = useMemo(
    () => members.find((m) => m.userId === uid) || null,
    [members, uid],
  );

  const userPosts = useMemo(
    () => posts.filter((p) => p.authorId === uid),
    [posts, uid],
  );

  const userPhotos = useMemo(
    () => photos.filter((ph) => ph.authorId === uid),
    [photos, uid],
  );

  const currentDay = activeChallenge
    ? getChallengeDayNumber(activeChallenge.startDate, activeChallenge.durationDays)
    : 1;

  const openCheckIn = (dayNumber?: number) => {
    setCheckInDay(dayNumber);
    setCheckInOpen(true);
  };

  const handleCopyInvite = async () => {
    if (!activeChallenge) return;
    const baseUrl = window.location.origin + window.location.pathname;
    const inviteUrl = `${baseUrl}?convite=${activeChallenge.inviteCode}`;
    const text = `Bora fazer o desafio "${activeChallenge.title}" comigo no Zero 30! Código: ${activeChallenge.inviteCode}\n${inviteUrl}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 2400);
    } catch {
      // Fallback copy via textarea if clipboard API is blocked
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 2400);
    }
  };

  const handleChallengeReady = (challengeId: string) => {
    setPendingInviteCode('');
    if (window.location.search.includes('convite=')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
    setActiveChallengeId(challengeId);
    setActiveTab('feed');
  };

  const hasActiveView = Boolean(user && activeChallenge && currentMember && !pendingInviteCode);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F7F4] flex items-center justify-center p-6">
        <p className="font-display text-lg font-semibold text-[#16211A]">Zero 30</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F7F4] text-[#16211A]">
      <Header
        isSignedIn={Boolean(user)}
        hasActiveChallenge={hasActiveView}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onPrimaryAction={() => {
          if (!user) {
            void signInWithGoogle();
          } else if (hasActiveView) {
            openCheckIn(currentDay);
          } else {
            setPendingInviteCode('');
          }
        }}
        primaryLabel={hasActiveView ? 'Check-in' : 'Novo desafio'}
      />

      {!user ? (
        <LandingView
          onSignIn={() => void signInWithGoogle()}
          signingIn={signingIn}
          authError={authError}
          pendingInviteCode={pendingInviteCode}
        />
      ) : !challengesLoaded ? (
        <div className="max-w-4xl mx-auto px-6 py-20 text-center text-sm text-[#5A675E]">
          Carregando seus desafios...
        </div>
      ) : userChallenges.length === 0 || pendingInviteCode ? (
        <ChallengeSetupView
          uid={user.uid}
          displayName={profile?.displayName || user.displayName || 'Amigo'}
          photoUrl={profile?.photoUrl || user.photoURL || undefined}
          defaultMotivation={profile?.defaultMotivation || ''}
          initialInviteCode={pendingInviteCode}
          onChallengeReady={handleChallengeReady}
        />
      ) : !activeChallenge || !currentMember ? (
        <div className="max-w-4xl mx-auto px-6 py-20 text-center text-sm text-[#5A675E]">
          Abrindo o grupo...
        </div>
      ) : (
        <>
          <main>
            {activeTab === 'feed' && (
              <FeedView
                challenge={activeChallenge}
                members={members}
                currentMember={currentMember}
                posts={posts}
                photos={photos}
                comments={comments}
                reactions={reactions}
                onOpenCheckIn={openCheckIn}
                onCopyInvite={() => void handleCopyInvite()}
                copiedInvite={copiedInvite}
                onNavigateTab={setActiveTab}
              />
            )}

            {activeTab === 'progress' && (
              <ProgressView
                challenge={activeChallenge}
                members={members}
                currentMember={currentMember}
                posts={posts}
                photos={photos}
                onOpenCheckIn={openCheckIn}
              />
            )}

            {activeTab === 'ranking' && (
              <RankingView
                challenge={activeChallenge}
                members={members}
                currentMember={currentMember}
                posts={posts}
                photos={photos}
              />
            )}

            {activeTab === 'tips' && <TipsView currentDay={currentDay} />}

            {activeTab === 'groups' && (
              <GroupsView
                uid={user.uid}
                photoUrl={profile?.photoUrl || user.photoURL || undefined}
                userChallenges={userChallenges}
                activeChallenge={activeChallenge}
                currentMember={currentMember}
                onSelectChallenge={(id) => {
                  setActiveChallengeId(id);
                  setActiveTab('feed');
                }}
                onCopyInvite={() => void handleCopyInvite()}
                copiedInvite={copiedInvite}
                onSignOut={() => void signOutUser()}
                onChallengeCreatedOrJoined={handleChallengeReady}
                onChallengeLeft={() => {
                  setActiveChallengeId('');
                  setActiveTab('groups');
                }}
              />
            )}
          </main>

          {/* Compact mobile bottom navigation (<= 56px to stay under 15% cap with 56px header) */}
          <nav
            aria-label="Navegação mobile"
            className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-[#F6F7F4]/95 backdrop-blur-md border-t border-[#E3E7DF] grid grid-cols-5 items-center pb-safe"
          >
            {(
              [
                { id: 'feed', label: 'Feed', Icon: Home },
                { id: 'progress', label: 'Progresso', Icon: CalendarDays },
                { id: 'ranking', label: 'Ranking', Icon: Trophy },
                { id: 'tips', label: 'Dicas', Icon: Lightbulb },
                { id: 'groups', label: 'Grupos', Icon: Users },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                    active ? 'text-[#176B4B]' : 'text-[#5A675E]'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" strokeWidth={active ? 2.4 : 1.9} />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          <CheckInModal
            open={checkInOpen}
            onClose={() => setCheckInOpen(false)}
            challenge={activeChallenge}
            member={currentMember}
            userPosts={userPosts}
            userPhotos={userPhotos}
            initialDay={checkInDay}
          />
        </>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <MainApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
