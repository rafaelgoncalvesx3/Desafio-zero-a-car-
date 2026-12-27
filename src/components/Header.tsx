import { LogIn, Plus } from 'lucide-react';
import type { AppTab } from '../lib/types';

interface HeaderProps {
  isSignedIn: boolean;
  hasActiveChallenge: boolean;
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onPrimaryAction: () => void;
  primaryLabel?: string;
}

const NAV_ITEMS: { id: AppTab; label: string }[] = [
  { id: 'feed', label: 'Feed' },
  { id: 'progress', label: 'Progresso' },
  { id: 'ranking', label: 'Ranking' },
  { id: 'tips', label: 'Dicas' },
  { id: 'groups', label: 'Grupos' },
];

export function Header({
  isSignedIn,
  hasActiveChallenge,
  activeTab,
  onSelectTab,
  onPrimaryAction,
  primaryLabel,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-14 bg-[#F6F7F4]/95 backdrop-blur-md border-b border-[#E3E7DF]">
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab(isSignedIn && hasActiveChallenge ? 'feed' : 'groups')}
          className="font-display text-xl font-bold tracking-tight text-[#16211A] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176B4B] rounded"
        >
          Zero 30
        </button>

        {/* Zone 2: 4 concise single-line nav links (desktop) */}
        {isSignedIn && hasActiveChallenge ? (
          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176B4B] rounded ${
                    isActive
                      ? 'text-[#16211A] font-semibold'
                      : 'text-[#5A675E] hover:text-[#16211A]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-[17px] h-[2px] bg-[#176B4B]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        ) : (
          <nav
            aria-label="Seções"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5A675E]"
          >
            <a
              href="#como-funciona"
              className="hover:text-[#16211A] transition-colors whitespace-nowrap shrink-0"
            >
              Como funciona
            </a>
            <a
              href="#trocas"
              className="hover:text-[#16211A] transition-colors whitespace-nowrap shrink-0"
            >
              Trocas leves
            </a>
            <a
              href="#juntos"
              className="hover:text-[#16211A] transition-colors whitespace-nowrap shrink-0"
            >
              Com amigos
            </a>
          </nav>
        )}

        {/* Zone 3: 1 primary action */}
        <button
          type="button"
          onClick={onPrimaryAction}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-[#176B4B] hover:bg-[#11533A] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176B4B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F6F7F4]"
        >
          {isSignedIn ? (
            <>
              <Plus className="w-4 h-4 shrink-0" />
              <span>{primaryLabel || (hasActiveChallenge ? 'Check-in' : 'Novo desafio')}</span>
            </>
          ) : (
            <>
              <LogIn className="w-4 h-4 shrink-0" />
              <span>Entrar</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
