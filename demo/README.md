# Northbeam Coffee — WebMCP talk demo

A plain coffee order page that also exposes itself to agents as tools.
Built for the demo segment of *"Your Website Just Became an MCP Server"*
(slides 10–14, minutes 13–23). No build step, no dependencies, no network:
it works from `file://`, offline, in any modern browser.

| File | What it is |
|---|---|
| `index.html` | The page: menu, cart, declarative `checkout` form, agent console |
| `app.js` | Menu/state, the three imperative tools, dual-shape registration, inspector, simulate panel, log |
| `styles.css` | All styling (system fonts only, projector-readable) |

## Run it

Either just open the file:

```sh
open index.html            # macOS; or double-click it
```

or serve it (closer to production, and what you want if you demo in a
WebMCP-enabled Chrome — WebMCP needs a secure context):

```sh
cd demo
python3 -m http.server 8000
# → http://localhost:8000
```

### The three modes (top-right badge tells you which you're in)

Registration goes through one helper, `registerAgentTool()` in `app.js`,
which feature-detects in this order:

1. **Spec shape (Dec 2026 draft)** — `window.toolManager.registerTool(...)`,
   with `naturalLanguageProperties` alongside `inputSchema`.
2. **Chrome shape (runnable today)** — `document.modelContext.registerTool(...)`,
   the flat `{ name, description, inputSchema, annotations, execute }` object.
   Needs a Chrome build with WebMCP enabled (origin trial / flag, as available).
3. **Mock registry (fallback)** — neither API present. The banner says so
   plainly: *"WebMCP not detected — mock registry, tools still callable from
   Simulate panel."* The tools, validation, inspector, and log all behave
   identically; only browser mediation is missing.

The `execute` callbacks never change between modes — only the registration
envelope does. That is the migration story in one function.

## The tools

| Tool | Kind | Annotations | Input | Returns |
|---|---|---|---|---|
| `search_menu` | imperative | `readOnlyHint: true` | `query?`, `category?` (`drinks`/`food`/`all`), `maxPrice?` | matching items with exact ids |
| `add_to_order` | imperative | — | `itemId` (required), `quantity?` 1–10, `size?` (`small`/`regular`/`large`, drinks only) | added line + full cart after UI update |
| `cancel_order` | imperative | `destructiveHint: true` | `confirm?` | without `confirm: true`: `CONFIRMATION_REQUIRED` + what would be cancelled |
| `checkout` | **declarative** | — | form fields `customerName`, `pickup`, `notes?` | order confirmation (number, total, pickup) |

The declarative tool is just markup in `index.html` — no JS registration:

```html
<form toolname="checkout"
      tooldescription="Place the current Northbeam Coffee order for pickup. …">
  <input name="customerName" toolparamdescription="Name the order is placed under…">
  …
</form>
```

Validation lives **inside** `execute` (loose schema, strict code). Every
failure is a structured error an agent can recover from, never a throw:

```json
{ "ok": false,
  "error": { "code": "UNKNOWN_ITEM",
             "message": "No menu item with id \"unicorn-frappuccino\". Call search_menu to get exact ids; do not guess.",
             "knownItemIds": ["espresso", "flat-white", "…"] } }
```

Error codes: `UNKNOWN_ITEM`, `QUANTITY_OUT_OF_RANGE`, `SIZE_NOT_AVAILABLE`,
`INVALID_INPUT`, `NOTHING_TO_CANCEL`, `CONFIRMATION_REQUIRED`, `EMPTY_CART`.

## Talk script — demo segment, minutes 13–23 (slides 10–14)

Before you start: page open, cart empty, log cleared, tools registered,
mode badge checked. If you're in mock mode, say so in one sentence at
13:00 and never apologise for it again — the fallback *is* a feature of
the story (progressive enhancement).

**13:00–14:00 · Slide 10 — a plain page.**
"This is Northbeam Coffee. Menu, cart, checkout. A human orders like this…"
Add a flat white by clicking. "An agent without WebMCP would scrape this
DOM and guess. Watch what changes when the page describes itself."
Point at the mode badge and the agent console below the shop.

**14:00–16:00 · Slide 11 — register an imperative tool live.**
Show `search_menu` / `add_to_order` in `app.js` (name, description,
`inputSchema`, `annotations`, `execute`), then `registerAgentTool()` and
the dual-shape detection: spec `window.toolManager` → Chrome
`document.modelContext` → mock. Land the line: *"Write the tool once;
adapt the envelope."* Scroll to the inspector so the audience sees the
three tools appear with their schemas.

**16:00–18:00 · Slide 12 — schema + validation in the callback.**
Simulate: *"Find me a flat white under €5"* → `search_menu` round-trip in
the log (input → result → UI state). Then *"Add two large lattes"* — cart
updates on the page *before* the result returns; point at the returned
cart snapshot. Then break it on purpose: *"Add a unicorn frappuccino"*
(`UNKNOWN_ITEM`, with `knownItemIds` so the agent can self-correct) and
*"Add 99 espressos"* (`QUANTITY_OUT_OF_RANGE`). "The schema guides;
the code decides."

**18:00–19:30 · Slide 13 — lifecycle mount/teardown.**
Click **Tools registered** to unregister: inspector empties, Simulate
buttons disable — "the agent now sees a plain page again; no stale
registrations." Note the declarative `checkout` form is still listed:
it lives in markup, not in a registration call. Click again to
re-register via a fresh `AbortController`. One `signal` owns the whole
tool set: `controller.abort()` is the teardown.

**19:30–22:00 · Slide 14 — inspect + trigger the round-trip.**
Refresh the inspector; expand an `inputSchema`. (In Chrome mode this is
`document.modelContext.getTools()` — the browser's own view; the Model
Context Tool Inspector extension shows the same thing.) Run *"Something
to eat"* + *"Add a butter croissant"*, then *"Cancel my order"*:
`cancel_order` refuses without confirmation and shows what *would* be
cancelled — destructive actions need a human yes. Click **Keep it**
(or confirm, if you want the drama) and read the log entry aloud:
input, structured result, UI state after.

**22:00–23:00 · Declarative checkout + wrap.**
Fill the checkout form (name + pickup) and place the order: the same
form an agent would submit via `toolname="checkout"`, confirmation in
the log as a `declarative-form` round-trip. Close: "Four tools, one
page, no server. Descriptions are routing, validation is code, results
come after the UI updates — that's the whole discipline." → slide 15.

### If something goes wrong live

- **No WebMCP in the venue browser** → you're in mock mode by design.
  Run the script exactly as above; the Simulate panel *is* the agent.
- **Cart/log in a weird state** → refresh the page (state is in-memory),
  clear the log, re-check the toggle is on.
- **Projector too small** → browser zoom to 125–150%; layout stacks
  responsively and the log/inspector stay readable.
- **Asked "is this real?"** → badge + inspector source line answer it:
  native `getTools()` when available, labelled mock otherwise. Never
  claim native when the badge says mock.

## Try it yourself (Q&A / after the talk)

- Custom JSON runner in the Simulate panel: call any tool with any input,
  e.g. `add_to_order` with `{"itemId":"latte","size":"large","quantity":3}`,
  or `search_menu` with `{"query":"decaf"}`.
- Toggle tools off and try the custom runner — `TOOL_NOT_REGISTERED`.
- Add a menu item in `app.js` (`MENU`) and watch `search_menu` find it
  with zero tool changes: tools describe capabilities, not content.
- Read `registerAgentTool()` top to bottom — it's the dual-shape helper
  from slide 20, ~40 lines including the fallback.
