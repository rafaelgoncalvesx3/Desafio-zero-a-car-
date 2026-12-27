import { useEffect, useState, type FormEvent } from 'react';
import { Check, Copy, LogOut, Plus, UserCheck } from 'lucide-react';
import {
  leaveChallengeGroup,
  updateChallengeDetails,
  updateMemberProfile,
  updateUserProfile,
} from '../lib/challengeService';
import type { Challenge, ChallengeMember, UserChallengeItem } from '../lib/types';
import { LIMITS } from '../lib/validation';
import { formatShortDate } from '../lib/challengeUtils';
import { ChallengeSetupView } from './ChallengeSetupView';

interface GroupsViewProps {
  uid: string;
  photoUrl?: string;
  userChallenges: UserChallengeItem[];
  activeChallenge: Challenge;
  currentMember: ChallengeMember;
  onSelectChallenge: (challengeId: string) => void;
  onCopyInvite: () => void;
  copiedInvite: boolean;
  onSignOut: () => void;
  onChallengeCreatedOrJoined: (challengeId: string) => void;
  onChallengeLeft: () => void;
}

export function GroupsView({
  uid,
  photoUrl,
  userChallenges,
  activeChallenge,
  currentMember,
  onSelectChallenge,
  onCopyInvite,
  copiedInvite,
  onSignOut,
  onChallengeCreatedOrJoined,
  onChallengeLeft,
}: GroupsViewProps) {
  const [showNewGroupForm, setShowNewGroupForm] = useState(false);

  // Member profile editor
  const [displayName, setDisplayName] = useState(currentMember.displayName);
  const [motivation, setMotivation] = useState(currentMember.motivation);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState('');

  // Challenge settings editor (owner only)
  const isOwner = activeChallenge.createdBy === uid;
  const [title, setTitle] = useState(activeChallenge.title);
  const [description, setDescription] = useState(activeChallenge.description);
  const [rules, setRules] = useState(activeChallenge.rules);
  const [startDate, setStartDate] = useState(activeChallenge.startDate);
  const [durationDays, setDurationDays] = useState(activeChallenge.durationDays);
  const [savingChallenge, setSavingChallenge] = useState(false);
  const [challengeFeedback, setChallengeFeedback] = useState('');

  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setDisplayName(currentMember.displayName);
    setMotivation(currentMember.motivation);
  }, [currentMember.displayName, currentMember.motivation]);

  useEffect(() => {
    setTitle(activeChallenge.title);
    setDescription(activeChallenge.description);
    setRules(activeChallenge.rules);
    setStartDate(activeChallenge.startDate);
    setDurationDays(activeChallenge.durationDays);
  }, [activeChallenge]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileFeedback('');
    setError('');
    try {
      await Promise.all([
        updateMemberProfile(activeChallenge.id, uid, {
          displayName,
          motivation,
          photoUrl: currentMember.photoUrl || photoUrl,
        }),
        updateUserProfile(uid, {
          displayName,
          defaultMotivation: motivation,
          photoUrl: currentMember.photoUrl || photoUrl,
        }),
      ]);
      setProfileFeedback('Perfil atualizado.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar perfil.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveChallenge = async (e: FormEvent) => {
    e.preventDefault();
    setSavingChallenge(true);
    setChallengeFeedback('');
    setError('');
    try {
      await updateChallengeDetails(activeChallenge.id, uid, {
        title,
        description,
        rules,
        startDate,
        durationDays,
      });
      setChallengeFeedback('Desafio atualizado.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar desafio.');
    } finally {
      setSavingChallenge(false);
    }
  };

  const handleLeave = async () => {
    setLeaving(true);
    setError('');
    try {
      await leaveChallengeGroup(activeChallenge.id, uid);
      onChallengeLeft();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao sair do grupo.');
      setLeaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E3E7DF]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#16211A]">
            Grupos e perfil
          </h1>
          <p className="text-sm text-[#5A675E] mt-1">
            Gerencie seus desafios, compartilhe convites e ajuste como você aparece para a turma.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewGroupForm((prev) => !prev)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#176B4B] hover:bg-[#11533A] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{showNewGroupForm ? 'Voltar aos meus grupos' : 'Novo ou entrar com código'}</span>
        </button>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-[#F9EAEA] border border-[#E8CACA] text-sm text-[#8F2D2D]" role="alert">
          {error}
        </div>
      )}

      {showNewGroupForm ? (
        <ChallengeSetupView
          uid={uid}
          displayName={currentMember.displayName}
          photoUrl={currentMember.photoUrl || photoUrl}
          defaultMotivation={currentMember.motivation}
          showWelcomeHeader={false}
          onChallengeReady={(id) => {
            setShowNewGroupForm(false);
            onChallengeCreatedOrJoined(id);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left column: Groups & Invite */}
          <div className="lg:col-span-6 space-y-6">
            <section className="bg-white border border-[#E3E7DF] rounded-2xl p-6">
              <h2 className="font-display text-lg font-semibold text-[#16211A] mb-3">
                Seus desafios
              </h2>
              <div className="space-y-2.5">
                {userChallenges.map((item) => {
                  const active = item.challengeId === activeChallenge.id;
                  return (
                    <button
                      key={item.challengeId}
                      type="button"
                      onClick={() => onSelectChallenge(item.challengeId)}
                      className={`w-full text-left px-4 py-3.5 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#E6F2EC]/70 border-[#176B4B]/40'
                          : 'bg-[#F6F7F4] border-[#E3E7DF] hover:bg-[#EEF0EB]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold text-[#16211A] truncate">
                          {item.title}
                        </p>
                        <span className="font-mono text-xs text-[#5A675E] shrink-0">
                          {item.inviteCode}
                        </span>
                      </div>
                      <p className="text-xs text-[#5A675E] mt-1 tabular-nums">
                        Início em {formatShortDate(item.startDate)}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {item.role === 'owner' ? 'Criador' : 'Participante'}
                        {active && (
                          <>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span className="text-[#176B4B] font-medium">Aberto agora</span>
                          </>
                        )}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Invite card */}
            <section className="bg-white border border-[#E3E7DF] rounded-2xl p-6">
              <h2 className="font-display text-lg font-semibold text-[#16211A] mb-1">
                Convidar amigos para “{activeChallenge.title}”
              </h2>
              <p className="text-sm text-[#5A675E] mb-4">
                Envie o código ou copie o link direto para seus amigos entrarem em poucos cliques.
              </p>
              <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#F6F7F4] border border-[#E3E7DF]">
                <span className="font-mono text-xl font-semibold tracking-widest text-[#16211A]">
                  {activeChallenge.inviteCode}
                </span>
                <button
                  type="button"
                  onClick={onCopyInvite}
                  className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-white border border-[#E3E7DF] hover:bg-[#EEF0EB] text-sm font-medium text-[#16211A] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copiedInvite ? (
                    <Check className="w-4 h-4 text-[#176B4B]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  <span>{copiedInvite ? 'Link copiado' : 'Copiar convite'}</span>
                </button>
              </div>
            </section>

            {/* Account & Leave */}
            <section className="bg-white border border-[#E3E7DF] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-3">
              {!isOwner && (
                <button
                  type="button"
                  disabled={leaving}
                  onClick={() => void handleLeave()}
                  className="px-4 py-2.5 min-h-[42px] rounded-xl border border-[#E8CACA] text-sm font-medium text-[#8F2D2D] hover:bg-[#F9EAEA] transition-colors cursor-pointer"
                >
                  {leaving ? 'Saindo...' : 'Sair deste grupo'}
                </button>
              )}
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl border border-[#E3E7DF] text-sm font-medium text-[#16211A] hover:bg-[#EEF0EB] transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sair da conta</span>
              </button>
            </section>
          </div>

          {/* Right column: Profile & Owner Settings */}
          <div className="lg:col-span-6 space-y-6">
            <form
              onSubmit={handleSaveProfile}
              className="bg-white border border-[#E3E7DF] rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-[#176B4B]" />
                <h2 className="font-display text-lg font-semibold text-[#16211A]">
                  Seu perfil no grupo
                </h2>
              </div>

              <div>
                <label htmlFor="profile-name" className="block text-sm font-medium text-[#16211A] mb-1.5">
                  Como prefere ser chamado
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  maxLength={LIMITS.displayNameMax}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#E3E7DF] bg-[#F6F7F4] text-sm text-[#16211A] focus:outline-none focus:ring-2 focus:ring-[#176B4B]"
                />
              </div>

              <div>
                <label htmlFor="profile-motivation" className="block text-sm font-medium text-[#16211A] mb-1.5">
                  Sua motivação
                </label>
                <textarea
                  id="profile-motivation"
                  rows={2}
                  maxLength={LIMITS.motivationMax}
                  value={motivation}
                  onChange={(e) => setMotivation(e.target.value)}
                  placeholder="Por que você quer ficar 30 dias sem açúcar?"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E7DF] bg-[#F6F7F4] text-sm text-[#16211A] focus:outline-none focus:ring-2 focus:ring-[#176B4B] resize-none"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-xs text-[#176B4B]">{profileFeedback}</span>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-5 py-2.5 min-h-[42px] rounded-xl bg-[#16211A] hover:bg-[#243229] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  {savingProfile ? 'Salvando...' : 'Salvar perfil'}
                </button>
              </div>
            </form>

            {isOwner && (
              <form
                onSubmit={handleSaveChallenge}
                className="bg-white border border-[#E3E7DF] rounded-2xl p-6 space-y-4"
              >
                <h2 className="font-display text-lg font-semibold text-[#16211A]">
                  Editar detalhes do desafio
                </h2>

                <div>
                  <label htmlFor="edit-title" className="block text-sm font-medium text-[#16211A] mb-1.5">
                    Nome
                  </label>
                  <input
                    id="edit-title"
                    type="text"
                    required
                    minLength={LIMITS.titleMin}
                    maxLength={LIMITS.titleMax}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#E3E7DF] bg-[#F6F7F4] text-sm text-[#16211A] focus:outline-none focus:ring-2 focus:ring-[#176B4B]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="edit-start" className="block text-sm font-medium text-[#16211A] mb-1.5">
                      Início
                    </label>
                    <input
                      id="edit-start"
                      type="date"
                      required
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#E3E7DF] bg-[#F6F7F4] text-sm text-[#16211A] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#176B4B]"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-duration" className="block text-sm font-medium text-[#16211A] mb-1.5">
                      Duração (dias)
                    </label>
                    <input
                      id="edit-duration"
                      type="number"
                      required
                      min={LIMITS.durationMin}
                      max={LIMITS.durationMax}
                      value={durationDays}
                      onChange={(e) => setDurationDays(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#E3E7DF] bg-[#F6F7F4] text-sm text-[#16211A] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#176B4B]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="edit-desc" className="block text-sm font-medium text-[#16211A] mb-1.5">
                    Descrição
                  </label>
                  <input
                    id="edit-desc"
                    type="text"
                    maxLength={LIMITS.descriptionMax}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#E3E7DF] bg-[#F6F7F4] text-sm text-[#16211A] focus:outline-none focus:ring-2 focus:ring-[#176B4B]"
                  />
                </div>

                <div>
                  <label htmlFor="edit-rules" className="block text-sm font-medium text-[#16211A] mb-1.5">
                    Combinados
                  </label>
                  <textarea
                    id="edit-rules"
                    rows={3}
                    maxLength={LIMITS.rulesMax}
                    value={rules}
                    onChange={(e) => setRules(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E7DF] bg-[#F6F7F4] text-sm text-[#16211A] focus:outline-none focus:ring-2 focus:ring-[#176B4B] resize-none"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-xs text-[#176B4B]">{challengeFeedback}</span>
                  <button
                    type="submit"
                    disabled={savingChallenge}
                    className="px-5 py-2.5 min-h-[42px] rounded-xl bg-[#176B4B] hover:bg-[#11533A] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
                  >
                    {savingChallenge ? 'Salvando...' : 'Atualizar desafio'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
