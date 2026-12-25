# Becky the Bat — status

This file used to live on the `gh-pages` branch, which made it public at beckythebat.com/STATUS.md. It now lives on `main` (not published). Everything below the 19 Dec entry is the old gh-pages STATUS.md, unchanged.

## Audit fixes — 25 Dec 2026 (PRs #7, #8 and #9 merged; website live, iPhone app needs a new build)
Asked: "Fix the medium ones", then "fix it all, update STATUS.md and git with full context".

**Three pull requests, because each branch does a different job**
1. `fix/audit-medium-findings` (#7) → `gh-pages`: the live website.
2. `fix/audit-medium-findings-source` (#8) → `vicky-the-bat-final`: the same game file, plus a test. Merge it with the first one, or the next copy from the source undoes the site's fix.
3. `fix/remove-broken-workflows` (#9) → `main`: this file, the README and the workflow removal.

**Purchases**
- **A leftover purchase marker could spend 100 hearts at launch.** If hearts had already been added for a purchase, the game treated the marker as a new purchase and continued an old run, which costs 100 hearts. Now only newly added hearts continue a run, and the marker is always cleared.
- **Unfinished App Store payments** (Ask to Buy, bank approval) were saved as if paid, so they could be credited at the next launch. Only completed ones are saved now. When a waiting payment completes, Apple's update adds the hearts.
- **Web buyers who close Stripe's page early** get no hearts, because the site has no server to look the payment up. The game now says before checkout to wait for the return. It also remembers that a checkout was opened and, on the next visit, shows how to email support with the receipt. It never says a payment was or wasn't made. The note goes away when dismissed, after a successful return, or after 30 days.
- `privacy.html` lists that new saved item. `support.html` explains it.

**Docs and repo**
- `llms-full.txt` said web checkout was disabled. It isn't.
- README described the old prototype, an Android version that doesn't exist, and files that aren't there. Rewritten.
- Removed `android.yml` and `ios.yml` from `main`. They built the old prototype and failed. The real iOS app is built in Xcode from `vicky-the-bat-final`.

**Pinch zoom stays off in the game, on purpose.** Players hold the screen to fly, so a second finger would zoom mid-run with no easy way back. Every other page can be zoomed.

**Tested:** `npm run test:purchases` on `vicky-the-bat-final` runs the game in real headless Chrome with a pretend App Store and never opens Stripe. 7 of 7 pass. The old game file fails 5 of the 7, including 150 hearts dropping to 50. Not tested: real Apple or Stripe payments, or a phone.

**For the owner:** a new iOS build is needed for the purchase fixes to reach the app. Enforce HTTPS is already on (checked 25 Dec). Paying on the web still isn't verified (accepted earlier); checking it would need a small server.

## Security pass — 19 Dec 2026 (AEST)

**How the site is published:** GitHub Pages serves the `gh-pages` branch (hand-maintained; canonical game source is `vicky-the-bat-final` → `vicky-the-bat-mobile/source/vicky.html`, website files in `website/`). `main` (`www/`) is the older Capacitor project and is not published.

**Done (local branches, not pushed yet)**
- `security/gh-pages-hardening-2026-12` (off `gh-pages`): `robots.txt` now refuses AI training/answer crawlers and scrapers (GPTBot, ChatGPT-User, OAI-SearchBot, ClaudeBot, Claude-Web, anthropic-ai, PerplexityBot, CCBot, Google-Extended, Applebot-Extended, Bytespider, Amazonbot, meta-externalagent, FacebookBot, cohere-ai, Diffbot, ImagesiftBot, Omgilibot, Timpibot, YouBot and more); search engines still allowed. **Reverses the earlier "AI crawlers allowed" choice**, per the owner's "no bot scraping" instruction. Removed `STATUS.md` and `ASO_METADATA.md` from the published site (internal notes incl. an open security item were public); they now live here and in `docs/ASO_METADATA.md`. `llms.txt` no longer points at ASO_METADATA.md.
- `security/source-robots-2026-12` (off `vicky-the-bat-final`): same `website/robots.txt`, so the next copy from the canonical source doesn't undo it.
- Pages already had a CSP + referrer-policy meta on every page (kept as is; it needs `'unsafe-inline'` because the game is a single inline-script HTML file).
- GitHub: Dependabot alerts + security updates are on. Secret scan of every commit on every branch: no API keys or private keys. No GPS-tagged photos.
- Repo visibility: stays **public** because GitHub Free can't serve Pages from a private repo.

**Still for the owner**
- Push/merge `security/gh-pages-hardening-2026-12` into `gh-pages` (that is what goes live) and `security/source-robots-2026-12` into `vicky-the-bat-final`.
- Open P0 from 26 Oct still stands: web Stripe checkout has no server-side verification (hearts can be granted client-side). Needs a tiny backend (e.g. a Stripe webhook + function) if real money should be protected.
- `robots.txt` is advisory; for real bot blocking put the domain behind Cloudflare (free "Block AI bots" + Bot Fight Mode). `llms.txt`/`llms-full.txt` are still published; delete them if you want no AI-facing content.
- Keep **Enforce HTTPS** on in Pages settings (see Ops below).


## Status review — 26 Oct 2026 (Sydney)
- Git: branch `gh-pages`, working tree clean and pushed after this review.
- Open: P0 security item — recoverPendingTransaction credits only on native; web clears pending without granting hearts (client-writable pending TX). Verify whether the latest remote commit addressed it.

**Canonical source:** `vicky-the-bat-final` branch, `vicky-the-bat-mobile/source/vicky.html`
**Live web deploy:** `gh-pages` → [beckythebat.com](https://beckythebat.com)
**Native app:** synced from the same source into the Capacitor iOS project
**Repo:** [Astryks/Pinkybat](https://github.com/Astryks/Pinkybat) (moved from Siddharth09/Pinkybat)
**Last reconciliation pass:** 2026-09-28

## Ops for Sid (cannot finish via git alone)

1. **Enforce HTTPS on GitHub Pages** for the custom domain `beckythebat.com`:
   - GitHub repo → **Settings** → **Pages** → enable **Enforce HTTPS**.
   - Confirm `http://beckythebat.com/` redirects to `https://` (today HTTP can still serve 200 without upgrade).
   - HSTS is only meaningful after HTTPS is enforced end-to-end on the custom domain.
2. Archive + upload a new build in Xcode so the in-app review plugin and the other native-relevant fixes below actually ship.

## 2026-09-28 reconciliation

A separate agent session shipped a real security fix and a large SEO/ASO pass directly to `gh-pages`, bypassing the normal source → build → deploy pipeline. Reconciled as follows:

- **Web Stripe checkout: kept enabled**, per Sid's explicit decision — reverted the other session's fix that disabled it (which worked by removing the feature rather than adding server-side verification). The original accepted trade-off stands: no backend to cryptographically verify the Stripe Checkout Session return, acceptable since it only unlocks in-game currency, not a real-money withdrawal. Revisit if server-side Checkout Session verification is ever added (would need a small backend — none exists today).
- **CSP + referrer-policy meta tags**: kept and merged into canonical source (`play.html`'s tag set, which is the most complete — includes `media-src`/`worker-src`/`font-src` for the game specifically). Verified via a full 177-city render sweep served over real HTTP (so the CSP is actually enforced, not just present) that inline scripts/styles still run fine.
- **`index.html` iframe sandbox**: kept, with `allow-top-navigation-by-user-activation` added — the original sandbox list omitted this, which would have silently broken the Stripe redirect from the homepage's fullscreen preview (a real bug that was fixed earlier this project).
- **`cityTier` HUD fix**: kept (`updateCityTierHud()`) — this element was dead code (always rendered `''`) before; now shows `LOOP 2`, `LOOP 3 · NIGHT`, etc. on repeat laps past all 177 destinations.
- **`heartProgress` HUD change**: **not** adopted. The other session changed it to always show banked-hearts-toward-continue (`X/100 to continue`); we kept the original design instead, where it shows this run's `heartCount` out of 300 — driving Becky's cosmetic pink color shift, a feature specifically built and explained earlier in this project. Both are valid designs; this one was already deliberate.
- **In-app review (App Store ratings prompt)**: the other session only shipped a no-op web helper (correctly gated to native + new-best + rate-limited, since `@capacitor-community/in-app-review` was never actually added to the iOS project). We adopted the same trigger logic **and installed the real plugin** (`@capacitor-community/in-app-review@8.0.0`, synced into the Xcode project's SPM package). This now needs a fresh archive/upload to actually reach the App Store binary — see Ops above.
- **`privacy.html` / `support.html`**: kept the improved structure (network-use disclosure, sharing-score section, more detail on what's stored locally) but corrected the purchases sections back to accurately describe the restored, working Stripe web checkout.
- **SEO/ASO additions**: kept as-is (see below) — none of this conflicted with the Stripe decision.

## Free SEO / LLM visibility

- `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt` — AI crawlers (GPTBot, ClaudeBot, PerplexityBot, etc.) explicitly allowed
- Canonical links + FAQPage JSON-LD + visible FAQ on `index.html`, `support.html`
- Page-specific descriptions/canonicals on `play.html`, `privacy.html`, `support.html`
- Google Search Console verification (`googleed40a47e6f229092.html`) and IndexNow key (`indexnow-key.txt`) live

## Free App Store visibility / ASO

**Paste pack:** [`ASO_METADATA.md`](./ASO_METADATA.md)

- Subtitle, keywords, promotional text, full description, What's New — see `ASO_METADATA.md` for exact text and character counts
- Secondary category recommendation: **Arcade** (keep primary **Casual**)
- New `app.html` dedicated App Store landing page + strengthened App Store CTA on `index.html`
- Screenshot/preview shot list in `ASO_METADATA.md`

### App Store Connect fields — confirm pasted

Check these are set in Connect (the agent cannot access Connect directly):
1. Subtitle → `Endless city flyer`
2. Keywords → see `ASO_METADATA.md`
3. Promotional Text / Description / What's New → see `ASO_METADATA.md`
4. Secondary category → Arcade
5. Marketing URL `https://beckythebat.com` · Support `https://beckythebat.com/support.html`

## Explicitly deferred

- **Server-side Stripe Checkout Session verification**: would let web purchases be verified rather than trust-based. Needs a small backend (none exists today). Not pursued — current trade-off accepted.
- **Server-side native IAP receipt validation**: native path still trusts the Capacitor plugin result + local dedup. Accepted for cosmetic continue currency.
- **`main` branch**: still an old, unrelated Capacitor skeleton (`com.pinkbat.game`) predating this project. The live product only ever lived on `vicky-the-bat-final` / `gh-pages`. Not touched.
