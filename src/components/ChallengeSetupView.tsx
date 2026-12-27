import { useState, type FormEvent } from 'react';
import { ArrowRight, KeyRound, Plus, Sparkles } from 'lucide-react';
import { getTodayDateKey } from '../lib/challengeUtils';
import { createChallengeGroup, joinChallengeByInvite } from '../lib/challengeService';
import { LIMITS } from '../lib/validation';

interface ChallengeSetupViewProps {
  uid: string;
  displayName: string;
  photoUrl?: string;
  defaultMotivation?: string;
  initialInviteCode?: string;
  onChallengeReady: (challengeId: string) => void;
  showWelcomeHeader?: boolean;
}

export function ChallengeSetupView({
  uid,
  displayName,
  photoUrl,
  defaultMotivation = '',
  initialInviteCode = '',
  onChallengeReady,
  showWelcomeHeader = true,
}: ChallengeSetupViewProps) {
  const [mode, setMode] = useState<'create' | 'join'>(initialInviteCode ? 'join' : 'create');

  // Create form
  const [title, setTitle] = useState('Desafio 30 Dias Sem Açúcar');
  const [description, setDescription] = useState('Apoio diário para manter o foco longe do açúcar.');
  const [rules, setRules] = useState(
    'Vale fruta natural e café sem açúcar. Evitar doces, refrigerante, sobremesas e açúcar adicionado.',
  );
  const [startDate, setStartDate] = useState(getTodayDateKey());
  const [durationDays, setDurationDays] = useState(30);
  const [createMotivation, setCreateMotivation] = useState(defaultMotivation);

  // Join form
  const [inviteCode, setInviteCode] = useState(initialInviteCode);
  const [joinMotivation, setJoinMotivation] = useState(defaultMotivation);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { challengeId } = await createChallengeGroup({
        uid,
        displayName,
        photoUrl,
        motivation: createMotivation,
        title,
        description,
        rules,
        startDate,
        durationDays,
      });
      onChallengeReady(challengeId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível criar o desafio.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoin = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { challengeId } = await joinChallengeByInvite({
        uid,
        displayName,
        photoUrl,
        motivation: joinMotivation,
        inviteCode,
      });
      onChallengeReady(challengeId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar no grupo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      {showWelcomeHeader && (
        <div className="mb-8">
          <p className="text-sm font-medium text-[#176B4B] mb-2">
            Olá, {displayName.split(' ')[0]}
          </p>
          <h1
            className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#16211A] mb-2"
            style={{ textWrap: 'balance' }}
          >
            Crie um desafio ou entre com o código da turma
          </h1>
          <p className="text-sm sm:text-base text-[#5A675E]">
            Depois de criar o grupo, você recebe um código de 6 dígitos e um link pronto para mandar
            aos amigos.
          </p>
        </div>
      )}

      {/* Segmented switcher */}
      <div className="inline-flex items-center gap-1 p-1 bg-[#EEF0EB] rounded-xl mb-6">
        <button
          type="button"
          onClick={() => {
            setMode('create');
            setError('');
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
            mode === 'create'
              ? 'bg-white text-[#16211A] shadow-sm'
              : 'text-[#5A675E] hover:text-[#16211A]'
          }`}
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>Criar novo desafio</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('join');
            setError('');
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
            mode === 'join'
              ? 'bg-white text-[#16211A] shadow-sm'
              : 'text-[#5A675E] hover:text-[#16211A]'
          }`}
        >
          <KeyRound className="w-4 h-4 shrink-0" />
          <span>Entrar com código</span>
        </button>
      </div>

      {mode === 'create' ? (
        <form
          onSubmit={handleCreate}
          className="bg-white border border-[#E3E7DF] rounded-2xl p-6 sm:p-8 space-y-5"
        >
          <div>
            <label htmlFor="challenge-title" className="block text-sm font-medium text-[#16211A] mb-1.5">
              Nome do desafio
            </label>
            <input
              id="challenge-title"
              type="text"
              required
              minLength={LIMITS.titleMin}
              maxLength={LIMITS.titleMax}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Turma Zero Açúcar"
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#E3E7DF] bg-[#F6F7F4] text-sm text-[#16211A] placeholder:text-[#5A675E]/70 focus:outline-none focus:ring-2 focus:ring-[#176B4B]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="challenge-start" className="block text-sm font-medium text-[#16211A] mb-1.5">
                Data de início
              </label>
              <input
                id="challenge-start"
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#E3E7DF] bg-[#F6F7F4] text-sm text-[#16211A] focus:outline-none focus:ring-2 focus:ring-[#176B4B] tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="challenge-duration" className="block text-sm font-medium text-[#16211A] mb-1.5">
                Duração (dias)
              </label>
              <input
                id="challenge-duration"
                type="number"
                required
                min={LIMITS.durationMin}
                max={LIMITS.durationMax}
                value={durationDays}
                onChange={(e) => setDurationDays(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#E3E7DF] bg-[#F6F7F4] text-sm text-[#16211A] focus:outline-none focus:ring-2 focus:ring-[#176B4B] tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="challenge-desc" className="block text-sm font-medium text-[#16211A] mb-1.5">
              Descrição curta
            </label>
            <input
              id="challenge-desc"
              type="text"
              maxLength={LIMITS.descriptionMax}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Um resumo rápido do objetivo do grupo"
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#E3E7DF] bg-[#F6F7F4] text-sm text-[#16211A] placeholder:text-[#5A675E]/70 focus:outline-none focus:ring-2 focus:ring-[#176B4B]"
            />
          </div>

          <div>
            <label htmlFor="challenge-rules" className="block text-sm font-medium text-[#16211A] mb-1.5">
              Combinados do grupo
            </label>
            <textarea
              id="challenge-rules"
              rows={3}
              maxLength={LIMITS.rulesMax}
              value={rules}
              onChange={(e) => setRules(e.target.value)}
              placeholder="O que vale e o que evitar durante os 30 dias"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E7DF] bg-[#F6F7F4] text-sm text-[#16211A] placeholder:text-[#5A675E]/70 focus:outline-none focus:ring-2 focus:ring-[#176B4B] resize-none"
            />
          </div>

          <div>
            <label htmlFor="create-motivation" className="block text-sm font-medium text-[#16211A] mb-1.5">
              Sua motivação pessoal (opcional)
            </label>
            <input
              id="create-motivation"
              type="text"
              maxLength={LIMITS.motivationMax}
              value={createMotivation}
              onChange={(e) => setCreateMotivation(e.target.value)}
              placeholder="Ex.: Ter mais energia de manhã e diminuir a vontade de doce"
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#E3E7DF] bg-[#F6F7F4] text-sm text-[#16211A] placeholder:text-[#5A675E]/70 focus:outline-none focus:ring-2 focus:ring-[#176B4B]"
            />
          </div>

          {error && (
            <p className="text-sm text-[#8F2D2D]" role="alert">
              {error}
            </p>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[46px] rounded-xl bg-[#176B4B] hover:bg-[#11533A] disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>{submitting ? 'Criando desafio...' : 'Criar desafio e gerar convite'}</span>
            </button>
          </div>
        </form>
      ) : (
        <form
          onSubmit={handleJoin}
          className="bg-white border border-[#E3E7DF] rounded-2xl p-6 sm:p-8 space-y-5"
        >
          <div>
            <label htmlFor="invite-code" className="block text-sm font-medium text-[#16211A] mb-1.5">
              Código do desafio (6 caracteres)
            </label>
            <input
              id="invite-code"
              type="text"
              required
              maxLength={6}
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              placeholder="EX: A7K9P2"
              className="w-full px-4 py-3 min-h-[48px] rounded-xl border border-[#E3E7DF] bg-[#F6F7F4] font-mono text-lg font-semibold tracking-widest text-[#16211A] uppercase placeholder:font-normal placeholder:tracking-normal placeholder:text-sm focus:outline-none focus:ring-2 focus:ring-[#176B4B]"
            />
          </div>

          <div>
            <label htmlFor="join-motivation" className="block text-sm font-medium text-[#16211A] mb-1.5">
              Por que você topou o desafio? (opcional)
            </label>
            <input
              id="join-motivation"
              type="text"
              maxLength={LIMITS.motivationMax}
              value={joinMotivation}
              onChange={(e) => setJoinMotivation(e.target.value)}
              placeholder="Ex.: Melhorar o sono e provar que consigo ficar 30 dias firme"
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#E3E7DF] bg-[#F6F7F4] text-sm text-[#16211A] placeholder:text-[#5A675E]/70 focus:outline-none focus:ring-2 focus:ring-[#176B4B]"
            />
          </div>

          {error && (
            <p className="text-sm text-[#8F2D2D]" role="alert">
              {error}
            </p>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting || inviteCode.length < 6}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[46px] rounded-xl bg-[#176B4B] hover:bg-[#11533A] disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>{submitting ? 'Entrando...' : 'Entrar no grupo'}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
