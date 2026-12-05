import React from 'react';
import {
  ArrowRight,
  AudioLines,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Eye,
  FileText,
  GraduationCap,
  Languages,
  Lock,
  MessageCircleQuestion,
  Palette,
  ShieldCheck,
  Sparkles,
  Sprout,
  Tractor,
  Users,
  Volume2,
} from 'lucide-react';
import { PHOTOS, PHOTO_CREDITS } from '../services/photos';
import { LibraryFile } from '../types/research';

const heroImg = PHOTOS.sorghum;

interface AboutPageProps {
  language: 'en' | 'es';
  lowDataMode: boolean;
  library: LibraryFile | null;
  onBrowseResearch: () => void;
  onOpenChat: () => void;
}

type Lang = 'en' | 'es';
type Icon = React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;

/* ------------------------------------------------------------------ */
/* Copy (project brief). Spanish mirrors the English section by section */
/* ------------------------------------------------------------------ */

const COPY = {
  en: {
    eyebrow: 'About the project',
    title: 'Texas A&M research, made practical.',
    lead: 'AgriLife Research-to-Field turns Texas A&M research into plain-language, county- and crop-specific guidance for Texas farmers and ranchers, in English or Spanish.',
    browse: 'Browse the research',
    ask: 'Ask AgriLife AI',
    source: 'Source',

    s1: {
      label: 'Target population',
      title: 'Who it’s for',
      body: 'Texas farmers and ranchers, and the Texas A&M AgriLife researchers and Extension agents who serve them.',
      audiences: ['Farmers & ranchers', 'AgriLife researchers', 'Extension agents'],
      stats: [
        { value: '230,662', label: 'farms in Texas' },
        { value: '402,876', label: 'producers running them' },
      ],
      evidence: 'Texas leads the nation with 230,662 farms, run by 402,876 producers.',
      source: 'USDA',
    },
    s2: {
      label: 'Problem statement',
      title: 'Research isn’t reaching the field',
      body: [
        'Texas A&M produces valuable, publicly funded research on drought, pests, soil, and irrigation, but it’s written for scientists: long, technical, and often paywalled.',
        'Farmers don’t have time to read a 30-page study or work out whether it applies to their crop and county, and Extension agents can’t rewrite every finding.',
      ],
      outcome: 'As a result, research reaches the field slowly or not at all.',
      barriers: ['Written for scientists', 'Long and technical', 'Often paywalled'],
    },
    s3: {
      label: 'Proposed solution',
      title: 'Plain-language guidance for every county and crop',
      body: 'AgriLife Research-to-Field is a mobile-first website that turns Texas A&M research into plain-language, county- and crop-specific guidance. Farmers can read it, listen to it, see it, or ask about it in English or Spanish. Every answer comes from real AgriLife publications, and AI summaries stay labeled as drafts until a specialist reviews them.',
      modes: [
        { name: 'Read', text: 'Plain-language summaries' },
        { name: 'Listen', text: 'Audio explainers' },
        { name: 'See', text: 'Diagrams and step illustrations' },
        { name: 'Ask', text: 'Answers from the research only' },
      ],
      badges: ['English & Spanish', 'AI drafts labeled until reviewed'],
    },
  },

  es: {
    eyebrow: 'Sobre el proyecto',
    title: 'Investigación de Texas A&M, hecha práctica.',
    lead: 'AgriLife Research-to-Field convierte la investigación de Texas A&M en orientación sencilla y específica para cada condado y cultivo, para los agricultores y ganaderos de Texas, en inglés o en español.',
    browse: 'Explorar la investigación',
    ask: 'Preguntar a AgriLife IA',
    source: 'Fuente',

    s1: {
      label: 'Población objetivo',
      title: 'Para quién es',
      body: 'Los agricultores y ganaderos de Texas, y los investigadores y agentes de Extensión de Texas A&M AgriLife que los atienden.',
      audiences: ['Agricultores y ganaderos', 'Investigadores de AgriLife', 'Agentes de Extensión'],
      stats: [
        { value: '230,662', label: 'granjas en Texas' },
        { value: '402,876', label: 'productores a cargo' },
      ],
      evidence: 'Texas encabeza el país con 230,662 granjas, a cargo de 402,876 productores.',
      source: 'USDA',
    },
    s2: {
      label: 'Planteamiento del problema',
      title: 'La investigación no llega al campo',
      body: [
        'Texas A&M produce investigación valiosa, financiada con fondos públicos, sobre sequía, plagas, suelos y riego, pero está escrita para científicos: es larga, técnica y a menudo de pago.',
        'Los agricultores no tienen tiempo de leer un estudio de 30 páginas ni de averiguar si aplica a su cultivo y condado, y los agentes de Extensión no pueden reescribir cada hallazgo.',
      ],
      outcome: 'Como resultado, la investigación llega al campo lentamente o no llega.',
      barriers: ['Escrita para científicos', 'Larga y técnica', 'A menudo de pago'],
    },
    s3: {
      label: 'Solución propuesta',
      title: 'Orientación sencilla para cada condado y cultivo',
      body: 'AgriLife Research-to-Field es un sitio web pensado primero para el celular que convierte la investigación de Texas A&M en orientación sencilla y específica para cada condado y cultivo. Los agricultores pueden leerla, escucharla, verla o hacer preguntas sobre ella en inglés o en español. Cada respuesta proviene de publicaciones reales de AgriLife, y los resúmenes de IA se marcan como borradores hasta que un especialista los revisa.',
      modes: [
        { name: 'Leer', text: 'Resúmenes en lenguaje sencillo' },
        { name: 'Escuchar', text: 'Explicaciones en audio' },
        { name: 'Ver', text: 'Diagramas e ilustraciones paso a paso' },
        { name: 'Preguntar', text: 'Respuestas solo de la investigación' },
      ],
      badges: ['Inglés y español', 'Borradores de IA marcados'],
    },
  },
} as const;

const AUDIENCE_ICONS: Icon[] = [Tractor, GraduationCap, Users];
const BARRIER_ICONS: Icon[] = [FileText, Clock, Lock];
const MODE_ICONS: Icon[] = [BookOpen, Volume2, Eye, MessageCircleQuestion];
const BADGE_ICONS: Icon[] = [Languages, ShieldCheck];

/* ------------------------------------------------------------------ */

const SectionHeading: React.FC<{ index: string; label: string; title: string; id: string }> = ({
  index,
  label,
  title,
  id,
}) => (
  <div className="mb-5">
    <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#500000]">
      <span className="inline-flex items-center justify-center min-w-[2rem] h-6 px-1.5 rounded-md bg-[#500000] text-white tabular-nums">
        {index}
      </span>
      {label}
    </p>
    <h2 id={id} className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900 text-balance">
      {title}
    </h2>
  </div>
);

const SourceNote: React.FC<{ evidence: string; source: string; sourceLabel: string }> = ({
  evidence,
  source,
  sourceLabel,
}) => (
  <p className="text-xs text-stone-500 leading-relaxed">
    {evidence}{' '}
    <span className="whitespace-nowrap font-semibold text-stone-600">
      {sourceLabel}: {source}
    </span>
  </p>
);

export const AboutPage: React.FC<AboutPageProps> = ({ language, lowDataMode, library, onBrowseResearch, onOpenChat }) => {
  const t = COPY[language as Lang];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Hero */}
      <section
        aria-labelledby="about-title"
        className="relative overflow-hidden rounded-2xl bg-[#500000] text-white shadow-sm"
      >
        {!lowDataMode && (
          <>
            <img
              src={heroImg}
              alt=""
              className="absolute inset-0 w-full h-full object-cover"
              loading="eager"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#3b0000] via-[#500000]/85 to-[#500000]/30" />
          </>
        )}
        <div className="relative px-5 py-10 sm:px-10 sm:py-14 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-300">{t.eyebrow}</p>
          <h1 id="about-title" className="mt-2 text-3xl sm:text-5xl font-black tracking-tight leading-[1.05] text-balance">
            {t.title}
          </h1>
          <p className="mt-4 text-base sm:text-lg text-stone-100 leading-relaxed text-pretty">{t.lead}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onBrowseResearch}
              className="min-h-[48px] px-5 rounded-xl bg-white text-[#500000] font-bold text-sm inline-flex items-center gap-2 hover:bg-stone-100 transition-colors shadow-sm"
            >
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              {t.browse}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenChat}
              className="min-h-[48px] px-5 rounded-xl bg-white/10 border border-white/30 text-white font-bold text-sm inline-flex items-center gap-2 hover:bg-white/20 transition-colors"
            >
              <Sparkles className="w-4 h-4 text-amber-300" aria-hidden="true" />
              {t.ask}
            </button>
          </div>
        </div>
      </section>

      {/* 01 + 02 side by side on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 01 · Target population */}
        <section
          aria-labelledby="about-s1"
          className="card-surface bg-white border border-stone-200 rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col"
        >
          <SectionHeading index="01" label={t.s1.label} title={t.s1.title} id="about-s1" />
          <p className="text-stone-700 leading-relaxed">{t.s1.body}</p>

          <ul className="mt-4 flex flex-wrap gap-2">
            {t.s1.audiences.map((a, i) => {
              const Icon = AUDIENCE_ICONS[i];
              return (
                <li
                  key={a}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-stone-100 px-3 py-2 text-sm font-semibold text-stone-800"
                >
                  <Icon className="w-4 h-4 text-[#500000]" aria-hidden="true" />
                  {a}
                </li>
              );
            })}
          </ul>

          <div className="mt-auto pt-6">
            <dl className="grid grid-cols-2 gap-3">
              {t.s1.stats.map((s) => (
                <div key={s.label} className="rounded-xl bg-[#500000]/[0.06] border border-[#500000]/10 p-4">
                  <dd className="text-2xl sm:text-3xl font-black tracking-tight text-[#500000] tabular-nums">
                    {s.value}
                  </dd>
                  <dt className="text-sm font-semibold text-stone-700">{s.label}</dt>
                </div>
              ))}
            </dl>
            <div className="mt-3">
              <SourceNote evidence={t.s1.evidence} source={t.s1.source} sourceLabel={t.source} />
            </div>
          </div>
        </section>

        {/* 02 · Problem statement */}
        <section
          aria-labelledby="about-s2"
          className="card-surface bg-white border border-stone-200 rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col"
        >
          <SectionHeading index="02" label={t.s2.label} title={t.s2.title} id="about-s2" />
          <div className="space-y-3 text-stone-700 leading-relaxed">
            {t.s2.body.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>

          <ul className="mt-5 flex flex-wrap gap-2">
            {t.s2.barriers.map((b, i) => {
              const Icon = BARRIER_ICONS[i];
              return (
                <li
                  key={b}
                  className="inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm font-semibold text-stone-800"
                >
                  <Icon className="w-4 h-4 shrink-0 text-amber-600" aria-hidden="true" />
                  {b}
                </li>
              );
            })}
          </ul>

          <p className="mt-auto pt-5">
            <span className="block rounded-xl border-l-4 border-amber-500 bg-amber-50 px-4 py-3 text-base font-bold text-stone-900">
              {t.s2.outcome}
            </span>
          </p>
        </section>
      </div>

      {/* 03 · Proposed solution */}
      <section
        aria-labelledby="about-s3"
        className="card-surface bg-white border border-stone-200 rounded-2xl p-5 sm:p-7 shadow-xs"
      >
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-10">
          <div className="lg:col-span-2">
            <SectionHeading index="03" label={t.s3.label} title={t.s3.title} id="about-s3" />
            <p className="text-stone-700 leading-relaxed">{t.s3.body}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {t.s3.badges.map((b, i) => {
                const Icon = BADGE_ICONS[i];
                return (
                  <li
                    key={b}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-sm font-semibold text-emerald-900"
                  >
                    <Icon className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    {b}
                  </li>
                );
              })}
            </ul>
          </div>

          <ul className="lg:col-span-3 grid grid-cols-2 gap-3 content-start">
            {t.s3.modes.map((m, i) => {
              const Icon = MODE_ICONS[i];
              return (
                <li key={m.name} className="rounded-xl border border-stone-200 bg-stone-50 p-4 sm:p-5">
                  <div className="w-11 h-11 rounded-xl bg-[#500000] text-white flex items-center justify-center">
                    <Icon className="w-5 h-5 text-amber-300" aria-hidden="true" />
                  </div>
                  <p className="mt-3 text-lg font-extrabold text-stone-900">{m.name}</p>
                  <p className="text-sm text-stone-600 leading-snug">{m.text}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Where the data comes from */}
      <section aria-labelledby="data-sources" className="card-surface rounded-2xl border border-stone-200 bg-white p-5 sm:p-7 space-y-4">
        <p className="text-xs font-bold uppercase tracking-wider text-[#500000]">{language === 'es' ? 'Datos' : 'Data'}</p>
        <h2 id="data-sources" className="text-2xl font-extrabold text-stone-900">
          {language === 'es' ? 'De dónde viene la información' : 'Where the content comes from'}
        </h2>
        <p className="text-sm text-stone-700 leading-relaxed">
          {language === 'es'
            ? 'Todo el contenido son publicaciones reales y públicas de Texas A&M AgriLife, descargadas cada semana de sus fuentes abiertas. Cada artículo enlaza al original.'
            : 'Every item is a real, public Texas A&M AgriLife publication, pulled weekly from AgriLife’s open sources. Each one links back to the original.'}
        </p>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { key: 'factsheets', en: 'AgriLife Extension fact sheets (full text + PDF)', es: 'Hojas informativas de AgriLife Extension (texto completo + PDF)', url: 'https://agrilifeextension.tamu.edu/' },
            { key: 'news', en: 'AgriLife Today Farm & Ranch news', es: 'Noticias de AgriLife Today (Granja y Rancho)', url: 'https://agrilifetoday.tamu.edu/' },
            { key: 'catalog', en: 'AgriLife Extension publication catalog', es: 'Catálogo de publicaciones de Extensión', url: 'https://agrilifelearn.tamu.edu/' },
            { key: 'oaktrust', en: 'OAKTrust research records (Texas A&M Libraries)', es: 'Registros de OAKTrust (Bibliotecas de Texas A&M)', url: 'https://oaktrust.library.tamu.edu/' },
          ].map((src) => (
            <li key={src.key} className="rounded-xl bg-stone-50 border border-stone-200 p-4">
              <p className="text-2xl font-extrabold text-[#500000] tabular-nums">{library ? library.counts[src.key] ?? 0 : '—'}</p>
              <a href={src.url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-stone-800 underline underline-offset-2">
                {src[language]}
              </a>
            </li>
          ))}
        </ul>
        {library && (
          <p className="text-xs text-stone-500">
            {language === 'es' ? 'Última actualización: ' : 'Last updated: '}
            {new Date(library.generated_at).toLocaleString(language === 'es' ? 'es-US' : 'en-US')}
          </p>
        )}
        <p className="text-xs text-stone-600 leading-relaxed border-t border-stone-100 pt-3">
          {language === 'es'
            ? 'Proyecto estudiantil independiente (3.er lugar, Google Labs Makeathon). No está afiliado ni respaldado por Texas A&M AgriLife. El contenido de AgriLife pertenece a Texas A&M AgriLife y se muestra con atribución.'
            : 'Independent student project (3rd place, Google Labs Makeathon). Not affiliated with or endorsed by Texas A&M AgriLife. AgriLife content belongs to Texas A&M AgriLife and is shown with attribution.'}
        </p>
      </section>

      {/* Photo credits */}
      <section aria-labelledby="photo-credits" className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
        <h2 id="photo-credits" className="text-base font-extrabold text-stone-900 mb-2">
          {language === 'es' ? 'Créditos de fotos' : 'Photo credits'}
        </h2>
        <p className="text-xs text-stone-600 mb-3">
          {language === 'es'
            ? 'Fotos reales de Wikimedia Commons, en su mayoría del USDA en granjas de Texas. Se usan como ilustración por tema.'
            : 'Real photographs from Wikimedia Commons, mostly USDA photos taken on Texas farms. Used as topic illustrations.'}
        </p>
        <ul className="text-[11px] text-stone-600 space-y-1">
          {Object.entries(PHOTO_CREDITS).map(([key, c]) => (
            <li key={key}>
              <a href={c.source} target="_blank" rel="noopener noreferrer" className="underline">
                {c.title.replace(/\.(jpe?g|tiff?|png)$/i, '')}
              </a>{' '}
              · {c.author} ·{' '}
              {c.license_url ? (
                <a href={c.license_url} target="_blank" rel="noopener noreferrer" className="underline">
                  {c.license}
                </a>
              ) : (
                c.license
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* Closing call to action */}
      <section className="card-surface rounded-2xl border border-stone-200 bg-[#F5F5F5] p-5 sm:p-7 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#500000] text-white flex items-center justify-center shrink-0">
            <Sprout className="w-5 h-5 text-amber-300" aria-hidden="true" />
          </div>
          <p className="text-lg font-extrabold text-stone-900 text-balance">{t.title}</p>
        </div>
        <button
          type="button"
          onClick={onBrowseResearch}
          className="min-h-[48px] px-5 rounded-xl bg-[#500000] hover:bg-[#680000] text-white font-bold text-sm inline-flex items-center gap-2 transition-colors shadow-sm"
        >
          {t.browse}
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </section>
    </div>
  );
};
