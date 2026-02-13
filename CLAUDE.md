# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

TixNum for RocketLane is a **Chrome Extension** (Manifest V3) that injects task ticket number badges onto RocketLane task elements across List View, Kanban View, and Task Detail drawer panels. It follows a **zero-config, zero-API** design: works immediately after installation with no API keys, credentials, or setup. Task IDs are extracted entirely from data RocketLane already loads into the browser.

**Current status: Implemented (v1.0.0).** The extension is fully functional with badge injection on all three views, configurable format tokens, and support for custom RocketLane domains (white-labeled portals).

## Technology Stack

- **Chrome Manifest V3** extension targeting Chrome 120+
- **TypeScript 5.x** compiled with **esbuild** (no runtime dependencies)
- **chrome.storage.sync** for configuration
- **Vitest** (unit) + **Playwright** (E2E with chromium) for testing
- Plain CSS with `.tixnum-` namespace prefix

## Commands

```bash
npm install          # Install dev dependencies
npm run build        # Production build → dist/
npm run build:dev    # Development build (no minification, with sourcemaps)
npm run watch        # Development build with watch mode
npm run test         # Unit tests (Vitest)
npm run test:e2e     # E2E tests (Playwright with real extension loading)
npm run lint         # Lint TypeScript (ESLint)
```

Load the extension: `chrome://extensions/` → Developer mode → Load unpacked → select `dist/`.

## Build Methodology

This project uses the **Ralph Loop** methodology for iterative development.

- **Tickets:** `/instruction/TICKETS.md` — ordered ticket breakdown by phase
- **Prompt:** `/instruction/PROMPT.md` — ralph-loop build instructions with per-ticket success criteria
- **Archive:** `/archive/` — completed ticket descriptions moved here after completion

## Architecture

Three execution contexts (no service worker):

1. **Content Script** (`src/content/index.ts`, isolated world) — Domain check, interval-based scanning, badge injection
2. **Network Interceptor** (`src/content/network-interceptor.ts`, MAIN world) — Fetch patch for API response interception
3. **Popup UI** (`src/popup/`) — Configuration interface (no API key fields)

Shared modules in `src/shared/` (types, config, constants) are used by all contexts.

Config flow: Popup writes to `chrome.storage.sync` → Content script reads via `chrome.storage.onChanged`.

### Domain & Permissions Model

RocketLane supports white-labeled domains (e.g. `subdomain.customdomain.com`), so the manifest uses `https://*/*` for `host_permissions` and `content_scripts.matches`. **This is intentional** — custom domains cannot be known at install time. Security is enforced at the script level:

- **Content script** (`index.ts`): Exits immediately in `init()` if `isDomainMatch(config)` fails. Only `app.rocketlane.com` (default) or the user-configured custom domain activate the extension.
- **Network interceptor** (`network-interceptor.ts`): Auto-activates only on `*.rocketlane.com`. For custom domains, it waits for a `tixnum-activate` postMessage from the content script (which has already verified the domain).
- **postMessage listener** (`network-extractor.ts`): Validates `event.origin === window.location.origin` before processing any messages.

### ID Extraction Pipeline (3-strategy, first-success-wins)

1. **DOM Extraction** — `row-id`, `data-row-key`, `id` attributes and `href` links
2. **Network Interception** — Cache task name-to-ID mappings from RocketLane's internal API responses
3. **URL Parsing** — Extract task IDs from browser URL (task detail views)

### Badge Format Tokens

Default format: `%client-%shortid`. Available tokens:
- `%id` — Full task ID (e.g. `32420505`)
- `%shortid` — Last 4 digits, zero-padded (e.g. `0505`)
- `%client` — First word of the client/company name from the page header

### Key Patterns

- **Interval-based scanning** — 500ms initial delay, then `setInterval(scan, 1000)` every second. AG Grid's constant DOM mutations made MutationObserver too noisy, so a simple interval is used instead.
- **Idempotent badge injection** — Check for existing `.tixnum-badge` before creating
- **SPA navigation detection** — URL polling (500ms) + `popstate` listener. History API patching is not used because the content script runs in the isolated world.
- **Tiered selector resilience** — Tier 1: data attributes → Tier 2: semantic HTML → Tier 3: class names
- **CSS namespacing** — All injected elements use `.tixnum-` class prefix to avoid host page collisions

### Supported Views

| View | Row Selector | Name Selector | ID Source |
|------|-------------|---------------|-----------|
| List (AG Grid) | `div[role="row"][row-id]` | `span[data-cy^="grid.task-title."]` | `row-id` attribute |
| Kanban | `[class*="Kanban_taskWrapper"]` | `[data-cy="task-card-title"] div[title]` | Element `id` attribute |
| Drawer subtasks | `tr[data-row-key]` | `div[data-cy="tasks.section-task.name"]` | `data-row-key` attribute |

Note: The drawer's main task title is a `<textarea>` element and cannot have a badge injected.

## Design Documentation

All design docs are in `docs/build/`:

| File | Content |
|------|---------|
| `00-requirements.md` | Formal requirements with priorities and acceptance criteria |
| `01-solution-overview.md` | Architecture, platform analysis, scope, risk assessment |
| `02-technical-design.md` | Component architecture, extraction pipeline, manifest config, caching |
| `03-rocketlane-analysis.md` | Platform analysis, DOM discovery, selector resilience |
| `04-change-log.md` | Design decisions with rationale and alternatives considered |
| `05-usage-guide.md` | Dev setup, config, testing strategy, selector maintenance |

## Critical Constraints

- **Zero external API calls** — Extension observes only what RocketLane already loads
- **`storage` is the only Chrome permission** (plus `https://*/*` host permission for custom domain support)
- **No service worker** — Config handled directly via `chrome.storage.sync`
- **Domain guard is mandatory** — Content script and network interceptor must both verify the domain before activating. The broad manifest permissions do NOT mean the extension should run on all sites.
