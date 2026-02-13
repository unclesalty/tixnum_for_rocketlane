# TixNum for RocketLane — Technical Design

> **Status:** Design Phase  
> **Version:** 0.2.0-design  
> **Last Updated:** 2026-02-13  
> **Parent:** [Solution Overview](./01-solution-overview.md)

---

## Design Principle: Zero-Config, Zero-API

This extension operates entirely client-side by observing data that RocketLane already loads. **No API keys, no external requests, no user credentials.** This maximizes user experience and minimizes friction.

---

## 1. Extension Component Architecture

The extension follows the standard Manifest V3 component model with four distinct execution contexts:

### 1.1 Component Map

```
tixnum-rocketlane/
├── public/
│   ├── manifest.json            # Extension manifest (MV3)
│   └── icons/                   # Extension icons (16, 32, 48, 128px)
├── src/
│   ├── content/
│   │   ├── index.ts             # Content script entry point
│   │   ├── observer.ts          # MutationObserver setup & management
│   │   ├── extractors/
│   │   │   ├── index.ts         # Extraction pipeline orchestrator
│   │   │   ├── dom-extractor.ts # Strategy 1: DOM attribute extraction
│   │   │   ├── network-extractor.ts # Strategy 2: Network response interception
│   │   │   └── url-extractor.ts # Strategy 3: URL parsing
│   │   ├── injector.ts          # Badge injection into DOM
│   │   ├── selectors.ts         # RocketLane DOM selector definitions
│   │   ├── cache.ts             # In-memory task ID cache
│   │   └── styles.css           # Injected badge styles
│   ├── background/
│   │   └── service-worker.ts    # Service worker (minimal - config sync only)
│   ├── popup/
│   │   ├── popup.html           # Configuration UI
│   │   ├── popup.ts             # Popup logic
│   │   └── popup.css            # Popup styles
│   └── shared/
│       ├── config.ts            # Config class & storage abstraction
│       ├── constants.ts         # Shared constants
│       ├── types.ts             # TypeScript interfaces
│       └── messaging.ts         # Message passing protocol
├── scripts/
│   └── build.js                 # esbuild script (compiles TS, copies assets)
├── tsconfig.json
├── package.json
└── README.md

# Output (what Chrome loads - static files only):
dist/
├── manifest.json
├── icons/
├── content/
│   ├── index.js                 # Compiled JS - runs in browser
│   └── styles.css
├── background/
│   └── service-worker.js        # Compiled JS - runs in browser
└── popup/
    ├── popup.html
    ├── popup.js                 # Compiled JS - runs in browser
    └── popup.css
```

**Runtime:** The `dist/` folder contains plain static files. Chrome loads them directly. No server, no build tools, no external dependencies at runtime.

### 1.2 Execution Contexts

| Context | Runs In | Lifecycle | Access |
|---|---|---|---|
| **Content Script** | RocketLane page context | Per-page load; survives SPA navigation | DOM read/write; limited Chrome APIs |
| **Service Worker** | Extension background | Event-driven; wakes on message/alarm | Chrome APIs (config sync only); no DOM |
| **Popup** | Extension popup window | While popup is open | Chrome APIs; no page DOM |
| **Shared** | Bundled into all above | N/A (library code) | Depends on consumer context |

**Note:** The service worker is minimal — it only handles configuration synchronization and messaging. There are no outbound API calls.

## 2. Build System Clarification

**Important:** The build tool (whatever we choose) runs only during development on the developer's machine. It compiles TypeScript to JavaScript and bundles the files. The *output* is a folder of static files (`dist/`) that Chrome loads directly. 

**At runtime, the extension is just static JS/CSS/HTML** — no servers, no external dependencies, no network calls. Users install it from the Chrome Web Store (or load it unpacked) and it runs entirely in their browser.

### Build Options Considered

| Approach | Recommendation |
|---|---|
| **esbuild** | ✅ **Recommended** — Fast, minimal config, perfect for TS→JS bundling |
| Vite | Overkill — HMR/dev server not useful for extensions (manual reload anyway) |
| tsc only | Viable but requires manual bundling for imports |
| Plain JS | Loses type safety |

We recommend **esbuild** for its simplicity and speed. A single `build.js` script can compile all TypeScript and copy assets to `dist/`.

---

## 3. Manifest V3 Configuration

```json
{
  "manifest_version": 3,
  "name": "TixNum for RocketLane",
  "version": "1.0.0",
  "description": "Display task ticket numbers on RocketLane tasks",
  "icons": {
    "16": "icons/icon_16.png",
    "32": "icons/icon_32.png",
    "48": "icons/icon_48.png",
    "128": "icons/icon_128.png"
  },
  "action": {
    "default_title": "TixNum for RocketLane",
    "default_popup": "popup.html"
  },
  "permissions": [
    "storage"
  ],
  "host_permissions": [
    "https://app.rocketlane.com/*"
  ],
  "content_scripts": [
    {
      "matches": ["https://app.rocketlane.com/*"],
      "js": ["content/index.js"],
      "css": ["content/styles.css"],
      "run_at": "document_idle"
    }
  ],
  "background": {
    "service_worker": "background/service-worker.js",
    "type": "module"
  }
}
```

### 2.1 Permission Justification

| Permission | Justification |
|---|---|
| `storage` | Persist user configuration (format, colors, exclusions) |
| `host_permissions: app.rocketlane.com` | Content script injection target |

**Permissions NOT requested:**
- No `tabs` — not needed; URL is available via `window.location` in content script
- No `activeTab` — not needed for this use case  
- No `api.rocketlane.com` — **we make zero API calls**

## 3. ID Extraction Pipeline

The core technical challenge. RocketLane does not render task IDs visibly. We define a **prioritized 3-strategy extraction pipeline** — each strategy is attempted in order, and the first successful result wins. **No external API calls are made.**

### 3.1 Pipeline Overview

```
Task Element Detected in DOM
           │
           ▼
┌─────────────────────┐     Found?     ┌───────────────┐
│ Strategy 1: DOM     │──── Yes ──────▶│ Return taskId │
│ (data-*, aria-*,    │                 └───────────────┘
│  href, id attrs,    │
│  React fiber props) │
└─────────┬───────────┘
          │ No
          ▼
┌─────────────────────┐     Found?     ┌───────────────┐
│ Strategy 2: Network │──── Yes ──────▶│ Return taskId │
│ (Cached XHR/fetch   │                 └───────────────┘
│  response data      │
│  already loaded     │
│  by RocketLane)     │
└─────────┬───────────┘
          │ No
          ▼
┌─────────────────────┐     Found?     ┌───────────────┐
│ Strategy 3: URL     │──── Yes ──────▶│ Return taskId │
│ (Path segments,     │                 └───────────────┘
│  query params -     │
│  for detail view)   │
└─────────┬───────────┘
          │ No
          ▼
┌─────────────────────┐
│ No badge shown      │
│ (fail silently)     │
└──────────────────────┘
```

**Key principle:** We only observe data that RocketLane already fetches. We never make our own API calls. This means:
- Zero user configuration required
- Zero API keys needed
- Zero additional network traffic
- Works immediately after installation

### 3.2 Strategy 1: DOM Attribute Extraction

**Approach:** Inspect task elements for embedded identifiers.

React applications frequently embed data in:
- `data-*` attributes (e.g., `data-task-id`, `data-testid`, `data-rbd-draggable-id`)
- `id` attributes with encoded IDs
- `href` values on task links (e.g., `/project/123/task/456`)
- `aria-*` attributes for accessibility
- React fiber internals (`__reactFiber$`, `__reactProps$`)

**Implementation Pattern:**
```typescript
interface DomExtractorResult {
  taskId: string | number;
  source: 'data-attr' | 'href' | 'aria' | 'react-fiber';
  confidence: 'high' | 'medium' | 'low';
}

function extractFromDOM(taskElement: Element): DomExtractorResult | null {
  // Priority 1: Explicit data attributes
  const dataAttrs = ['data-task-id', 'data-id', 'data-testid', 'data-rbd-draggable-id'];
  for (const attr of dataAttrs) {
    const value = taskElement.getAttribute(attr);
    if (value && /\d+/.test(value)) {
      return { taskId: extractNumericId(value), source: 'data-attr', confidence: 'high' };
    }
  }

  // Priority 2: Anchor href parsing
  const link = taskElement.querySelector('a[href*="task"]');
  if (link) {
    const match = link.getAttribute('href')?.match(/task[s]?\/(\d+)/);
    if (match) return { taskId: match[1], source: 'href', confidence: 'high' };
  }

  // Priority 3: React fiber tree (low confidence, fragile)
  // Access __reactFiber$ to traverse component props
  // ...

  return null;
}
```

**Critical Note:** This strategy requires **live DOM reconnaissance** during the Discovery Phase (see [03-rocketlane-analysis.md](./03-rocketlane-analysis.md)). The selectors above are hypothetical and must be validated against the actual RocketLane DOM.

### 3.3 Strategy 2: Network Response Interception

**Approach:** Intercept XHR/Fetch responses from RocketLane's internal API calls to build a task-name-to-ID lookup map.

When RocketLane loads a task list, it issues API calls (likely to its own backend, not necessarily the public API) that return task data including IDs. We intercept these responses.

**Implementation Pattern:**
```typescript
// Injected via content script (world: "MAIN" for fetch access)
// or via service worker using chrome.webRequest

interface TaskCacheEntry {
  taskId: number;
  taskName: string;
  projectId: number;
  timestamp: number;
}

const taskCache = new Map<string, TaskCacheEntry>();

// Option A: Monkey-patch fetch in MAIN world
const originalFetch = window.fetch;
window.fetch = async function(...args) {
  const response = await originalFetch.apply(this, args);
  const url = typeof args[0] === 'string' ? args[0] : args[0].url;

  if (url.includes('/tasks') || url.includes('/task')) {
    const clone = response.clone();
    clone.json().then(data => {
      processTaskData(data);
    }).catch(() => {}); // Silently ignore non-JSON
  }

  return response;
};

// Option B: Service worker with webRequest (declarativeNetRequest in MV3)
// More limited but doesn't require MAIN world injection
```

**Trade-offs:**

| Approach | Pros | Cons |
|---|---|---|
| MAIN world fetch intercept | Full access to response bodies; works with any API structure | Requires `"world": "MAIN"` in manifest; higher security risk profile; may conflict with CSP |
| Service worker webRequest | No MAIN world needed; cleaner separation | MV3 `declarativeNetRequest` cannot read response bodies; would need `webRequest` (limited in MV3) |
| XHR intercept (MAIN world) | Catches legacy XHR calls | Same MAIN world issues; RocketLane likely uses fetch |

**Recommendation:** Start with a MAIN world content script that patches `fetch`. If CSP blocks this, fall back to a `webRequestBlocking` approach (may require enterprise policy or a different strategy).

### 3.4 Strategy 3: URL Parsing

**Approach:** Extract task or project identifiers from the browser URL.

RocketLane uses client-side routing. URLs likely follow patterns like:
- `https://app.rocketlane.com/projects/{projectId}/tasks`
- `https://app.rocketlane.com/projects/{projectId}/tasks/{taskId}`
- `https://app.rocketlane.com/tasks/{taskId}`
- `https://app.rocketlane.com/board/{boardId}`

**Implementation Pattern:**
```typescript
interface UrlExtractorResult {
  projectId?: string;
  taskId?: string;
  viewType: 'list' | 'kanban' | 'detail' | 'unknown';
}

function extractFromURL(url: string): UrlExtractorResult {
  const path = new URL(url).pathname;
  const segments = path.split('/').filter(Boolean);

  const result: UrlExtractorResult = { viewType: 'unknown' };

  for (let i = 0; i < segments.length; i++) {
    if (segments[i] === 'projects' && segments[i + 1]) {
      result.projectId = segments[i + 1];
    }
    if (segments[i] === 'tasks' && segments[i + 1] && /^\d+$/.test(segments[i + 1])) {
      result.taskId = segments[i + 1];
      result.viewType = 'detail';
    }
  }

  // Detect view type from URL
  if (path.includes('kanban') || path.includes('board')) result.viewType = 'kanban';
  else if (path.includes('tasks') && !result.taskId) result.viewType = 'list';

  return result;
}
```

**Limitation:** URL parsing is most useful for task detail views (single task), not for list/kanban views where multiple tasks are displayed. On list views, the URL gives us project context but not individual task IDs.

### 3.5 Why No API Fallback?

We explicitly **do not** call the RocketLane REST API. This is a deliberate design choice:

| Concern | Why API-Free Is Better |
|---|---|
| **User friction** | API keys require users to find, generate, and paste credentials. Most users will abandon at this step. |
| **Security** | Storing API keys in browser storage creates risk exposure. Users must trust the extension with their credentials. |
| **Rate limits** | RocketLane's API has undocumented rate limits. Heavy extension use could trigger throttling for the user's entire account. |
| **Reliability** | API endpoints can change, require new authentication flows, or be deprecated. |
| **Latency** | API calls add 100-500ms per request. Network interception is instantaneous (data is already loaded). |

**The data we need is already in the browser.** When RocketLane renders a task list, it has already fetched all task data from its backend. Our job is simply to observe and correlate that data with DOM elements — not to make redundant requests.

If the Discovery Phase reveals that DOM and network interception strategies cannot extract task IDs reliably, we will revisit this decision. But the bar for adding API dependency should be very high.

## 4. DOM Observation & Injection

### 4.1 MutationObserver Strategy

Derived from the Trello extension's proven `settle-rescan` pattern, adapted for React's more aggressive reconciliation:

```typescript
class DOMObserver {
  private observer: MutationObserver;
  private settleIntervalId: number | undefined;
  private settleTimeoutId: number | undefined;
  private isScanning = false;

  // Tunable constants
  private readonly SCAN_INTERVAL_MS = 150;    // Faster than Trello's 100ms for React
  private readonly SETTLE_TIMEOUT_MS = 2500;  // Slightly longer settle for React hydration
  private readonly DEBOUNCE_MS = 50;          // Debounce rapid mutations

  constructor(private onScan: () => void) {
    this.observer = new MutationObserver(this.handleMutations.bind(this));
  }

  start(): void {
    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'data-testid', 'aria-expanded', 'href'],
    });
  }

  private handleMutations(mutations: MutationRecord[]): void {
    const isRelevant = mutations.some(m => this.isRelevantMutation(m));
    if (isRelevant) {
      this.triggerSettleRescan();
    }
  }

  private isRelevantMutation(mutation: MutationRecord): boolean {
    // Filter out our own injected elements
    if (mutation.target instanceof Element) {
      if (mutation.target.classList.contains('tixnum-badge')) return false;
    }

    // Detect task list changes, navigation, modal open/close
    return (
      mutation.type === 'childList' &&
      (mutation.addedNodes.length > 0 || mutation.removedNodes.length > 0)
    );
  }

  private triggerSettleRescan(): void {
    this.onScan();

    if (!this.settleIntervalId) {
      this.settleIntervalId = window.setInterval(this.onScan, this.SCAN_INTERVAL_MS);
    }

    if (this.settleTimeoutId) {
      window.clearTimeout(this.settleTimeoutId);
    }

    this.settleTimeoutId = window.setTimeout(() => {
      if (this.settleIntervalId) {
        window.clearInterval(this.settleIntervalId);
        this.settleIntervalId = undefined;
      }
      this.settleTimeoutId = undefined;
    }, this.SETTLE_TIMEOUT_MS);
  }
}
```

### 4.2 Badge Injection

The injector creates a styled span element and prepends it to each task element:

```typescript
const TIXNUM_BADGE_CLASS = 'tixnum-badge';
const TIXNUM_BADGE_SELECTOR = '.' + TIXNUM_BADGE_CLASS;

function injectBadge(taskElement: Element, taskId: number | string, config: TixNumConfig): void {
  // Idempotency: check if badge already exists
  const existing = taskElement.querySelector(TIXNUM_BADGE_SELECTOR) as HTMLElement;

  if (existing) {
    // Update if format/style changed
    existing.textContent = formatTicketNumber(taskId, config.numberFormat);
    existing.style.color = config.badgeColor;
    existing.classList.toggle('tixnum-hidden', !config.isActive);
    return;
  }

  // Create new badge
  const badge = document.createElement('span');
  badge.className = TIXNUM_BADGE_CLASS;
  badge.textContent = formatTicketNumber(taskId, config.numberFormat);
  badge.style.color = config.badgeColor;
  badge.style.fontWeight = config.isBold ? 'bold' : 'normal';
  badge.title = `Task ID: ${taskId}`;

  if (!config.isActive) {
    badge.classList.add('tixnum-hidden');
  }

  // Insert at the beginning of the task name container
  const nameContainer = taskElement.querySelector(TASK_NAME_CONTAINER_SELECTOR);
  if (nameContainer) {
    nameContainer.prepend(badge);
  }
}
```

### 4.3 Badge CSS

```css
.tixnum-badge {
  display: inline-flex;
  align-items: center;
  padding: 1px 6px;
  margin-right: 6px;
  border-radius: 3px;
  font-size: 11px;
  font-weight: 600;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, monospace;
  background-color: rgba(0, 0, 0, 0.06);
  color: #5e6c84;
  white-space: nowrap;
  user-select: all; /* Easy copy on click */
  cursor: default;
  vertical-align: middle;
  line-height: 1.4;
}

.tixnum-badge:hover {
  background-color: rgba(0, 0, 0, 0.10);
}

.tixnum-hidden {
  display: none !important;
}

/* Dark mode support (if RocketLane has one) */
@media (prefers-color-scheme: dark) {
  .tixnum-badge {
    background-color: rgba(255, 255, 255, 0.10);
    color: #b8c7d9;
  }
}
```

## 5. Message Passing Protocol

### 5.1 Message Types

```typescript
// Shared message types between content script, service worker, and popup
// Note: Minimal messaging - no API calls, so no task data messages

type MessageType =
  | 'CONFIG_GET'
  | 'CONFIG_UPDATE'
  | 'CONFIG_CHANGED';

interface BaseMessage {
  type: MessageType;
  requestId?: string;
}

interface ConfigGetMessage extends BaseMessage {
  type: 'CONFIG_GET';
}

interface ConfigUpdateMessage extends BaseMessage {
  type: 'CONFIG_UPDATE';
  config: Partial<TixNumConfig>;
}

interface ConfigChangedMessage extends BaseMessage {
  type: 'CONFIG_CHANGED';
  config: TixNumConfig;
}
```

### 5.2 Communication Flow

```
┌──────────┐          ┌────────────────┐          ┌──────────┐
│  Popup   │          │ Service Worker │          │ Content  │
│          │          │                │          │ Script   │
└────┬─────┘          └───────┬────────┘          └────┬─────┘
     │                        │                        │
     │──CONFIG_UPDATE────────▶│                        │
     │                        │──CONFIG_CHANGED──────▶│
     │                        │                        │
     │                        │                        │──(rescan + inject)
     │                        │                        │
```

**Note:** All task ID extraction happens within the content script. There's no task data messaging because we don't make API calls — we observe what RocketLane already loads.

## 6. Configuration Data Model

```typescript
class TixNumConfig {
  // Display
  isActive: boolean = true;
  numberFormat: string = '#%id';   // %id replaced with task ID
  badgeColor: string = '#5e6c84';
  isBold: boolean = true;

  // Behavior
  showOnListView: boolean = true;
  showOnKanbanView: boolean = true;
  showOnTaskDetail: boolean = true;

  // Project exclusions (comma-separated project IDs or names)
  excludedProjects: string = '';

  // Advanced
  debugMode: boolean = false;
}
```

**Note:** No API key fields. No extraction strategy selection. The extension auto-selects the best available strategy from the 3-tier pipeline.

## 7. Caching Strategy

### 7.1 Cache Layer

| Layer | Storage | TTL | Purpose |
|---|---|---|---|
| **L1: In-memory Map** | Content script runtime | Page session | Fast task-element-to-ID mapping |

**Simplified caching:** Since we don't make API calls, we only need an in-memory cache in the content script. When RocketLane loads task data, we intercept and cache it. The cache persists for the page session and is cleared on navigation.

### 7.2 Cache Invalidation

- **Navigation:** L1 cleared on SPA route change (new data will be intercepted)
- **Config change:** Badges re-rendered with cached IDs
- **Page refresh:** Cache cleared and rebuilt from intercepted network data

## 8. Error Handling

```typescript
enum ExtractorError {
  DOM_SELECTOR_MISS = 'DOM_SELECTOR_MISS',       // Primary selector not found
  NETWORK_INTERCEPT_FAIL = 'NETWORK_INTERCEPT_FAIL', // Fetch patch blocked by CSP
  URL_PARSE_FAIL = 'URL_PARSE_FAIL',             // URL pattern not recognized
}

// Errors are logged to console with [TixNum] prefix only in debugMode
// In debugMode, a floating overlay shows extraction stats
// Normal operation: fail silently, no badge shown
```

## 9. SPA Navigation Detection

React SPAs don't trigger `content_scripts` re-injection on client-side navigation. We must detect navigation changes ourselves:

```typescript
class NavigationDetector {
  private lastUrl: string = '';

  constructor(private onNavigate: (url: string) => void) {
    this.lastUrl = window.location.href;

    // Method 1: History API patches
    this.patchHistoryApi();

    // Method 2: Polling fallback (React Router may use replaceState)
    setInterval(() => this.checkUrl(), 500);

    // Method 3: popstate event (back/forward)
    window.addEventListener('popstate', () => this.checkUrl());
  }

  private patchHistoryApi(): void {
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;

    history.pushState = (...args) => {
      originalPushState.apply(history, args);
      this.checkUrl();
    };

    history.replaceState = (...args) => {
      originalReplaceState.apply(history, args);
      this.checkUrl();
    };
  }

  private checkUrl(): void {
    const currentUrl = window.location.href;
    if (currentUrl !== this.lastUrl) {
      this.lastUrl = currentUrl;
      this.onNavigate(currentUrl);
    }
  }
}
```

## 10. Build Pipeline

**Build runs on developer's machine only.** The output (`dist/`) is what gets packaged and distributed.

```
TypeScript Sources (src/)
       │
       ▼
   ┌─────────┐
   │ esbuild │  (runs on developer's machine)
   │         │
   │ - TS → JS compilation
   │ - Module bundling
   │ - Minification (prod)
   └────┬────┘
       │
       ▼ (copy static files)
   ┌─────────┐
   │ Script  │
   │         │
   │ - Copy manifest.json
   │ - Copy icons/
   │ - Copy CSS files
   │ - Copy popup.html
   └────┬────┘
       │
       ▼
   dist/  ← THIS IS WHAT CHROME LOADS (static files only)
   ├── manifest.json
   ├── content/
   │   ├── index.js      ← Plain JavaScript, no runtime deps
   │   └── styles.css
   ├── background/
   │   └── service-worker.js
   ├── popup/
   │   ├── popup.html
   │   ├── popup.js
   │   └── popup.css
   └── icons/
       └── ...
```

### Build Commands

```bash
# Development build (with source maps)
npm run build:dev

# Production build (minified, no source maps)
npm run build

# Watch mode (rebuild on file change)
npm run watch
```

### Example build.js script

```javascript
const esbuild = require('esbuild');
const fs = require('fs-extra');

async function build() {
  // Clean dist
  await fs.emptyDir('dist');

  // Bundle TypeScript
  await esbuild.build({
    entryPoints: [
      'src/content/index.ts',
      'src/background/service-worker.ts',
      'src/popup/popup.ts',
    ],
    bundle: true,
    outdir: 'dist',
    format: 'esm',
    target: 'chrome120',
    minify: process.env.NODE_ENV === 'production',
    sourcemap: process.env.NODE_ENV !== 'production',
  });

  // Copy static files
  await fs.copy('public/manifest.json', 'dist/manifest.json');
  await fs.copy('public/icons', 'dist/icons');
  await fs.copy('src/content/styles.css', 'dist/content/styles.css');
  await fs.copy('src/popup/popup.html', 'dist/popup/popup.html');
  await fs.copy('src/popup/popup.css', 'dist/popup/popup.css');

  console.log('Build complete!');
}

build();
```

**No server required.** The build produces static files that Chrome loads directly from disk.

---

*Previous: [Solution Overview](./01-solution-overview.md)*  
*Next: [RocketLane Analysis](./03-rocketlane-analysis.md)*
