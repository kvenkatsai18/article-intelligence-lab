# Article Intelligence Lab

Research how major publications structure articles, then get an original blueprint for your own.

**Flow:** topic (and optional draft) → web research (Tavily) → article text collection → per-article classification (Jev, `typesafe-ai/jev`, via Vercel AI Gateway) → pattern counts (computed in code) → pattern interpretation + blueprint (free-tier writer model) → Article Library, Pattern Report, Blueprint export.

## Run
```bash
npm install
cp .env.example .env.local   # add AI_GATEWAY_API_KEY and TAVILY_API_KEY
npm run dev                  # http://localhost:3000
```

## Notes
- API keys are server-side only. Research runs are saved locally in `.data/` (gitignored).
- Paywalled articles are flagged, never bypassed; analysis uses only accessible text.
- The writer model is restricted to free models unless `ALLOW_PAID_WRITER=1`.
- Patterns describe published articles. They do not guarantee acceptance. Publication profile data links to its source; re-check policies before submitting.
