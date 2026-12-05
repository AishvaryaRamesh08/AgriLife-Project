# From makeathon demo to real product

_Last updated: December 2026_

## Where things stand

The makeathon build (3rd place, Google Labs Makeathon) was a good-looking demo, but its content was **invented**: 7 "studies" with made-up findings, fake OAKTrust links, and real AgriLife scientists' names attached to results they never published. It also had invented farmer testimonials, a fake video generator, and fallback weather that showed made-up numbers when the forecast failed. None of that could ship.

The `real-agrilife-data` branch replaces all of it:

| Area | Before | Now |
|---|---|---|
| Content | 7 fabricated articles | **633 real AgriLife items**, refreshed weekly |
| Photos | 5 AI-generated images | 15 real photos (13 public-domain USDA photos from Texas farms, 2 CC BY-SA), credited on the About page |
| Counties | 14 | All **254** Texas counties, with live weather and a link to the local Extension office |
| Plain-language summaries | Hand-written for the fake articles | Generated on demand by Gemini from the real text, **labeled "AI draft" until a specialist approves them** |
| Chatbot | Saw only 7 hard-coded summaries | Searches the whole library and answers from the top 5 matching documents, citing them |
| Links | No URLs; Back button left the site | Every article has a shareable link; Back works |
| Weather when offline | Showed made-up numbers | Says it couldn't load and offers to retry |

## The data: what's available

Everything below was checked directly against the live sites in December 2026.

| Source | What you get | Access | Used now |
|---|---|---|---|
| **AgriLife Extension fact sheets** `agrilifeextension.tamu.edu/wp-json/wp/v2/library` | Full text + printable PDF + real authors (40 items, growing; several in Spanish) | Open JSON API, no key. robots.txt asks for a 10-second crawl delay | ✅ full text |
| **AgriLife Today** `agrilifetoday.tamu.edu/wp-json/wp/v2/posts` (and `/feed/` RSS) | Full-text news; "Farm & Ranch" category has ~3,000 stories | Open JSON API, no key. AgriLife Today allows reuse with attribution | ✅ latest 60 |
| **AgriLife Extension catalog** `.../wp-json/wp/v2/asset-external` | 2,500+ publications: title, description, date, link to AgriLife Learn | Open JSON API. Many PDFs are free on AgriLife Learn, some are paid | ✅ 240 most recent ag items (description only) |
| **OAKTrust** (Texas A&M Libraries) `oaktrust.library.tamu.edu/server/oai/request` | Metadata + abstracts for thousands of AgriLife docs: Soil & Crop Sciences (1,292, many marked "No Copyright – United States"), Extension Publications Archive (1,119), Experiment Station Bulletins (1,538), Beef Cattle Resources (213), Texas Water Resources Institute (792) | OAI-PMH is open. **PDF downloads and the REST API are behind a Cloudflare challenge** for scripts. robots.txt: `search=yes, ai-train=no, use=reference` | ✅ metadata for 2 collections |
| AgriLife Learn `agrilifelearn.tamu.edu` | The store behind the catalog (free + paid PDFs) | Salesforce storefront, no public API | ❌ link out only |
| USDA PubAg / NAL | 300k+ full-text USDA-funded articles | Public site; I didn't find a documented PubAg API | ❌ worth a follow-up |

Run `npm run fetch:content` to rebuild `public/data/library.json` (about 40 seconds). GitHub Actions also runs it on every deploy and every Monday.

### What we can't do yet, and why

1. **OAKTrust full text.** The PDFs are public in a browser, but Cloudflare blocks automated downloads, and the robots.txt reserves AI training. Feeding the text to a chatbot ("ai-input") isn't addressed either way. We should ask before we do it (see below).
2. **Showing AgriLife full text at scale.** AgriLife's [copyright guidelines](https://agrilife.tamu.edu/marketing-and-communications/resources/copyright-guidelines) say its work is "All Rights Reserved" by default, with educational use allowed. A student project showing fact sheets with attribution and links fits that. **A real product needs written permission.**
3. **The "AgriLife" name and Texas A&M maroon.** These are Texas A&M brands. The site now says "Independent student project. Not affiliated with or endorsed by Texas A&M AgriLife" in the footer and About page. For launch: get permission, or rename.

## Does being a TAMU student help?

Yes, but less than you might hope for the data itself. Here's what it does and doesn't get you.

**It does get you:**
- **Access to people.** As an Aggie you can email AgriLife Extension specialists, county agents, and Texas A&M Libraries staff and actually get replies. That's the real unlock.
- **Licensed journal access through Texas A&M University Libraries** (your NetID). That's fine for **your own research**, but those licenses **don't allow republishing papers in a public app**. Text mining for AI is a separate permission that varies by publisher. Don't put subscription papers into this site.
- **A faculty sponsor** is easiest to find from the inside. An AgriLife Extension specialist or an ALEC (Agricultural Leadership, Education & Communications) professor could sponsor it as a research or capstone project, and that opens the official doors below.

**It doesn't get you:** an OAKTrust API key or bulk PDF access. There isn't a student tier. You have to ask the Libraries.

### Who to ask, in order

1. **Texas A&M AgriLife Marketing & Communications.** Ask for written permission to show Extension fact sheets and AgriLife Today stories with attribution, and to generate AI summaries from them. Bring the live site and this page.
2. **Texas A&M University Libraries (OAKTrust team).** Ask whether they can allowlist the project's crawler for PDFs in the AgriLife collections, and confirm that using abstracts and full text for retrieval-augmented answers (no training) is OK.
3. **An AgriLife Extension specialist or county agent.** This could be someone whose fact sheet is already in the library (the authors are listed). Ask them to review summaries. A real reviewer's name on a summary is what makes this trustworthy. Without it, everything stays an "AI draft".

## What's left to make it a product

### 1. Remove the API-key wall (most important)
Right now a farmer has to get their own Gemini API key to use any AI feature. Almost no farmer will do that. Two fixes, best done together:

- **Pre-generate summaries in CI.** A GitHub Actions job, with a Gemini key stored as a repository secret, summarizes each new full-text item in English and Spanish and writes the results into `library.json`. The key never reaches the browser, and every visitor sees summaries instantly. The cost is small: about 100 documents a week.
- **A small backend for the chatbot**, such as a Cloudflare Worker or Firebase Function holding the key, with per-visitor rate limits. The same code already exists in `server.ts`.

### 2. Specialist review and feedback
The makeathon's reviewer mode, researcher dashboard and "Was this helpful?" box saved only to the visitor's own browser, so they were removed from the UI. Bring them back on a real database (Supabase or Firebase), with sign-in so only specialists can approve summaries. Until then, every AI summary is labeled "AI draft".

### 3. Better retrieval
Search is keyword-based, which is fine for 633 items. Past a few thousand documents, especially once OAKTrust full text comes in, switch to embeddings (Gemini embeddings plus a small vector index generated in CI).

### 4. Built for the field
- **Offline / PWA:** cache the library and the last forecast so it works in a field with no signal.
- **SMS or WhatsApp alerts** for new pest alerts in the farmer's county and crops. The screwworm fact sheets are exactly the kind of thing to push.
- **Spanish:** 42 items are already in Spanish. Make sure each AI summary is generated in both languages.

### 5. Prove it works
Before claiming impact, pilot with 2–3 county Extension offices. Measure: did farmers find the right publication faster, and did agents spend less time rewriting? The About page's impact numbers are Texas-wide context, not results.

## Not yet verified

- **The AI features weren't run end to end in this round**, because they need a Gemini key. The new summary feature uses the same plumbing as the existing ones, but someone with a key should try it once (Settings → AI key).
- Auto-tagging (crop, topic, region) uses keyword rules, so expect some misses. Most items fall back to "Statewide".
- County regions for the 240 counties that weren't in the original list are approximate, worked out from each county's center point.
