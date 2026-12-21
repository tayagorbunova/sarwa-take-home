# Sarwa — Mini Trading App

**Live:** https://sarwa-take-homeserver-production.up.railway.app

The demo runs on a free plan that sleeps when nobody's using it, so the first visit after a quiet spell may show an error once while it wakes up.

## Run it locally

You need Node.js 26 and pnpm 12.

```bash
pnpm install
pnpm dev
```

Then open http://localhost:5173. The command starts both the app and the server (on port 3000).

## Run the tests

The web app's tests run in a real browser, so install Chromium for Playwright once:

```bash
pnpm exec playwright install chromium
```

Then run formatting, lint, type checks and all the tests:

```bash
pnpm check
```

## Docs

- [Product decisions](apps/web/src/routes/-docs/product.md): what the brief left open, and what I decided.
- [Technical details](apps/web/src/routes/-docs/technical.md): the tech stack, how I worked with AI, and the reasons behind the main choices.
- [Scaling](apps/web/src/routes/-docs/scaling.md): what I did to keep the app smooth as the number of stocks grows.

All three are also on the live site, under the **Docs** tab: [product](https://sarwa-take-homeserver-production.up.railway.app/docs/product), [technical](https://sarwa-take-homeserver-production.up.railway.app/docs/technical) and [scaling](https://sarwa-take-homeserver-production.up.railway.app/docs/scaling).
