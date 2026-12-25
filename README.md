# Becky the Bat

**[beckythebat.com](https://beckythebat.com)** — Free offline fun — fly Becky across famous cities.

Becky the Bat is a free offline game where you fly Becky across a world of famous cities, dodge obstacles, collect hearts, and see how far you can go. Built for quick fun without always-online requirements.

> Play in the browser: [beckythebat.com](https://beckythebat.com) · iPhone and iPad: [App Store](https://apps.apple.com/us/app/becky-the-bat/id6803877783) · Repo codename: Pinkybat

---

## Where things are

| Branch | What it holds |
| --- | --- |
| `vicky-the-bat-final` | The game's source (`vicky-the-bat-mobile/source/vicky.html`), the iOS app project and the website source (`website/`) |
| `gh-pages` | The live website, [beckythebat.com](https://beckythebat.com). Everything on it is public |
| `main` | This README, [`STATUS.md`](STATUS.md) and `docs/`. The code in `www/` is an early prototype that isn't published |

Change the game on `vicky-the-bat-final`, then copy the same file to `play.html` on `gh-pages`.

## Gameplay

- Touch and hold to fly up, let go to fall.
- Dodge obstacles across famous cities and collect hearts. It gets harder the further you go.
- 100 hearts continue a run after a crash. Hearts are collected in play or bought once: Apple In-App Purchase in the app, Stripe on the website.
- The best score and hearts are saved on the device. There are no accounts.
- The iOS app plays offline. There is no Android app.

## Build and test

On `vicky-the-bat-final`:

```bash
cd vicky-the-bat-mobile
npm install
npm run build:web
npm test
npm run test:purchases   # needs Google Chrome
npm run cap:sync
npm run cap:open:ios
```

Sign and archive the iOS app in Xcode. App Store text is in [`docs/ASO_METADATA.md`](docs/ASO_METADATA.md).
