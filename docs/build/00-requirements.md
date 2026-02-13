# TixNum for RocketLane — Requirements

> **Status:** Design Phase  
> **Version:** 0.2.0-design  
> **Last Updated:** 2026-02-13  
> **Authors:** Architecture Team

---

## 1. Document Purpose

This document defines the functional, non-functional, and technical requirements for TixNum for RocketLane — a Chrome Extension that displays task ticket numbers on RocketLane task elements. Requirements are uniquely identified, prioritized, and traceable to the design documents.

### Key Design Principle: Zero-Config Operation

**The extension SHALL NOT require any API keys, authentication tokens, or user credentials.** All task ID extraction happens client-side by observing data that RocketLane already loads into the browser. This is a non-negotiable architectural constraint that maximizes user experience and minimizes friction.

### Priority Definitions

| Priority | Label | Definition |
|---|---|---|
| **P0** | Must Have | Required for v1.0 launch. Extension is non-functional without this. |
| **P1** | Should Have | Expected for v1.0 but could ship without in an emergency. |
| **P2** | Nice to Have | Deferred to v1.1+ unless trivially achievable during v1.0. |
| **P3** | Future | Explicitly out of scope for v1.0. Documented for roadmap planning. |

### Requirement ID Format

`REQ-{CATEGORY}-{NUMBER}`

- **FR** — Functional Requirement
- **NFR** — Non-Functional Requirement
- **TR** — Technical Requirement
- **CR** — Constraint
- **DR** — Discovery Requirement (pre-implementation)

---

## 2. Functional Requirements

### 2.1 Core — Ticket Number Display

| ID | Priority | Requirement | Acceptance Criteria | Design Ref |
|---|---|---|---|---|
| REQ-FR-001 | P0 | The extension SHALL display a visible ticket number badge on each task element in the RocketLane **List View**. | Badge with formatted task ID is visible adjacent to each task name in the project task list. | [01-overview §7](./01-solution-overview.md) |
| REQ-FR-002 | P0 | The extension SHALL display a visible ticket number badge on each task element in the RocketLane **All Tasks List View**. | Badge with formatted task ID is visible adjacent to each task name in the global task list. | [01-overview §4.2](./01-solution-overview.md) |
| REQ-FR-003 | P1 | The extension SHALL display a visible ticket number badge on each card in the RocketLane **Kanban View**. | Badge with formatted task ID is visible on each kanban card. | [01-overview §4.2](./01-solution-overview.md) |
| REQ-FR-004 | P1 | The extension SHALL display a ticket number in the **Task Detail** modal or panel when a task is opened. | Badge with formatted task ID appears in the task detail header/title area. | [01-overview §4.2](./01-solution-overview.md) |
| REQ-FR-005 | P0 | The displayed ticket number SHALL be derived from the RocketLane `taskId` — the canonical numeric identifier assigned by RocketLane to each task. | Displayed number matches the `taskId` present in RocketLane's internal data (verifiable via Network tab inspection). | [03-analysis §2.2](./03-rocketlane-analysis.md) |
| REQ-FR-006 | P0 | Badge injection SHALL be **idempotent** — repeated injection cycles on the same task element SHALL NOT produce duplicate badges. | After 10 consecutive injection cycles, exactly one `.tixnum-badge` element exists per task element. | [04-changelog DCL-010](./04-change-log.md) |
| REQ-FR-007 | P0 | The extension SHALL handle RocketLane's **SPA navigation** without requiring a full page reload. Badges SHALL appear after client-side route transitions. | Navigate between projects/views via RocketLane's UI; badges appear within 3 seconds of view render without manual page refresh. | [02-design §9](./02-technical-design.md) |

### 2.2 ID Extraction (Zero-Config, No API)

| ID | Priority | Requirement | Acceptance Criteria | Design Ref |
|---|---|---|---|---|
| REQ-FR-010 | P0 | The extension SHALL implement a **3-strategy extraction pipeline** to derive task IDs, attempting strategies in priority order: **DOM attributes → Network interception → URL parsing**. No external API calls shall be made. | When any one strategy fails, the next strategy is attempted automatically. At least one strategy produces a valid task ID for the majority of visible tasks. | [02-design §3](./02-technical-design.md) |
| REQ-FR-011 | P0 | **Strategy 1 (DOM):** The extension SHALL attempt to extract task IDs from DOM attributes (`data-*`, `href`, `aria-*`, element `id`, React fiber props) on task elements. | If a task element contains a `data-*` attribute, `href`, or React internal prop with a numeric task ID, it is extracted and used without delay. | [02-design §3.2](./02-technical-design.md) |
| REQ-FR-012 | P0 | **Strategy 2 (Network Interception):** The extension SHALL intercept XHR/Fetch responses from RocketLane's internal endpoints and build a task-name-to-ID lookup cache from data that RocketLane already fetches. | Network responses containing task data are parsed; task IDs are cached and matched to DOM elements by task name or unique identifier. | [02-design §3.3](./02-technical-design.md) |
| REQ-FR-013 | P0 | **Strategy 3 (URL):** The extension SHALL parse the browser URL for task and project identifiers when a task detail view is open. | When the URL contains a recognizable task ID pattern (e.g., `/tasks/201`), the ID is extracted and displayed. | [02-design §3.4](./02-technical-design.md) |
| REQ-FR-014 | P0 | The extraction pipeline SHALL operate entirely **client-side** using only data that RocketLane already loads. The extension SHALL NOT make any outbound API requests for task data. | Network tab shows zero requests from the extension to any RocketLane endpoint. All task IDs are derived from observed page data. | — |
| REQ-FR-015 | P0 | Each extraction result SHALL carry a **confidence level** (high, medium, low) so that higher-confidence results are preferred over lower-confidence fallbacks. | A task ID from a `data-task-id` attribute (high confidence) is never overwritten by a text-match result (low confidence). | [02-design §3.2](./02-technical-design.md) |

### 2.3 User Configuration

| ID | Priority | Requirement | Acceptance Criteria | Design Ref |
|---|---|---|---|---|
| REQ-FR-020 | P0 | The extension SHALL provide a **popup UI** accessible from the Chrome toolbar icon for configuring display settings. | Clicking the toolbar icon opens a popup with all configurable settings. | [02-design §6](./02-technical-design.md) |
| REQ-FR-021 | P0 | The user SHALL be able to **toggle badge display** on or off globally. | When toggled off, all `.tixnum-badge` elements are hidden. When toggled on, they reappear. No page reload required. | [05-usage §2.1](./05-usage-guide.md) |
| REQ-FR-022 | P1 | The user SHALL be able to configure the **number format** using a template string where `%id` is replaced with the task ID. | Setting format to `RL-%id` and viewing task 201 displays `RL-201`. | [05-usage §2.2](./05-usage-guide.md) |
| REQ-FR-023 | P1 | The user SHALL be able to configure the **badge text color** via a color picker or hex input. | Setting color to `#ff0000` results in badge text rendered in red. | [05-usage §2.1](./05-usage-guide.md) |
| REQ-FR-024 | P2 | The user SHALL be able to toggle **bold** styling on badge text. | When bold is enabled, badge `font-weight` is `bold`; when disabled, `normal`. | [05-usage §2.1](./05-usage-guide.md) |
| REQ-FR-025 | P1 | The user SHALL be able to **exclude specific projects** from badge display, identified by project ID or project name. | Tasks in excluded projects do not show badges. Tasks in non-excluded projects show badges. | [04-changelog DCL-008](./04-change-log.md) |
| REQ-FR-026 | P1 | The user SHALL be able to **toggle per-view badge display** independently for List View, Kanban View, and Task Detail. | Disabling Kanban View hides badges on kanban cards while List View badges remain visible. | [05-usage §2.1](./05-usage-guide.md) |
| REQ-FR-027 | P2 | The user SHALL be able to enable a **debug mode** that surfaces extraction diagnostics. | Enabling debug mode shows a floating overlay with task count, extraction stats, and strategy used. Console logs with `[TixNum]` prefix are emitted. | [05-usage §6.2](./05-usage-guide.md) |

### 2.4 Configuration Persistence

| ID | Priority | Requirement | Acceptance Criteria | Design Ref |
|---|---|---|---|---|
| REQ-FR-030 | P0 | All user configuration SHALL be persisted to `chrome.storage.sync`. | Settings survive browser restart, tab close, and extension reload. | [04-changelog DCL-006](./04-change-log.md) |
| REQ-FR-031 | P0 | Configuration changes SHALL be applied **live** without requiring a page reload. | Changing badge color in the popup immediately updates all visible badges. | [04-changelog DCL-006](./04-change-log.md) |
| REQ-FR-032 | P1 | Configuration SHALL sync across devices via Chrome's built-in sync mechanism. | A user who configures TixNum on Device A sees the same configuration on Device B (when signed into the same Chrome profile). | [04-changelog DCL-006](./04-change-log.md) |

---

## 3. Non-Functional Requirements

### 3.1 Performance

| ID | Priority | Requirement | Acceptance Criteria |
|---|---|---|---|
| REQ-NFR-001 | P0 | Badge injection SHALL complete within **3 seconds** of a task view rendering, under normal network conditions. | Measured from `DOMContentLoaded` (or SPA route complete) to all visible tasks having badges. |
| REQ-NFR-002 | P0 | The MutationObserver SHALL NOT cause perceptible UI lag or frame drops on a page with **100+ task elements**. | Chrome DevTools Performance panel shows no layout thrashing or >50ms long tasks attributable to the extension. |
| REQ-NFR-003 | P1 | The settle-rescan cycle SHALL self-terminate within **2.5 seconds** of the last relevant DOM mutation. | After DOM settles, no further scans execute until the next mutation. |
| REQ-NFR-004 | P0 | The extension SHALL NOT cause visible **layout shift** (CLS) when injecting badges. | No perceptible "jump" of task elements when badges appear. Badge dimensions are predictable and don't reflow surrounding content. |

### 3.2 Reliability

| ID | Priority | Requirement | Acceptance Criteria |
|---|---|---|---|
| REQ-NFR-010 | P0 | If all extraction strategies fail for a given task element, the extension SHALL **fail silently** — no badge is shown, no error is surfaced to the user (unless debug mode is on). | Tasks without resolvable IDs simply have no badge. No console errors, no UI disruption. |
| REQ-NFR-011 | P0 | The extension SHALL NOT interfere with RocketLane's native functionality. No event handlers, click targets, or form inputs SHALL be blocked or modified. | All RocketLane features (task creation, editing, navigation, drag-and-drop) function identically with the extension enabled vs disabled. |
| REQ-NFR-012 | P1 | The extension SHALL gracefully handle **RocketLane DOM changes** (e.g., after a RocketLane deploy). If selectors fail, badges simply don't appear — no errors, no broken UI. | After simulating a selector miss (changing selector config to an invalid value), the extension produces zero errors and RocketLane remains fully functional. |
| REQ-NFR-013 | P1 | The extension SHALL be resilient to **service worker termination** (a normal MV3 lifecycle event). State required for operation SHALL be recoverable from `chrome.storage` or re-derivable. | Kill the service worker via `chrome://serviceworker-internals`; on next message, it restarts and resumes normal operation. |

### 3.3 Security & Privacy

| ID | Priority | Requirement | Acceptance Criteria |
|---|---|---|---|
| REQ-NFR-020 | P0 | The extension SHALL collect **zero analytics, telemetry, or usage data**. | Source code audit confirms no outbound requests to any external domain. |
| REQ-NFR-021 | P0 | The extension SHALL make **zero outbound network requests**. All data is derived from observing what RocketLane already loads. | Network tab filtered to the extension's origin shows zero requests. |
| REQ-NFR-022 | P0 | The extension SHALL request only the **minimum permissions** required for operation. No permission SHALL be requested that is not directly justified. | Each permission in `manifest.json` has a documented justification. No `<all_urls>` or broad host permissions. |
| REQ-NFR-023 | P1 | If MAIN world script injection is required for network interception, it SHALL be isolated to a **single-purpose interceptor** with no access to the extension's configuration. | MAIN world script contains only fetch/XHR patching logic. It communicates with the ISOLATED world script via `window.postMessage` only. |
| REQ-NFR-024 | P0 | The extension SHALL NOT require, request, or store any **API keys, authentication tokens, or user credentials**. | No input fields for credentials exist in the popup. No credential storage in `chrome.storage`. |

### 3.4 Usability

| ID | Priority | Requirement | Acceptance Criteria |
|---|---|---|---|
| REQ-NFR-030 | P0 | The extension SHALL work **immediately after installation** with zero user configuration required. Default settings (format: `#%id`, color: `#5e6c84`, all views enabled) are applied automatically. | Install extension → navigate to RocketLane → badges appear on tasks with zero popup interaction. |
| REQ-NFR-031 | P1 | The popup configuration UI SHALL be usable and understandable without documentation. Labels, tooltips, and grouping SHALL make the purpose of each setting clear. | A new user can change the number format and badge color within 30 seconds of opening the popup for the first time. |
| REQ-NFR-032 | P2 | Badge text SHALL be **selectable and copyable** via standard text selection (click-drag or double-click). | User can double-click a badge to select its text, then Cmd+C to copy. |

---

## 4. Technical Requirements

### 4.1 Platform & Compatibility

| ID | Priority | Requirement | Acceptance Criteria | Design Ref |
|---|---|---|---|---|
| REQ-TR-001 | P0 | The extension SHALL use Chrome Extension **Manifest V3**. | `manifest.json` contains `"manifest_version": 3`. | [04-changelog DCL-002](./04-change-log.md) |
| REQ-TR-002 | P0 | The extension SHALL target **Chrome 120+** (Manifest V3 stable baseline). | Extension installs and functions on Chrome 120. No deprecated MV2 APIs used. | [05-usage §1.1](./05-usage-guide.md) |
| REQ-TR-003 | P0 | The content script SHALL be injected on `https://app.rocketlane.com/*` only. | `manifest.json` `content_scripts.matches` is `["https://app.rocketlane.com/*"]`. Extension does not inject on any other domain. | [02-design §2](./02-technical-design.md) |

### 4.2 Architecture

| ID | Priority | Requirement | Acceptance Criteria | Design Ref |
|---|---|---|---|---|
| REQ-TR-010 | P0 | The extension SHALL be implemented in **TypeScript** and compiled to JavaScript for distribution. | All source files in `src/` are `.ts`. `dist/` contains compiled `.js`. | [04-changelog DCL-005](./04-change-log.md) |
| REQ-TR-011 | P0 | The extension SHALL use **esbuild** (or equivalent simple bundler) to compile TypeScript. | `npm run build` produces a loadable extension in `dist/`. No runtime dependencies. | [02-design §10](./02-technical-design.md) |
| REQ-TR-012 | P0 | DOM observation SHALL use the **MutationObserver API** with a settle-rescan pattern. | A `MutationObserver` is instantiated observing `document.body` with `childList: true, subtree: true`. Rescan cycles self-terminate after a configurable settle timeout. | [04-changelog DCL-004](./04-change-log.md) |
| REQ-TR-013 | P0 | The content script, service worker, and popup SHALL communicate via **Chrome message passing** (`chrome.runtime.sendMessage` / `chrome.runtime.onMessage`). | No direct function calls between execution contexts. All cross-context communication uses the Chrome messaging API. | [02-design §5](./02-technical-design.md) |
| REQ-TR-014 | P1 | The extension SHALL implement an **in-memory cache** (L1) to store extracted task IDs for the duration of the page session. | Cache hit for a previously resolved task ID avoids any re-extraction. Cache is cleared on page navigation. | [02-design §7](./02-technical-design.md) |

### 4.3 DOM Selectors

| ID | Priority | Requirement | Acceptance Criteria | Design Ref |
|---|---|---|---|---|
| REQ-TR-020 | P0 | DOM selectors SHALL be organized into **priority tiers** (Tier 1: data attributes/testids, Tier 2: semantic HTML/ARIA, Tier 3: class names) with automatic fallthrough. | If a Tier 1 selector fails to match, Tier 2 is attempted, then Tier 3. Selector tier used is logged in debug mode. | [03-analysis §5](./03-rocketlane-analysis.md) |
| REQ-TR-021 | P0 | All DOM selectors SHALL be centralized in a single `selectors.ts` module. No selectors SHALL be hardcoded inline in other modules. | `grep` for CSS selectors in non-selector files returns zero results. | [05-usage §3.1](./05-usage-guide.md) |
| REQ-TR-022 | P2 | Advanced users SHALL be able to override default selectors via the popup configuration UI. | A custom selector entered in the popup's advanced settings is used instead of the built-in selector for that element type. | [03-analysis §5.2](./03-rocketlane-analysis.md) |

### 4.4 Injected DOM

| ID | Priority | Requirement | Acceptance Criteria | Design Ref |
|---|---|---|---|---|
| REQ-TR-030 | P0 | All injected elements SHALL use the `tixnum-` CSS class prefix to avoid collision with RocketLane's styles. | Every element created by the extension has at least one class starting with `tixnum-`. | [02-design §4.2](./02-technical-design.md) |
| REQ-TR-031 | P0 | Injected badge styles SHALL be scoped and SHALL NOT use `!important` except for the `.tixnum-hidden` display override. | CSS audit shows `!important` only on `.tixnum-hidden { display: none !important; }`. | [02-design §4.3](./02-technical-design.md) |
| REQ-TR-032 | P0 | The extension SHALL NOT modify any existing RocketLane DOM elements. It SHALL only **add** new elements and **read** existing ones. | Source code audit confirms no `removeChild`, `replaceChild`, `innerHTML` assignment, or attribute modification on non-TixNum elements. | [01-overview §6](./01-solution-overview.md) |

---

## 5. Constraints

| ID | Priority | Constraint | Implication |
|---|---|---|---|
| REQ-CR-001 | P0 | RocketLane's DOM structure is **undocumented and subject to change** without notice. | All selectors are fragile. The extension must be designed for graceful degradation when selectors break. |
| REQ-CR-002 | P0 | RocketLane is a **React SPA** — DOM elements are created, destroyed, and re-created by React's reconciliation engine. | MutationObserver will fire frequently. Badge injection must be idempotent. Navigation detection must be explicit. |
| REQ-CR-003 | P0 | Chrome Manifest V3 **does not support persistent background pages** — only event-driven service workers. | No in-memory state survives service worker termination. All persistent state must use `chrome.storage`. |
| REQ-CR-004 | P1 | RocketLane may enforce **Content Security Policy (CSP) headers** that restrict inline scripts or MAIN world injection. | Network interception via MAIN world `fetch` patching may be blocked. Must test CSP during Discovery Phase and have fallback strategies. |
| REQ-CR-005 | P0 | Chrome Web Store requires **Manifest V3** for new submissions. MV2 extensions are no longer accepted. | No path to using MV2-only APIs (e.g., blocking `webRequest` with response body access). |
| REQ-CR-006 | P0 | The extension SHALL NOT make any external API calls. | All extraction must happen from data already present in the page. This is a user experience requirement, not a technical limitation. |

---

## 6. Discovery Requirements (Pre-Implementation)

These requirements define what must be known **before** implementation begins. They produce deliverables, not software.

| ID | Priority | Requirement | Deliverable | Design Ref |
|---|---|---|---|---|
| REQ-DR-001 | P0 | The actual DOM structure of RocketLane's **List View** task rows SHALL be documented, including element tags, class names, data attributes, and anchor hrefs. | Completed Discovery Checklist §Task List View with screenshots. | [03-analysis §4.1](./03-rocketlane-analysis.md) |
| REQ-DR-002 | P0 | The actual DOM structure of RocketLane's **Kanban View** cards SHALL be documented. | Completed Discovery Checklist §Kanban View with screenshots. | [03-analysis §4.1](./03-rocketlane-analysis.md) |
| REQ-DR-003 | P0 | The actual DOM structure of RocketLane's **Task Detail** modal/panel SHALL be documented. | Completed Discovery Checklist §Task Detail View with screenshots. | [03-analysis §4.1](./03-rocketlane-analysis.md) |
| REQ-DR-004 | P0 | RocketLane's **internal network request patterns** when loading task data SHALL be documented (endpoints, methods, response shapes). This is critical for the Network Interception strategy. | Completed Discovery Checklist §Network Analysis with sample payloads. | [03-analysis §4.1](./03-rocketlane-analysis.md) |
| REQ-DR-005 | P0 | RocketLane's **URL patterns** for project views, task lists, task details, and kanban views SHALL be documented. | Table of URL patterns mapped to view types with example URLs. | [03-analysis §4.1](./03-rocketlane-analysis.md) |
| REQ-DR-006 | P0 | RocketLane's **CSP headers** SHALL be inspected to determine whether MAIN world script injection is viable for network interception. | Recorded CSP header values and a viability assessment for `fetch` patching. | [03-analysis §4.1](./03-rocketlane-analysis.md) |
| REQ-DR-007 | P1 | Whether task elements contain **React fiber** props with task ID data SHALL be determined. | Yes/No with evidence (console output of `__reactFiber$` inspection). | [03-analysis §4.1](./03-rocketlane-analysis.md) |

---

## 7. Out of Scope (v1.0)

The following are explicitly **not** requirements for v1.0. They are documented here to prevent scope creep and inform future planning.

| Item | Rationale for Exclusion |
|---|---|
| **API key configuration or REST API fallback** | Adds user friction; extraction should work without any credentials. Moved to "possible future enhancement" if primary strategies prove insufficient. |
| Task creation or modification via the extension | Extension is read-only; no write operations on RocketLane data. |
| Integration with external systems (Jira, Slack, GitHub) | Complexity; separate extension or integration concern. |
| Task search or filter by ticket number | Requires DOM manipulation of RocketLane's search/filter UI; high fragility. |
| Multi-browser support (Firefox, Safari, Edge) | Chrome-first strategy. Firefox MV3 support is still maturing. Revisit post-v1.0. |
| Gantt/Timeline view badge injection | SVG/canvas-based rendering requires fundamentally different injection approach. |
| Copy-to-clipboard on badge click | Desirable UX enhancement but not core functionality. Candidate for v1.1. |
| Composite ticket format with project prefix | Requires resolving project name/code alongside task ID. Candidate for v1.1. |
| Custom CSS injection by users | Over-engineering for v1.0; the provided config options cover common needs. |
| Offline operation | Extension inherently requires a loaded RocketLane page; offline mode is meaningless. |

---

## 8. Requirement Traceability Matrix

Maps requirements to the design document and component that fulfills them.

| Requirement | Design Doc | Implementing Component |
|---|---|---|
| REQ-FR-001..004 | 02-technical-design §4 | `src/content/injector.ts` |
| REQ-FR-005 | 03-rocketlane-analysis §2 | `src/content/extractors/*` |
| REQ-FR-006 | 02-technical-design §4.2 | `src/content/injector.ts` |
| REQ-FR-007 | 02-technical-design §9 | `src/content/observer.ts` |
| REQ-FR-010..015 | 02-technical-design §3 | `src/content/extractors/*` |
| REQ-FR-020..027 | 02-technical-design §6 | `src/popup/*`, `src/shared/config.ts` |
| REQ-FR-030..032 | 02-technical-design §6 | `src/shared/config.ts` |
| REQ-NFR-001..004 | 02-technical-design §4.1 | `src/content/observer.ts`, `src/content/injector.ts` |
| REQ-NFR-010..013 | 01-solution-overview §6 | All components (defensive coding) |
| REQ-NFR-020..024 | 01-solution-overview §6 | `manifest.json`, all components |
| REQ-NFR-030..032 | 05-usage-guide §2 | `src/popup/*`, `src/content/styles.css` |
| REQ-TR-001..003 | 02-technical-design §2 | `public/manifest.json` |
| REQ-TR-010..014 | 02-technical-design §1, §5, §7 | Build config, all `src/` modules |
| REQ-TR-020..022 | 03-rocketlane-analysis §5 | `src/content/selectors.ts` |
| REQ-TR-030..032 | 02-technical-design §4 | `src/content/injector.ts`, `src/content/styles.css` |
| REQ-DR-001..007 | 03-rocketlane-analysis §4 | N/A (pre-implementation deliverables) |

---

*Next: [Solution Overview](./01-solution-overview.md)*  
*Index: [README](./README.md)*
