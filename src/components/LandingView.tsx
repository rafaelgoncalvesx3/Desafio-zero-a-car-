import { ArrowRight, CheckCircle2, Flame, MessageSquareHeart, Users } from 'lucide-react';
import { SafeImage } from './SafeImage';

interface LandingViewProps {
  onSignIn: () => void;
  signingIn: boolean;
  authError: string;
  pendingInviteCode?: string;
}

export function LandingView({
  onSignIn,
  signingIn,
  authError,
  pendingInviteCode,
}: LandingViewProps) {
  return (
    <div className="min-h-[calc(100vh-3.5rem)]">
      {/* Hero Split */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-[#176B4B] mb-4">
              {pendingInviteCode
                ? `Convite recebido · Código ${pendingInviteCode}`
                : '30 dias sem açúcar · Com seu grupo de amigos'}
            </p>
            <h1
              className="font-display text-[clamp(2.35rem,4.4vw,3.75rem)] font-bold leading-[1.06] tracking-tight text-[#16211A] mb-5"
              style={{ textWrap: 'balance' }}
            >
              Ficar sem açúcar fica muito mais leve com gente torcendo por você.
            </h1>
            <p className="text-base sm:text-lg text-[#5A675E] leading-relaxed max-w-xl mb-8">
              Crie um grupo fechado com seus amigos, registre seu check-in diário em segundos e mande
              força quando a vontade de doce apertar.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onSignIn}
                disabled={signingIn}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3 min-h-[48px] rounded-xl bg-[#176B4B] hover:bg-[#11533A] disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176B4B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F6F7F4]"
              >
                <span>{signingIn ? 'Conectando...' : 'Entrar com Google'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
              <a
                href="#como-funciona"
                className="inline-flex items-center justify-center px-4 py-3 min-h-[48px] text-sm font-medium text-[#16211A] hover:text-[#176B4B] transition-colors whitespace-nowrap"
              >
                Ver como funciona
              </a>
            </div>

            {authError && (
              <p className="mt-4 text-sm text-[#8F2D2D]" role="alert">
                {authError}
              </p>
            )}
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-72 sm:h-96 lg:h-full lg:min-h-[420px] rounded-2xl overflow-hidden border border-[#E3E7DF] bg-[#EEF0EB]">
              <SafeImage
                src="/src/assets/images/hero_friends_wellness_1798344556628.jpg"
                alt="Amigos brindando com água com gás, limão e hortelã ao redor de uma mesa de café sem açúcar e frutas frescas"
                className="w-full h-full object-cover"
                fallbackTitle="Zero 30 com amigos"
              />
            </div>
          </div>
        </div>

        {/* Full-width 4-column summary strip below hero split */}
        <div className="mt-10 pt-8 border-t border-[#E3E7DF] grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="font-mono text-2xl font-semibold text-[#16211A] tabular-nums">30 dias</p>
            <p className="text-sm text-[#5A675E] mt-1">Meta clara do início ao fim</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold text-[#16211A] tabular-nums">1 min</p>
            <p className="text-sm text-[#5A675E] mt-1">Para postar como foi o seu dia</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold text-[#16211A] tabular-nums">6 dígitos</p>
            <p className="text-sm text-[#5A675E] mt-1">Código privado para chamar amigos</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold text-[#16211A] tabular-nums">Tempo real</p>
            <p className="text-sm text-[#5A675E] mt-1">Reações e mensagens de apoio</p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="como-funciona" className="bg-white border-y border-[#E3E7DF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
          <div className="max-w-2xl mb-12">
            <h2
              className="font-display text-3xl font-bold tracking-tight text-[#16211A] mb-3"
              style={{ textWrap: 'balance' }}
            >
              Simples o bastante para manter o ritmo até o dia 30
            </h2>
            <p className="text-[#5A675E] leading-relaxed">
              Sem planilhas complicadas nem cobrança tóxica. O foco é constância real e apoio honesto
              entre amigos.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            <div className="flex flex-col gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#E6F2EC] text-[#176B4B] flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#16211A]">
                01. Monte a turma
              </h3>
              <p className="text-sm text-[#5A675E] leading-relaxed">
                Crie um desafio com data de início e regras combinadas, depois compartilhe o código
                ou link no grupo de amigos.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#E6F2EC] text-[#176B4B] flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#16211A]">
                02. Poste seu check-in
              </h3>
              <p className="text-sm text-[#5A675E] leading-relaxed">
                Conte se passou o dia sem açúcar, se resistiu a uma vontade forte ou se escorregou —
                sempre com transparência.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#E6F2EC] text-[#176B4B] flex items-center justify-center">
                <MessageSquareHeart className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#16211A]">
                03. Mande força em um toque
              </h3>
              <p className="text-sm text-[#5A675E] leading-relaxed">
                Reaja, comente dicas de substituição e celebre no ranking tanto quem mais manteve o
                foco quanto quem mais incentivou.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial swaps band */}
      <section id="trocas" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-[#E3E7DF] bg-[#EEF0EB] min-h-[260px]">
            <SafeImage
              src="/src/assets/images/swap_coffee_fruit_1798344556446.jpg"
              alt="Café preto sem açúcar, frutas frescas, amêndoas e água com gás com limão e hortelã sobre mesa clara"
              className="w-full h-full object-cover"
              fallbackTitle="Trocas simples para o dia a dia"
            />
          </div>
          <div className="lg:col-span-5 flex flex-col justify-center">
            <h2
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#16211A] mb-4"
              style={{ textWrap: 'balance' }}
            >
              Trocas práticas para a hora da vontade
            </h2>
            <p className="text-sm sm:text-base text-[#5A675E] leading-relaxed mb-6">
              Nos check-ins, cada amigo compartilha o que funcionou naquele dia — do café puro à
              água com gás com limão depois do almoço.
            </p>
            <ul className="space-y-3 text-sm text-[#16211A]">
              <li className="flex items-start gap-3 pb-3 border-b border-[#E3E7DF]">
                <span className="font-mono text-xs text-[#176B4B] mt-0.5 tabular-nums">01</span>
                <span>Refrigerante → Água com gás, gelo, limão e hortelã</span>
              </li>
              <li className="flex items-start gap-3 pb-3 border-b border-[#E3E7DF]">
                <span className="font-mono text-xs text-[#176B4B] mt-0.5 tabular-nums">02</span>
                <span>Sobremesa pós-almoço → Manga, morango ou kiwi bem gelados</span>
              </li>
              <li className="flex items-start gap-3 pb-3 border-b border-[#E3E7DF]">
                <span className="font-mono text-xs text-[#176B4B] mt-0.5 tabular-nums">03</span>
                <span>Belisco da tarde → Café preto ou castanhas torradas sem açúcar</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Community banner */}
      <section id="juntos" className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
        <div className="relative rounded-2xl overflow-hidden border border-[#E3E7DF] bg-[#16211A]">
          <SafeImage
            src="/src/assets/images/challenge_community_banner_1798344558531.jpg"
            alt="Quatro amigos caminhando e rindo em um parque arborizado com garrafas de água e chá gelado sem açúcar"
            className="w-full h-72 sm:h-80 object-cover"
            fallbackTitle="Desafio coletivo"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#16211A]/85 via-[#16211A]/45 to-transparent flex flex-col justify-end p-6 sm:p-10">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#E6F2EC] mb-2">
                <Flame className="w-4 h-4" />
                <span>Comece hoje mesmo</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight mb-4">
                Pronto para puxar o próximo desafio da turma?
              </h2>
              <button
                type="button"
                onClick={onSignIn}
                disabled={signingIn}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-white hover:bg-[#F6F7F4] text-[#16211A] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>{signingIn ? 'Conectando...' : 'Começar com Google'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#E3E7DF] py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#5A675E]">
          <span>Zero 30 · Desafio de 30 dias sem açúcar</span>
          <span>Feito para grupos de amigos se apoiarem todos os dias</span>
        </div>
      </footer>
    </div>
  );
}
