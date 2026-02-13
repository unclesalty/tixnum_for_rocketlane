# TICKETS.md — TixNum for RocketLane Build Tickets

> **Version:** 1.0.0-build
> **Created:** 2026-02-13
> **Design Docs:** `docs/build/`
> **Archive:** Completed tickets move to `/archive/`

---

## Ticket Status Legend

- `[ ]` — Not started
- `[~]` — In progress
- `[x]` — Complete
- `[!]` — Blocked

---

## Phase 0: Design Cleanup

### TIX-001: Clean stale API references from design docs
- **Priority:** P0
- **Description:** Remove all contradictory API references that conflict with the zero-config, zero-API architecture. Fix the following:
  - `01-solution-overview.md` line 188: Change service worker description from "Background processing, API proxy" to "Not used (zero-API architecture)"
  - `01-solution-overview.md` risk table: Remove "API rate limiting" and "User API key exposure" rows
  - `04-change-log.md` DCL-007: Rewrite to reflect that the service worker is eliminated
  - `05-usage-guide.md` privacy policy: Remove API key mention, remove `api.rocketlane.com` host permission, remove `tabs` and `activeTab` permissions
  - `05-usage-guide.md` troubleshooting: Remove "API Error" row
  - `03-rocketlane-analysis.md` §6.3 table: Remove "Optional API enrichment" from the adaptation strategy
- **Acceptance:** `grep -ri "api.key\|api-key\|api_key\|apikey\|api.rocketlane\|API proxy\|api rate" docs/build/` returns zero results
- **Status:** `[ ]`

### TIX-002: Simplify architecture — remove service worker
- **Priority:** P0
- **Description:** Update design docs to reflect a 2-context architecture (content script + popup). The service worker is unnecessary because:
  - Config is read/written via `chrome.storage.sync` directly
  - Content script listens to `chrome.storage.onChanged` for live updates
  - No API calls, no background processing, no cross-tab coordination needed
  - Update `02-technical-design.md` to remove service worker references and messaging protocol
  - Update component map to remove `src/background/` and `src/shared/messaging.ts`
  - Update manifest.json example to remove `background` key
  - Update communication flow to: Popup writes to storage -> Content script reads via onChanged
- **Acceptance:** No `service-worker` or `messaging.ts` references remain in design docs. Manifest has no `background` key.
- **Status:** `[ ]`

---

## Phase 1: Project Scaffolding

### TIX-010: Initialize project with package.json and TypeScript config
- **Priority:** P0
- **Description:** Create the project foundation:
  - `package.json` with name `tixnum-rocketlane`, version `1.0.0`, scripts for build/dev/watch/test/lint
  - `tsconfig.json` targeting ES2022, strict mode, Chrome extension DOM types
  - `.gitignore` for node_modules, dist, .env
  - Dev dependencies: `typescript`, `esbuild`, `@types/chrome`
  - Zero runtime dependencies
- **Acceptance:** `npm install` succeeds. `npx tsc --noEmit` succeeds on an empty src dir. `dist/` is in `.gitignore`.
- **Status:** `[ ]`

### TIX-011: Create build script with esbuild
- **Priority:** P0
- **Description:** Create `scripts/build.js` using esbuild and Node built-in `fs` (no `fs-extra`):
  - Entry points: `src/content/index.ts`, `src/popup/popup.ts`
  - Bundle to `dist/` with ESM format targeting chrome120
  - Dev mode: source maps enabled, no minification
  - Prod mode: minified, no source maps
  - Copy static files: `public/manifest.json`, `public/icons/`, `src/content/styles.css`, `src/popup/popup.html`, `src/popup/popup.css`
  - npm scripts: `build` (prod), `build:dev` (dev), `watch` (dev + watch)
- **Acceptance:** `npm run build` produces a valid `dist/` folder. `npm run build:dev` produces source maps. No `fs-extra` dependency.
- **Status:** `[ ]`

### TIX-012: Create manifest.json
- **Priority:** P0
- **Description:** Create `public/manifest.json` with Manifest V3:
  - `manifest_version: 3`
  - `permissions: ["storage"]`
  - `host_permissions: ["https://app.rocketlane.com/*"]`
  - Content script: `content/index.js` + `content/styles.css` at `document_idle`
  - Popup: `popup/popup.html`
  - No `background` key (no service worker)
  - Icons: 16, 32, 48, 128
- **Acceptance:** Chrome loads the extension from `dist/` without manifest errors.
- **Status:** `[ ]`

### TIX-013: Create placeholder icons
- **Priority:** P1
- **Description:** Create simple placeholder PNG icons at `public/icons/`:
  - `icon_16.png`, `icon_32.png`, `icon_48.png`, `icon_128.png`
  - Simple "T#" text on a colored background
- **Acceptance:** Icons render in Chrome toolbar and extensions page.
- **Status:** `[ ]`

---

## Phase 2: Shared Types & Config

### TIX-020: Create shared types module
- **Priority:** P0
- **Description:** Create `src/shared/types.ts` with:
  - `TixNumConfig` interface (isActive, numberFormat, badgeColor, isBold, showOnListView, showOnKanbanView, showOnTaskDetail, excludedProjects, debugMode)
  - `ExtractionResult` interface (taskId, source, confidence)
  - `ViewType` enum (list, kanban, detail)
  - Default config values as a const export
- **Acceptance:** Types compile with no errors. Default config matches requirements doc (format: `#%id`, color: `#5e6c84`, all views on, debug off).
- **Status:** `[ ]`

### TIX-021: Create config storage module
- **Priority:** P0
- **Description:** Create `src/shared/config.ts`:
  - `loadConfig()` — reads from `chrome.storage.sync`, merges with defaults
  - `saveConfig(partial)` — merges partial config and writes to `chrome.storage.sync`
  - `onConfigChanged(callback)` — wraps `chrome.storage.onChanged` listener
  - All functions handle missing/malformed storage gracefully
- **Acceptance:** Config loads with defaults on first install. Partial updates merge correctly. `onChanged` fires callback on storage write.
- **Status:** `[ ]`

### TIX-022: Create constants module
- **Priority:** P1
- **Description:** Create `src/shared/constants.ts`:
  - `TIXNUM_BADGE_CLASS = 'tixnum-badge'`
  - `TIXNUM_HIDDEN_CLASS = 'tixnum-hidden'`
  - `TIXNUM_DEBUG_OVERLAY_CLASS = 'tixnum-debug'`
  - `LOG_PREFIX = '[TixNum]'`
  - Observer tuning: `SCAN_INTERVAL_MS = 150`, `SETTLE_TIMEOUT_MS = 2500`, `DEBOUNCE_MS = 50`
  - URL polling: `URL_POLL_INTERVAL_MS = 500`
- **Acceptance:** Constants are importable from both content and popup entry points.
- **Status:** `[ ]`

---

## Phase 3: Content Script — Core

### TIX-030: Create selectors module (placeholder)
- **Priority:** P0
- **Description:** Create `src/content/selectors.ts`:
  - Define `SelectorConfig` with tier1/tier2/tier3 selector strings for: taskRow, taskName, taskCard, taskDetailTitle
  - Populate with best-guess selectors based on design doc hypotheses (will be updated during Discovery)
  - Export a `findElement(container, tiers[])` utility that tries selectors in order
  - All selectors centralized here — no hardcoded selectors elsewhere
- **Acceptance:** Module exports tiered selectors. `findElement` returns first match or null. No other module contains hardcoded CSS selectors.
- **Status:** `[ ]`

### TIX-031: Create DOM extractor (Strategy 1)
- **Priority:** P0
- **Description:** Create `src/content/extractors/dom-extractor.ts`:
  - Inspect task elements for `data-*` attributes containing numeric IDs
  - Parse `href` values on anchor tags within task elements
  - Return `ExtractionResult` with confidence level
  - High confidence: explicit `data-task-id` or `data-testid` with ID
  - Medium confidence: href with `/task/` pattern
  - Low confidence: React fiber props (optional, deferred to TIX-034)
- **Acceptance:** Given a mock DOM element with `data-task-id="201"`, returns `{ taskId: 201, source: 'data-attr', confidence: 'high' }`. Returns null for elements with no extractable ID.
- **Status:** `[ ]`

### TIX-032: Create URL extractor (Strategy 3)
- **Priority:** P0
- **Description:** Create `src/content/extractors/url-extractor.ts`:
  - Parse `window.location` for task and project identifiers
  - Handle patterns: `/projects/{id}/tasks/{id}`, `/tasks/{id}`, `/board/`, etc.
  - Return `ExtractionResult` with view type detection
  - Primarily useful for task detail views (single task in URL)
- **Acceptance:** Given URL `https://app.rocketlane.com/projects/45/tasks/201`, extracts taskId=201, projectId=45, viewType=detail.
- **Status:** `[ ]`

### TIX-033: Create network extractor (Strategy 2)
- **Priority:** P0
- **Description:** Create `src/content/extractors/network-extractor.ts` and `src/content/network-interceptor.ts`:
  - MAIN world script (`network-interceptor.ts`): patches `window.fetch` to intercept RocketLane API responses
  - Clones responses, parses JSON, extracts task data arrays
  - Posts task data to ISOLATED world via `window.postMessage` with `source: 'tixnum-network'`
  - Content script side (`network-extractor.ts`): listens for messages, maintains task name-to-ID map
  - Lookup function: given a task name string, returns taskId from cache
  - Update manifest to add MAIN world content script at `document_start` if CSP allows
- **Acceptance:** When RocketLane fetches task data, the interceptor captures it. Content script can look up taskId by task name. Falls back gracefully if CSP blocks MAIN world injection.
- **Status:** `[ ]`

### TIX-034: Create extraction pipeline orchestrator
- **Priority:** P0
- **Description:** Create `src/content/extractors/index.ts`:
  - `extractTaskId(element)` function that runs strategies in order: DOM -> Network -> URL
  - First successful result (non-null) wins
  - Higher-confidence results from earlier strategies are preferred
  - Log extraction attempts in debug mode
- **Acceptance:** Pipeline tries DOM first, falls through to network, then URL. Returns first hit. Returns null and logs in debug mode when all strategies fail.
- **Status:** `[ ]`

### TIX-035: Create in-memory cache
- **Priority:** P1
- **Description:** Create `src/content/cache.ts`:
  - `TaskCache` class with `Map<string, number>` (element identifier -> taskId)
  - `get(key)`, `set(key, taskId)`, `has(key)`, `clear()` methods
  - Cache prevents re-extraction for already-resolved elements
  - Clear on SPA navigation (URL change)
- **Acceptance:** Cache hit avoids re-extraction. Cache clears on navigation. No memory leaks (WeakRef or key-based eviction).
- **Status:** `[ ]`

---

## Phase 4: Content Script — Observer & Injector

### TIX-040: Create MutationObserver with settle-rescan
- **Priority:** P0
- **Description:** Create `src/content/observer.ts`:
  - `DOMObserver` class wrapping MutationObserver
  - Observe `document.body` with `childList: true, subtree: true`
  - Attribute filter: `['class', 'data-testid', 'aria-expanded', 'href']`
  - Settle-rescan pattern: 150ms scan interval, 2500ms settle timeout, 50ms debounce
  - Filter out own injected elements (`.tixnum-` prefix) to avoid loops
  - Self-terminating: stops scanning after DOM settles
  - `start()`, `stop()`, `destroy()` methods
- **Acceptance:** Observer fires scan callback when DOM changes. Settles after 2500ms of no mutations. Does not fire for its own badge injections.
- **Status:** `[ ]`

### TIX-041: Create badge injector
- **Priority:** P0
- **Description:** Create `src/content/injector.ts`:
  - `injectBadge(taskElement, taskId, config)` — idempotent badge creation
  - Check for existing `.tixnum-badge` child before creating
  - Update existing badge if config changed (color, format, bold)
  - Create `<span class="tixnum-badge">` with formatted text
  - Apply config: color, bold, hidden state
  - `removeBadges()` — remove all `.tixnum-badge` elements from DOM
  - `formatTicketNumber(id, format)` — replace `%id` in format string
- **Acceptance:** Calling `injectBadge` twice on same element produces exactly one badge. Badge text matches format. `removeBadges` cleans all badges.
- **Status:** `[ ]`

### TIX-042: Create badge CSS
- **Priority:** P0
- **Description:** Create `src/content/styles.css`:
  - `.tixnum-badge` — inline-flex, padding, margin-right, border-radius, font-size 11px, monospace font, subtle background, user-select: all
  - `.tixnum-badge:hover` — slightly darker background
  - `.tixnum-hidden` — `display: none !important` (only use of !important)
  - No dark mode CSS (deferred to post-Discovery)
  - All classes prefixed with `tixnum-`
- **Acceptance:** Badge is visually subtle, does not cause layout shift, text is selectable. No `!important` except on `.tixnum-hidden`.
- **Status:** `[ ]`

### TIX-043: Create SPA navigation detector
- **Priority:** P0
- **Description:** Create `src/content/navigation.ts`:
  - `NavigationDetector` class
  - Method 1: Patch `history.pushState` and `history.replaceState`
  - Method 2: URL polling at 500ms interval
  - Method 3: `popstate` event listener
  - On navigation: call callback with new URL, clear task cache, trigger rescan
  - `destroy()` method to clean up listeners and intervals
- **Acceptance:** Navigating between RocketLane views (without page reload) triggers the callback. Cache clears on navigation.
- **Status:** `[ ]`

---

## Phase 5: Content Script — Entry Point

### TIX-050: Create content script entry point
- **Priority:** P0
- **Description:** Create `src/content/index.ts` that wires everything together:
  - Load config from `chrome.storage.sync`
  - Listen for config changes via `chrome.storage.onChanged`
  - Initialize `NavigationDetector`
  - Initialize `DOMObserver` with scan callback
  - Scan callback: find task elements via selectors, extract IDs via pipeline, inject badges
  - Handle global toggle (isActive) — hide/show all badges
  - Handle per-view toggles based on detected view type
  - Handle project exclusions
  - Start observer
- **Acceptance:** Extension loads on `app.rocketlane.com`, observer starts, badges inject on task elements. Config changes apply live without page reload.
- **Status:** `[ ]`

---

## Phase 6: Popup UI

### TIX-060: Create popup HTML and CSS
- **Priority:** P0
- **Description:** Create `src/popup/popup.html` and `src/popup/popup.css`:
  - Clean, compact form layout (Chrome popup is 400x600 max)
  - Controls: master toggle, format input, color picker, bold toggle, per-view toggles (list/kanban/detail), excluded projects textarea, debug mode toggle
  - No API key input field
  - Extension name and version in header
  - Labels are self-explanatory (no docs needed)
- **Acceptance:** Popup opens from toolbar. All controls render. Layout is clean at 350px width.
- **Status:** `[ ]`

### TIX-061: Create popup logic
- **Priority:** P0
- **Description:** Create `src/popup/popup.ts`:
  - On load: read config from `chrome.storage.sync`, populate form
  - On change: write updated config to `chrome.storage.sync`
  - Each control wired to its config key
  - Debounce text inputs (format, excluded projects) by 300ms
  - Color picker triggers immediate save
  - Toggle switches trigger immediate save
- **Acceptance:** Changes in popup immediately reflect in badge display (via storage.onChanged in content script). Config persists across popup close/reopen.
- **Status:** `[ ]`

---

## Phase 7: Testing

### TIX-070: Set up test framework
- **Priority:** P0
- **Description:** Configure Vitest for unit testing:
  - Add `vitest` as dev dependency
  - Create `vitest.config.ts` with TypeScript support
  - Mock `chrome.*` APIs (chrome.storage.sync.get/set, chrome.storage.onChanged)
  - Add `npm run test` script
- **Acceptance:** `npm run test` runs and reports results.
- **Status:** `[ ]`

### TIX-071: Unit tests for extractors
- **Priority:** P0
- **Description:** Create tests in `tests/`:
  - `dom-extractor.test.ts` — test with mock DOM elements containing various data attributes, hrefs
  - `url-extractor.test.ts` — test with various RocketLane URL patterns
  - `network-extractor.test.ts` — test cache lookup by task name
  - `extractors/index.test.ts` — test pipeline ordering and fallthrough
- **Acceptance:** All extraction strategies tested for success and failure cases. Pipeline fallthrough verified.
- **Status:** `[ ]`

### TIX-072: Unit tests for injector and config
- **Priority:** P0
- **Description:** Create tests:
  - `injector.test.ts` — test idempotency, format rendering, hide/show, removeBadges
  - `config.test.ts` — test loadConfig defaults, saveConfig merge, onConfigChanged callback
  - `cache.test.ts` — test get/set/has/clear, navigation-triggered clear
- **Acceptance:** Idempotency proven (double inject = one badge). Config merge works with partial updates.
- **Status:** `[ ]`

### TIX-073: Lint configuration
- **Priority:** P1
- **Description:** Add ESLint with TypeScript support:
  - Dev dependencies: `eslint`, `@typescript-eslint/parser`, `@typescript-eslint/eslint-plugin`
  - Strict config: no-unused-vars, no-explicit-any as warning
  - `npm run lint` script
- **Acceptance:** `npm run lint` passes with zero errors on all source files.
- **Status:** `[ ]`

---

## Phase 8: Integration & Polish

### TIX-080: End-to-end manual test on RocketLane
- **Priority:** P0
- **Description:** Load extension in Chrome and test against live RocketLane:
  - Badges appear on task list
  - Badges appear on kanban cards
  - Badge appears on task detail
  - SPA navigation works (no reload needed)
  - Config changes apply live
  - Toggle on/off works
  - No console errors from extension
  - No layout shift
  - No interference with RocketLane functionality
- **Acceptance:** All manual test checklist items pass (see `05-usage-guide.md` §4.3).
- **Status:** `[ ]`

### TIX-081: Debug mode overlay
- **Priority:** P2
- **Description:** When `debugMode` is enabled in config:
  - Log all extraction attempts to console with `[TixNum]` prefix
  - Show floating overlay with: task elements found, IDs extracted, strategy used, cache hit/miss
  - Overlay uses `.tixnum-debug` class, positioned fixed bottom-right
- **Acceptance:** Debug overlay shows extraction stats. Console logs prefixed with `[TixNum]`.
- **Status:** `[ ]`

---

## Phase 9: Final Quality Gates

### TIX-090: Run code minimizer plugin
- **Priority:** P0
- **Description:** Run the code simplifier/minimizer plugin across all source files to ensure code is clean, minimal, and free of dead code.
- **Acceptance:** All source files reviewed and simplified where possible.
- **Status:** `[ ]`

### TIX-091: Run code review plugin
- **Priority:** P0
- **Description:** Run the code review plugin on the complete codebase. Address all findings.
- **Acceptance:** Code review passes with no critical or high-severity findings.
- **Status:** `[ ]`

### TIX-092: Run security analysis plugin
- **Priority:** P0
- **Description:** Security analysis of the complete extension:
  - No outbound network requests from extension code
  - No credential storage
  - No dynamic code execution (no `Function()` constructor, no `innerHTML` assignments, no script injection)
  - MAIN world script (if used) is minimal and single-purpose
  - CSP-compatible
  - `manifest.json` uses minimum permissions
- **Acceptance:** Security analysis passes. Zero outbound requests confirmed. No XSS vectors.
- **Status:** `[ ]`

### TIX-093: Documentation and Context7 lookup
- **Priority:** P1
- **Description:** Use Context7 to look up latest Chrome Extension MV3 docs, esbuild docs, and Vitest docs. Verify implementation aligns with current best practices. Use web search as fallback.
- **Acceptance:** Implementation verified against current documentation. No deprecated APIs used.
- **Status:** `[ ]`

### TIX-094: Production build and package
- **Priority:** P0
- **Description:** Final production build:
  - `npm run build` produces minified dist/
  - `npm run lint` passes
  - `npm run test` passes
  - Extension loads in Chrome from dist/ without errors
  - All badges render correctly
- **Acceptance:** Clean production build ready for Chrome Web Store submission or unpacked distribution.
- **Status:** `[ ]`

---

## Dependency Graph

```
Phase 0 (TIX-001, TIX-002)
    └── Phase 1 (TIX-010, TIX-011, TIX-012, TIX-013)
        └── Phase 2 (TIX-020, TIX-021, TIX-022)
            └── Phase 3 (TIX-030..TIX-035)
                └── Phase 4 (TIX-040..TIX-043)
                    └── Phase 5 (TIX-050)
                        ├── Phase 6 (TIX-060, TIX-061)
                        └── Phase 7 (TIX-070..TIX-073)
                            └── Phase 8 (TIX-080, TIX-081)
                                └── Phase 9 (TIX-090..TIX-094)
```
