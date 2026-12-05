/** factsheet: AgriLife Extension full-text fact sheet. news: AgriLife Today story.
 *  publication: Extension catalog entry (description only). research: OAKTrust record. */
export type ArticleType = 'factsheet' | 'news' | 'publication' | 'research';
export type AccessType = 'open' | 'summary-only';
/** source: original AgriLife text, no AI summary yet. ai_draft: AI summary not yet
 *  checked by a specialist. reviewed: summary approved by a named specialist. */
export type ReviewStatus = 'source' | 'ai_draft' | 'reviewed';

export interface PlainSummary {
  takeaway: string;
  what_they_studied: string;
  what_found: string;
  what_it_means: string;
  things_to_watch: string;
}

export interface Article {
  id: string;
  type: ArticleType;
  title: string;
  authors: string;
  /** ISO date (YYYY-MM-DD) or a bare year for older OAKTrust records. */
  date: string;
  source_repository: string;
  source_url: string;
  pdf_url?: string;
  catalog_url?: string;
  price?: string;
  rights?: string;
  access: AccessType;
  /** Language the source was written in. */
  language: 'en' | 'es';
  /** Short description from the source itself (not AI). */
  description: string;
  crops: string[];
  topics: string[];
  texas_regions: string[];
  full_text: string;
  has_technique: boolean;
  review_status: ReviewStatus;
  reviewer_name?: string;
  image_key?: string;
  image_url?: string;
  /** Small version of image_url for library cards. */
  thumb_url?: string;
  /** AI-generated (or reviewer-approved) plain-language summaries, per language. */
  summaries?: Partial<Record<'en' | 'es', PlainSummary>>;
}

export interface LibraryFile {
  generated_at: string;
  counts: Record<string, number>;
  articles: Article[];
}

export interface TexasCounty {
  name: string;
  region: string;
  lat: number;
  lon: number;
  extensionOfficeUrl: string;
  fips?: string;
}

export interface MyFarmSettings {
  county: string;
  crops: string[];
  firstTimeCompleted: boolean;
}
