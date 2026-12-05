#!/usr/bin/env node
/**
 * Builds public/data/library.json from real, publicly available Texas A&M
 * AgriLife sources. No API keys are needed.
 *
 *   1. AgriLife Extension fact sheets   agrilifeextension.tamu.edu/wp-json/wp/v2/library
 *      Full text + printable PDF, with the real authors.
 *   2. AgriLife Today "Farm & Ranch"    agrilifetoday.tamu.edu/wp-json/wp/v2/posts
 *      Full-text news stories. AgriLife Today allows reuse with attribution.
 *   3. AgriLife Extension catalog       agrilifeextension.tamu.edu/wp-json/wp/v2/asset-external
 *      Publication descriptions that link to AgriLife Learn (summary only).
 *   4. OAKTrust (Texas A&M Libraries)   oaktrust.library.tamu.edu/server/oai/request (OAI-PMH)
 *      Metadata and abstracts for AgriLife collections (summary only, links to
 *      the handle). OAKTrust's robots.txt allows search and reference use but
 *      reserves AI training, so we keep only metadata and never train on it.
 *
 * Usage:  node scripts/fetch-agrilife-content.mjs
 * Exits non-zero only if nothing at all could be fetched, so a flaky source
 * never wipes out the published library.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public', 'data', 'library.json');
const UA = 'AgriLife-Research-to-Field/1.0 (student project; https://github.com/AishvaryaRamesh08/AgriLife-Project)';

const EXT = 'https://agrilifeextension.tamu.edu/wp-json/wp/v2';
const TODAY = 'https://agrilifetoday.tamu.edu/wp-json/wp/v2';
const OAI = 'https://oaktrust.library.tamu.edu/server/oai/request';

// agrilifeextension.tamu.edu/robots.txt asks for Crawl-delay: 10.
const DELAY_MS = { ext: 10_000, today: 1_500, oai: 2_000 };
const LIMITS = { todayPosts: 60, catalog: 240, oaiPerSet: 400 };

const TODAY_FARM_RANCH = 5963;
const CATALOG_CATEGORIES = [1484, 1376, 1455, 1489]; // plants-crops, animals-livestock, insects-pests-diseases, ranch-rangeland
const OAI_SETS = [
  { set: 'col_1969.1_200958', label: 'Crops and Crop Management' },
  { set: 'col_1969.1_199528', label: 'Beef Cattle Resources' },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const lastHit = {};
async function politeFetch(kind, url) {
  const wait = (lastHit[kind] || 0) + DELAY_MS[kind] - Date.now();
  if (wait > 0) await sleep(wait);
  lastHit[kind] = Date.now();
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json, text/xml' } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res;
}

/* ------------------------------------------------------------------ */
/* Text helpers                                                        */
/* ------------------------------------------------------------------ */

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', deg: '°' };
export function decode(s = '') {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
}

export function htmlToText(html = '') {
  return decode(
    html
      .replace(/<(script|style|figure|figcaption|header)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<li[^>]*>/gi, '\n• ')
      .replace(/<\/(p|div|h[1-6]|li|tr|table|ul|ol|blockquote)>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/[ \t ]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const clip = (s, n) => (s.length > n ? s.slice(0, s.lastIndexOf(' ', n) > n * 0.6 ? s.lastIndexOf(' ', n) : n).trim() + '…' : s);
const firstSentences = (s, n = 320) => clip(s.replace(/\s+/g, ' ').trim(), n);

/* ------------------------------------------------------------------ */
/* Tagging: crops, topics, Texas regions, photo                        */
/* ------------------------------------------------------------------ */

// Keys must match the crop names used in the app's filters and My Farm picker.
const CROPS = {
  Cotton: /\bcotton\b|\bgin(s|ning)?\b|\blint\b/i,
  'Grain Sorghum': /\bsorghum\b|\bmilo\b/i,
  Corn: /\bcorn\b|\bmaize\b/i,
  Wheat: /\bwheat\b/i,
  Rice: /\brice\b/i,
  Peanuts: /\bpeanuts?\b/i,
  'Beef Cattle': /\bcattle\b|\bbeef\b|\bcows?\b|\bcalf\b|\bcalves\b|\bheifers?\b|\bsteers?\b|\bbulls?\b|\bherd\b/i,
  'Pasture / Hay': /\bpastures?\b|\bhay\b|\bforage\b|\bbermudagrass\b|\bgrazing\b/i,
  'Sheep / Goats': /\bsheep\b|\bgoats?\b|\blambs?\b/i,
  Poultry: /\bpoultry\b|\bchickens?\b|\bbroilers?\b|\begg(s)? (production|layers?)\b/i,
  Hogs: /\bswine\b|\bhogs?\b|\bpigs?\b/i,
  Horses: /\bhorses?\b|\bequine\b/i,
  Vegetables: /\bvegetables?\b|\btomato(es)?\b|\bonions?\b|\bokra\b|\bcarrots?\b|\bpeppers?\b|\bbeets?\b|\bcabbage\b|\bspinach\b|\bartichokes?\b|\bginger\b/i,
  Citrus: /\bcitrus\b|\bgrapefruit\b|\boranges?\b/i,
  Pecans: /\bpecans?\b/i,
  Peaches: /\bpeach(es)?\b/i,
  'Wine Grapes': /\bgrapes?\b|\bvineyards?\b|\bwine\b/i,
  'Cover Crops': /\bcover crops?\b/i,
};

const TOPICS = {
  drought: /\bdrought\b|\bdry (conditions|spell|weather)\b|\bwater stress\b/i,
  irrigation: /\birrigat/i,
  pests: /\bpests?\b|\binsects?\b|\bworms?\b|\baphids?\b|\bscrewworm\b|\bthrips\b|\bmealybug\b|\bjassid\b|\bleafhopper\b|\bmites?\b|\bflies\b|\bticks?\b|\bfleas?\b|\bchiggers?\b|\bdelphacid\b|\bentomolog/i,
  disease: /\bdisease\b|\bvirus\b|\bpathogen\b|\bfung(us|al|icide)\b|\binfection\b|\bmyiasis\b/i,
  weeds: /\bweeds?\b|\bherbicide\b|\binvasive plants?\b|\bbrush\b|\bmesquite\b/i,
  'soil health': /\bsoils?\b|\bfertili[sz]/i,
  planting: /\bplant(ing)? date\b|\bseeding\b|\bplanting\b|\bvariet(y|ies)\b|\bhybrids?\b/i,
  livestock: /\blivestock\b|\bcattle\b|\branch(ers?|ing)?\b|\bgoats?\b|\bsheep\b|\bswine\b|\bhorses?\b|\bpoultry\b/i,
  weather: /\bweather\b|\bfreeze\b|\bfrost\b|\brainfall\b|\bheat\b|\bstorms?\b|\bhurricane\b/i,
  markets: /\bmarkets?\b|\bprices?\b|\beconomic\b|\bprofit\b|\bbudgets?\b/i,
  wildlife: /\bwildlife\b|\bdeer\b|\bquail\b|\bferal\b|\bbirds?\b|\bbears?\b/i,
  water: /\bwater (quality|wells?|conservation)\b|\baquifer\b|\bwatershed\b/i,
};

// Region names line up with the counties in src/services/researchApi.ts.
const REGIONS = {
  'High Plains': /\bhigh plains\b|\blubbock\b|\bhale county\b|\bplainview\b|\bcastro\b|\bhalfway\b/i,
  Panhandle: /\bpanhandle\b|\bamarillo\b|\bbushland\b|\bdeaf smith\b|\bpotter county\b|\bdallam\b|\bhereford\b(?! heifers)/i,
  'South Plains': /\bsouth plains\b|\blamesa\b|\blynn county\b/i,
  'Rolling Plains': /\brolling plains\b|\bvernon\b|\bchillicothe\b|\bwichita falls\b/i,
  'Central Texas / Brazos Valley': /\bbrazos\b|\bcollege station\b|\bbryan\b|\bwaco\b|\bmclennan\b|\btemple\b|\bcentral texas\b/i,
  'Blackland Prairie': /\bblackland\b|\bwilliamson county\b|\bellis county\b|\bstiles farm\b/i,
  'Coastal Bend': /\bcoastal bend\b|\bcorpus christi\b|\bnueces\b|\bsan patricio\b|\bvictoria\b/i,
  'Rio Grande Valley': /\brio grande valley\b|\bweslaco\b|\bmcallen\b|\bharlingen\b|\bhidalgo county\b|\bthe valley\b/i,
  'Hill Country': /\bhill country\b|\bfredericksburg\b|\bgillespie\b|\bkerrville\b|\bedwards plateau\b|\bjunction\b/i,
  'Winter Garden': /\bwinter garden\b|\buvalde\b|\bcrystal city\b/i,
  'East Texas': /\beast texas\b|\boverton\b|\btyler\b|\blongview\b|\bnacogdoches\b/i,
  'Gulf Coast': /\bgulf coast\b|\bbeaumont\b|\bhouston\b|\bfort bend\b|\brosenberg\b|\bwharton\b|\beagle lake\b/i,
  'West Texas / Trans-Pecos': /\btrans-pecos\b|\bfar west texas\b|\bel paso\b|\bfort stockton\b|\bsan angelo\b|\bpecos\b/i,
};

const PHOTO_FOR_CROP = {
  Cotton: 'cotton', 'Grain Sorghum': 'sorghum', Corn: 'corn', Wheat: 'wheat', Rice: 'wheat', Peanuts: 'soil',
  'Beef Cattle': 'cattle', 'Pasture / Hay': 'rangeland', 'Sheep / Goats': 'goats', Poultry: 'livestock', Hogs: 'livestock',
  Horses: 'livestock', Vegetables: 'vegetables', Citrus: 'citrus', Pecans: 'pecans', Peaches: 'vegetables',
  'Wine Grapes': 'vegetables', 'Cover Crops': 'soil',
};
const PHOTO_FOR_TOPIC = {
  pests: 'pests', disease: 'pests', irrigation: 'irrigation', drought: 'corn', 'soil health': 'soil', livestock: 'livestock',
  weeds: 'rangeland', wildlife: 'rangeland', water: 'irrigation',
};

function rankMatches(dict, title, body, max) {
  const scored = [];
  for (const [name, re] of Object.entries(dict)) {
    const g = new RegExp(re.source, 'gi');
    const inTitle = (title.match(g) || []).length;
    const inBody = (body.match(g) || []).length;
    // A single passing mention in a long body isn't enough to tag it.
    const score = inTitle * 5 + inBody;
    if (inTitle > 0 || inBody >= 2) scored.push([name, score]);
  }
  return scored.sort((a, b) => b[1] - a[1]).slice(0, max).map(([n]) => n);
}

function tag(title, body) {
  const crops = rankMatches(CROPS, title, body, 4);
  const topics = rankMatches(TOPICS, title, body, 4);
  const regions = rankMatches(REGIONS, title, body, 4);
  // Crop first (a cotton pest gets the cotton photo); the caterpillar photo
  // only for crop pests with no clearer match; livestock pests get cattle.
  const topicPhoto = topics.map((t) => PHOTO_FOR_TOPIC[t]).find(Boolean);
  const photo =
    (crops[0] && PHOTO_FOR_CROP[crops[0]]) ||
    (topics.includes('livestock') || /screwworm|myiasis|livestock/i.test(title) ? 'cattle' : '') ||
    topicPhoto ||
    'hero';
  return { crops, topics, texas_regions: regions.length ? regions : ['Statewide'], image_key: photo };
}

const SPANISH = /\b(el|la|los|las|del|para|sobre|manejo|ganado|productores|qué|cómo|gusano|cuidados)\b/gi;
const detectLanguage = (title, body) =>
  (title.match(SPANISH) || []).length >= 2 || (body.slice(0, 600).match(SPANISH) || []).length >= 12 ? 'es' : 'en';

const isoDate = (s) => (s ? new Date(s).toISOString().slice(0, 10) : '');

/* ------------------------------------------------------------------ */
/* Source 1: Extension fact sheets (full text)                         */
/* ------------------------------------------------------------------ */

async function fetchFactSheets() {
  const res = await politeFetch('ext', `${EXT}/library?per_page=100&_fields=id,date,modified,link,title,content,yoast_head_json`);
  const items = await res.json();
  return items.map((it) => {
    const html = it.content.rendered;
    const title = decode(it.title.rendered).trim();
    const pdf = (html.match(/href="([^"]+\.pdf)"/i) || [])[1] || '';
    let text = htmlToText(html.replace(/<header[\s\S]*?<\/header>/i, ''));
    // htmlToText drops <header> blocks, so rename the tag before converting it.
    const head = htmlToText(((html.match(/<header[\s\S]*?<\/header>/i) || [''])[0]).replace(/<(\/?)header/gi, '<$1div'));
    const authorLine =
      (head.match(/Authors?:\s*([^\n]+)/i) || [])[1] ||
      (head.split('\n').find((l) => /,|\band\b/.test(l) && !/download|pdf/i.test(l) && l !== title) || '');
    const authors = authorLine.replace(/\s?\d+\s?(?=,|$| and)/g, '').replace(/\*/g, '').replace(/\s+,/g, ',').trim();
    text = text.replace(/Download a printable PDF version of this fact sheet/gi, '').trim();
    const description = decode(it.yoast_head_json?.description || '') || firstSentences(text);
    const language = detectLanguage(title, text);
    return {
      id: `ext-fs-${it.id}`,
      type: 'factsheet',
      title,
      authors: authors || 'Texas A&M AgriLife Extension Service',
      date: isoDate(it.modified || it.date),
      source_repository: 'AgriLife Extension',
      source_url: it.link,
      pdf_url: pdf,
      access: 'open',
      language,
      description,
      full_text: text,
      has_technique: true,
      review_status: 'source',
      ...tag(title, text),
    };
  });
}

/* ------------------------------------------------------------------ */
/* Source 2: AgriLife Today Farm & Ranch news (full text)              */
/* ------------------------------------------------------------------ */

async function fetchNews() {
  const out = [];
  for (let page = 1; out.length < LIMITS.todayPosts; page++) {
    const res = await politeFetch(
      'today',
      `${TODAY}/posts?categories=${TODAY_FARM_RANCH}&per_page=50&page=${page}&_fields=id,date,link,title,content,excerpt,author_info,yoast_head_json`
    );
    const items = await res.json();
    if (!items.length) break;
    for (const it of items) {
      const title = decode(it.title.rendered).trim();
      const text = htmlToText(it.content.rendered);
      if (text.length < 400) continue;
      out.push({
        id: `today-${it.id}`,
        type: 'news',
        title,
        authors: decode(it.author_info?.display_name || it.yoast_head_json?.author || 'AgriLife Today'),
        date: isoDate(it.date),
        source_repository: 'AgriLife Today',
        source_url: it.link,
        access: 'open',
        language: 'en',
        description: decode(htmlToText(it.excerpt?.rendered || '')) || firstSentences(text),
        full_text: text,
        has_technique: false,
        review_status: 'source',
        ...tag(title, text),
      });
    }
  }
  return out.slice(0, LIMITS.todayPosts);
}

/* ------------------------------------------------------------------ */
/* Source 3: Extension publication catalog (summary only)              */
/* ------------------------------------------------------------------ */

async function fetchCatalog() {
  const out = [];
  for (let page = 1; out.length < LIMITS.catalog; page++) {
    const res = await politeFetch(
      'ext',
      `${EXT}/asset-external?categories=${CATALOG_CATEGORIES.join(',')}&per_page=100&page=${page}&orderby=date&order=desc&_fields=id,date,link,title,content,excerpt,acf`
    );
    const items = await res.json();
    if (!items.length) break;
    for (const it of items) {
      const title = decode(it.title.rendered).trim();
      const text = htmlToText(it.content.rendered).replace(/^(Publication|Course) Information\s*/i, '');
      const details = it.acf?.optional_details || {};
      const pub = details.publication_date || '';
      const date = /^\d{8}$/.test(pub) ? `${pub.slice(0, 4)}-${pub.slice(4, 6)}-${pub.slice(6, 8)}` : isoDate(it.date);
      out.push({
        id: `ext-pub-${it.id}`,
        type: 'publication',
        title,
        authors: decode(details.asset_author || '') || 'Texas A&M AgriLife Extension Service',
        date,
        source_repository: 'AgriLife Extension catalog',
        source_url: it.acf?.external_url || it.link,
        catalog_url: it.link,
        price: details.price || '',
        access: 'summary-only',
        language: /spanish|español/i.test(details.language || '') ? 'es' : detectLanguage(title, text),
        description: firstSentences(text, 420),
        full_text: text,
        has_technique: false,
        review_status: 'source',
        ...tag(title, text),
      });
    }
    if (items.length < 100) break;
  }
  return out.slice(0, LIMITS.catalog);
}

/* ------------------------------------------------------------------ */
/* Source 4: OAKTrust via OAI-PMH (metadata + abstract only)           */
/* ------------------------------------------------------------------ */

const dc = (rec, tag) =>
  [...rec.matchAll(new RegExp(`<dc:${tag}[^>]*>([\\s\\S]*?)</dc:${tag}>`, 'g'))].map((m) => decode(decode(m[1])).trim());

async function fetchOakTrust() {
  const out = [];
  for (const { set, label } of OAI_SETS) {
    let url = `${OAI}?verb=ListRecords&metadataPrefix=oai_dc&set=${set}`;
    let count = 0;
    while (url && count < LIMITS.oaiPerSet) {
      const xml = await (await politeFetch('oai', url)).text();
      for (const rec of xml.match(/<record>[\s\S]*?<\/record>/g) || []) {
        if (/status="deleted"/.test(rec)) continue;
        const title = (dc(rec, 'title')[0] || '').replace(/\s+/g, ' ');
        const handle = dc(rec, 'identifier').find((i) => /hdl\.handle\.net/.test(i));
        if (!title || !handle) continue;
        const years = dc(rec, 'date').map((d) => d.slice(0, 4)).filter((y) => /^\d{4}$/.test(y)).sort();
        const year = years[0] || '';
        const abstract = dc(rec, 'description').join('\n\n');
        const subjects = dc(rec, 'subject').join(', ');
        const body = [abstract, subjects && `Subjects: ${subjects}`].filter(Boolean).join('\n\n');
        count++;
        out.push({
          id: `oak-${handle.split('/').pop()}`,
          type: 'research',
          title,
          authors: dc(rec, 'creator').join('; ') || 'Texas A&M AgriLife',
          date: year,
          source_repository: `OAKTrust · ${label}`,
          source_url: handle.replace(/^http:/, 'https:'),
          rights: dc(rec, 'rights')[0] || '',
          access: 'summary-only',
          language: 'en',
          description: firstSentences(abstract || `${label} record in the Texas A&M OAKTrust repository.`, 420),
          full_text: body,
          has_technique: false,
          review_status: 'source',
          ...tag(title, body),
        });
      }
      const token = (xml.match(/<resumptionToken[^>]*>([^<]+)<\/resumptionToken>/) || [])[1];
      url = token ? `${OAI}?verb=ListRecords&resumptionToken=${encodeURIComponent(token)}` : '';
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */

async function main() {
  let previous = null;
  try {
    previous = JSON.parse(await readFile(OUT, 'utf8'));
  } catch {
    /* first run */
  }

  const sources = [
    ['factsheets', fetchFactSheets],
    ['news', fetchNews],
    ['catalog', fetchCatalog],
    ['oaktrust', fetchOakTrust],
  ];
  const articles = [];
  const counts = {};
  for (const [name, fn] of sources) {
    try {
      const items = await fn();
      counts[name] = items.length;
      articles.push(...items);
      console.log(`✓ ${name}: ${items.length}`);
    } catch (err) {
      // Keep the last good copy of this source rather than dropping it.
      const kept = (previous?.articles || []).filter((a) => a.id.startsWith({ factsheets: 'ext-fs-', news: 'today-', catalog: 'ext-pub-', oaktrust: 'oak-' }[name]));
      counts[name] = kept.length;
      articles.push(...kept);
      console.warn(`✗ ${name} failed (${err.message}); kept ${kept.length} from the previous run`);
    }
  }

  if (!articles.length) {
    console.error('Nothing fetched and no previous data. Leaving library.json untouched.');
    process.exit(1);
  }

  // Same title from two sources: keep the full-text one.
  const seen = new Map();
  for (const a of articles) {
    const key = a.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const prev = seen.get(key);
    if (!prev || (prev.access !== 'open' && a.access === 'open')) seen.set(key, a);
  }
  const deduped = [...seen.values()].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(
    OUT,
    JSON.stringify({ generated_at: new Date().toISOString(), counts, articles: deduped }) + '\n'
  );
  console.log(`Wrote ${deduped.length} items to ${OUT.replace(ROOT + '/', '')}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
