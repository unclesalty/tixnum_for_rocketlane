# TixNum for RocketLane — Solution Overview

> **Status:** Design Phase  
> **Version:** 0.2.0-design  
> **Last Updated:** 2026-02-13  
> **Authors:** Architecture Team

---

## Design Principle: Zero-Config, Zero-API

**This extension works immediately after installation with no setup required.** There are no API keys to configure. All task ID extraction happens client-side by observing data that RocketLane already loads into the browser.

---

## 1. Problem Statement

RocketLane is a professional services automation (PSA) and customer onboarding platform. Unlike Trello, which embeds card short IDs directly in the DOM, RocketLane does **not** surface task identifiers visibly on task cards in its List or Kanban views. Teams working in RocketLane need a fast, glanceable way to reference tasks by a stable numeric identifier for:

- Cross-referencing tasks in Slack, emails, and stand-ups
- Including ticket numbers in git commit messages and PRs
- Quickly locating tasks during screen-shares and reviews
- Building a shared vocabulary around specific work items

## 2. Goal

Build a Chrome Extension — **TixNum for RocketLane** — that:

1. Detects task elements in the RocketLane DOM
2. Derives a stable ticket number from the DOM, URL, or intercepted network responses (data RocketLane already fetches) — **no external API calls**
3. Injects a formatted, styled ticket number badge onto each visible task
4. Provides user-configurable display options (format, color, toggle, exclusions)
5. Handles RocketLane's SPA navigation and dynamic DOM updates gracefully
6. **Works immediately after installation** — no API keys, no credentials, no setup

## 3. Reference: Trello Card Numbers Plus

The [Trello Card Numbers Plus](https://chromewebstore.google.com/detail/trello-card-numbers-plus/ncibjlmfhjcjnphnpphgphbflpdpliei) extension (by Leonardo Montini, [source](https://github.com/Balastrong/trello-card-numbers-plus)) provides the conceptual model. Key characteristics of its approach:

| Aspect | Trello Extension | RocketLane Extension (Ours) |
|---|---|---|
| **ID Source** | Card short ID exists in DOM (hidden via CSS `hide` class) | Task ID is **not** natively rendered in DOM |
| **Extraction** | Read `data-testid` attribute, parse ID from card link `href` | Must intercept from network, URL, or `data-*` attributes — **no external API calls** |
| **DOM Selectors** | Stable `data-testid=card-name`, `#js-dialog-title` | Unknown; requires runtime DOM analysis (React SPA) |
| **SPA Handling** | `MutationObserver` on `document.body` | Same pattern required, but React's virtual DOM reconciliation creates more churn |
| **Configuration** | `chrome.storage.sync` with popup UI | Same pattern applies |
| **Manifest** | V3 with `content_scripts`, `storage`, `tabs` permissions | V3 with `content_scripts`, `storage` — minimal permissions |
| **API Calls** | None | None — all data extracted from what RocketLane already loads |

### Key Trello Extension Architecture Patterns We Adopt

1. **MutationObserver with settle-rescan** — The Trello extension uses a debounced interval-based rescan triggered by DOM mutations, settling after 2 seconds of stability. This pattern is critical for React SPAs.
2. **Config-driven rendering** — User preferences stored in `chrome.storage.sync` drive display behavior.
3. **Idempotent injection** — Before creating new elements, the extension checks for existing injected elements (via CSS class markers), avoiding duplication.
4. **Board/project exclusion** — Users can exclude specific boards (or in our case, projects) from number display.

## 4. RocketLane Platform Analysis

### 4.1 Frontend Architecture

- **Framework:** React-based Single Page Application (SPA)
- **Hosting:** `app.rocketlane.com`
- **Rendering:** Client-side rendering with dynamic DOM updates
- **Navigation:** Client-side routing (React Router or equivalent)

### 4.2 Task Views

RocketLane provides multiple task-viewing contexts where ticket numbers must be injected:

| View | Description | Injection Priority |
|---|---|---|
| **Project Task List** | Tabular list of tasks within a single project | **P0 — Critical** |
| **All Tasks List View** | Global list across all projects | **P0 — Critical** |
| **All Tasks Kanban View** | Board view grouped by status/assignee/priority | **P1 — High** |
| **Task Detail Modal/Panel** | Expanded view of a single task | **P1 — High** |
| **Project Gantt/Timeline** | Timeline view of project tasks | **P2 — Medium** |

### 4.3 RocketLane Task Data Model

RocketLane exposes a REST API at `https://api.rocketlane.com/api/1.0/`. While **we do not call this API** (to avoid requiring user API keys), understanding the data model informs our extraction strategy:

**Task Data Model** (derived from API documentation):
- `taskId` — Numeric identifier (e.g., `201`) — **this is what we display**
- `projectId` — Parent project identifier
- `taskName` — Human-readable name
- `status` — Custom status object with `value` and `label`
- `assignee`, `priority`, `startDate`, `dueDate`, `effort`, `progress`

When RocketLane renders tasks, it fetches this data from its backend. We intercept that data as it flows through the browser — we don't make additional API calls.

### 4.4 Why No API Calls?

| Concern | Why API-Free Is Better |
|---|---|
| **User friction** | API keys require users to find, generate, and paste credentials. Most users will abandon at this step. |
| **Zero-config** | "Install and it works" is infinitely better UX than "install, configure, troubleshoot." |
| **Security** | No credentials stored = no credentials leaked. Users don't need to trust us with their API keys. |
| **Performance** | Observed data is instant; API calls add 100-500ms latency per request. |
| **Reliability** | No dependence on API rate limits, endpoint changes, or authentication flows. |

## 5. High-Level Architecture

```
┌──────────────────────────────────────────────────────┐
│                   Chrome Browser                      │
│                                                       │
│  ┌─────────────┐    ┌──────────────────────────────┐ │
│  │  Popup UI   │    │    app.rocketlane.com         │ │
│  │  (Config)   │    │                               │ │
│  │             │    │  ┌─────────────────────────┐  │ │
│  │ - Format    │    │  │   Content Script         │  │ │
│  │ - Colors    │    │  │                          │  │ │
│  │ - Toggle    │    │  │  ┌──────────────────┐   │  │ │
│  │ - Exclude   │    │  │  │ DOM Observer      │   │  │ │
│  │             │    │  │  │ (MutationObserver)│   │  │ │
│  └──────┬──────┘    │  │  └────────┬─────────┘   │  │ │
│         │           │  │           │              │  │ │
│         │           │  │  ┌────────▼─────────┐   │  │ │
│         │           │  │  │ ID Extraction    │   │  │ │
│         │           │  │  │ Pipeline         │   │  │ │
│         │           │  │  │ (No API calls!)  │   │  │ │
│         │           │  │  │                  │   │  │ │
│         │           │  │  │ 1. DOM attrs     │   │  │ │
│         │           │  │  │ 2. Network sniff │   │  │ │
│         │           │  │  │ 3. URL parse     │   │  │ │
│         │           │  │  └────────┬─────────┘   │  │ │
│         │           │  │           │              │  │ │
│         │           │  │  ┌────────▼─────────┐   │  │ │
│         │           │  │  │ Badge Injector   │   │  │ │
│         │           │  │  │ (DOM Writer)     │   │  │ │
│         │           │  │  └──────────────────┘   │  │ │
│         │           │  │                          │  │ │
│         │           │  └─────────────────────────┘  │ │
│         │           │                               │ │
│         │           └──────────────────────────────┘ │
│  ┌──────▼──────────────────────────────────────────┐ │
│  │              Service Worker (Minimal)            │ │
│  │                                                  │ │
│  │  ┌─────────────────────────────────────────────┐ │ │
│  │  │ Config Sync (chrome.storage.sync)           │ │ │
│  │  │ No API calls • No external network requests │ │ │
│  │  └─────────────────────────────────────────────┘ │ │
│  └──────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────┘
```

**Key:** All extraction happens in the content script using data already loaded by RocketLane. Zero outbound network requests from the extension.

## 6. Core Design Principles

1. **Zero-Config, Zero-API** — The extension works immediately after installation. No API keys, no credentials, no setup. All data is extracted from what RocketLane already loads.

2. **DOM-First** — Always attempt to derive the task ID from what is already present in the page (DOM attributes, URLs, intercepted network data). No external API calls.

3. **Non-Invasive** — The extension must never modify RocketLane's functional DOM. All injected elements use extension-namespaced CSS classes and are purely additive.

4. **Resilient to DOM Changes** — RocketLane's DOM structure will change over time. The extension must use a layered selector strategy with fallbacks, and log warnings when primary selectors fail.

5. **Performance-Conscious** — MutationObserver callbacks must be lightweight. Complex DOM traversals are debounced and batched.

6. **Privacy-Respectful** — The extension collects no analytics and makes no outbound network requests.

## 7. Scope Definition

### In Scope (v1.0)
- Task ID badge injection on List View and Kanban View
- Task ID display on Task Detail modal
- Configurable number format (e.g., `#123`, `RL-123`, `PROJ-123`)
- Configurable badge color and bold/normal weight
- Toggle on/off
- Project exclusion list
- **Zero-config installation** — works immediately with no setup

### Out of Scope (v1.0)
- API key configuration (deliberately excluded — not needed)
- Task creation or modification
- Integration with external systems (Jira, Slack, etc.)
- Task search/filter by ticket number
- Multi-browser support (Firefox, Safari)
- Task number copying to clipboard (potential v1.1)

## 8. Technology Stack

| Component | Technology | Rationale |
|---|---|---|
| Extension Manifest | Manifest V3 | Required for Chrome Web Store submission; modern security model |
| Content Script | TypeScript | Type safety; same as reference extension |
| Service Worker | TypeScript | Background processing, API proxy |
| Popup UI | HTML/CSS/TypeScript | Lightweight; no framework needed for simple config form |
| Build System | esbuild | Compile TypeScript to JS; simple, fast, no runtime deps |
| CSS | Plain CSS with BEM-like namespacing | Minimal footprint; avoid style conflicts |
| Storage | `chrome.storage.sync` | Cross-device sync of user preferences |
| Testing | Jest/Vitest + Playwright | Unit tests for logic, E2E for injection verification |

## 9. Risk Assessment

| Risk | Severity | Likelihood | Mitigation |
|---|---|---|---|
| RocketLane DOM changes break selectors | High | High | Multi-layer selector strategy; version-pinned selector configs; user-reportable breakage |
| RocketLane blocks extension injection (CSP) | High | Low | Test CSP headers; use `world: "MAIN"` if needed |
| API rate limiting | Medium | Medium | Aggressive caching; batch requests; DOM-first strategy |
| React virtual DOM causes excessive MutationObserver fires | Medium | High | Debounced settle-rescan pattern (proven in Trello extension) |
| User API key exposure | Medium | Low | Store in `chrome.storage.sync` (encrypted at rest by Chrome); never log |

---

*Next: [Technical Design](./02-technical-design.md)*
