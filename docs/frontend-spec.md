# Smart PC Builder — Frontend Technical Specification

| Metadata | Value |
|---|---|
| Project | Tugas Besar Kecerdasan Buatan IFB305, Informatika Itenas |
| Document version | 1.0 |
| Date | 1 Januari 2027 |
| References | PRD_Smart_PC_Builder_IFB305.docx v1.0; design.md v1.0 |
| Status | Proposed technical specification; frontend is not implemented or tested yet |
| Target | Responsive desktop and mobile web application |
| AI method | Constraint Posting (CP), including internal constraint propagation in the backend |

## 1. Purpose and scope

This specification guides the implementation of Smart PC Builder's frontend, including its architecture, routes, state, API adapter, interactions, actual CP trace visualization, error handling, and test criteria. It supplements the product and visual specifications; it does not replace them.

### 1.1 Document precedence

1. **PRD** defines product behavior, 8 component variables, C01–C13, planning/PAD, functional requirements, and limits.
2. **design.md** defines the approved visual direction for implementation: modern light mode, yellow primary CTA, blue links, neutral hardware product cards, and responsive layouts. This supersedes the *proposed* dark-mode palette in PRD §9.5 only.
3. **frontend-spec.md** (this file) defines frontend implementation details.
4. The future **api-contract.md** and actual backend schemas will define exact serialization, response fields, and error payloads. Proposed adapter fields in this document must be agreed with the backend developer before integration.
5. The future **mock-data.json** supplies explicitly labeled synthetic development fixtures. It does not define real hardware specifications or replace the CP Engine.

If requirements conflict, resolve the discrepancy with the team before coding; do not infer a new AI method or change a product constraint just to simplify the interface.

### 1.2 MVP

- Five routes: Home, Builder, CP Visualizer, Summary, Catalog.
- One SKU per each of 8 mandatory categories; user may select in any order.
- Budget input in integer Indonesian rupiah; no checkout functionality.
- Submit the current selections to the backend after every committed change.
- Render remaining candidate domains, elimination reasons, conflicts, and run metrics received from the backend.
- Visualize both constraint propagation and the partial-order planning graph (PAD, ordering constraints, causal links).
- Clearly distinguish a partial configuration from a fully validated configuration.
- Should-have features: draft/export/import (FR-08–10). Explicit reset, remove, and conflict recovery are part of the core workflow; persistent drafts and undo history can follow.
- Desktop 1280 px and mobile 390 px are acceptance baselines.

### 1.3 Explicit exclusions

No e-commerce checkout/cart, payment, fake product reviews, personalized ranking, benchmark prediction, auto-optimal build, generated CP decisions, GSP, graph search for solutions, backtracking, ML, or other AI algorithms. React Flow handles graph rendering only; the frontend does not implement a planner or propagation solver.

## 2. Technology stack

| Layer | Selected technology | Responsibility |
|---|---|---|
| UI framework | React + TypeScript | Component-based SPA with strict typing |
| Build tooling | Vite | Local development and production bundles |
| Styling | Tailwind CSS + CSS variables | Shared design tokens from design.md |
| UI primitives | shadcn/ui (recommended), native HTML | Accessible forms, buttons, dialog, tabs, drawer |
| Icons | Lucide React | Consistent outlined icons |
| Routing | React Router | URL navigation, nested layouts, route-level error boundary |
| Client state | Zustand | Builder inputs, revision/run identity, UI preferences |
| Server state | TanStack Query | Catalog/run data, caching, request lifecycle |
| Forms | React Hook Form + Zod | Budget, import forms, client/schema validation |
| Graph UI | React Flow | Domain and Plan nodes, edges, fit/pan/zoom |
| Charts | Recharts, optional | Historical metrics only if backed by actual measured data; not required for MVP |
| Testing | Vitest, React Testing Library, Playwright | Unit/component and end-to-end tests |
| Code quality | ESLint, Prettier, TypeScript strict mode | Linting, formatting, type safety |
| Package management | npm + package-lock.json | Reproducible install |
| Backend interface | Python FastAPI, /api/v1 | Server evaluates CP and is source of truth |

Use mutually compatible stable package versions and commit the lockfile. Pin the agreed Node runtime in the project (.nvmrc or equivalent) and document it in README. Do not mix multiple router/state libraries; exact package versions are intentionally not specified until the frontend is initialized.

Prefer browser-native fetch via a typed wrapper; no additional HTTP client is required. Do not load fonts or product images from unreliable external URLs during the offline demo. Use local approved assets.

## 3. Application architecture

### 3.1 Logical boundaries

```text
Routes / Pages
   │
   ├── shared UI (buttons, cards, tabs, accessible dialogs)
   ├── feature components (Builder, Catalog, Summary, Visualizer)
   │     ├── form / presentation state
   │     └── typed adapter hooks / derived display selectors
   │
   ├── client state (Zustand: inputs + identity + UI)
   ├── server state (TanStack Query: versioned API responses)
   │
   └── ApiPort
         ├── HttpApiAdapter → FastAPI /api/v1 → CP Engine / SQLite
         └── FixtureApiAdapter → recorded synthetic fixtures only
```

Dependency direction: pages → features → shared components/hooks/api/types. Shared UI must not import feature state or API. Only adapters serialize external data; only backend computes compatibility, budget feasibility, plan validity and trace. A frontend selector may format values or derive a visual count from server-provided data, but never add/remove candidates or make decisions about their validity.

### 3.2 Directory structure

Place the file under docs/ in the project; the following is the proposed source tree, not an existing repository.

```text
smart-pc-builder/
├── docs/
│   ├── prd/PRD_Smart_PC_Builder_IFB305.docx
│   ├── design.md
│   ├── frontend-spec.md
│   └── api-contract.md                   # to be created
├── data/
│   └── mock-data.json                    # to be created
├── frontend/
│   ├── public/
│   │   ├── images/{categories,products,hero}/
│   │   ├── fonts/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── app/
│   │   │   ├── App.tsx
│   │   │   ├── routes.tsx
│   │   │   └── providers.tsx
│   │   ├── pages/
│   │   │   ├── HomePage.tsx
│   │   │   ├── BuilderPage.tsx
│   │   │   ├── VisualizerPage.tsx
│   │   │   ├── SummaryPage.tsx
│   │   │   ├── CatalogPage.tsx
│   │   │   └── NotFoundPage.tsx
│   │   ├── components/
│   │   │   ├── layout/             # AppHeader, MainLayout, Footer
│   │   │   ├── ui/                 # Button, Badge, Dialog, Drawer, Skeleton
│   │   │   ├── builder/            # SlotList, CurrencyInput, CandidateList
│   │   │   ├── catalog/            # ProductCard, ProductDetails, FilterBar
│   │   │   ├── visualizer/         # DomainGraph, PlanGraph, Inspector, Replay
│   │   │   └── summary/            # BuildTable, ConstraintList, BudgetSummary
│   │   ├── api/
│   │   │   ├── client.ts
│   │   │   ├── port.ts
│   │   │   ├── httpAdapter.ts
│   │   │   ├── fixtureAdapter.ts
│   │   │   ├── schemas.ts
│   │   │   ├── mappers.ts
│   │   │   └── queryKeys.ts
│   │   ├── stores/
│   │   │   ├── buildStore.ts
│   │   │   └── uiStore.ts
│   │   ├── hooks/
│   │   │   ├── useCatalog.ts
│   │   │   ├── useCpRun.ts
│   │   │   ├── useRunEvents.ts
│   │   │   └── useTraceReplay.ts
│   │   ├── types/
│   │   │   ├── component.ts
│   │   │   ├── cp.ts
│   │   │   └── plan.ts
│   │   ├── lib/
│   │   │   ├── format.ts
│   │   │   ├── draftStorage.ts
│   │   │   ├── traceProjection.ts
│   │   │   └── export.ts
│   │   ├── styles/{tokens.css,globals.css}
│   │   ├── mocks/                   # recorded response payloads, dev only
│   │   └── main.tsx
│   ├── tests/{unit,components,e2e,fixtures}/
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
├── backend/
└── README.md
```

Do not create empty modules just to satisfy the tree. Add directories when the corresponding feature exists. Keep files cohesive; avoid one giant BuilderPage or VisualizerPage.

## 4. Routing and navigation

| Route | Page | Query / data | Empty/access behavior |
|---|---|---|---|
| / | HomePage | Draft availability (optional) | CTA to Builder; no run required |
| /builder | BuilderPage | category (optional), catalog version and active inputs | No run: choose budget; no catalog: error/empty with Catalog link |
| /visualizer | VisualizerPage | runId (optional), tab=domain/plan (optional) | Use current run if runId absent; otherwise fetch exact run; empty if none |
| /summary | SummaryPage | runId (optional) | Partial/conflict summaries allowed; final status only on COMPLETE |
| /catalog | CatalogPage | category, q, page, version (optional) | All public catalog rows, not restricted by build domain |
| * | NotFoundPage | none | Link to Home and Builder |

Query parameters are frontend navigation conventions; they do not add backend endpoints. Validate categories, tab and page numbers; redirect or default safely when invalid. Deep links to a run must fetch the exact run and its catalog version. If historical run is shown, label it “Run sebelumnya” with its runId and read-only context. Do not silently replace the user's active selection with a historical run. App shell stays consistent; mobile menu closes after navigation. Use page titles and focus main heading on route navigation.

Catalog detail may be an accessible drawer (no extra page required). Clicking "Pilih untuk build" opens Builder in that category; the user confirms a valid candidate after the engine's current domain is loaded. Catalog browsing is not a CP decision.

## 5. Data model and frontend typing

### 5.1 Category registry

| UI label | Canonical key | CSP symbol | At-a-glance specs |
|---|---|---|---|
| Processor | CPU | P | socket, power_w |
| Motherboard | MB | M | socket, chipset if available, RAM type, form factor |
| Memory / RAM | RAM | R | type, capacity_gb, module_count |
| Graphics Card | GPU | G | power_w, length_mm |
| Power Supply | PSU | U | rated_w, form factor, connectors |
| Storage | STORAGE | S | interface, form factor, capacity if available |
| Casing | CASE | K | compatible board/PSU forms, GPU/cooler clearance |
| CPU Cooler | COOLER | H | sockets, height_mm, cooling_capacity_w |

Use a single category registry for labels, icons, order in UI, and attribute rendering. Order is display only; users may select any category first. Do not convert category keys to human-readable labels in request payloads.

```ts
export const CATEGORIES = [
  "CPU", "MB", "RAM", "GPU", "PSU", "STORAGE", "CASE", "COOLER"
] as const;

export type Category = (typeof CATEGORIES)[number];
export type Selections = Partial<Record<Category, string>>; // SKU
export type Domains = Record<Category, string[]>; // backend candidate SKU IDs
export type RunStatus =
  | "PARTIAL" | "COMPLETE" | "CONFLICT" | "PLAN_CONFLICT"
  | "ERROR" | "DATA_INCOMPLETE";
export type RuleState = "PASS" | "FAIL" | "UNKNOWN";
export type RuleId = `C${string}`; // validate C01 through C13 at runtime

export interface ComponentRecord {
  sku: string;
  category: Category;
  name: string;
  brand?: string;
  price_idr: number;
  specs: Record<string, unknown>;
  source_url?: string | null;
  checked_at?: string | null;
  image_url?: string | null;
  synthetic?: boolean;
}

export interface RunRequest {
  version: string;
  budget_idr: number;
  selections: Selections;
  revision: number;
}

export interface RunMetrics {
  initial: number;       // prior to user bindings
  after_binding: number;
  remaining: number;
  propagation_reduction_pct: number | null;
  iterations?: number;
  duration_ms?: number;
}
```

These are proposed normalized UI types, not a complete wire schema. Validate actual payloads using Zod in the adapter, normalize aliases and record IDs consistently with the agreed backend contract. Reject malformed fields; do not quietly convert wrong types. Price/budget must be non-negative (budget strictly positive), safe integer IDR, and never use floats for monetary arithmetic. Unknown optional data displays N/A, not zero.

### 5.2 Normalized result and trace

```ts
interface ConstraintResult {
  ruleId: string;
  scope: Category[];
  state: RuleState;
  reason?: string;
}

interface ConflictDetails {
  message: string;
  ruleId?: string;
  categories?: Category[];
  conflictingSku?: string;
  // preserve additional structured reasons as supplied
}

interface TraceEvent {
  seq: number;
  eventType: string;
  passNo?: number;
  ruleId?: string;
  variable?: Category;
  valueSku?: string;
  beforeCount?: number;
  afterCount?: number;
  reason?: string;
  // Replay requires exact changes OR a complete snapshot, not counts alone.
  removedSkus?: string[];
  snapshot?: Partial<Domains>;
  planDelta?: unknown; // typed with backend agreement; never execute code
}

interface PlanNode {
  id: string;
  operator: string;
  preconditions: string[];
  add: string[];
  delete: string[];
  bindings?: Record<string, string>;
  openGoals?: string[];
  status?: string;
}

interface PlanEdge {
  id: string;
  source: string;
  target: string;
  kind: "ORDERING" | "CAUSAL";
  predicate?: string;
}

interface PlanView {
  complete: boolean;
  nodes: PlanNode[];
  edges: PlanEdge[];
  openGoals: string[];
  // include server-reported threats/repairs when available
}

interface RunView {
  runId: string;
  revision: number;
  catalogVersion: string;
  rulesVersion?: string;
  status: RunStatus;
  domains: Domains | null;
  metrics?: RunMetrics;
  constraints?: ConstraintResult[];
  conflict?: ConflictDetails | null;
  plan?: PlanView | null;
  lowerBoundIdr?: number | null;
  explicitSubtotalIdr?: number | null;
  finalTotalIdr?: number | null;
  estimatedRequiredPsuW?: number | null;
  eventsUrl?: string;
}
```

Backend response example in PRD §9.2 has snake_case fields (`run_id`, `metrics`, `plan`, `domains`, `events_url`), and abbreviated plan information. Adapter maps them to these UI models when fields are actually present. For historical runs, obtain the original request/catalog metadata together with run details, not from the current Builder choices. If version, graph data, constraints or initial event snapshot are absent, request backend alignment or present a clearly incomplete view. Never invent missing values or edges.

Complete result guard: only show "Konfigurasi tervalidasi" when server status COMPLETE and required result payload is structurally complete (8 singleton domains, plan.complete true, 13 PASS entries when these are supplied as required per final API contract). If a supposedly complete payload omits required evidence or contradicts status, render incomplete/error and report integration defect. This is consistency validation, NOT a second AI implementation.

## 6. State management

### 6.1 Ownership

| State | Owner | Persistence |
|---|---|---|
| Catalog versions and product details/list | TanStack Query | memory/cache keyed by version |
| Budget and explicit user choices | Zustand buildStore; RHF for input editing | draft local storage if enabled |
| Revision, request session, active run ID | Zustand buildStore | run identity session memory; revalidate on restore |
| Full run result and trace pages | TanStack Query | cache keyed by source mode and run ID |
| Candidate search, active category, filters | URL/local components/uiStore | URL or memory |
| Selected graph tab/item, replay cursor | route/local state | reset on runId change |
| Dialogs, toasts, animations | local UI state | none |
| Admin authenticated access | backend/session adapter | never persist credentials in frontend store |

Never duplicate a full RunView or events list in the global store and query cache simultaneously. Store only identity; derive visible snapshot via typed query selectors. Build validity is never a user-controlled toggle.

```ts
interface BuildInputState {
  catalogVersion: string | null;
  budgetIdr: number | null;        // committed, valid input
  selections: Selections;          // only choices by user, not auto-singletons
  revision: number;
  requestSession: string;         // new session on reset/restore
  activeRunId: string | null;
  activeRequestId: string | null; // client-only unique ID per request
  pending: boolean;
  dirty: boolean;                 // input differs from latest accepted result
}
```

A singleton from propagation can appear as "Satu kandidat tersisa" or "Ditentukan melalui CP"; do not silently add it to selections. The backend determines when all domains become singleton and the plan is valid, including without manually choosing every category.

### 6.2 Run lifecycle and concurrency

- A controlled budget form keeps uncommitted text locally. Commit on Apply or Enter after parsing and validation; formatting/keystrokes alone do not submit.
- For every valid commit, selection/remove, reset or version change: increment revision, capture immutable request snapshot, mark dirty/pending, clear activeRunId or mark previous result explicitly historical, and issue a new POST.
- Cancel obsolete requests when possible via AbortController. Abort does not guarantee the server stopped processing; always check request token and revision.
- While pending, disable selection based on old domains or show old view clearly marked stale/read-only. Allow revision of input budget/cancel as appropriate. Fresh candidate list alone should not imply fresh validation.
- Accept response as active only if requestSession, request ID, revision, catalog version and expected source mode match current state; response revision must match request. Ignore stale responses, stale errors and obsolete finally callbacks.
- Use response status for UI; conflicts are valid business results, not network errors.
- Recompute from base catalog through backend every time. Do not use filtered/previous domain as new base, mutate prior run, or automatically clear conflicting selections.
- On failure, preserve input, set pending false only for the current request, leave dirty true, mark current result unavailable, and allow Retry with the same current inputs/new request ID.
- For reset: clear selections, preserve valid budget/catalog by default (label this behavior), invalidate request session, then recompute; a distinct “Reset semua” may clear budget and catalog with confirmation. As clarified from PRD, reset restores access to the base domain then reapplies active constraints, not bypassing them.
- Replacing/removing an explicit SKU must be possible even if its own current domain is reduced to that binding. “Ubah” first removes that binding (explicit action + recompute) to expose alternatives; or implement an atomically committed replacement if backend permits it. Never force the user to stay trapped in a singleton.

```text
commitInput(nextInputs):
  validate nextInputs
  snapshot = freeze(version, budget_idr, selections, new revision)
  token = new session-aware unique request ID
  invalidate active presentation; mark pending / dirty
  send POST /cp/runs via adapter (abort older request if possible)

  onResponse(result):
    if token/session/revision/version/mode are stale: ignore
    validate and normalize response
    cache result by mode + runId
    set activeRunId = result.runId
    pending = false
    mark dirty = (result.status is ERROR or DATA_INCOMPLETE)
    show COMPLETE / PARTIAL / CONFLICT / PLAN_CONFLICT or ERROR

  onError(error):
    if token/session/revision are stale: ignore
    preserve input; dirty = true; pending = false
    expose retryable error / field error
```

If catalog lacks a valid version or budget is not committed, do not fire a run. Initial route load may fetch catalog versions, but budget remains undecided until user sets it or a valid draft is restored.

### 6.3 Draft storage (FR-08, Should)

Use a small versioned localStorage record (key `spcb:draft:v1`) containing schemaVersion, catalogVersion, budgetIdr, selections, savedAt. Do not store inferred valid domains, complete status, event cache or credentials. Validate JSON on read; corrupt/nonmatching schema → recover with explicit empty state and reset option. If catalog version exists, rerun for original inputs. If unavailable, ask before migration; show any missing SKU errors, don't silently substitute. Persist only explicit choices. localStorage failure is non-blocking; offer manual draft export only if feature is implemented.

## 7. API and transport layer

The eight endpoints below are taken from PRD §9.1. A separate api-contract.md must formalize field-by-field wire types, DTO schemas, HTTP errors and examples with the backend team. This section defines integration responsibilities, not extra routes.

| Endpoint (prefix /api/v1) | Hook / service | Behavior |
|---|---|---|
| GET /catalog/versions | useCatalogVersions | Available snapshot/version selection |
| GET /components | useCatalog / getComponents | version, category, q, page, limit |
| POST /cp/runs | useCpRun | Snapshot of user changes; never cache as generic GET |
| GET /cp/runs/{id} | useRun | Restore exact result by ID |
| GET /cp/runs/{id}/events | useRunEvents | offset/limit; all required events for deterministic replay |
| POST /builds | saveBuild | Persist draft/run ref; Should |
| GET /builds/{id} | getBuild | Restore/revalidate; Should |
| POST /admin/catalog/import | importCatalog | Protected catalog mutation; Should |

```ts
interface ApiPort {
  listVersions(signal?: AbortSignal): Promise<unknown>;
  listComponents(params: {
    version: string; category?: Category; q?: string;
    page: number; limit: number;
  }, signal?: AbortSignal): Promise<unknown>;
  runCp(input: RunRequest, signal?: AbortSignal): Promise<RunView>;
  getRun(runId: string, signal?: AbortSignal): Promise<RunView>;
  getEvents(runId: string, offset: number, limit: number,
    signal?: AbortSignal): Promise<unknown>;
}
```

Use concrete validated return types for the three provisional unknown fields after contract agreement; do not cast unknown to a DTO without checks. Implement Should endpoints in separate optional ports after MVP. The UI invokes the same port in mock and live mode.

### 7.1 Cache keys and policy

- `["catalogVersions", mode]`
- `["components", mode, version, category, q, page, limit]`
- `["run", mode, runId]`
- `["events", mode, runId, offset, limit]`

Immutable catalog snapshots can be cached by version. After successful import, invalidate versions list; new version is separate, never overwrite old snapshot cache. Exact run results should remain immutable. Do not treat cache staleness as permission to recompute CP locally. For large catalogs, use server pagination and client search debounce around 250–300 ms; refine filter within known domain only where full data is loaded. Display absolute remaining-domain count from backend, and separate filtered/paged visible count. Never derive elimination count from the number of displayed cards.

POST retry should be user-driven by default to avoid duplicate runs/traces. GET may retry transient errors with a bounded policy. Abort/fetch timeout is a UI safety mechanism; PRD target p95 ≤1 second is a measured backend benchmark, not a guarantee every network request resolves in 1 second. Use an agreed configurable client timeout (proposed 10 s) and clear error message; do not label timeout PARTIAL.

### 7.2 Environment config (illustrative, not credentials)

```dotenv
# .env.example
VITE_API_MODE=http
VITE_API_BASE_URL=/api/v1
VITE_API_TIMEOUT_MS=10000
```

Alternative for frontend-only demo: set `VITE_API_MODE=fixture` explicitly. Configure Vite dev proxy for /api/v1 to FastAPI local origin (agreed development port); production uses same-origin API reverse proxy or backend-configured CORS, not a hard-coded private host. VITE_* config is public to browser; never store secrets/tokens there. Keep mode conspicuous and disable fixture mode in a normal production build unless the team explicitly creates a labeled demo distribution.

### 7.3 Error mapping

| Condition | UI handling |
|---|---|
| HTTP 200 PARTIAL | Remaining domains and unresolved goals; not fully compatible |
| HTTP 200 COMPLETE | Validate payload structure; render final result |
| HTTP 200 CONFLICT | Rule/reason and paths to revise inputs; preserve user bindings |
| HTTP 200 PLAN_CONFLICT | Show plan threat/cycle reason; no automatically repaired or generated alternative |
| 422 | Inline field errors where mapped; otherwise error alert |
| 404 | Run/version unavailable; offer return to Builder and retain draft |
| 401/403 | Admin not authorized; no client-side bypass |
| 409 | Version/import conflict; review and reload, no silent migration |
| Timeout, 500/503, malformed response | Error state, actionable retry; no active success label |
| DATA_INCOMPLETE | Warn data is missing/unverified; cannot claim compatibility |

Parse JSON only after checking HTTP response; validate content type and schema. Translate user-facing errors into Indonesian. Do not render raw HTML returned from backend or expose a stack trace. Never fabricate an error rule ID if server did not supply it.

## 8. Feature implementation

### 8.1 HomePage

- Header, original Smart PC Builder identity, hero with real/approved hardware imagery, "Mulai merakit" links to /builder.
- Eight CategoryTile links route to catalog filter or Builder with category, matching action label.
- CP overview and simple three-step flow; no fake promotions.
- Do not auto-run engine until a valid budget and version exist. A draft CTA does not claim draft is still valid.

### 8.2 BuilderPage (core)

Compose: BudgetForm, RunStatusBanner, ComponentSlots, CandidatePanel, BudgetSummary, ConflictPanel, optional DraftControls.

Budget form:
- Currency display and raw integer state. Strip accepted grouping separators with strict validation; reject decimals, negative, ambiguous text, malformed characters and unsafe integers. Paste-friendly, inputMode numeric, accessible label and description.
- Budget displayed in IDR; no assumed default if user has not chosen one. Optional demo preset clearly marked.

Slot list:
- Explicit selected, singleton inferred, unbound/multiple, empty/conflict states.
- Counts reflect domain response, not product filter. Slots always display full 8 categories regardless of current focus.
- Selection may occur in any order. Change/remove flows update explicit selection and request fresh results.

Candidate list:
- Join catalog records to exact SKU/domain of the selected run and version. Catalog queries must be complete enough to render domain IDs; missing metadata is distinct from elimination.
- Apply search, sorting and attribute filters as presentation only. A valid candidate card is a SKU in latest domain, not a declaration of global solvability.
- Eliminated candidates can be inspected with reason(s) recorded in current trace; no enabled "Pilih" for eliminated values. User can deliberately revise existing binding/budget to trigger recompute.
- Candidate reason source: engine event(s), not hardcoded “incompatible” for every absent catalog row. Distinguish excluded by user binding, data unavailable, and eliminated by constraint. Handle missing or incomplete trace transparently.
- Price always records catalog snapshot. Display no real-time pricing or performance recommendation.

Summary:
- Budget, explicit subtotal if supplied or safely summed from the user's explicit SKU prices (label subtotal only), domain lower bound (backend), metrics and run state.
- COMPLETE only: server final total, budget remaining, 8 final per-category components, validation status, go to Summary.
- PARTIAL: show incomplete banner and link to Visualizer. Summary may be accessed in partial mode, but CTA is “Lihat ringkasan sementara” or equivalent.
- CONFLICT: focus conflict message, direct to implicated category/budget when explicitly provided.
- Mobile: bottom summary action bar and full summary drawer; use safe area and padding to avoid hiding content.

### 8.3 CatalogPage

- Version, search, category, pagination, cards/table, ProductDetails drawer.
- Do not imply a catalog item is compatible without a current run and matching version.
- Details list official-source URL/checked_at, data source/fixture badge, category-specific specs. Missing data is labeled explicitly.
- For optional brand/filter/sort not supported by PRD API, coordinate endpoint support or apply only to fully loaded scope, label local filter. Never present a single page's filter as entire catalog.
- Import admin as Should feature on the same route/protected panel. Validate file size/type client-side, backend validates actual content. Preview rows and errors from backend before commit if API supports it; otherwise show clear validation result and new-version confirmation according to agreed contract. No new unauthorized endpoint or client validation replacing server validation.

### 8.4 VisualizerPage (academic core)

Two tabs render different concepts, not interchangeable diagrams.

**Domain graph:**
- Nodes: CPU, MB, RAM, GPU, PSU, STORAGE, CASE, COOLER. Display name/icon, initial/current domain size and explicit vs inferred singleton.
- C01–C10 binary links with rule IDs; group parallel rules for same pair visually (e.g., C01/C02 and C03/C04), preserving individual rule inspector and filter.
- C11 ternary hub = CPU/GPU/PSU; C12 ternary hub = PSU/GPU/MB; C13 global budget hub = all 8 categories + budget. Scope comes from agreed constraint registry/backend, not ad hoc pairwise inference.
- Active rule/event highlight; candidate removal and empty domain indicators; legend.
- Graph layout fixed/deterministic based on category registry, not a search for a solution. Map nodes to React Flow node IDs; graph interaction must never change the build by moving a node or adding an edge.
- Inspector shows rule condition, scope, before/after, actual reason and available candidate IDs.

**Plan graph:**
- Render backend operator nodes (START/FINISH, Select, ValidateBuild, PrepareBoard, PrepareCase, Integrate, VerifyPlan as applicable), ordering edges and causal links.
- Node PAD display: P = precondition, A = add, D = delete; bindings, open goals, status and threats/repair only when supplied.
- Ordering edge solid directed, causal link edge dashed directed and predicate label. Use an accessible text legend and table alternative.
- Keep PrepareBoard and PrepareCase at parallel level; **do not fabricate ordering between independent operators**. Use stable operator position hints/layers; if placement data absent, arrange nodes visually without adding edges. React Flow is renderer, not CP algorithm. If expected edge references are invalid, show graph data error instead of hiding.
- For PARTIAL plan, show only actual templates/open goals from backend; if the API supplies only UNBOUND, show “Rencana belum lengkap” with remaining variables. Do not use a static completed DAG as live data.
- For PLAN_CONFLICT, show reported threat/cycle/error; no reordering to “fix” validity in frontend.
- No claim of physical assembly execution; a valid graph represents conceptual dependencies.

### 8.5 Trace replay design

Trace is an immutable log of current run events, not a simulator. Use exact events and explicit initial snapshot supplied by backend or recorded fixture.

1. Load runId and paginate events; deduplicate by (runId, seq), sort by seq and ensure no unexplained gap. On event mismatch or missing initial state, disable replay and show available event table with a data-incomplete message.
2. Establish baseline initial domain (pre-user-binding), bindings and plan if provided. INIT/USER_BINDING must contain enough information to project their changes, including candidate removals (snapshot or exact SKU delta).
3. Apply event delta/snapshot in sequence as **display projection**, never evaluate rules. Before/after counts alone cannot reconstruct identities: show counts or detailed event table, not invented candidates.
4. Replay cursor can be initial (0) or event position. Next/prev/play/pause/first/last controls. Step backward by replaying prefix from baseline/checkpoint, not by restoring from an incompatible current draft. Pause on tab/route/run changes, reduced motion, or unmount. Clean up timer.
5. Global timeline order is canonical. Rule/event filters change only displayed rows; clicking a filtered row moves cursor to that seq and includes preceding hidden events in projection. Never skip hidden changes in state.
6. Plan mutations, causal-link additions, threats/repair require corresponding authoritative plan delta/snapshot; otherwise show final server plan separately and do not animate missing transitions.
7. At end, compare replayed snapshot to backend final snapshot (when full data available); discrepancies show integration defect and do not silently alter result. Metric card labels must distinguish final-run values vs replay cursor counts.

Recommended event vocabulary from PRD/design: INIT, POST_CONSTRAINT, USER_BINDING, SEPARATION, PASS_END, STEP_ADDITION, ESTABLISHMENT, PROMOTION, THREAT/REPAIR, RESULT. Interpret exact enum names agreed with API; unknown events retain raw type/message in a safe table and must be identified if projection is incomplete. A trace explaining a rule alone does not prove a plan is valid.

### 8.6 SummaryPage

- Accept exact runId or current active run. For historical run use that run's budget/choices/catalog metadata.
- COMPLETE: show final component table, 13 constraint results, price and budget compliance, PSU estimate vs rating, plan preview, link to Visualizer Plan tab. Show caveat of modeled rules/estimate and verification with official specs.
- PARTIAL: show known selections, candidate counts/domain lower bound, unresolved categories; no final price or all-pass claim.
- CONFLICT/PLAN_CONFLICT: show reason and revise CTA; no “Build completed.”
- ERROR/no run: preserve inputs and guide to Builder; not a successful summary.
- JSON/CSV export (Should): exact selected run data, status, version/rules, input, metrics, trace; quote CSV safely and avoid spreadsheet formula injection (sanitize untrusted string cells beginning with formula characters). File naming includes runId and timestamp if available; no secrets. Fixture exports clearly identify synthetic source.

## 9. UI system implementation

Reference design.md for exact colors, typography, breakpoints, card anatomy and wireframes. Centralize theme in styles/tokens.css and Tailwind mappings. Core tokens: background #F7F8FA, surface #FFFFFF, primary #F7CD19, on-primary #17212C, link #1D4ED8, text #18212B. Use semantic status tokens; don't hardcode status colors in every component. Use Inter or local system fallback. No retailer's visual identity copied.

| Reusable component | Contract and behavior |
|---|---|
| AppShell / AppHeader | Nav items, active route, responsive mobile drawer, skip link |
| Button | variant, size, disabled, loading, label, onClick; real button semantics |
| CurrencyInput | localized text, committed integer, field error, accessible descriptor |
| ProductCard | SKU + attrs + price + source + status + candidate action |
| ComponentSlot | category, explicit selection, domain count, inferred singleton, conflict, actions |
| StatusBadge / Banner | status enum, readable label/icon, reason, action |
| BudgetSummary | server totals/bounds + current budget, dirty/pending state |
| MetricCard | actual metric, unit, view mode, optional N/A and hint |
| ConstraintRow | ID, scope, PASS/FAIL/UNKNOWN, reason |
| DomainNode / ConstraintHub | backend-driven domain count / scope and active event |
| OperatorNode / PlanEdge | PAD and real order/causal links |
| Timeline / ReplayControls | canonical event sequence, selected cursor, actions, disabled conditions |
| InspectorPanel | selected node/edge/event context; fallback reason unavailable |
| EmptyState / ErrorState / Skeleton | actionable feedback, retry or navigate |
| AccessibleDialog / Drawer | focus handling, confirmation and keyboard closure |
| DataTable / Pagination | stable row keys, heading/labels, page bounds |

Components receive typed props for display; feature containers call hooks. No direct fetch in ProductCard, Button or graph node component. Keep React keys stable by SKU, nodeId, seq. Avoid decorative metadata, badges or redundant text; every element helps user understand or act.

### 9.1 Responsive rules

- ≥1280: 3-panel Builder, desktop nav and side inspector for graphs; 12-column max-width 1440.
- 1024–1279: compact 2–3 panel based on available width; collapse summary intentionally.
- 640–1023: 2-column grids; collapsible summary.
- <640: single-column flow, compact 2-column category grid, mobile menu/drawer, sticky summary bar; graph scroll/pan/zoom and table fallback.
- Verify 390 px and 1280 px; no horizontal body overflow. Graph/table overflow may be local and intentional. Control target minimum 44×44 px. Card images contain, preserve proportions; local image fallback labeled.

### 9.2 Accessibility

- Semantic landmarks, heading hierarchy, proper button vs link, explicit label + hint + error associations.
- Focus ring with adequate contrast, keyboard-visible navigation, focus return after dialogs, Escape closes modal when safe.
- Status always text + icon + color. Announce pending/updated run and conflicts with appropriate polite/urgent live regions, but do not announce every animation frame.
- Graph canvas accessible through alternative list/tabular representation of nodes, edges and events; no dependency on color or dragging.
- Ensure text contrast WCAG AA goal; use dark text on yellow CTA. Respect prefers-reduced-motion. Screen reader alt text for actual product visuals; decorative graphics empty alt.

## 10. Fixture mode and development workflow

Create mock-data.json and recorded run/event responses as a **separate next deliverable**. Fixture adapter must share schemas and port with HTTP adapter. It maps explicit input combinations to recorded responses by normalized version, budget and selections (sort keys for deterministic match). It does not calculate CP, invent a matching candidate, or pretend that arbitrary requests are solved. Unsupported request: labeled “Skenario demo belum tersedia”; allow retry with supported inputs or switch to live mode.

Fixture request token/revision should echo the submitted revision in mock response (transport metadata), while stored domain result, plan, trace and metrics must remain the recorded values. Mock timing, if introduced for loading/error testing, is synthetic and never used as CP benchmark.

PRD §6.8 synthetic fixture:
- 13 initial domain values across 8 categories. Budget Rp10.000.000; select P2 (AM5). Record after binding = 12, after CP = 9, DRR = 25%, status PARTIAL. M1, R1, G2 eliminated by actual recorded C01/C03/C13 reasons respectively.
- Select U1 with P2: all 8 singleton, total Rp9.600.000, remaining budget Rp400.000, required PSU estimate 294 W (rating 450 W), expected COMPLETE only after constraints and plan are valid.
- Reduce budget to Rp9.000.000 with P2/U1 still selected: expected conflict under C13. Preserve explicit selections.
- Restore budget, test reverse order and change/remove/reset through additional recorded scenarios; uncovered scenarios explicitly unsupported in fixture mode.

All mock examples carry “DATA SINTETIS / MODE DEMO” label in UI and export. Live engine remains only source of actual CP outcomes. Frontend-only prototype is not proof CP is implemented.

## 11. Testing strategy and acceptance criteria

### 11.1 Test layers

| Layer | Target |
|---|---|
| Unit (Vitest) | IDR parser/formatter, Zod-adapter mapper, status mapping, query key generation, request race guard, storage parser, immutable trace projection |
| Component (Testing Library) | Budget validation, buttons, slots, cards/states, conflict panel, summary gating, replay controls, accessible dialogs |
| Integration (fixture adapter) | All routes, exact recorded API payload mapping, loading/error, pagination and out-of-order responses |
| E2E (Playwright) | Desktop 1280 and mobile 390; full demo journey, keyboard use, reload/deep link, conflict recovery, optional import/draft/export |
| Integration (live mode) | Cross-check displayed result, status, domains, trace, plan and metrics against real backend response/runId |

Fixtures are for frontend QA; backend test suite in PRD remains responsible for correctness of actual CP. Never report expected outcomes as results of executed tests.

### 11.2 High-priority cases

| ID | Test | Expected |
|---|---|---|
| FE-01 | Load Home/Builder with no run | No fake stats, budget prompt and valid catalog state |
| FE-02 | Budget blank, 0, negative, decimal, invalid large integer | Field error; no POST |
| FE-03 | Valid budget and user selection | POST full snapshot with version, budget, selections, revision |
| FE-04 | Select motherboard before CPU, recorded fixture | Free order; exact response visualized, no UI rule assumptions |
| FE-05 | P2 at Rp10m fixture | 13 → 12 → 9, DRR 25%, PARTIAL; no false COMPLETE |
| FE-06 | Rapid A then B, response A last | A ignored; B result stays active, including loading/error state |
| FE-07 | Choose U1 after P2 fixture | COMPLETE only for structurally valid response; totals and graph match |
| FE-08 | Budget lowered to Rp9m after P2/U1 | C13 conflict; keep choices; explicit edit to recover |
| FE-09 | Remove/replace binding | Recompute from original catalog; no trapped singleton |
| FE-10 | Domain empty vs search no result | Distinct labels; no compatibility claim from filtering |
| FE-11 | Replay begin/end/prev/next and filtered event | Same event sequence, exact counts and candidate data; filter not affecting projection |
| FE-12 | Incomplete trace/malformed event IDs/plan edges | Error or limited table; no fabricated replay/graph |
| FE-13 | Plan visualization | Actual ordering/causal edges, PAD, independent nodes, unresolved goals as supplied |
| FE-14 | ERROR/503/timeout/422/404 | Retain draft; retry / field error / return link |
| FE-15 | Historical run deep link and active builder | Exact immutable run displayed; no mutation of current selections |
| FE-16 | COMPLETE response missing required proof | Integration error / unavailable final, no success claim |
| FE-17 | Mobile 390 / desktop 1280, keyboard | No page overflow; controls and graph alternative accessible |
| FE-18 | Fixture unsupported request | Clearly unsupported mock scenario; no fake fallback |
| FE-19 | Draft corrupt/stale version (Should) | Explicit migration/reset/revalidate; no silent acceptance |
| FE-20 | Import/export (Should) | Protected admin, valid catalog changes; exact data/export with synthetic label if needed |

### 11.3 Requirements traceability

| PRD requirement | Frontend owner | Verification |
|---|---|---|
| FR-01 | Builder budget, catalog version | FE-01–03 |
| FR-02 | SlotList, useCpRun | FE-03,04,06,09 |
| FR-03 | CandidatePanel, Metrics | FE-05–07,10 |
| FR-04 | ConflictPanel, ErrorState | FE-08,09,14 |
| FR-05 | DomainGraph, TraceReplay, Inspector | FE-11,12,15 |
| FR-06 | PlanGraph, PAD inspector | FE-12,13,16 |
| FR-07 | SummaryPage, ConstraintList | FE-07,15,16 |
| FR-08 | Explicit reset + optional draftStorage | FE-09,19 |
| FR-09 | Catalog admin (Should) | FE-20 |
| FR-10 | Export adapter (Should) | FE-20 |
| NFR-01/02 | Request lifecycle, backend metrics | Live response & actual timing; FE-06,14 |
| NFR-03 | Responsive/a11y across routes | FE-17 |
| NFR-04/05 | Validation, server auth, module boundaries | Code review, FE-02,12,14,20 |
| NFR-06 | ErrorState/store | FE-06,14,19 |

## 12. Performance, security, maintainability

- Use route-level splitting for Visualizer/React Flow and heavy optional Charts; avoid loading graph bundle on Home. Lazy-load below-fold imagery, serve image sizes correctly; avoid layout shift with aspect ratios.
- Catalog interpreted as 80 SKU initial target and 230 expanded target from PRD; use pagination and memoized selectors only where beneficial. Reuse data keyed by catalog version, not repeated full downloads after every click.
- Trace pagination, stable React keys, deterministic layout, project snapshots incrementally; for long logs use virtualized list or checkpoints if measured necessary. Limit event content rendering to safe plain text.
- UI response metrics must distinguish backend `duration_ms`, round-trip duration, and replay time. Do not add fake benchmarks. Target PRD's CP p95 is measured on real backend, not frontend mock delay.
- Treat all API data, product names, source links and imported content as untrusted strings. Escape display text by normal React rendering; no dangerouslySetInnerHTML. Allow only safe HTTP(S) links/local approved assets; external link with proper rel; never evaluate rule expressions from API.
- Backend is authority for auth, actual catalog import validation, compatibility and all CP data. Client role visibility is convenience only; protect endpoint server side.
- No secrets in VITE_* or localStorage; do not log sensitive session data. Prevent accidental cross-mode use; admin access method is agreed with backend, not hardcoded.
- All exported data is versioned. Keep TypeScript strict; avoid any and unvalidated assertions; meaningful component IDs, roles, and error logging.

## 13. Build, commands, and handoff

Proposed frontend package scripts (configure after scaffolding; these commands are not yet executed in the project):

```text
npm ci               # install from committed package-lock.json
npm run dev          # Vite development
npm run typecheck    # TypeScript noEmit
npm run lint         # ESLint
npm run test         # Vitest
npm run test:e2e     # Playwright
npm run build        # type check + production build
npm run preview      # preview built bundle
```

Readme must document Node version, install/start, live API and demo modes, backend startup URL, fixture source, route behavior, test commands and known limitations. Configure test mode explicitly. Do not commit generated dependencies, dist output unless deliberate deployment artifact, .env local values, tokens or secrets. CI should run lint, typecheck, unit/component tests, build; add E2E when test server and fixtures ready.

### 13.1 Implementation phases

| Phase | Task | Exit gate |
|---|---|---|
| F1 | Scaffold Vite/React/TS; design tokens; shell and routes | Typecheck/build; route and responsive nav |
| F2 | Data types, API port, fixture adapter, query caching | Payload validation + explicit fixture mode |
| F3 | Home, Catalog read path, Builder budget and slots | Category selection and budget validation |
| F4 | Candidate/status panels, run orchestration and conflict recovery | Recorded PARTIAL/CONFLICT, stale request tests |
| F5 | Domain + Plan graph and trace replay/inspector | Actual fixture events and exact plan links |
| F6 | Summary, complete gate, actual totals/constraint list | Successful + partial/conflict views |
| F7 | Live API integration and error handling | Cross-check all Must requirements with real CP Engine |
| F8 | Should features: drafts/admin/export; responsive & accessibility QA | Optional features gated separately; evidence and README |

No need to wait for backend to begin F1–F6, but integration requires the agreed API schemas. Build frontend and CP Engine in separate modules; do not copy solver code into TypeScript.

### 13.2 Definition of Done

- [ ] All five planned routes and unknown route behave correctly.
- [ ] Design matches design.md light theme, responsive layout and original branding.
- [ ] Explicit selections and budget update backend via typed request, revision and session guard.
- [ ] All FR-01–07 covered by tests, with actual evidence recorded.
- [ ] Domain candidates and reasons match CP response; no extra AI methods and no fake success.
- [ ] Visualizer displays two distinct graphs, PAD and causal/ordering data, trace based on actual engine (fixture mode clearly marked).
- [ ] COMPLETE/PARTIAL/CONFLICT/PLAN_CONFLICT/ERROR are handled with honest, actionable feedback.
- [ ] Complete output requires verified server plan, 8 components and constraints; historical runs remain read-only.
- [ ] Desktop and mobile, keyboard, graph alternative, focus/contrast and error recovery checked.
- [ ] Fixture mode is unmistakable and not used as proof of actual CP implementation.
- [ ] Package-lock, README, environment example and build/test scripts available; lint/typecheck/build/tests run and results documented.
- [ ] Remaining Should features are explicitly marked implemented or deferred.

## 14. Decisions still open with backend/team

- Final wire schemas (IDs SKU vs internal DB ID, category keys, version metadata, errors, metric lower-bound/final totals, initial trace snapshot, exact event deltas, plan node/edge and PAD schema).
- Whether server provides per-rule statuses for PARTIAL, composite event support, original input for historical runs, and graph templates when PARTIAL.
- Catalog query/filter capabilities beyond PRD, pagination metadata, whether full domain records are included with result or require lookup.
- Draft synchronization strategy (local-only versus server builds endpoints), admin authorization and import workflow, asset licensing/paths.
- Node/package versions and deployment proxy details when repository is initialized.
- Confirmation with dosen regarding Constraint Posting as planning and internal constraint propagation, as noted in PRD; no change to AI method without team agreement.

The selections in this document (stack, architecture, normalized types, routes' query conventions, timeouts, and file structure) are proposed engineering decisions. No files other than the specification are created by this deliverable. Actual backend contract and fixture data are next artifacts; implementation and testing remain to be done.
