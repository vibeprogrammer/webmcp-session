# Your Website Just Became an MCP Server — Hands-on WebMCP

**Maxim Salnikov** · 40-minute hands-on talk · Slides + live demo

## Abstract

AI agents are already visiting your website — scraping the DOM, guessing at
selectors, and clicking through a UI that was designed for human eyes. It is
brittle, ambiguous, and occasionally unsafe. WebMCP flips the model: instead
of teaching agents to imitate users, your page publishes its real actions as
structured **tools** — named, described, schema-typed functions an in-browser
agent can discover and call directly. Tools, not clicks.

In this hands-on session we take a deliberately ordinary coffee-shop page
("Northbeam Coffee") and make it agent-operable live: registering imperative
tools (`search_menu`, `add_to_order`, `cancel_order`) with Chrome's runnable
flat shape — `document.modelContext.registerTool()`, origin trial, Chrome 156
baseline — annotating the existing checkout form declaratively
(`toolname="checkout"`), validating inside `execute`, managing tool lifecycle
with `AbortSignal`, and inspecting the whole round-trip the way the model sees
it. Along the way: descriptions as routing, schema design, honest return
values, annotations and consent — and where the spec is going (the Dec 2026
`window.toolManager` / `naturalLanguageProperties` / `tool.execute()` shape),
with a dual-shape helper so your code survives the migration. We finish by
installing the WebMCP agent skill so your coding agent can do the boilerplate
on your own codebase.

**Audience:** frontend and full-stack developers. **No prior MCP experience
needed** — if you can write a function and a JSON Schema, you can follow (and
reproduce) everything in the demo.

## Repository layout

```
.
├── README.md            # this file
├── speaker-notes.md     # minute-by-minute run-of-show, demo script, fallbacks, Q&A seeds
├── slides/
│   ├── index.html       # HTML deck (27 slides, dark theme, keyboard navigation)
│   └── webmcp-talk.pptx # PowerPoint deck (27 slides, 16:9, speaker notes included)
└── demo/
    ├── index.html       # Northbeam Coffee page + declarative checkout form
    ├── app.js           # imperative tools, dual-shape registration, inspector, mock fallback
    ├── styles.css       # projector-readable styling, no dependencies
    └── README.md        # demo modes, tool table, talk script for minutes 13–23
```

## Run the demo

No build step, no dependencies, no network:

```sh
cd demo
python3 -m http.server
# → http://localhost:8000
```

Serving over `localhost` matters if you want a WebMCP-enabled Chrome to see
the tools (WebMCP needs a secure context). Opening `demo/index.html` as a
file also works: with no WebMCP API present, the demo falls back to a local
**mock registry** — the tools, validation, inspector and log behave
identically; only browser mediation is missing. The badge in the top-right
corner always tells you which mode you're in:

1. **Spec shape (Dec 2026 draft)** — `window.toolManager.registerTool(...)`
   with `naturalLanguageProperties`.
2. **Chrome shape (runnable today)** — `document.modelContext.registerTool(...)`,
   the flat `{ name, description, inputSchema, annotations, execute }` object
   (origin trial; Chrome 156 baseline for this talk).
3. **Mock registry (fallback)** — neither API present; tools still callable
   from the demo's Simulate panel.

## Slides

- HTML deck: [`slides/index.html`](slides/index.html) — open in any browser.
- PowerPoint: [`slides/webmcp-talk.pptx`](slides/webmcp-talk.pptx) — 27
  slides, 16:9, dark theme, with per-slide speaker notes (timing + cues).

## Timing (40 minutes)

| Minutes | Slides | Segment |
|---|---|---|
| 0–5 | 1–4 | Title; the agent is already on your site; why DOM reverse-engineering breaks; tools, not clicks |
| 5–13 | 5–9 | What WebMCP is (honest status); exposure model; anatomy of a tool; imperative vs declarative; discovery → selection → invocation |
| 13–23 | 10–14 | **Live demo** — Northbeam Coffee: register, validate, lifecycle, inspect & invoke |
| 23–30 | 15–19 | Authoring: descriptions are routing; schema design; return values; pitfalls; annotations & consent |
| 30–32 | 20 | Where it's going: Dec 2026 spec shape vs Chrome flat shape today; dual-shape helper |
| 32–36 | 21–23 | Accelerate: WebMCP agent skill, install, first-tool workflow |
| 36–40 | 24–27 | What's next; the book; resources; Q&A (overflow past 40:00) |

Full run-of-show: [`speaker-notes.md`](speaker-notes.md).

## Go deeper

- **Book (free):** *Tools, Not Clicks* v3.2.1, Third edition, December 2026 —
  <https://webmcp.salnikov.no> (with demos repo).
- **WebMCP agent skill:** <https://github.com/webmaxru/web-ai-agent-skills>
  (`skills/webmcp` — scanner `scripts/find-webmcp-targets.mjs`, registry
  template `assets/model-context-registry.template.ts`, `references/`):

  ```sh
  apm install webmaxru/web-ai-agent-skills/skills/webmcp
  # or
  npx skills add webmaxru/web-ai-agent-skills --skill webmcp
  # or install web-ai-skills from the plugin marketplace
  ```

- **WebMCP spec (draft):** <https://webmachinelearning.github.io/webmcp/>
- **Chrome documentation:** <https://developer.chrome.com/docs/ai/webmcp>

> Status honesty: WebMCP is a draft. The Chrome flat shape
> (`document.modelContext.registerTool()`) is what runs today under origin
> trial; the Dec 2026 spec shape (`window.toolManager`,
> `naturalLanguageProperties`, `tool.execute()`) is where it's going.
> Feature-detect, and hide both behind one registration helper.
