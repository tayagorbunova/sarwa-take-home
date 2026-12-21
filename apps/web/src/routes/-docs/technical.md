# Technical details

## Tech stack

- **Language:** TypeScript on Node 26
- **Web:** React 19 with the React Compiler, Vite, TanStack Router, TanStack Query, Zustand, Base UI, Paraglide and CSS Modules
- **Server:** Fastify, with WebSockets and a simulated price feed
- **Shared:** zod, in a pnpm workspace
- **Tests:** Vitest in a real browser, MSW and Playwright

## AI workflow

I built this app with Claude Code. It wrote most of the code, but the research and the decisions were mine: what to build, how it should look and behave, and which trade-offs to make.

To keep the agent on track, I use my own set of rules and skills, [taya-dev-standards](https://github.com/tayagorbunova/taya-dev-standards). I use them across all my projects and repos. They're not perfect, and I keep changing them as I figure out what works best for me. The repo explains how it all works, if you'd like a closer look.

## The server

The server simulates a market. A real price feed could replace the simulator later.

Each price depends on a fixed seed, the stock and the time. That keeps the live price and chart history consistent across restarts and makes tests repeatable.

Prices travel as decimal strings. The app converts them to integers before calculating changes to avoid floating-point rounding errors.

I used Fastify with WebSockets because the app keeps changing which stocks it follows as you scroll. A small shared package defines every message with Zod, so both sides agree on their shape.

## A single-page app

I designed the app around a personal watchlist, so search engine indexing wasn't a priority. I went with a single-page app built with Vite. If the app needed public stock pages that search engines can find, I'd choose a tool like Next.js.

## TanStack Query and Zustand

The app has two kinds of data, and each library handles one:

- TanStack Query holds what the app asks for: the list, each stock and each chart. It handles caching, loading, errors and retries.
- Zustand holds what the socket pushes: live prices, the connection's state and the market status. Updates are applied once per animation frame.

I went with Zustand as the standard, simple and familiar option. Redux or any other state library would do the job just as well.

## Custom SVG chart

I compared chart libraries first. Zoom was out of scope, and even the 5Y line has only about 260 points. I drew the line and candles in SVG with React.

In my tests, redrawing the 1D chart took about 0.04 ms of scripting time. You can step through the points with the arrow keys, and screen readers announce each one. With thousands of points, I'd switch to canvas.
