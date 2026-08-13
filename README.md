# whereis

**Search OpenStreetMap in plain language.** Type what you're looking for — like
*"recycling points with electric waste container"* — and see the matching places
on a map. A configurable LLM translates your request into an OpenStreetMap
[Overpass](https://wiki.openstreetmap.org/wiki/Overpass_API) query, runs it, and
plots the results.

> Status: early MVP (thin vertical slice). See the
> [project board](https://github.com/PeKne/whereis/projects) for the roadmap.

## How it works

```
Browser (MapLibre map + search box)
   │  POST /api/query  { text, bbox }
   ▼
Next.js API route
   1. LLM (Vercel AI SDK) → structured tag-filter spec (validated with Zod)
   2. Server assembles safe, bbox-constrained Overpass QL
   3. Overpass API → normalized GeoJSON
   ▼
Map renders the results
```

The LLM never emits raw query text — it returns a **typed specification of OSM
tags**, and the server assembles the Overpass query with the current map bounds,
a timeout, and an output cap. This keeps queries safe and bounded.

## Tech stack

- **Next.js** (App Router, TypeScript) — UI + thin backend API route
- **Vercel AI SDK** — provider-agnostic LLM client (default: Google Gemini free tier)
- **MapLibre GL JS** — map rendering with OpenStreetMap raster tiles
- **Overpass API** — OpenStreetMap data queries

## Getting started

```bash
npm install
cp .env.example .env.local
# add a free Google Gemini key: https://aistudio.google.com/apikey
npm run dev
```

Open http://localhost:3000, pan/zoom to an area, and search.

### Environment variables

| Variable | Default | Purpose |
|----------|---------|---------|
| `LLM_PROVIDER` | `google` | LLM provider (see `lib/llm.ts`) |
| `LLM_MODEL` | `gemini-2.0-flash` | Model id |
| `GOOGLE_GENERATIVE_AI_API_KEY` | — | API key for the default provider |
| `OVERPASS_URL` | `https://overpass-api.de/api/interpreter` | Overpass endpoint |

Swapping to another provider (Groq, OpenAI-compatible, Ollama) is a small change
in `lib/llm.ts` plus env vars — no other code changes needed.

## Contributing

Contributions are welcome — see [CONTRIBUTING.md](./CONTRIBUTING.md). Pick an
issue from the board and open a PR.

## License

[AGPL-3.0-or-later](./LICENSE). If you run a modified version as a network
service, you must make your source available under the same license.

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
