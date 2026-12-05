import React from 'react';
import { ShieldCheck, Clock, ArrowRight, CheckCircle2, FileText, Languages } from 'lucide-react';
import { Article, MyFarmSettings } from '../types/research';
import { TYPE_LABELS, formatDate } from '../services/researchApi';

interface ArticleCardProps {
  article: Article;
  onSelect: (article: Article) => void;
  language: 'en' | 'es';
  lowDataMode: boolean;
  farmSettings: MyFarmSettings;
}

export const StatusBadge: React.FC<{ article: Article; language: 'en' | 'es' }> = ({ article, language }) => {
  const es = language === 'es';
  if (article.review_status === 'reviewed') {
    return (
      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2E7D32] min-w-0">
        <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span className="truncate">
          {es ? 'Resumen revisado por ' : 'Summary reviewed by '}
          {article.reviewer_name?.split(',')[0] || (es ? 'especialista' : 'specialist')}
        </span>
      </div>
    );
  }
  if (article.review_status === 'ai_draft') {
    return (
      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#B45309]">
        <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{es ? 'Resumen IA sin revisar' : 'AI summary, not yet reviewed'}</span>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-600">
      <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>{es ? 'Texto original de AgriLife' : 'Original AgriLife text'}</span>
    </div>
  );
};

export const ArticleCard: React.FC<ArticleCardProps> = ({ article, onSelect, language, lowDataMode, farmSettings }) => {
  const es = language === 'es';
  const matchesFarm = article.crops.some((c) => farmSettings.crops.includes(c));
  const summary = article.summaries?.[language];

  return (
    <article className="card-surface group relative bg-[#F5F5F5] hover:bg-white border border-stone-200 hover:border-[#500000]/40 rounded-2xl p-5 transition-all shadow-xs hover:shadow-md flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 text-xs text-stone-500 font-medium">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-bold text-stone-800 uppercase tracking-wider text-[11px]">
              {TYPE_LABELS[article.type][language]}
            </span>
            {article.date && (
              <>
                <span aria-hidden="true">·</span>
                <time dateTime={article.date}>{formatDate(article.date, language)}</time>
              </>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {article.language === 'es' && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-stone-700 bg-stone-200 px-2 py-0.5 rounded-md">
                <Languages className="w-3 h-3" aria-hidden="true" />
                Español
              </span>
            )}
            {matchesFarm && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#500000] bg-[#500000]/10 px-2 py-0.5 rounded-md">
                <CheckCircle2 className="w-3 h-3 text-[#500000]" aria-hidden="true" />
                {es ? 'Su cultivo' : 'Your crop'}
              </span>
            )}
          </div>
        </div>

        {/* The whole card is clickable via this button's stretched ::after. */}
        <h3 className="text-lg sm:text-xl font-bold text-stone-900 group-hover:text-[#500000] transition-colors leading-snug mb-3">
          <button
            type="button"
            onClick={() => onSelect(article)}
            className="text-left after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-4 focus-visible:after:ring-[#500000]/40"
          >
            {article.title}
          </button>
        </h3>

        <p className="text-sm text-stone-700 leading-relaxed mb-4 line-clamp-4">
          {summary ? (
            <>
              <strong className="text-stone-900">{es ? 'En pocas palabras: ' : 'In short: '}</strong>
              {summary.takeaway}
            </>
          ) : (
            article.description
          )}
        </p>

        {!lowDataMode && (article.thumb_url || article.image_url) && (
          <div className="relative mb-4 h-40 rounded-xl overflow-hidden bg-stone-200">
            <img
              src={article.thumb_url || article.image_url}
              alt=""
              width={640}
              height={427}
              className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
              decoding="async"
            />
          </div>
        )}

        {(article.crops.length > 0 || article.topics.length > 0) && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-600 mb-4">
            {article.crops.length > 0 && (
              <>
                <span className="font-semibold text-stone-800">{es ? 'Cultivos:' : 'Crops:'}</span>
                <span>{article.crops.join(' · ')}</span>
              </>
            )}
            {article.crops.length > 0 && article.topics.length > 0 && <span className="text-stone-300">|</span>}
            {article.topics.length > 0 && (
              <>
                <span className="font-semibold text-stone-800">{es ? 'Temas:' : 'Topics:'}</span>
                <span className="capitalize">{article.topics.join(' · ')}</span>
              </>
            )}
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-stone-200 flex items-center justify-between gap-3">
        <StatusBadge article={article} language={language} />
        <div className="flex items-center gap-1 text-xs font-bold text-[#500000] group-hover:translate-x-1 transition-transform shrink-0" aria-hidden="true">
          <span>{es ? 'Abrir' : 'Open'}</span>
          <ArrowRight className="w-4 h-4" />
        </div>
      </div>
    </article>
  );
};
