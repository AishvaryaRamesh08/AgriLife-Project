# AgriLife Research-to-Field

Real Texas A&M AgriLife publications, made practical for Texas farmers and ranchers: a searchable library of 600+ fact sheets, news and research records, plain-language AI summaries (labeled as drafts until a specialist reviews them), a 5-day forecast for any of Texas's 254 counties, "What this means for my farm" guides, and a chatbot that answers only from the library and cites its sources. English and Spanish.

Independent student project (3rd place, Google Labs Makeathon). Not affiliated with or endorsed by Texas A&M AgriLife. See [ROADMAP.md](ROADMAP.md) for the data sources and the plan to turn this into a real product.

## Where the content comes from

`npm run fetch:content` ([scripts/fetch-agrilife-content.mjs](scripts/fetch-agrilife-content.mjs)) builds `public/data/library.json` from public AgriLife sources, with no API keys:

| Source | What |
|---|---|
| AgriLife Extension (WordPress API) | Full-text fact sheets with PDFs, plus the publication catalog |
| AgriLife Today (WordPress API) | Farm & Ranch news |
| OAKTrust, Texas A&M Libraries (OAI-PMH) | Research records and abstracts |

GitHub Actions re-runs it on every deploy and every Monday. Photos are real USDA and Wikimedia Commons images; credits are in [src/assets/photos/credits.json](src/assets/photos/credits.json). County centroids come from the US Census Gazetteer ([src/data/texas-counties.json](src/data/texas-counties.json)).

**Live site:** https://aishvaryaramesh08.github.io/AgriLife-Project/

(team project, forked from Deveshwar123/AgriLife-Project)

## Two ways to run it

| | Static site (GitHub Pages) | Local server |
|---|---|---|
| Command | `npm run build:pages` | `npm run dev` |
| AI calls | Browser → Gemini, using the **visitor's own key** | Express (`server.ts`) → Gemini, using `GEMINI_API_KEY` |
| Key lives | Only in that visitor's browser (localStorage) | `.env` on the server (gitignored) |

Every article has its own link (`#/article/<id>`), so links can be shared and the Back button works.

Both modes use the same prompts in [`src/services/aiPrompts.ts`](src/services/aiPrompts.ts), so their answers follow the same grounding rules. [`src/services/aiClient.ts`](src/services/aiClient.ts) picks the mode at build time.

### Static site

Articles, weather (Open-Meteo), farm settings and the researcher dashboard work for everyone with no key. The first time a visitor uses an AI feature, the site asks for a free Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey). The key is checked with Google, kept only in that browser, and can be changed or removed from **Settings (sliders icon) → AI key**.

Never put a Gemini key in this repo or in a GitHub secret for the Pages build: anything baked into a static site is public.

Every push to `main` rebuilds and deploys the site with [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml).

### Local server

```bash
npm install
echo 'GEMINI_API_KEY="your-key"' > .env   # gitignored
npm run dev                              # http://localhost:3000
```

## Scripts

- `npm run dev`: Express + Vite dev server with the Gemini API routes
- `npm run build`: production build for the server (`NODE_ENV=production npm start`)
- `npm run build:pages`: static build for GitHub Pages (relative asset paths, browser-side AI)
- `npm run lint`: type-check
- `npm run fetch:content`: refresh the AgriLife library (about 40 seconds; respects AgriLife's crawl delay)
