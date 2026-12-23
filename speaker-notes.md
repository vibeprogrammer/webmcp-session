# Speaker notes — "Your Website Just Became an MCP Server"

40 minutes, 27 slides, one live demo (Northbeam Coffee, minutes 13–23).
Per-slide timing + cues are also embedded in the PPTX speaker notes
(`slides/webmcp-talk.pptx`) and match this document.

**Accuracy spine (don't drift from it):**

- **Runnable today:** Chrome flat shape —
  `document.modelContext.registerTool({ name, title, description, inputSchema, annotations, execute })`,
  origin trial, **Chrome 156 baseline** for this talk.
- **Where it's going:** Dec 2026 spec shape — `window.toolManager`,
  `naturalLanguageProperties`, `tool.execute()`. Present as direction, never
  as today's runnable baseline.
- **Book:** *Tools, Not Clicks* v3.2.1, Third edition, December 2026, free at
  webmcp.salnikov.no.
- **Skill:** github.com/webmaxru/web-ai-agent-skills (`skills/webmcp`);
  `apm install webmaxru/web-ai-agent-skills/skills/webmcp` ·
  `npx skills add webmaxru/web-ai-agent-skills --skill webmcp` ·
  web-ai-skills plugin marketplace.

## Before you start (T-15 min checklist)

- [ ] Demo served and open in its own tab: `cd demo && python3 -m http.server`
      → http://localhost:8000 (secure context, so a WebMCP-enabled Chrome can
      see the tools). Cart empty, log cleared, tools registered.
- [ ] **Check the mode badge** (top-right of the demo): spec shape
      (`window.toolManager`), Chrome shape (`document.modelContext`), or mock
      registry. Know which one you're presenting *before* minute 13.
- [ ] Inspector / Simulate panel visible and tested once end-to-end:
      `search_menu` → `add_to_order` → checkout form → `cancel_order`.
- [ ] Slides open (HTML or PPTX), clicker tested, font size readable from
      the back row; install slide (22) and resources slide (26) will be
      photographed — leave each up a few seconds.
- [ ] Fallback screenshots (below) open in a background tab/window, in order.
- [ ] Water. Phone silent. Timer visible to you, not the room.

## Run-of-show (minute by minute)

### 0:00–5:00 — Why (slides 1–4)

| Time | Slide | Beat |
|---|---|---|
| 0:00–1:00 | 1 Title | One promise: "By minute 23 a plain coffee-shop page becomes agent-operable, live." No prior MCP needed. |
| 1:00–2:30 | 2 Agent already on your site | Agents browse by screenshot/scraping/synthetic clicks; your analytics already see them. Question isn't *whether*, it's contract vs guessing game. |
| 2:30–4:00 | 3 Why DOM reverse-engineering breaks | Four adjectives: **brittle, ambiguous, expensive, unsafe**. DOM = how it looks, not what it can do. |
| 4:00–5:00 | 4 Structured discovery | Thesis: **tools, not clicks**. Named actions, typed inputs, your code stays in charge, progressive enhancement. |

*If running long:* slide 2 compresses to one sentence; never cut slide 4.

### 5:00–13:00 — What WebMCP is (slides 5–9)

| Time | Slide | Beat |
|---|---|---|
| 5:00–6:30 | 5 What WebMCP is | MCP-inspired, in-browser, page-hosted, no server. **Status honesty:** draft; Chrome flat shape runnable today (origin trial, Chrome 156 baseline); spec still moving → feature-detect. |
| 6:30–8:00 | 6 Exposure model | Secure context (HTTPS/localhost); runs as the user, in their session; user watches UI update; *you* choose the exposed surface. Pre-answer the security question here. |
| 8:00–9:30 | 7 Anatomy of a tool | Walk the code top→bottom: `name` / `title` / `description` / `inputSchema` / `execute` / `annotations`. Don't read every line. |
| 9:30–11:00 | 8 Imperative vs declarative | JS tools for logic/state; `<form toolname="checkout" tooldescription="…">` when a form already collects it. |
| 11:00–13:00 | 9 Round-trip | Trace the diagram: **discover → select → invoke → return**. "The demo is just this loop, live." |

### 13:00–23:00 — DEMO: Northbeam Coffee (slides 10–14)

Switch to the demo tab. Tools: `search_menu`, `add_to_order`, `cancel_order`
(imperative) + `checkout` (declarative form).

| Time | Slide | Demo steps |
|---|---|---|
| 13:00–14:00 | 10 Plain page | Show Northbeam Coffee as a human sees it: menu, cart, checkout. Add a flat white by clicking. "An agent without WebMCP scrapes this DOM and guesses." Point at the mode badge; if mock mode, say so in one sentence now (see Fallback) and move on. |
| 14:00–16:00 | 11 Register live | Show `search_menu` / `add_to_order` in `app.js` (name, description, `inputSchema`, `annotations`, `execute`) and the `registerAgentTool()` dual-shape helper: spec `window.toolManager` → Chrome `document.modelContext` → mock. Land: *"Write the tool once; adapt the envelope."* Feature-detect first (`if (!document.modelContext) return;` in the flat-shape path) — page works everywhere. `execute` calls the same code the button calls. Scroll to inspector: tools appear with schemas. |
| 16:00–18:00 | 12 Schema + validation | Simulate *"Find me a flat white under €5"* → `search_menu` round-trip in the log (input → result → UI state). Then *"Add two large lattes"* — cart updates on the page *before* the result returns; point at the returned cart snapshot. Break it on purpose: *"Add a unicorn frappuccino"* (structured `UNKNOWN_ITEM` error with known ids, so the agent self-corrects) and *"Add 99 espressos"* (`QUANTITY_OUT_OF_RANGE`). Line: **"Loose schema, strict code — the schema guides; the code decides."** Errors are data, never throws. |
| 18:00–19:30 | 13 Lifecycle | Click **Tools registered** to unregister: inspector empties, Simulate disables — "the agent sees a plain page again; no stale registrations." Note declarative `checkout` still listed: it lives in markup, not a registration call. Re-register via a fresh `AbortController`; one `signal` owns the tool set, `controller.abort()` is teardown. SPA rule: tools mirror what's on screen. |
| 19:30–23:00 | 14 Inspect + round-trip | **Demo peak — slow down.** Refresh inspector (Model Context Tool Inspector / built-in WebMCP panel / demo inspector); expand an `inputSchema`; read names+descriptions *as the model*. Full round-trip: `search_menu` → `add_to_order` → `checkout` form → watch UI + structured result agree. Finish with `cancel_order`: consequential action, confirmation required before anything is cancelled (consent preview for slide 19). |

*Timing guardrail:* if you're past 21:00 entering slide 14, skip the second
validation break and go straight to the full round-trip. The round-trip is
the talk; the error cases are supporting evidence.

### 23:00–30:00 — Authoring rules (slides 15–19)

| Time | Slide | Beat |
|---|---|---|
| 23:00–24:30 | 15 Descriptions are routing | Bad (`"Handles orders."`) vs good (what + when + returns + boundary). Ask the room which they'd pick as the model. |
| 24:30–26:00 | 16 Schema design | Enums where closed; accept raw user values; required = truly required; defaults in `execute`. |
| 26:00–27:30 | 17 Return results | Update UI first, then return state the agent can trust; errors are results; never return success you didn't render. |
| 27:30–28:45 | 18 Pitfalls | Duplicate names, circular/bloated schemas, stale registrations, no description. Fast slide — each maps to an earlier rule. |
| 28:45–30:00 | 19 Annotations & consent | `readOnlyHint` for free-to-call; checkout/cancel/pay/delete need a human yes; annotations are hints, your code enforces. |

### 30:00–32:00 — Where it's going (slide 20)

- Today (runnable): `document.modelContext.registerTool({ name, description, inputSchema, execute })`
  — origin trial, Chrome 156 baseline.
- Going (Dec 2026 spec): `window.toolManager.registerTool({ name, naturalLanguageProperties: { title, description, inputSchema, annotations }, execute })`,
  invoked via `tool.execute(args)`.
- Survival strategy: **one dual-shape helper** (`registerAgentTool()` in the
  demo); tool definitions don't fork. Migration = one file, not a rewrite.
- Don't write the spec shape in production expecting it to run today; don't
  hard-code the flat shape everywhere either.

### 32:00–36:00 — Accelerate with the skill (slides 21–23)

| Time | Slide | Beat |
|---|---|---|
| 32:00–33:30 | 21 The skill | github.com/webmaxru/web-ai-agent-skills, `skills/webmcp`: scanner `scripts/find-webmcp-targets.mjs`, template `assets/model-context-registry.template.ts`, `references/`. "Everything in the last 10 minutes, packaged for your coding agent." |
| 33:30–34:30 | 22 Install | `apm install webmaxru/web-ai-agent-skills/skills/webmcp` · `npx skills add webmaxru/web-ai-agent-skills --skill webmcp` · web-ai-skills plugin marketplace. **Leave up** — people photograph install slides. |
| 34:30–36:00 | 23 First tool workflow | Scan → template → adapt → validate. Start **read-only** (search before checkout, always). Validate with paraphrased prompts + teardown check. |

### 36:00–40:00 — Close (slides 24–27)

| Time | Slide | Beat |
|---|---|---|
| 36:00–37:30 | 24 What's next | Signals, not predictions: spec draft status, Chrome origin-trial → stable milestones, W3C Agentic Web WG charter. Hedge already built: feature-detect + dual-shape helper. |
| 37:30–38:30 | 25 Book | *Tools, Not Clicks* v3.2.1, Third edition, Dec 2026, free at webmcp.salnikov.no, demos repo included. One slide, no hard sell. |
| 38:30–39:00 | 26 Resources | Book, skill, spec (webmachinelearning.github.io/webmcp), Chrome docs (developer.chrome.com/docs/ai/webmcp), this repo. Leave up through Q&A. |
| 39:00–40:00 | 27 Q&A + checklist | Try-it-this-week checklist. Q&A **overflows past 40:00** as scheduled; end by returning to slide 26 while people leave. |

## Fallback plan (demo failure modes)

Rehearse the sentence, not just the clicks: *"The fallback is part of the
story — progressive enhancement."* Never debug live for more than ~30 seconds.

1. **No WebMCP in the browser (most likely).** The demo auto-falls back to
   the **mock registry**: banner reads "WebMCP not detected — mock registry,
   tools still callable from Simulate panel." Tools, validation, inspector
   and log behave identically; only browser mediation is missing. Say it in
   one sentence at 13:00, demo exactly as scripted via the Simulate panel,
   never apologize again. This is a feature of the narrative, not a failure.
2. **Agent / external inspector fails** (Model Context Tool Inspector or
   built-in panel won't list/invoke tools). Drop to the demo's built-in
   inspector + Simulate panel — same tools, same round-trip, same log. If
   even that misbehaves, reload once (cart/log reset is acceptable); if it
   fails again, go to screenshots (3) without a second reload.
3. **Page/server won't load at all.** Open `demo/index.html` directly from
   disk (`file://` works, mock mode) — one move, no terminal archaeology on
   stage. If the projector/browser itself is the problem, present the
   screenshot sequence and narrate the round-trip over it:
   - **S1** Plain Northbeam Coffee page, mode badge visible, cart empty.
   - **S2** Inspector listing `search_menu`, `add_to_order`, `cancel_order`,
     `checkout` with descriptions + one expanded `inputSchema`.
   - **S3** `search_menu` round-trip in the log: input → matching items with
     exact ids.
   - **S4** `add_to_order` result + updated cart/total in the UI (same state
     in both).
   - **S5** Structured validation error (`UNKNOWN_ITEM` with known ids) —
     agent self-correction.
   - **S6** `cancel_order` confirmation-required state; checkout form with
     `toolname="checkout"` highlighted in markup.
   Keep these six images in a background tab, in order, before you start.
4. **Running over time.** Cut in this order: second validation break
   (16:00–18:00), slide 18 detail (one line per pitfall), slide 24 to two
   signals. Never cut: the slide 14 round-trip, slide 20 dual-shape, install
   slide 22, resources slide 26.

## Q&A seeds (if the room is quiet, or to steer)

- **"Isn't this just MCP with extra steps?"** — Same tool idea, different
  host: no server to deploy, tools live in the page, in the user's session,
  and die with the tab. MCP connects agents to services; WebMCP connects
  agents to the page the user is looking at.
- **"What stops an agent from checking out without asking?"** — You do:
  consequential tools require a human yes in the page, annotations
  (`readOnlyHint` vs destructive actions) steer agent-side confirmation, and
  `execute` enforces consent regardless of hints. You also choose not to
  expose a tool at all.
- **"Which browser / when can I ship this?"** — Today: Chrome flat shape
  under origin trial (Chrome 156 baseline here), feature-detected as
  progressive enhancement. Watch origin-trial → stable milestones and the
  spec draft; the dual-shape helper is the hedge.
- **"Imperative or declarative first?"** — Declarative if a form already
  collects the inputs; imperative for anything with logic, validation or
  state. First tool either way: read-only search.
- **"How do I test that the model routes correctly?"** — Inspector
  round-trip plus paraphrased prompts ("something oat-based, large" should
  still land on `search_menu`); fix descriptions before schemas.
- **"What about frameworks (React/Vue/Angular)?"** — Same registration,
  tied to component lifecycle: register on mount, `AbortController.abort()`
  on unmount. The skill's registry template
  (`assets/model-context-registry.template.ts`) is the starting point.
- **"SEO / analytics / abuse?"** — Tools are an explicit contract, which is
  easier to log, rate-limit and reason about than scraped click streams;
  they run in the user's session, so existing auth and abuse controls apply.
- **Closer if needed:** "Tell me your app — we'll pick your first read-only
  tool together." Then point at slide 26 / webmcp.salnikov.no.
