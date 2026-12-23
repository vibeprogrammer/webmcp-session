"use strict";
/* ============================================================================
   Northbeam Coffee — WebMCP talk demo
   ----------------------------------------------------------------------------
   A plain order page that also exposes itself to agents as tools:

     Imperative (registered in JS below):
       search_menu    read-only menu search
       add_to_order   add an item to the cart
       cancel_order   destructive; requires explicit human confirmation
     Declarative (in index.html, no JS registration):
       checkout       <form toolname="checkout" tooldescription="…">

   Registration goes through registerAgentTool(), a dual-shape helper:
     1. Spec draft (Dec 2026):  window.toolManager.registerTool(...)
        — tool object carries naturalLanguageProperties alongside inputSchema.
     2. Chrome today:           document.modelContext.registerTool(...)
        — the flat shape: { name, description, inputSchema, annotations,
          execute }.
     3. Neither present:        a local mock registry, so the demo (and the
        Simulate panel) works in any browser, from file://, offline.

   Talk map: slides 10–14 / minutes 13–23. See README.md for the script.
   ========================================================================== */

/* --------------------------------------------------------------------------
   Menu + order state (the page's single source of truth)
   -------------------------------------------------------------------------- */

const MENU = [
  { id: "espresso",       name: "Espresso",        category: "drinks", price: 3.20,
    description: "Double shot, single-origin Ethiopian beans.", tags: ["coffee", "strong", "vegan"] },
  { id: "flat-white",     name: "Flat White",      category: "drinks", price: 4.60,
    description: "Velvety steamed milk over a double ristretto.", tags: ["coffee", "milk"] },
  { id: "cappuccino",     name: "Cappuccino",      category: "drinks", price: 4.40,
    description: "Equal parts espresso, steamed milk, and foam, dusted with cocoa.", tags: ["coffee", "milk"] },
  { id: "latte",          name: "Caffè Latte",     category: "drinks", price: 4.90,
    description: "Mellow and milky; oat, almond, or dairy.", tags: ["coffee", "milk", "oat-milk-option"] },
  { id: "cold-brew",      name: "Cold Brew",       category: "drinks", price: 5.20,
    description: "18-hour steep, served over ice with orange peel.", tags: ["coffee", "iced", "vegan"] },
  { id: "matcha-latte",   name: "Matcha Latte",    category: "drinks", price: 5.60,
    description: "Ceremonial-grade matcha whisked into steamed milk.", tags: ["tea", "milk", "decaf-option"] },
  { id: "decaf-filter",   name: "Decaf Filter",    category: "drinks", price: 3.80,
    description: "Swiss-water decaf, brewed by the cup.", tags: ["coffee", "decaf", "vegan"] },
  { id: "butter-croissant", name: "Butter Croissant", category: "food", price: 3.90,
    description: "Laminated over three days, baked this morning.", tags: ["pastry", "vegetarian"] },
  { id: "blueberry-muffin", name: "Blueberry Muffin", category: "food", price: 4.10,
    description: "Bursting blueberries, crumble top.", tags: ["pastry", "vegetarian"] },
  { id: "avocado-toast",  name: "Avocado Toast",   category: "food", price: 8.50,
    description: "Sourdough, smashed avocado, chilli flakes, seeds.", tags: ["vegan", "brunch"] },
];

const SIZES = { small: -0.50, regular: 0, large: 0.80 }; // price delta, drinks only
const MAX_QTY_PER_ADD = 10;
const MAX_QTY_PER_LINE = 20;

/** Cart lines keyed by `${itemId}:${size}` -> { itemId, size, quantity }. */
const cart = new Map();
let orderStatus = "none"; // none | building | placed | cancelled
let placedOrder = null;   // { number, customerName, pickup, total }
let orderCounter = 1000;

const menuById = new Map(MENU.map((item) => [item.id, item]));
const eur = (n) => "€" + n.toFixed(2);
const unitPrice = (item, size) => item.price + (item.category === "drinks" ? SIZES[size] : 0);

function cartSnapshot() {
  const lines = [...cart.values()].map((line) => {
    const item = menuById.get(line.itemId);
    const unit = unitPrice(item, line.size);
    return {
      itemId: line.itemId, name: item.name, size: line.size,
      quantity: line.quantity, unitPrice: round2(unit),
      lineTotal: round2(unit * line.quantity),
    };
  });
  return {
    lines,
    itemCount: lines.reduce((sum, l) => sum + l.quantity, 0),
    total: round2(lines.reduce((sum, l) => sum + l.lineTotal, 0)),
    currency: "EUR",
    orderStatus,
    placedOrder,
  };
}
const round2 = (n) => Math.round(n * 100) / 100;

function uiStateSummary() {
  const snap = cartSnapshot();
  if (snap.itemCount === 0) return `cart empty · status: ${orderStatus}`;
  const lines = snap.lines.map((l) => `${l.quantity}× ${l.name} (${l.size})`).join(", ");
  return `cart: ${lines} · total ${eur(snap.total)} · status: ${orderStatus}`;
}

/* --------------------------------------------------------------------------
   Structured results. Loose schema, strict code: the JSON Schema guides the
   agent, but every execute() re-validates and returns a structured error
   the agent can recover from — never a throw, never a silent no-op.
   -------------------------------------------------------------------------- */

const ok = (fields) => ({ ok: true, ...fields });
const fail = (code, message, extra = {}) => ({ ok: false, error: { code, message, ...extra } });

/* --------------------------------------------------------------------------
   The three imperative tools. Canonical internal shape:
   { name, title, description, inputSchema, annotations, execute }
   registerAgentTool() adapts this to whichever browser shape is present.
   Descriptions are routing: they say when to use the tool, what the ids
   look like, and what comes back.
   -------------------------------------------------------------------------- */

const searchMenuTool = {
  name: "search_menu",
  title: "Search the menu",
  description:
    "Search the Northbeam Coffee menu by free-text query, category, and/or " +
    "maximum price. Use this first to find exact item ids before calling " +
    "add_to_order. Read-only: never changes the cart. Returns matching " +
    "items with id, name, category, base price in EUR, and tags.",
  inputSchema: {
    type: "object",
    properties: {
      query: { type: "string",
        description: "Free-text match against name, description, and tags, e.g. \"flat white\" or \"decaf\"." },
      category: { type: "string", enum: ["drinks", "food", "all"],
        description: "Restrict to drinks or food. Default: all." },
      maxPrice: { type: "number",
        description: "Only return items whose base price is at most this many EUR." },
    },
    additionalProperties: false,
  },
  annotations: { readOnlyHint: true },
  execute(input = {}) {
    const { query, category = "all", maxPrice } = input ?? {};
    if (query !== undefined && typeof query !== "string")
      return fail("INVALID_INPUT", "query must be a string.", { field: "query" });
    if (!["drinks", "food", "all"].includes(category))
      return fail("INVALID_INPUT", `category must be "drinks", "food", or "all"; got ${JSON.stringify(category)}.`,
        { field: "category", allowed: ["drinks", "food", "all"] });
    if (maxPrice !== undefined && (typeof maxPrice !== "number" || !(maxPrice > 0)))
      return fail("INVALID_INPUT", "maxPrice must be a positive number of EUR.", { field: "maxPrice" });

    const needle = (query ?? "").trim().toLowerCase();
    const items = MENU.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (maxPrice !== undefined && item.price > maxPrice) return false;
      if (!needle) return true;
      const haystack = `${item.name} ${item.description} ${item.tags.join(" ")} ${item.id}`.toLowerCase();
      return needle.split(/\s+/).every((word) => haystack.includes(word));
    }).map(({ id, name, category: cat, price, description, tags }) =>
      ({ id, name, category: cat, price, description, tags }));

    return ok({
      count: items.length,
      items,
      hint: items.length === 0
        ? "No matches. Try a shorter query or drop the price/category filter."
        : "Pass an item id to add_to_order to add it to the cart.",
    });
  },
};

const addToOrderTool = {
  name: "add_to_order",
  title: "Add an item to the order",
  description:
    "Add a menu item to the customer's cart. itemId must be an exact id " +
    "from search_menu (e.g. \"flat-white\"). quantity defaults to 1, max " +
    `${MAX_QTY_PER_ADD} per call. size applies to drinks only. Updates the ` +
    "on-page cart first, then returns the full cart so the agent can " +
    "confirm exactly what the customer now sees.",
  inputSchema: {
    type: "object",
    properties: {
      itemId: { type: "string",
        description: "Exact menu item id from search_menu, e.g. \"flat-white\", \"butter-croissant\"." },
      quantity: { type: "integer", minimum: 1, maximum: MAX_QTY_PER_ADD,
        description: `How many to add (1–${MAX_QTY_PER_ADD}). Default: 1.` },
      size: { type: "string", enum: ["small", "regular", "large"],
        description: "Drink size. Default: regular. Food items have one size only." },
    },
    required: ["itemId"],
    additionalProperties: false,
  },
  annotations: { readOnlyHint: false },
  execute(input = {}) {
    const { itemId, quantity = 1, size = "regular" } = input ?? {};

    if (typeof itemId !== "string" || itemId.trim() === "")
      return fail("INVALID_INPUT", "itemId is required and must be a menu item id string.",
        { field: "itemId", knownItemIds: MENU.map((i) => i.id) });
    const item = menuById.get(itemId);
    if (!item)
      return fail("UNKNOWN_ITEM",
        `No menu item with id ${JSON.stringify(itemId)}. Call search_menu to get exact ids; do not guess.`,
        { field: "itemId", knownItemIds: MENU.map((i) => i.id) });
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY_PER_ADD)
      return fail("QUANTITY_OUT_OF_RANGE",
        `quantity must be an integer between 1 and ${MAX_QTY_PER_ADD}; got ${JSON.stringify(quantity)}.`,
        { field: "quantity", min: 1, max: MAX_QTY_PER_ADD });
    if (!Object.hasOwn(SIZES, size))
      return fail("INVALID_INPUT",
        `size must be "small", "regular", or "large"; got ${JSON.stringify(size)}.`,
        { field: "size", allowed: Object.keys(SIZES) });
    if (item.category !== "drinks" && size !== "regular")
      return fail("SIZE_NOT_AVAILABLE",
        `${item.name} comes in one size only; omit size or use "regular".`,
        { field: "size", itemId });

    const key = `${itemId}:${size}`;
    const existing = cart.get(key)?.quantity ?? 0;
    if (existing + quantity > MAX_QTY_PER_LINE)
      return fail("QUANTITY_OUT_OF_RANGE",
        `That would put ${existing + quantity}× ${item.name} (${size}) in the cart; the limit per line is ${MAX_QTY_PER_LINE}.`,
        { field: "quantity", maxPerLine: MAX_QTY_PER_LINE, alreadyInCart: existing });

    cart.set(key, { itemId, size, quantity: existing + quantity });
    if (orderStatus !== "placed") orderStatus = "building";
    renderCart();           // UI first…
    flashMenuItem(itemId);  // …so the human sees what the agent did…
    return ok({             // …then return state the agent can trust.
      added: { itemId, name: item.name, size, quantity,
               unitPrice: round2(unitPrice(item, size)) },
      cart: cartSnapshot(),
      message: `Added ${quantity}× ${item.name} (${size}). Cart total is now ${eur(cartSnapshot().total)}.`,
    });
  },
};

const cancelOrderTool = {
  name: "cancel_order",
  title: "Cancel the order",
  description:
    "Cancel the current order and clear the cart. DESTRUCTIVE: call first " +
    "without confirm to check what would be cancelled, show that to the " +
    "customer, and only call again with confirm=true after the customer " +
    "explicitly agrees. Returns the cancelled contents and the now-empty cart.",
  inputSchema: {
    type: "object",
    properties: {
      confirm: { type: "boolean",
        description: "Must be true, and only after the customer explicitly confirmed the cancellation." },
    },
    additionalProperties: false,
  },
  annotations: { readOnlyHint: false, destructiveHint: true },
  execute(input = {}) {
    const { confirm } = input ?? {};
    const snap = cartSnapshot();
    if (snap.itemCount === 0 && orderStatus !== "placed")
      return fail("NOTHING_TO_CANCEL", "There is no cart or placed order to cancel.",
        { cart: snap });
    if (confirm !== true)
      return fail("CONFIRMATION_REQUIRED",
        "Cancelling is destructive. Ask the customer to confirm, then call cancel_order again with confirm=true.",
        { requiresConfirmation: true, wouldCancel: snap });

    cart.clear();
    const cancelledOrder = placedOrder;
    placedOrder = null;
    orderStatus = "cancelled";
    renderCart();
    return ok({
      cancelled: snap,
      cancelledOrder,
      cart: cartSnapshot(),
      message: "Order cancelled and cart cleared.",
    });
  },
};

const IMPERATIVE_TOOLS = [searchMenuTool, addToOrderTool, cancelOrderTool];

/* --------------------------------------------------------------------------
   Dual-shape registration
   --------------------------------------------------------------------------
   One canonical tool definition in, three possible transports out. The
   execute callback and validation are identical in every mode — only the
   registration envelope changes. That is the whole migration story:
   write tools once, adapt the envelope as the spec settles.
   -------------------------------------------------------------------------- */

const MODE = detectMode(); // "spec" | "chrome" | "mock"

function detectMode() {
  if (typeof window !== "undefined" && window.toolManager?.registerTool) return "spec";
  if (typeof document !== "undefined" && document.modelContext?.registerTool) return "chrome";
  return "mock";
}

/** Local mirror of what's registered: drives the inspector fallback and the
 *  Simulate panel in every mode, and IS the registry in mock mode. */
const localRegistry = new Map(); // name -> canonical tool (wrapped execute)

/**
 * Register one tool through whichever shape the browser offers.
 * @param {object} tool  canonical { name, title, description, inputSchema,
 *                       annotations, execute }
 * @param {{ signal?: AbortSignal }} [options]  abort to unregister
 * @returns {{ mode: string, name: string }}
 */
function registerAgentTool(tool, { signal } = {}) {
  const wrapped = { ...tool, execute: wrapExecute(tool) };
  localRegistry.set(tool.name, wrapped);

  // Teardown: when the signal aborts, drop the local mirror. Native shapes
  // also receive the signal so the browser unregisters its side.
  signal?.addEventListener("abort", () => {
    if (localRegistry.get(tool.name) === wrapped) localRegistry.delete(tool.name);
  }, { once: true });

  try {
    if (MODE === "spec") {
      // Dec 2026 spec draft shape: window.toolManager, and each input
      // property also described in natural language for the agent.
      window.toolManager.registerTool({
        name: tool.name,
        title: tool.title,
        description: tool.description,
        inputSchema: tool.inputSchema,
        naturalLanguageProperties: naturalLanguageProperties(tool.inputSchema),
        annotations: tool.annotations,
        execute: wrapped.execute,
      }, { signal });
    } else if (MODE === "chrome") {
      // Chrome's flat shape, runnable today behind the origin trial:
      // everything the agent needs sits on one flat object.
      document.modelContext.registerTool({
        name: tool.name,
        title: tool.title,
        description: tool.description,
        inputSchema: tool.inputSchema,
        annotations: tool.annotations,
        execute: wrapped.execute,
      }, { signal });
    }
    // MODE === "mock": localRegistry above is the whole story.
  } catch (err) {
    // A native registration failure must not kill the page (or the talk):
    // keep the local mirror so Simulate still works, and say so in the log.
    logRoundTrip({
      tool: tool.name, source: "registration",
      input: { mode: MODE },
      result: fail("REGISTRATION_FAILED",
        `Native registration threw (${err?.message ?? err}); tool remains callable from the Simulate panel.`),
    });
  }
  return { mode: MODE, name: tool.name };
}

/** Spec shape helper: { propertyName: "plain-language description" }. */
function naturalLanguageProperties(inputSchema) {
  const props = inputSchema?.properties ?? {};
  return Object.fromEntries(
    Object.entries(props).map(([name, schema]) => [name, schema.description ?? name]),
  );
}

/** Wrap execute so EVERY invocation — real agent, Simulate panel, custom
 *  JSON — lands in the round-trip log with input, result, and UI state. */
function wrapExecute(tool) {
  return async (input) => {
    const result = await tool.execute(input ?? {});
    logRoundTrip({ tool: tool.name, source: pendingSource ?? "agent", input: input ?? {}, result });
    if (result?.error?.code === "CONFIRMATION_REQUIRED") showConfirmBar();
    return result;
  };
}

/* --------------------------------------------------------------------------
   Lifecycle: one AbortController owns the whole tool set. Toggle off =
   abort() = every tool unregistered (mount/teardown, slide 13). Toggle
   on = fresh controller, register again. No stale registrations.
   -------------------------------------------------------------------------- */

let lifecycleController = null;
let toolsRegistered = false;

function registerAllTools() {
  if (toolsRegistered) return;
  lifecycleController = new AbortController();
  for (const tool of IMPERATIVE_TOOLS)
    registerAgentTool(tool, { signal: lifecycleController.signal });
  toolsRegistered = true;
  syncLifecycleUI();
  refreshInspector();
  refreshCustomToolOptions();
}

function unregisterAllTools() {
  if (!toolsRegistered) return;
  lifecycleController.abort(); // native side + local mirror both tear down
  lifecycleController = null;
  toolsRegistered = false;
  hideConfirmBar();
  syncLifecycleUI();
  refreshInspector();
  refreshCustomToolOptions();
}

function syncLifecycleUI() {
  const btn = document.getElementById("lifecycleToggle");
  btn.setAttribute("aria-pressed", String(toolsRegistered));
  document.getElementById("lifecycleLabel").textContent =
    toolsRegistered ? "Tools registered — click to unregister" : "Tools unregistered — click to register";
  document.querySelectorAll(".prompt-btn, #customRun").forEach((el) => {
    el.disabled = !toolsRegistered;
  });
}

/* --------------------------------------------------------------------------
   Tool inspector: prefer the browser's own view (getTools), fall back to
   the local registry. The declarative checkout form is discovered from the
   DOM and listed alongside — note it survives the lifecycle toggle,
   because it lives in markup, not in a registration call.
   -------------------------------------------------------------------------- */

async function refreshInspector() {
  const list = document.getElementById("inspectorList");
  const source = document.getElementById("inspectorSource");
  list.replaceChildren();

  let tools = null;
  let sourceText = "";
  if (MODE === "chrome" && typeof document.modelContext.getTools === "function") {
    try {
      const native = await document.modelContext.getTools();
      if (Array.isArray(native) && native.length > 0) {
        tools = native.map(normalizeNativeTool);
        sourceText = "Source: document.modelContext.getTools() — the browser's own view.";
      }
    } catch { /* fall through to the local registry */ }
  }
  if (!tools) {
    tools = [...localRegistry.values()];
    sourceText = MODE === "mock"
      ? "Source: local mock registry (no WebMCP in this browser)."
      : "Source: local registry mirror (getTools() unavailable or empty).";
  }
  source.textContent = sourceText;

  if (tools.length === 0) {
    const empty = document.createElement("p");
    empty.className = "inspector-empty";
    empty.textContent = "No imperative tools registered. An agent landing now sees a plain page.";
    list.append(empty);
  } else {
    for (const tool of tools) list.append(toolCard(tool, "imperative"));
  }

  const form = document.querySelector("form[toolname]");
  if (form) list.append(declarativeFormCard(form));
}

function normalizeNativeTool(native) {
  // Defensive: native entries may nest the definition differently across
  // builds. Show what we can prove, never invent fields.
  const def = native?.tool ?? native ?? {};
  return {
    name: def.name ?? "(unnamed)",
    title: def.title,
    description: def.description ?? "",
    inputSchema: def.inputSchema ?? def.schema,
    annotations: def.annotations ?? {},
  };
}

function toolCard(tool, kind) {
  const card = document.createElement("article");
  card.className = "tool-card";

  const head = document.createElement("div");
  head.className = "tool-card-head";
  const name = document.createElement("span");
  name.className = "tool-name";
  name.textContent = tool.name;
  head.append(name, chip(kind, `chip-${kind}`));
  if (tool.annotations?.readOnlyHint) head.append(chip("read-only", "chip-readonly"));
  if (tool.annotations?.destructiveHint) head.append(chip("destructive", "chip-destructive"));
  card.append(head);

  if (tool.title) {
    const title = document.createElement("p");
    title.className = "hint";
    title.textContent = tool.title;
    card.append(title);
  }
  const desc = document.createElement("p");
  desc.className = "tool-desc";
  desc.textContent = tool.description || "(no description — agents route on this; never ship it empty)";
  card.append(desc);

  if (tool.inputSchema) card.append(schemaDetails("inputSchema", tool.inputSchema));
  return card;
}

function declarativeFormCard(form) {
  const fields = [...form.querySelectorAll("[name]")].map((field) => ({
    name: field.name,
    type: field.tagName === "SELECT" ? "select" : (field.type || "text"),
    required: field.required === true,
    description: field.getAttribute("toolparamdescription") ?? undefined,
    ...(field.tagName === "SELECT"
      ? { options: [...field.options].map((o) => o.value) } : {}),
  }));
  return toolCard({
    name: form.getAttribute("toolname"),
    title: "Checkout form (discovered in DOM)",
    description: form.getAttribute("tooldescription") ?? "",
    inputSchema: { derivedFromFormFields: fields },
    annotations: {},
  }, "declarative");
}

function chip(text, className) {
  const el = document.createElement("span");
  el.className = `chip ${className}`;
  el.textContent = text;
  return el;
}

function schemaDetails(label, schema) {
  const details = document.createElement("details");
  const summary = document.createElement("summary");
  summary.textContent = label;
  const pre = document.createElement("pre");
  pre.className = "schema";
  pre.textContent = JSON.stringify(schema, null, 2);
  details.append(summary, pre);
  return details;
}

/* --------------------------------------------------------------------------
   Simulate panel: preset agent prompts + a custom JSON runner. Calls go
   through localRegistry — the same wrapped execute a real agent triggers.
   (In native modes this bypasses browser mediation; the callback, its
   validation, and the UI updates are identical.)
   -------------------------------------------------------------------------- */

const SIMULATED_PROMPTS = [
  { prompt: "“Find me a flat white under €5.”",
    tool: "search_menu", input: { query: "flat white", maxPrice: 5 } },
  { prompt: "“Something to eat, please — what's on?”",
    tool: "search_menu", input: { category: "food" } },
  { prompt: "“Add two large lattes.”",
    tool: "add_to_order", input: { itemId: "latte", quantity: 2, size: "large" } },
  { prompt: "“Add a butter croissant.”",
    tool: "add_to_order", input: { itemId: "butter-croissant", quantity: 1 } },
  { prompt: "“Add a unicorn frappuccino.”  ← hallucinated item, validation demo",
    tool: "add_to_order", input: { itemId: "unicorn-frappuccino", quantity: 1 } },
  { prompt: "“Add 99 espressos.”  ← quantity bounds demo",
    tool: "add_to_order", input: { itemId: "espresso", quantity: 99 } },
  { prompt: "“Cancel my order.”  ← destructive: confirmation gate",
    tool: "cancel_order", input: {} },
];

let pendingSource = null; // "simulate" while a simulated call is in flight

async function callTool(name, input, source = "simulate") {
  const tool = localRegistry.get(name);
  if (!tool) {
    logRoundTrip({ tool: name, source, input,
      result: fail("TOOL_NOT_REGISTERED",
        `"${name}" is not currently registered. Toggle tools on, then retry.`) });
    return;
  }
  pendingSource = source;
  try { await tool.execute(input); } finally { pendingSource = null; }
}

function renderPrompts() {
  const list = document.getElementById("promptList");
  for (const { prompt, tool, input } of SIMULATED_PROMPTS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "prompt-btn";
    const text = document.createElement("span");
    text.className = "prompt-text";
    text.textContent = prompt;
    const call = document.createElement("span");
    call.className = "prompt-call";
    call.textContent = `${tool}(${JSON.stringify(input)})`;
    btn.append(text, call);
    btn.addEventListener("click", () => callTool(tool, structuredClone(input)));
    list.append(btn);
  }
}

function refreshCustomToolOptions() {
  const select = document.getElementById("customTool");
  const previous = select.value;
  select.replaceChildren();
  for (const name of localRegistry.keys()) {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    select.append(option);
  }
  if ([...localRegistry.keys()].includes(previous)) select.value = previous;
}

function showConfirmBar() { document.getElementById("confirmBar").hidden = false; }
function hideConfirmBar() { document.getElementById("confirmBar").hidden = true; }

/* --------------------------------------------------------------------------
   Round-trip log: input → result → UI state, newest first, capped.
   -------------------------------------------------------------------------- */

const MAX_LOG_ENTRIES = 50;

function logRoundTrip({ tool, source, input, result }) {
  const list = document.getElementById("logList");
  document.getElementById("logEmpty").hidden = true;

  const entry = document.createElement("li");
  entry.className = "log-entry"
    + (result?.ok === false ? " is-error" : "")
    + (source === "declarative-form" ? " is-form" : "");

  const head = document.createElement("div");
  head.className = "log-head";
  const name = document.createElement("span");
  name.className = "log-tool";
  name.textContent = tool;
  const meta = document.createElement("span");
  meta.className = "log-source";
  meta.textContent = `via ${source}`;
  const time = document.createElement("span");
  time.className = "log-time";
  time.textContent = new Date().toLocaleTimeString();
  head.append(name, meta, time);
  entry.append(head);

  entry.append(logBlock("input", input));
  entry.append(logBlock(result?.ok === false ? "result — structured error" : "result", result));

  const stateLabel = document.createElement("p");
  stateLabel.className = "log-label";
  stateLabel.textContent = "UI state after";
  const state = document.createElement("p");
  state.className = "log-state";
  state.textContent = uiStateSummary();
  entry.append(stateLabel, state);

  list.prepend(entry);
  while (list.children.length > MAX_LOG_ENTRIES) list.lastElementChild.remove();
}

function logBlock(label, value) {
  const wrap = document.createElement("div");
  const caption = document.createElement("p");
  caption.className = "log-label";
  caption.textContent = label;
  const pre = document.createElement("pre");
  pre.className = "log-json";
  pre.textContent = JSON.stringify(value, null, 2);
  wrap.append(caption, pre);
  return wrap;
}

/* --------------------------------------------------------------------------
   Human UI rendering: menu, cart. Agent calls and human clicks mutate the
   same state and re-render through the same path — one page, two drivers.
   -------------------------------------------------------------------------- */

function renderMenu() {
  const grid = document.getElementById("menuGrid");
  for (const item of MENU) {
    const card = document.createElement("article");
    card.className = "menu-item";
    card.id = `menu-${item.id}`;

    const top = document.createElement("div");
    top.className = "menu-item-top";
    const title = document.createElement("h3");
    title.textContent = item.name;
    const price = document.createElement("span");
    price.className = "price";
    price.textContent = eur(item.price);
    top.append(title, price);

    const desc = document.createElement("p");
    desc.className = "desc";
    desc.textContent = item.description;

    const tags = document.createElement("div");
    tags.className = "tag-row";
    for (const tag of [item.category, ...item.tags]) {
      const el = document.createElement("span");
      el.className = "tag";
      el.textContent = tag;
      tags.append(el);
    }

    const idLine = document.createElement("p");
    idLine.className = "item-id";
    idLine.append("id: ");
    const code = document.createElement("code");
    code.textContent = item.id;
    idLine.append(code);

    const add = document.createElement("button");
    add.type = "button";
    add.className = "add-btn";
    add.textContent = "Add to order";
    add.addEventListener("click", () => {
      // Human path deliberately reuses the tool's execute logic (minus the
      // log): same validation, same state, same render.
      const result = addToOrderTool.execute({ itemId: item.id, quantity: 1 });
      if (!result.ok) showCheckoutMessage(result.error.message, false);
    });

    card.append(top, desc, tags, idLine, add);
    grid.append(card);
  }
}

function flashMenuItem(itemId) {
  const card = document.getElementById(`menu-${itemId}`);
  if (!card) return;
  card.classList.remove("flash");
  void card.offsetWidth; // restart the animation
  card.classList.add("flash");
}

function renderCart() {
  const snap = cartSnapshot();
  const list = document.getElementById("cartLines");
  list.replaceChildren();
  document.getElementById("cartEmpty").hidden = snap.lines.length > 0;
  document.getElementById("cartTotal").textContent = eur(snap.total);

  for (const line of snap.lines) {
    const li = document.createElement("li");
    li.className = "cart-line";

    const left = document.createElement("div");
    const name = document.createElement("span");
    name.className = "line-name";
    name.textContent = `${line.name} (${line.size})`;
    const meta = document.createElement("div");
    meta.className = "line-meta";
    meta.textContent = `${eur(line.unitPrice)} each`;
    left.append(name, meta);

    const right = document.createElement("div");
    const total = document.createElement("div");
    total.className = "line-total";
    total.textContent = eur(line.lineTotal);
    const controls = document.createElement("span");
    controls.className = "qty-controls";
    controls.append(
      qtyButton("−", `Remove one ${line.name}`, () => changeQty(line, -1)),
      document.createTextNode(` ${line.quantity} `),
      qtyButton("+", `Add one ${line.name}`, () => changeQty(line, +1)),
    );
    right.append(total, controls);
    li.append(left, right);
    list.append(li);
  }

  const status = document.getElementById("orderStatus");
  status.className = "order-status"
    + (orderStatus === "placed" ? " placed" : orderStatus === "cancelled" ? " cancelled" : "");
  status.textContent =
    orderStatus === "placed" && placedOrder
      ? `Order #${placedOrder.number} placed for ${placedOrder.customerName} — pickup: ${pickupLabel(placedOrder.pickup)}. Total ${eur(placedOrder.total)}.`
      : orderStatus === "cancelled" ? "Order cancelled. Cart cleared."
      : snap.itemCount > 0 ? `Building your order — ${snap.itemCount} item${snap.itemCount === 1 ? "" : "s"} in the cart.`
      : "No order yet.";
}

function qtyButton(label, ariaLabel, onClick) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = label;
  btn.setAttribute("aria-label", ariaLabel);
  btn.addEventListener("click", onClick);
  return btn;
}

function changeQty(line, delta) {
  const key = `${line.itemId}:${line.size}`;
  const next = (cart.get(key)?.quantity ?? 0) + delta;
  if (next <= 0) cart.delete(key);
  else if (next <= MAX_QTY_PER_LINE) cart.set(key, { itemId: line.itemId, size: line.size, quantity: next });
  if (cart.size === 0 && orderStatus === "building") orderStatus = "none";
  renderCart();
}

const pickupLabel = (value) =>
  ({ asap: "as soon as possible", "15min": "in 15 minutes", "30min": "in 30 minutes" })[value] ?? value;

/* --------------------------------------------------------------------------
   Declarative checkout: with WebMCP, the browser turns this form into the
   `checkout` tool and an agent submission lands here as a normal submit.
   Human or agent, the handler validates, updates the UI, and only then
   produces the confirmation the caller can trust.
   -------------------------------------------------------------------------- */

function showCheckoutMessage(message, isOk) {
  const el = document.getElementById("checkoutMessage");
  el.textContent = message;
  el.className = `checkout-message ${isOk ? "ok" : "err"}`;
}

function handleCheckout(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const data = new FormData(form);
  const input = {
    customerName: String(data.get("customerName") ?? "").trim(),
    pickup: String(data.get("pickup") ?? "asap"),
    notes: String(data.get("notes") ?? "").trim(),
  };
  const snap = cartSnapshot();

  let result;
  if (snap.itemCount === 0) {
    result = fail("EMPTY_CART",
      "Cannot check out with an empty cart. Add items with add_to_order first.",
      { cart: snap });
  } else if (!input.customerName) {
    result = fail("INVALID_INPUT", "customerName is required for pickup.",
      { field: "customerName" });
  } else {
    placedOrder = {
      number: ++orderCounter,
      customerName: input.customerName,
      pickup: input.pickup,
      notes: input.notes || undefined,
      total: snap.total,
      lines: snap.lines,
    };
    orderStatus = "placed";
    renderCart(); // UI first, confirmation second — same rule as the tools.
    result = ok({
      order: placedOrder,
      message: `Order #${placedOrder.number} confirmed for ${input.customerName}, ` +
        `pickup ${pickupLabel(input.pickup)}. Total ${eur(snap.total)}.`,
    });
  }

  showCheckoutMessage(result.ok ? result.message : result.error.message, result.ok);
  logRoundTrip({ tool: "checkout", source: "declarative-form", input, result });
}

/* --------------------------------------------------------------------------
   Boot
   -------------------------------------------------------------------------- */

function init() {
  const badge = document.getElementById("modeBadge");
  if (MODE === "spec") {
    badge.textContent = "WebMCP: spec shape (window.toolManager)";
    badge.classList.add("mode-native");
  } else if (MODE === "chrome") {
    badge.textContent = "WebMCP: Chrome shape (document.modelContext)";
    badge.classList.add("mode-native");
  } else {
    badge.textContent = "WebMCP: not detected (mock registry)";
    badge.classList.add("mode-mock");
    document.getElementById("mockBanner").hidden = false;
  }

  renderMenu();
  renderCart();
  renderPrompts();

  document.getElementById("lifecycleToggle").addEventListener("click", () => {
    if (toolsRegistered) unregisterAllTools();
    else registerAllTools();
  });
  document.getElementById("refreshInspector")
    .addEventListener("click", refreshInspector);
  document.getElementById("clearLog").addEventListener("click", () => {
    document.getElementById("logList").replaceChildren();
    document.getElementById("logEmpty").hidden = false;
  });
  document.getElementById("confirmCancelBtn").addEventListener("click", async () => {
    hideConfirmBar();
    await callTool("cancel_order", { confirm: true });
  });
  document.getElementById("dismissConfirmBtn")
    .addEventListener("click", hideConfirmBar);
  document.getElementById("customRun").addEventListener("click", async () => {
    const errorEl = document.getElementById("customError");
    errorEl.textContent = "";
    let input;
    try {
      input = JSON.parse(document.getElementById("customInput").value || "{}");
    } catch (err) {
      errorEl.textContent = `JSON parse error: ${err.message}`;
      return;
    }
    await callTool(document.getElementById("customTool").value, input);
  });
  document.getElementById("checkoutForm")
    .addEventListener("submit", handleCheckout);

  registerAllTools(); // page load = mount; toggle = teardown/remount
}

document.addEventListener("DOMContentLoaded", init);
