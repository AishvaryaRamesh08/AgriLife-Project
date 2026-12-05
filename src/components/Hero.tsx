import React from 'react';
import { Search, X, BookOpen, Sparkles, MessageSquareText } from 'lucide-react';
import { VoiceInputButton } from './VoiceInputButton';
import { PHOTOS } from '../services/photos';

interface HeroProps {
  language: 'en' | 'es';
  lowDataMode: boolean;
  itemCount: number | null;
  searchQuery: string;
  onSearch: (q: string) => void;
  onAbout: () => void;
}

const COPY = {
  en: {
    title: 'Texas A&M farm research, in plain language.',
    lead: 'Search real AgriLife fact sheets, news and research. Get a short summary in English or Spanish, your county’s forecast, and answers that cite their source.',
    placeholder: 'Try “screwworm”, “wheat”, or “irrigation”',
    points: [
      { icon: BookOpen, text: 'real AgriLife publications, updated weekly' },
      { icon: Sparkles, text: 'Plain-language summaries' },
      { icon: MessageSquareText, text: 'Ask questions, get cited answers' },
    ],
    credit: 'Student project · 3rd place, Google Labs Makeathon',
    about: 'How it works',
    examples: ['Screwworm', 'Wheat', 'Drought', 'Cotton pests'],
  },
  es: {
    title: 'Investigación agrícola de Texas A&M, en lenguaje sencillo.',
    lead: 'Busque hojas informativas, noticias e investigación reales de AgriLife. Obtenga un resumen corto en inglés o español, el pronóstico de su condado y respuestas que citan su fuente.',
    placeholder: 'Pruebe “gusano barrenador”, “trigo” o “riego”',
    points: [
      { icon: BookOpen, text: 'publicaciones reales de AgriLife, cada semana' },
      { icon: Sparkles, text: 'Resúmenes en lenguaje sencillo' },
      { icon: MessageSquareText, text: 'Pregunte y reciba respuestas con fuente' },
    ],
    credit: 'Proyecto estudiantil · 3.er lugar, Google Labs Makeathon',
    about: 'Cómo funciona',
    examples: ['Gusano barrenador', 'Trigo', 'Sequía', 'Plagas del algodón'],
  },
};

export const Hero: React.FC<HeroProps> = ({ language, lowDataMode, itemCount, searchQuery, onSearch, onAbout }) => {
  const t = COPY[language];
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden rounded-3xl bg-[#3b0000] text-white mb-8">
      {!lowDataMode && (
        <img src={PHOTOS.sorghum} alt="" className="absolute inset-0 w-full h-full object-cover opacity-30" />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-[#3b0000] via-[#3b0000]/85 to-[#3b0000]/40" aria-hidden="true" />

      <div className="relative px-5 py-9 sm:px-10 sm:py-14 max-w-3xl">
        <h1 id="hero-title" className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.05] text-balance">
          {t.title}
        </h1>
        <p className="mt-4 text-base sm:text-lg text-stone-100 leading-relaxed max-w-2xl">{t.lead}</p>

        {/* Search is the main action, so it lives right here. */}
        <div className="mt-6 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-stone-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <label htmlFor="feed-search" className="sr-only">
              {language === 'es' ? 'Buscar en la biblioteca' : 'Search the library'}
            </label>
            <input
              id="feed-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearch(e.target.value)}
              placeholder={t.placeholder}
              className="w-full min-h-[54px] pl-12 pr-10 bg-white rounded-2xl text-base font-medium text-stone-900 placeholder:text-stone-500 focus:outline-none focus:ring-4 focus:ring-amber-300/60 shadow-lg"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-stone-500 hover:text-stone-800"
                aria-label={language === 'es' ? 'Borrar búsqueda' : 'Clear search'}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <VoiceInputButton
            onTranscript={onSearch}
            language={language}
            label={language === 'es' ? 'Buscar por voz' : 'Voice search'}
            className="min-h-[54px]! min-w-[54px]! rounded-2xl!"
          />
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {t.examples.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => onSearch(ex)}
              className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold"
            >
              {ex}
            </button>
          ))}
        </div>

        <ul className="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          {t.points.map(({ icon: Icon, text }, i) => (
            <li key={text} className="flex items-start gap-2">
              <Icon className="w-4 h-4 mt-0.5 shrink-0 text-amber-300" aria-hidden="true" />
              <span className="text-stone-100">
                {i === 0 ? `${itemCount ?? '600+'} ${text}` : text}
              </span>
            </li>
          ))}
        </ul>

        <p className="mt-6 text-xs text-stone-300">
          {t.credit} ·{' '}
          <button type="button" onClick={onAbout} className="underline underline-offset-2 font-semibold text-white hover:text-amber-300">
            {t.about}
          </button>
        </p>
      </div>
    </section>
  );
};
