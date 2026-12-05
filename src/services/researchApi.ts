/**
 * AgriLife Research-to-Field data service.
 *
 * The library is real AgriLife content, built by
 * scripts/fetch-agrilife-content.mjs into public/data/library.json and
 * refreshed weekly by GitHub Actions. It is loaded at runtime, so a content
 * refresh never needs a code change.
 *
 * AI summaries and reviewer approvals are kept in this browser's localStorage
 * until the project has a backend (see ROADMAP.md).
 */
import { Article, LibraryFile, PlainSummary, TexasCounty } from '../types/research';
import countiesFile from '../data/texas-counties.json';
import { photoFor, thumbFor } from './photos';

export const INSTITUTION_CONFIG = {
  name: 'AgriLife Research-to-Field',
  subtitle: 'Texas A&M research, made practical.',
  colors: {
    maroon: '#500000',
    successGreen: '#2E7D32',
    draftAmber: '#D97706',
  },
  dataSourceLabel: 'AgriLife Extension, AgriLife Today and OAKTrust',
  extensionDirectoryUrl: 'https://agrilifeextension.tamu.edu/county-offices/',
  counties: countiesFile.counties as TexasCounty[],
};

export const DEFAULT_COUNTY = 'Lubbock';

export function findCounty(name?: string): TexasCounty {
  const key = (name || DEFAULT_COUNTY).toLowerCase();
  return (
    INSTITUTION_CONFIG.counties.find((c) => c.name.toLowerCase() === key) ||
    INSTITUTION_CONFIG.counties.find((c) => c.name === DEFAULT_COUNTY)!
  );
}

/* ------------------------------------------------------------------ */
/* Loading                                                             */
/* ------------------------------------------------------------------ */

let libraryPromise: Promise<LibraryFile> | null = null;

export function loadLibrary(): Promise<LibraryFile> {
  if (!libraryPromise) {
    libraryPromise = fetch(`${import.meta.env.BASE_URL}data/library.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`Library request failed (${res.status})`);
        return res.json() as Promise<LibraryFile>;
      })
      .then((file) => ({
        ...file,
        articles: file.articles.map((a) => ({ ...a, image_url: photoFor(a.image_key), thumb_url: thumbFor(a.image_key) })),
      }))
      .catch((err) => {
        libraryPromise = null; // allow a retry
        throw err;
      });
  }
  return libraryPromise;
}

/* ------------------------------------------------------------------ */
/* Local summaries and reviews                                         */
/* ------------------------------------------------------------------ */

const SUMMARY_KEY = 'agrilife_summaries_v2';

interface StoredSummary {
  summaries: Partial<Record<'en' | 'es', PlainSummary>>;
  review_status: 'ai_draft' | 'reviewed';
  reviewer_name?: string;
}

function readStore(): Record<string, StoredSummary> {
  try {
    return JSON.parse(localStorage.getItem(SUMMARY_KEY) || '{}');
  } catch {
    return {};
  }
}

function writeStore(store: Record<string, StoredSummary>) {
  try {
    localStorage.setItem(SUMMARY_KEY, JSON.stringify(store));
  } catch (e) {
    console.warn('Could not save summary on this device:', e);
  }
}

export function withLocalData(article: Article): Article {
  const local = readStore()[article.id];
  if (!local) return article;
  return {
    ...article,
    summaries: { ...article.summaries, ...local.summaries },
    review_status: local.review_status,
    reviewer_name: local.reviewer_name,
  };
}

/** Saves an AI-generated summary (status: AI draft) for one language. */
export function saveAiSummary(article: Article, language: 'en' | 'es', summary: PlainSummary): Article {
  const store = readStore();
  const prev = store[article.id];
  store[article.id] = {
    summaries: { ...prev?.summaries, [language]: summary },
    // A new AI draft in any language means the article needs review again.
    review_status: 'ai_draft',
  };
  writeStore(store);
  return withLocalData(article);
}

/* ------------------------------------------------------------------ */
/* Filtering, ranking and search                                       */
/* ------------------------------------------------------------------ */

export interface ArticleFilters {
  crop?: string;
  topic?: string;
  region?: string;
  type?: string;
  county?: string;
  /** The farmer's own crops, used to rank matching articles first. */
  farmCrops?: string[];
  language?: 'en' | 'es';
}

const norm = (s: string) => s.toLowerCase();
const isAll = (v?: string) => !v || v === 'all';

function matchesFilters(a: Article, f: ArticleFilters): boolean {
  if (!isAll(f.type) && a.type !== f.type) return false;
  if (!isAll(f.crop) && !a.crops.some((c) => norm(c) === norm(f.crop!))) return false;
  if (!isAll(f.topic) && !a.topics.some((t) => norm(t) === norm(f.topic!))) return false;
  if (!isAll(f.region) && !a.texas_regions.some((r) => norm(r).includes(norm(f.region!)))) return false;
  return true;
}

function personalScore(a: Article, f: ArticleFilters): number {
  let score = 0;
  const county = f.county ? findCounty(f.county) : null;
  if (county && a.texas_regions.some((r) => norm(r) === norm(county.region))) score += 3;
  if (f.farmCrops?.length && a.crops.some((c) => f.farmCrops!.includes(c))) score += 2;
  if (f.language && a.language === f.language) score += 1;
  if (a.access === 'open') score += 1;
  return score;
}

const byDateDesc = (a: Article, b: Article) => (b.date || '').localeCompare(a.date || '');

export function filterArticles(all: Article[], filters: ArticleFilters = {}): Article[] {
  return all
    .filter((a) => matchesFilters(a, filters))
    .map((a) => ({ a, s: personalScore(a, filters) }))
    .sort((x, y) => y.s - x.s || byDateDesc(x.a, y.a))
    .map(({ a }) => a);
}

const STOPWORDS = new Set(
  'a an and are as at be by can do does for from how i in is it my of on or should the this to was what when where which who why will with you your de la el en los las para por que como'.split(
    ' '
  )
);

export function tokenize(text: string): string[] {
  return norm(text)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2 && !STOPWORDS.has(t));
}

/** Keyword relevance: title and tags weigh most, body text least. */
export function relevance(a: Article, terms: string[]): number {
  if (!terms.length) return 0;
  const title = norm(a.title);
  const tags = norm([...a.crops, ...a.topics, ...a.texas_regions].join(' '));
  const desc = norm(a.description);
  const body = norm(a.full_text.slice(0, 20000));
  let score = 0;
  let matched = 0;
  for (const t of terms) {
    const stem = t.length > 5 ? t.slice(0, -1) : t; // irrigation ~ irrigate, worms ~ worm
    let hit = 0;
    if (title.includes(stem)) hit += 6;
    if (tags.includes(stem)) hit += 4;
    if (desc.includes(stem)) hit += 2;
    if (body.includes(stem)) hit += 1;
    if (hit) matched++;
    score += hit;
  }
  // Prefer documents that cover more of the question's words.
  return score * (matched / terms.length);
}

export function searchArticles(all: Article[], query: string, filters: ArticleFilters = {}): Article[] {
  const terms = tokenize(query);
  const filtered = filterArticles(all, filters);
  if (!terms.length) return filtered;
  return filtered
    .map((a) => ({ a, s: relevance(a, terms) }))
    .filter((x) => x.s > 0)
    .sort((x, y) => y.s - x.s || byDateDesc(x.a, y.a))
    .map(({ a }) => a);
}

/** Top-k articles for a chatbot question (retrieval step of the grounded chat). */
export function retrieveForQuestion(all: Article[], question: string, k = 5): Article[] {
  const terms = tokenize(question);
  return all
    .map((a) => ({ a, s: relevance(a, terms) + (a.access === 'open' ? 0.5 : 0) }))
    .filter((x) => x.s > 1)
    .sort((x, y) => y.s - x.s)
    .slice(0, k)
    .map(({ a }) => a);
}

/* ------------------------------------------------------------------ */
/* Display helpers                                                     */
/* ------------------------------------------------------------------ */

export function formatDate(date: string, language: 'en' | 'es'): string {
  if (!date) return '';
  if (/^\d{4}$/.test(date)) return date;
  const d = new Date(date + 'T12:00:00');
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString(language === 'es' ? 'es-US' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export const TYPE_LABELS: Record<Article['type'], { en: string; es: string }> = {
  factsheet: { en: 'Extension fact sheet', es: 'Hoja informativa' },
  news: { en: 'AgriLife Today news', es: 'Noticia de AgriLife Today' },
  publication: { en: 'Extension publication', es: 'Publicación de Extensión' },
  research: { en: 'Research archive', es: 'Archivo de investigación' },
};
