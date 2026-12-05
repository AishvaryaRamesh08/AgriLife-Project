import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  Share2,
  Printer,
  ExternalLink,
  ShieldCheck,
  Clock,
  BookOpen,
  Copy,
  MessageSquare,
  Sparkles,
  AlertTriangle,
  FileDown,
  FileText,
  RefreshCw,
  Languages,
} from 'lucide-react';
import { Article, TexasCounty, MyFarmSettings, PlainSummary } from '../types/research';
import { FieldGuideGenerator } from './FieldGuideGenerator';
import { TYPE_LABELS, formatDate, saveAiSummary } from '../services/researchApi';
import { ensureAiReady, summarizeArticle } from '../services/aiClient';
import { articleUrl } from '../useHashRoute';

interface ArticleDetailProps {
  article: Article;
  onBack: () => void;
  county: TexasCounty;
  farmSettings: MyFarmSettings;
  language: 'en' | 'es';
  lowDataMode: boolean;
  onArticleUpdated: (updated: Article) => void;
}

const SUMMARY_FIELDS: { key: keyof PlainSummary; en: string; es: string }[] = [
  { key: 'takeaway', en: 'The bottom line', es: 'Conclusión clave' },
  { key: 'what_they_studied', en: 'What it covers', es: 'De qué trata' },
  { key: 'what_found', en: 'What they found', es: 'Qué encontraron' },
  { key: 'what_it_means', en: 'What it means for your farm', es: 'Qué significa para su campo' },
  { key: 'things_to_watch', en: 'Things to watch out for', es: 'Cosas a vigilar' },
];

// Long documents: Gemini handles a lot, but a visitor's free key has limits.
const MAX_AI_CHARS = 60_000;

const SOURCE_LINK_LABEL: Record<Article['type'], { en: string; es: string }> = {
  factsheet: { en: 'Read on AgriLife Extension', es: 'Leer en AgriLife Extension' },
  news: { en: 'Read on AgriLife Today', es: 'Leer en AgriLife Today' },
  publication: { en: 'Get it on AgriLife Learn', es: 'Obtener en AgriLife Learn' },
  research: { en: 'Open in OAKTrust', es: 'Abrir en OAKTrust' },
};

export const ArticleDetail: React.FC<ArticleDetailProps> = ({
  article,
  onBack,
  county,
  farmSettings,
  language,
  lowDataMode,
  onArticleUpdated,
}) => {
  const es = language === 'es';
  const [view, setView] = useState<'plain' | 'original'>('plain');
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const summary = article.summaries?.[language];

  // AI summary
  const [summarizing, setSummarizing] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  // Share
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  // Stop reading aloud when leaving the page.
  useEffect(
    () => () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    },
    []
  );

  const handleSummarize = async () => {
    if (!(await ensureAiReady())) return;
    setSummarizing(true);
    setSummaryError(null);
    const result = await summarizeArticle({
      articleTitle: article.title,
      articleText: article.full_text.slice(0, MAX_AI_CHARS),
      language,
    });
    setSummarizing(false);
    if (result.summary) onArticleUpdated(saveAiSummary(article, language, result.summary));
    else setSummaryError(result.error || (es ? 'No se pudo crear el resumen.' : "Couldn't create the summary."));
  };

  const handleToggleAudio = () => {
    if (!('speechSynthesis' in window)) {
      alert(es ? 'Su navegador no puede leer en voz alta.' : "This browser can't read aloud.");
      return;
    }
    window.speechSynthesis.cancel();
    if (isPlayingAudio) {
      setIsPlayingAudio(false);
      return;
    }
    const text = summary
      ? SUMMARY_FIELDS.map((f) => `${f[language]}: ${summary[f.key]}`).join('. ')
      : `${article.title}. ${view === 'original' ? article.full_text.slice(0, 4000) : article.description}`;
    const utterance = new SpeechSynthesisUtterance(text);
    // Read in the language the text is actually written in.
    utterance.lang = (summary ? language : article.language) === 'es' ? 'es-US' : 'en-US';
    utterance.rate = 0.95;
    utterance.onend = () => setIsPlayingAudio(false);
    utterance.onerror = () => setIsPlayingAudio(false);
    setIsPlayingAudio(true);
    window.speechSynthesis.speak(utterance);
  };

  const link = articleUrl(article.id);
  const shareText = `${article.title} (Texas A&M AgriLife). ${summary?.takeaway || ''}`.trim();

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: article.title, text: shareText, url: link });
        return;
      } catch {
        /* cancelled: fall back to the modal */
      }
    }
    setShowShareModal(true);
  };

  const sourceLabel = SOURCE_LINK_LABEL[article.type][language];
  const isFullText = article.access === 'open';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 printable-field-guide">
      {/* Back + utilities */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 no-print">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-sm flex items-center gap-2 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{es ? 'Volver' : 'Back'}</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleAudio}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-2 transition-colors ${
              isPlayingAudio ? 'bg-red-700 text-white' : 'bg-[#500000] text-white hover:bg-[#680000]'
            }`}
          >
            {isPlayingAudio ? <VolumeX className="w-4 h-4" aria-hidden="true" /> : <Volume2 className="w-4 h-4 text-amber-300" aria-hidden="true" />}
            <span>{isPlayingAudio ? (es ? 'Detener' : 'Stop') : es ? 'Leer en voz alta' : 'Read aloud'}</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            aria-label={es ? 'Compartir' : 'Share'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors"
          >
            <Share2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs hidden sm:flex items-center gap-1.5 transition-colors"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>{es ? 'Imprimir' : 'Print'}</span>
          </button>
        </div>
      </div>

      {/* Title + source */}
      <header className="mb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 font-medium mb-2">
          <span className="font-bold text-stone-800 uppercase tracking-wider text-[11px]">{TYPE_LABELS[article.type][language]}</span>
          <span aria-hidden="true">·</span>
          <span>{article.source_repository}</span>
          {article.date && (
            <>
              <span aria-hidden="true">·</span>
              <time dateTime={article.date}>{formatDate(article.date, language)}</time>
            </>
          )}
          {article.language === 'es' && (
            <span className="inline-flex items-center gap-1 font-bold text-stone-700 bg-stone-200 px-2 py-0.5 rounded-md">
              <Languages className="w-3 h-3" aria-hidden="true" />
              Español
            </span>
          )}
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 leading-tight mb-3">{article.title}</h1>
        <p className="text-xs sm:text-sm text-stone-600 mb-4">
          <strong>{es ? 'Autores: ' : 'Authors: '}</strong>
          {article.authors}
        </p>

        {/* Where it came from */}
        <div className="flex flex-wrap gap-2 mb-5 no-print">
          <a
            href={article.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[40px] px-3.5 py-2 bg-[#500000] text-white font-bold text-xs rounded-lg hover:bg-[#680000] inline-flex items-center gap-1.5"
          >
            <span>{sourceLabel}</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
          {article.pdf_url && (
            <a
              href={article.pdf_url}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-3.5 py-2 bg-white border border-stone-300 text-stone-800 font-bold text-xs rounded-lg hover:border-[#500000] inline-flex items-center gap-1.5"
            >
              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{es ? 'PDF imprimible' : 'Printable PDF'}</span>
            </a>
          )}
          {article.catalog_url && (
            <a
              href={article.catalog_url}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-3.5 py-2 bg-white border border-stone-300 text-stone-800 font-bold text-xs rounded-lg hover:border-[#500000] inline-flex items-center gap-1.5"
            >
              <span>{es ? 'Ficha en Extensión' : 'Extension listing'}</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          )}
        </div>

        {!lowDataMode && article.image_url && (
          <figure className="relative rounded-2xl overflow-hidden mb-2 h-40 sm:h-56 bg-stone-200 shadow-xs">
            <img src={article.image_url} alt="" className="w-full h-full object-cover" />
          </figure>
        )}
        {!lowDataMode && article.image_url && (
          <p className="text-[11px] text-stone-400 mb-5">
            {es ? 'Foto ilustrativa (USDA / Wikimedia Commons), no es de esta publicación.' : 'Illustrative photo (USDA / Wikimedia Commons), not from this publication.'}
          </p>
        )}

        {/* View toggle */}
        <div className="flex items-center justify-between flex-wrap gap-3 p-3 bg-stone-100 rounded-2xl no-print" role="group" aria-label={es ? 'Vista' : 'View'}>
          <div className="text-xs font-bold text-stone-800">{es ? 'Ver como:' : 'View as:'}</div>
          <div className="flex items-center gap-1 p-1 bg-white rounded-xl shadow-2xs border border-stone-200">
            {(['plain', 'original'] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => setView(v)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                  view === v ? 'bg-[#500000] text-white shadow-xs' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {v === 'plain' ? (es ? 'Lenguaje sencillo' : 'Plain language') : es ? 'Texto original' : 'Original text'}
              </button>
            ))}
          </div>
        </div>
      </header>

      {view === 'plain' ? (
        <section aria-label={es ? 'Resumen' : 'Summary'} className="card-surface bg-white border border-stone-200 rounded-2xl p-5 sm:p-7 shadow-xs mb-8 space-y-5">
          {/* Review status */}
          {summary && (
            <div
              className={`rounded-xl p-3 flex items-center justify-between gap-3 text-xs font-medium border ${
                article.review_status === 'reviewed'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  : 'bg-amber-50 border-amber-300 text-amber-950'
              }`}
            >
              <div className="flex items-center gap-2">
                {article.review_status === 'reviewed' ? (
                  <ShieldCheck className="w-5 h-5 text-[#2E7D32] shrink-0" aria-hidden="true" />
                ) : (
                  <Clock className="w-5 h-5 text-[#B45309] shrink-0" aria-hidden="true" />
                )}
                <span>
                  {article.review_status === 'reviewed' ? (
                    <>
                      <strong>{es ? 'Revisado por: ' : 'Reviewed by: '}</strong>
                      {article.reviewer_name}
                    </>
                  ) : (
                    <>
                      <strong>{es ? 'Borrador de IA. ' : 'AI draft. '}</strong>
                      {es
                        ? 'Escrito por IA a partir del texto original; ningún especialista lo ha revisado todavía.'
                        : 'Written by AI from the original text; no specialist has checked it yet.'}
                    </>
                  )}
                </span>
              </div>
            </div>
          )}

          {summary ? (
            <>
              <div className="p-4 rounded-xl bg-stone-50 border-2 border-[#500000]/20">
                <h2 className="text-xs font-bold text-[#500000] uppercase tracking-wider mb-1">{SUMMARY_FIELDS[0][language]}</h2>
                <p className="text-base sm:text-lg font-bold text-stone-900 leading-snug">{summary.takeaway}</p>
              </div>
              {SUMMARY_FIELDS.slice(1).map((f, i) =>
                f.key === 'things_to_watch' ? (
                  <div key={f.key} className="p-4 rounded-xl bg-amber-50/70 border border-amber-200">
                    <h3 className="text-xs font-bold text-amber-950 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600" aria-hidden="true" />
                      <span>{f[language]}</span>
                    </h3>
                    <p className="text-amber-950 text-sm leading-relaxed">{summary[f.key]}</p>
                  </div>
                ) : (
                  <div key={f.key}>
                    <h3 className="text-sm font-bold text-stone-800 uppercase tracking-wider mb-2">
                      {i + 1}. {f[language]}
                    </h3>
                    <p className="text-stone-800 text-base leading-relaxed pl-3 border-l-2 border-[#500000]/40">{summary[f.key]}</p>
                  </div>
                )
              )}
              <button
                type="button"
                onClick={handleSummarize}
                disabled={summarizing}
                className="text-xs font-bold text-stone-500 hover:text-[#500000] inline-flex items-center gap-1.5 no-print disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${summarizing ? 'animate-spin' : ''}`} aria-hidden="true" />
                {es ? 'Volver a generar el resumen' : 'Regenerate summary'}
              </button>
            </>
          ) : (
            <>
              <div>
                <h2 className="text-xs font-bold text-stone-500 uppercase tracking-wider mb-2">
                  {es ? 'Descripción de la fuente' : 'From the source'}
                </h2>
                <p className="text-stone-800 text-base leading-relaxed">{article.description}</p>
              </div>
              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
                <p className="text-sm text-stone-700">
                  {es
                    ? 'Obtenga un resumen sencillo en 5 partes, escrito por IA solo con el texto de esta publicación.'
                    : 'Get a 5-part plain-language summary, written by AI using only this publication’s text.'}
                </p>
                <button
                  type="button"
                  onClick={handleSummarize}
                  disabled={summarizing}
                  className="min-h-[44px] px-4 py-2 bg-[#500000] hover:bg-[#680000] text-white text-xs font-bold rounded-xl inline-flex items-center gap-2 whitespace-nowrap justify-center disabled:opacity-60"
                >
                  {summarizing ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                  )}
                  <span>{summarizing ? (es ? 'Escribiendo...' : 'Writing...') : es ? 'Explicar en lenguaje sencillo' : 'Explain in plain language'}</span>
                </button>
              </div>
            </>
          )}
          {summaryError && (
            <p role="alert" className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg p-3">
              {summaryError}
            </p>
          )}
        </section>
      ) : (
        <section aria-label={es ? 'Texto original' : 'Original text'} className="card-surface bg-white border border-stone-200 rounded-2xl p-5 sm:p-7 shadow-xs mb-8">
          <div className="flex items-center gap-2 mb-3 text-stone-900 font-bold">
            <BookOpen className="w-5 h-5 text-[#500000]" aria-hidden="true" />
            <h2>{isFullText ? (es ? 'Texto completo de la fuente' : 'Full text from the source') : es ? 'Descripción de la fuente' : 'Description from the source'}</h2>
          </div>
          <div className="text-stone-800 text-sm sm:text-base leading-relaxed whitespace-pre-line">{article.full_text}</div>
          {!isFullText && (
            <p className="mt-4 p-3 bg-stone-50 rounded-xl text-xs text-stone-600">
              {es
                ? 'Esta es la descripción pública. El documento completo está en la fuente.'
                : 'This is the public description. The full document is at the source.'}{' '}
              <a href={article.source_url} target="_blank" rel="noopener noreferrer" className="font-bold text-[#500000] underline">
                {sourceLabel}
              </a>
              {article.price && article.type === 'publication' ? ` · ${article.price}` : ''}
            </p>
          )}
          <p className="mt-4 text-[11px] text-stone-500">
            © Texas A&M AgriLife. {es ? 'Mostrado con atribución, con fines educativos.' : 'Shown with attribution for educational use.'}
            {article.rights ? ` · ${article.rights}` : ''}
          </p>
        </section>
      )}

      {isFullText && (
        <FieldGuideGenerator article={article} currentCounty={county} farmSettings={farmSettings} language={language} />
      )}

      {/* Share fallback (when the device has no native share sheet) */}
      {showShareModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
          onClick={(e) => e.target === e.currentTarget && setShowShareModal(false)}
          onKeyDown={(e) => e.key === 'Escape' && setShowShareModal(false)}
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-stone-200">
            <h2 id="share-title" className="font-bold text-lg text-stone-900 mb-3">
              {es ? 'Compartir' : 'Share'}
            </h2>
            <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-xs text-stone-800 mb-4 break-all select-all">
              {shareText} {link}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
              <button
                type="button"
                autoFocus
                onClick={() => {
                  navigator.clipboard?.writeText(`${shareText} ${link}`).then(() => {
                    setShareCopied(true);
                    setTimeout(() => setShareCopied(false), 2000);
                  });
                }}
                className="min-h-[44px] px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-900 font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>{shareCopied ? (es ? '¡Copiado!' : 'Copied!') : es ? 'Copiar' : 'Copy'}</span>
              </button>
              <a
                href={`sms:?&body=${encodeURIComponent(`${shareText} ${link}`)}`}
                className="min-h-[44px] px-3 rounded-xl bg-[#500000] text-white font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-[#680000]"
              >
                <MessageSquare className="w-4 h-4" aria-hidden="true" />
                <span>SMS</span>
              </a>
              <a
                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareText} ${link}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-3 rounded-xl bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-emerald-800"
              >
                WhatsApp
              </a>
            </div>
            <button
              type="button"
              onClick={() => setShowShareModal(false)}
              className="w-full min-h-[44px] border border-stone-300 text-stone-700 font-bold text-xs rounded-xl hover:bg-stone-100"
            >
              {es ? 'Cerrar' : 'Close'}
            </button>
          </div>
        </div>
      )}

      <p className="text-[11px] text-stone-400 flex items-center gap-1.5">
        <FileText className="w-3 h-3" aria-hidden="true" />
        {es
          ? 'Consulte con su agente de Extensión del condado antes de decisiones importantes.'
          : 'Check with your county Extension agent before major decisions.'}{' '}
        <a href={county.extensionOfficeUrl} target="_blank" rel="noopener noreferrer" className="underline">
          {county.name} County
        </a>
      </p>
    </div>
  );
};
