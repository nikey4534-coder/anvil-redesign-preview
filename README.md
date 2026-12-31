# Anvil — Redesigned Landing & Auth UI

A ground-up visual and interactive redesign of [anvil.roy.ninja](https://anvil.roy.ninja/) (the open-source, self-hosted LLM observability platform [`nishanroy561/Anvil`](https://github.com/nishanroy561/Anvil)), built with a **Swiss Industrial Telemetry** design system (*Warm Archival Paper · Cast Iron · Forge Ember*).

## What Was Preserved (100% Parity)
- All original navigation actions & routes: `GitHub` (`https://github.com/nishanroy561/Anvil`), `Sign in` (`/login`), `Get started` (`/signup`)
- Hosted demo notice banner (`Clone the repo` + `docker compose up`)
- Exact hero messaging, CTAs (`Start tracing`, `Sign in`), and the original 8-span `answer_question` trace (`anvil.local/traces/8f3a1c92`, `1.84 s · $0.0041 · 1.9k tok`, `gpt-4o` highlighted as slowest)
- All 6 capabilities: Waterfall tracing, Cost per request, Kill-safe SDKs, Search & filters, Self-hosted & MIT, and Evals & monitors (`Coming`)
- Exact Python `@observe` decorator snippet (`app.py`) plus LangChain callback, TypeScript SDK, and Docker quickstart tabs
- Bottom CTA (`Your next incident is already traced.`) and MIT stack footer (`FastAPI + Postgres + Redis + Next.js`)

## What Was Upgraded
- **Eliminated generic SaaS / AI-template styling**: replaced the centered pill-button layout, top blue radial glow, macOS 3-dot window, and 6 identical dot-bullet cards with an asymmetric hairline-grid drafting architecture, Space Grotesk + IBM Plex Sans + JetBrains Mono typography, and a cohesive *Anvil* forge-ember palette.
- **Fixed original UI bugs**: eliminated `fetch_user_context (retry)` text clipping, separated durations into a dedicated tabular right column (no overlapping `1.84 s`), fixed banner link contrast, and added real `/login` and `/signup` views instead of 404s.
- **Genuine interactive workbench**: clickable spans with a live `Input / Output`, `Metadata`, and `Cost` inspector; 3 switchable production traces; live search (`/` shortcut) and span kind filters; bottleneck jump; timeline replay animation; live Kill-Safe SDK outage & buffer-drain simulator; interactive line-to-span highlighting in the code studio; and one-click copy buttons.

## Preview Locally
Open `index.html` directly in a browser, or run a local static server from this folder:

```powershell
python -m http.server 4173
```

Then open `http://localhost:4173/`.
