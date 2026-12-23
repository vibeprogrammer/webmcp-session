# Speaker notes — "Your Website Just Became an MCP Server"

40 minutes, 29 presented slides + 1 appendix, one live demo
(Northbeam Coffee, minutes 13–23). Per-slide timing and talk track are
also embedded in the HTML deck (press `S` presenter, `N` notes) and in
the PPTX speaker notes, and match this document. Slide order changed
from the previous 27-slide deck: section dividers added, exposure model
merged into slides 6–7, book and closing split (28–29), fallback moved
to appendix slide 30.

**Accuracy spine (don't drift from it):**

- **Runnable today:** Chrome flat shape —
  `document.modelContext.registerTool({ name, title, description, inputSchema, annotations, execute })`,
  origin trial, **Chrome 156 baseline** for this talk.
- **Where it's going:** Dec 2026 spec shape — `window.toolManager`,
  `naturalLanguageProperties`, `tool.execute()`. Present as direction,
  never as today's runnable baseline.
- **Book:** *Tools, Not Clicks* v3.2.1, Third edition, December 2026,
  free at webmcp.salnikov.no.
- **Skill:** github.com/webmaxru/web-ai-agent-skills (`skills/webmcp`);
  `apm install webmaxru/web-ai-agent-skills/skills/webmcp` ·
  `npx skills add webmaxru/web-ai-agent-skills --skill webmcp` ·
  web-ai-skills plugin marketplace.

## Before you start (T-15 min checklist)

- [ ] Demo served and open in its own tab: `cd demo && python3 -m http.server`
      → http://localhost:8000 (secure context, so a WebMCP-enabled
      Chrome can see the tools). Cart empty, log cleared, tools registered.
- [ ] **Check the mode badge** (top-right of the demo): spec shape
      (`window.toolManager`), Chrome shape (`document.modelContext`), or
      mock registry. Know which one you're presenting *before* minute 13.
- [ ] Inspector / simulate-agent panel visible and tested once
      end-to-end: `search_menu` → `add_to_order` → checkout form →
      `cancel_order`.
- [ ] Slides open (`slides/index.html` preferred — fragments, presenter
      view `S`, notes `N`, overview `Esc`, blackout `B`, fullscreen `F`;
      PPTX is the editable fallback, builds expanded to 52 slides).
      Clicker tested. Install slide (26) and closing slide (29) will be
      photographed — leave each up a few seconds.
- [ ] Fallback screenshots S1–S6 (below) open in a background tab, in order.
- [ ] Water. Phone silent. Timer visible to you, not the room.

## Run-of-show (minute by minute)

### 0:00–5:00 — Why (slides 1–4)

| Time | Slide | Beat |
|---|---|---|
| 0:00–1:00 | 1 Title | One promise: "By minute 23 a plain coffee-shop page becomes agent-operable, live." No agenda, no prior MCP needed. |
| 1:00–2:30 | 2 Agents guess | Reveal screenshot → selector → DOM scrape, one click each. Analytics already see this traffic. Question isn't *whether*, it's contract vs guessing game. |
| 2:30–4:00 | 3 Four failures | Brittle, ambiguous, expensive, unsafe. DOM = how it looks, not what it can do. |
| 4:00–5:00 | 4 Thesis | **Tools, not clicks.** Named actions, typed inputs, your code stays in charge, progressive enhancement. |

*If running long:* slide 2 compresses to one sentence; never cut slide 4.

### 5:00–13:00 — The contract (slides 5–10)

| Time | Slide | Beat |
|---|---|---|
| 5:00–5:30 | 5 Divider 01 | Recap guessing, preview the handshake. |
| 5:30–7:00 | 6 Handshake | Page declares, browser mediates, agent calls; registry chips reveal per click. Exposure model here: secure context, user's session, user watches, you choose the surface. |
| 7:00–7:30 | 7 Stat: 0 | Zero extra servers to deploy, sync or secure. MCP connects agents to services; WebMCP to the page in front of the user. |
| 7:30–9:30 | 8 Anatomy | Walk the object: `name` / `description` / `inputSchema` / `annotations` / `execute`. Say explicitly: this flat shape runs today, origin trial, Chrome 156 baseline. Feature-detect first. |
| 9:30–11:00 | 9 Two ways in | Imperative JS for logic/state; `<form toolname="checkout" tooldescription="…">` when a form already collects it. |
| 11:00–13:00 | 10 Round-trip | Trace **discover → select → invoke → return**. "The demo is just this loop, live." |

### 13:00–23:00 — LIVE: Northbeam Coffee (slides 11–16)

Switch to the demo tab at slide 12. Tools: `search_menu`,
`add_to_order`, `cancel_order` (imperative) + `checkout` (declarative form).

| Time | Slide | Demo steps |
|---|---|---|
| 13:00–13:30 | 11 Divider 02 | Set expectation: plain page → agent-operable. Check the mode badge. |
| 13:30–14:30 | 12 Plain page | Northbeam as a human sees it; add a flat white by clicking. "An agent without WebMCP scrapes this DOM and guesses." If mock mode, say so in one sentence now (see Fallback) and move on. |
| 14:30–16:00 | 13 Register live | `search_menu` / `add_to_order` in `app.js` plus the `registerAgentTool()` dual-shape helper: spec `window.toolManager` → Chrome `document.modelContext` → mock. Land: *"Write the tool once; adapt the envelope."* `execute` calls the same code the button calls. Scroll to inspector: tools appear with schemas. |
| 16:00–18:00 | 14 Simulate-agent | *"Find me a flat white under €5"* → `search_menu` round-trip in the log. *"Add two large lattes"* — cart updates before the result returns; point at the returned snapshot. Break it: *"unicorn frappuccino"* (structured `UNKNOWN_ITEM` with known ids, agent self-corrects), *"99 espressos"* (`QUANTITY_OUT_OF_RANGE`). Line: **"Loose schema, strict code."** Errors are data, never throws. |
| 18:00–19:30 | 15 Inspector | Refresh inspector (Model Context Tool Inspector / built-in panel / demo inspector); expand an `inputSchema`; read names+descriptions *as the model*. Lifecycle: unregister — inspector empties, simulate-agent disables; declarative `checkout` stays (it lives in markup). Re-register under a fresh `AbortController`. |
| 19:30–23:00 | 16 Round-trip peak | **Slow down — this is the S.T.A.R. moment.** `search_menu` → `add_to_order` → `checkout` form → UI and structured result agree. Finish with `cancel_order`: confirmation required before anything is cancelled (consent preview for slide 21). |

*Timing guardrail:* past 21:00 entering slide 16, skip the second
validation break and go straight to the round-trip. The round-trip is
the talk; error cases are supporting evidence.

### 23:00–30:00 — Authoring rules (slides 17–22)

| Time | Slide | Beat |
|---|---|---|
| 23:00–23:30 | 17 Divider 03 | What the demo taught, as rules. |
| 23:30–25:00 | 18 Descriptions | "Handles orders." vs routing-grade. Ask the room which they'd pick as the model. |
| 25:00–26:30 | 19 Schemas | Enums where closed; raw user values; required = truly required; defaults in `execute`; plain data only. |
| 26:30–27:30 | 20 Results | Update UI first, return ids/totals/next state. "OK" is not a result; errors are results. |
| 27:30–28:45 | 21 Consent | `readOnlyHint` free to call; checkout/cancel/pay/delete need a human yes; annotations are hints, your code enforces. |
| 28:45–30:00 | 22 Lifecycle | Tools die with their UI: `AbortController.abort()` on unmount. Fast pitfalls pass: duplicates, circular schemas, stale registrations, no description. |

### 30:00–36:00 — Where it's going + accelerate (slides 23–27)

| Time | Slide | Beat |
|---|---|---|
| 30:00–30:30 | 23 Divider 04 | Two shapes, one helper, no fork. |
| 30:30–32:30 | 24 Dual shape | Today (runnable): `document.modelContext.registerTool({…})`, origin trial, Chrome 156. Going (Dec 2026 spec): `window.toolManager`, `naturalLanguageProperties`, `tool.execute()`. One helper adapts the envelope; definitions don't fork. |
| 32:30–33:30 | 25 Signals | Spec draft, Chrome origin-trial → stable, W3C Agentic Web WG charter. Signals, not dates. Hedge already built. |
| 33:30–34:30 | 26 Install | `apm install webmaxru/web-ai-agent-skills/skills/webmcp` · `npx skills add webmaxru/web-ai-agent-skills --skill webmcp` · web-ai-skills marketplace. **Leave up** — people photograph install slides. Scanner, registry template, references packaged for the coding agent. |
| 34:30–36:00 | 27 First tool | Scan → scaffold → adapt → validate. Start **read-only** (search before checkout, always). Paraphrased prompts + teardown check. |

### 36:00–40:00 — Close (slides 28–29, appendix 30)

| Time | Slide | Beat |
|---|---|---|
| 36:00–37:30 | 28 Book | *Tools, Not Clicks* v3.2.1, Third edition, Dec 2026, free at webmcp.salnikov.no, demos repo included. One slide, no hard sell. |
| 37:30–40:00 | 29 Closing | Declare one read-only tool this week; checklist in notes. Resources stay up through Q&A, which **overflows past 40:00** as scheduled. |
| Q&A only | 30 Appendix | Fallback sequence + sources. Jump here if the demo dies. |

## Fallback plan (demo failure modes)

Rehearse the sentence, not just the clicks: *"The fallback is part of
the story — progressive enhancement."* Never debug live over ~30 seconds.

1. **No WebMCP in the browser (most likely).** Mock registry: banner
   reads "WebMCP not detected — mock registry, tools still callable
   from Simulate panel." Say it in one sentence at slide 12, demo
   exactly as scripted via simulate-agent, never apologize again.
2. **External inspector fails.** Drop to the demo's built-in inspector +
   simulate-agent panel. Reload once maximum; then screenshots.
3. **Page/server won't load.** Open `demo/index.html` from disk
   (`file://` works, mock mode). If the projector itself is the
   problem, narrate the screenshot sequence (appendix slide 30):
   S1 plain page + mode badge · S2 inspector with all four tools ·
   S3 `search_menu` round-trip · S4 `add_to_order` result + cart ·
   S5 `UNKNOWN_ITEM` error · S6 `cancel_order` consent + checkout markup.
4. **Running over.** Cut in order: second validation break (slide 14),
   pitfalls detail (22), signals to two (25). Never cut: slide 16
   round-trip, slide 24 dual-shape, install slide 26, closing 29.

## Q&A seeds (if the room is quiet, or to steer)

- **"Isn't this just MCP with extra steps?"** — Same tool idea,
  different host: no server, tools live in the page and the user's
  session, die with the tab. MCP connects agents to services; WebMCP
  connects agents to the page the user is looking at.
- **"What stops an agent checking out without asking?"** — You do:
  consequential tools require a human yes, annotations steer
  agent-side confirmation, `execute` enforces consent regardless.
- **"Which browser / when can I ship?"** — Chrome flat shape under
  origin trial (Chrome 156 baseline here), feature-detected as
  progressive enhancement; dual-shape helper is the hedge.
- **"Imperative or declarative first?"** — Declarative if a form
  already collects the inputs; imperative for logic/state. First tool
  either way: read-only search.
- **"How do I test routing?"** — Inspector round-trip plus paraphrased
  prompts; fix descriptions before schemas.
- **"Frameworks?"** — Same registration, tied to component lifecycle:
  register on mount, `AbortController.abort()` on unmount; the skill's
  registry template is the starting point.
- **Closer:** "Tell me your app — we'll pick your first read-only tool
  together." Then point at slide 29 / webmcp.salnikov.no.

## Sources

- WebMCP spec draft: webmachinelearning.github.io/webmcp
- Chrome WebMCP docs: developer.chrome.com/docs/ai/webmcp
- Book: *Tools, Not Clicks* v3.2.1 — webmcp.salnikov.no
- Skill: github.com/webmaxru/web-ai-agent-skills (`skills/webmcp`)
