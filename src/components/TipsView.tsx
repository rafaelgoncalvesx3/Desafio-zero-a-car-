import { useMemo, useState } from 'react';
import { ArrowRight, Bookmark, Clock, Search } from 'lucide-react';
import {
  DAILY_ENCOURAGEMENT_MESSAGES,
  SUGAR_FREE_TIPS,
  TIP_CATEGORIES,
  type TipCategory,
} from '../lib/tipsData';
import { SafeImage } from './SafeImage';

interface TipsViewProps {
  currentDay: number;
}

const FAVORITES_KEY = 'zero30_favorite_tips';

function readInitialFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export function TipsView({ currentDay }: TipsViewProps) {
  const [category, setCategory] = useState<TipCategory>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [search, setSearch] = useState('');
  const [favorites, setFavorites] = useState<string[]>(readInitialFavorites);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const dailyTip = SUGAR_FREE_TIPS[(Math.max(1, currentDay) - 1) % SUGAR_FREE_TIPS.length];
  const dailyMessage =
    DAILY_ENCOURAGEMENT_MESSAGES[(Math.max(1, currentDay) - 1) % DAILY_ENCOURAGEMENT_MESSAGES.length];

  const filteredTips = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SUGAR_FREE_TIPS.filter((tip) => {
      if (category !== 'all' && tip.category !== category) return false;
      if (onlyFavorites && !favorites.includes(tip.id)) return false;
      if (q) {
        const haystack =
          `${tip.title} ${tip.swapFrom} ${tip.swapTo} ${tip.howTo} ${tip.whyItWorks}`.toLowerCase();
        return haystack.includes(q);
      }
      return true;
    });
  }, [category, onlyFavorites, favorites, search]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12 space-y-8">
      {/* Editorial Spotlight Header */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch bg-white border border-[#E3E7DF] rounded-2xl overflow-hidden">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
          <p className="text-xs font-medium text-[#176B4B] mb-2 tabular-nums">
            Sugestão do Dia {currentDay} · {dailyTip.prepTime}
          </p>
          <h1
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#16211A] mb-3"
            style={{ textWrap: 'balance' }}
          >
            Alternativas saudáveis sem açúcar para segurar o ritmo
          </h1>
          <p className="text-sm sm:text-base text-[#5A675E] leading-relaxed mb-5">
            {dailyMessage}
          </p>

          <div className="pt-4 border-t border-[#E3E7DF]">
            <p className="text-xs text-[#5A675E] mb-1">Em vez de {dailyTip.swapFrom.toLowerCase()}</p>
            <p className="text-sm font-semibold text-[#16211A] flex items-center gap-2">
              <ArrowRight className="w-4 h-4 text-[#176B4B] shrink-0" />
              <span>{dailyTip.swapTo}</span>
            </p>
            <p className="text-xs text-[#5A675E] mt-1.5 leading-relaxed">{dailyTip.howTo}</p>
          </div>
        </div>

        <div className="lg:col-span-5 min-h-[220px] bg-[#EEF0EB]">
          <SafeImage
            src="/src/assets/images/swap_coffee_fruit_1798344556446.jpg"
            alt="Café preto, manga e frutas vermelhas frescas, amêndoas e água com gás com limão e hortelã"
            className="w-full h-full object-cover"
            fallbackTitle="Trocas sem açúcar"
          />
        </div>
      </section>

      {/* Search & Category filters */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#5A675E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por ingrediente ou vontade (ex.: chocolate, café, festa)..."
              className="w-full pl-10 pr-4 py-2.5 min-h-[44px] rounded-xl border border-[#E3E7DF] bg-white text-sm text-[#16211A] placeholder:text-[#5A675E]/70 focus:outline-none focus:ring-2 focus:ring-[#176B4B]"
            />
          </div>
          <button
            type="button"
            onClick={() => setOnlyFavorites((prev) => !prev)}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              onlyFavorites
                ? 'bg-[#E6F2EC] border-[#176B4B]/40 text-[#11533A]'
                : 'bg-white border-[#E3E7DF] text-[#5A675E] hover:text-[#16211A]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${onlyFavorites ? 'fill-current' : ''}`} />
            <span className="tabular-nums">Favoritas ({favorites.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EEF0EB] rounded-xl overflow-x-auto">
          {TIP_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === cat.id
                  ? 'bg-white text-[#16211A] shadow-sm'
                  : 'text-[#5A675E] hover:text-[#16211A]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tips Grid */}
      {filteredTips.length === 0 ? (
        <div className="bg-white border border-[#E3E7DF] rounded-2xl p-10 text-center">
          <h2 className="font-display text-lg font-semibold text-[#16211A] mb-2">
            Nenhuma dica encontrada
          </h2>
          <p className="text-sm text-[#5A675E] mb-4">
            Tente outro termo de busca ou desative o filtro de favoritas.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('all');
              setOnlyFavorites(false);
            }}
            className="px-4 py-2 min-h-[40px] rounded-xl border border-[#E3E7DF] text-sm font-medium text-[#16211A] hover:bg-[#EEF0EB] cursor-pointer"
          >
            Limpar filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredTips.map((tip) => {
            const isSaved = favorites.includes(tip.id);
            const catLabel = TIP_CATEGORIES.find((c) => c.id === tip.category)?.label || '';
            return (
              <article
                key={tip.id}
                className="bg-white border border-[#E3E7DF] rounded-2xl p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs text-[#5A675E] flex items-center gap-2">
                      <span>{catLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3 h-3" />
                        {tip.prepTime}
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(tip.id)}
                      aria-label={isSaved ? 'Remover das favoritas' : 'Salvar como favorita'}
                      className={`w-9 h-9 -mr-1.5 -mt-1.5 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                        isSaved
                          ? 'text-[#176B4B] bg-[#E6F2EC]'
                          : 'text-[#5A675E] hover:text-[#16211A] hover:bg-[#EEF0EB]'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  <h2 className="font-display text-lg font-semibold text-[#16211A] mt-2">
                    {tip.title}
                  </h2>

                  <div className="mt-3 pt-3 border-t border-[#E3E7DF] space-y-1 text-sm">
                    <p className="text-[#5A675E]">
                      <span className="line-through opacity-80">{tip.swapFrom}</span>
                    </p>
                    <p className="font-semibold text-[#176B4B] flex items-start gap-2">
                      <ArrowRight className="w-4 h-4 mt-0.5 shrink-0" />
                      <span>{tip.swapTo}</span>
                    </p>
                  </div>

                  <p className="mt-3 text-sm text-[#16211A] leading-relaxed">{tip.howTo}</p>
                </div>

                <p className="text-xs text-[#5A675E] leading-relaxed pt-3 border-t border-[#E3E7DF]/70">
                  <strong className="font-medium text-[#16211A]">Por que ajuda:</strong>{' '}
                  {tip.whyItWorks}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
