# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

TixNum for RocketLane is a **Chrome Extension** (Manifest V3) that injects task ticket number badges onto RocketLane task elements across List View, Kanban View, and Task Detail panels. It follows a **zero-config, zero-API** design: works immediately after installation with no API keys, credentials, or setup. Task IDs are extracted entirely from data RocketLane already loads into the browser.

**Current status: Design phase only (v0.2.0-design).** No source code exists yet. The repository contains comprehensive design documentation in `docs/build/`. Implementation is blocked on a **Discovery Phase** — live DOM inspection of `app.rocketlane.com` to validate extraction hypotheses and determine actual selectors.

## Technology Stack

- **Chrome Manifest V3** extension targeting Chrome 120+
- **TypeScript 5.x** compiled with **esbuild** (no runtime dependencies)
- **chrome.storage.sync** for configuration
- **Jest/Vitest** (unit) + **Playwright** (E2E) for testing
- Plain CSS with `.tixnum-` namespace prefix

## Commands (planned, not yet implemented)

```bash
npm install          # Install dev dependencies
npm run dev          # Development build with watch mode
npm run build        # Production build → dist/
npm run test         # Unit tests
npm run test:e2e     # E2E tests (Playwright)
npm run lint         # Lint TypeScript
```

Load the extension: `chrome://extensions/` → Developer mode → Load unpacked → select `dist/`.

## Build Methodology

This project uses the **Ralph Loop** methodology for iterative development.

- **Tickets:** `/instruction/TICKETS.md` — ordered ticket breakdown by phase
- **Prompt:** `/instruction/PROMPT.md` — ralph-loop build instructions with per-ticket success criteria
- **Archive:** `/archive/` — completed ticket descriptions moved here after completion

## Architecture

Two execution contexts (no service worker):

1. **Content Script** (`src/content/`) — DOM observer, ID extraction, badge injection
2. **Popup UI** (`src/popup/`) — Configuration interface (no API key fields)
3. **Shared Modules** (`src/shared/`) — Config schema, types, constants

Config flow: Popup writes to `chrome.storage.sync` -> Content script reads via `chrome.storage.onChanged`.

### ID Extraction Pipeline (3-strategy, first-success-wins)

1. **DOM Extraction** — `data-*` attributes, `href` links, React fiber props
2. **Network Interception** — Cache task data from RocketLane's internal API responses
3. **URL Parsing** — Extract IDs from browser URL (task detail views)

### Key Patterns

- **Settle-rescan MutationObserver** — 150ms scan interval, 2500ms settle timeout, 50ms debounce (handles React SPA re-renders)
- **Idempotent badge injection** — Check for existing `.tixnum-badge` before creating
- **SPA navigation detection** — History API patches (`pushState`/`replaceState`), URL polling (500ms), `popstate` listener
- **Tiered selector resilience** — Tier 1: data attributes → Tier 2: semantic HTML → Tier 3: class names
- **CSS namespacing** — All injected elements use `.tixnum-` class prefix to avoid host page collisions

## Design Documentation

All design docs are in `docs/build/`:

| File | Content |
|------|---------|
| `00-requirements.md` | Formal requirements with priorities and acceptance criteria |
| `01-solution-overview.md` | Architecture, platform analysis, scope, risk assessment |
| `02-technical-design.md` | Component architecture, extraction pipeline, manifest config, caching |
| `03-rocketlane-analysis.md` | Platform analysis, DOM discovery protocol (§4 = blocking pre-implementation checklist), selector resilience |
| `04-change-log.md` | Design decisions with rationale and alternatives considered |
| `05-usage-guide.md` | Dev setup, config, testing strategy, selector maintenance, Chrome Web Store submission |

## Critical Constraints

- **Zero external API calls** — Extension observes only what RocketLane already loads
- **`storage` is the only Chrome permission** (plus host permission for `app.rocketlane.com`)
- **No service worker** — Eliminated from design; config handled directly via `chrome.storage.sync`
- **Discovery Phase is blocking** — Actual DOM selectors, data attributes, and network patterns are hypothetical until validated against live `app.rocketlane.com` (see `03-rocketlane-analysis.md §4`)

## Reference Extension

Design is modeled after [Trello Card Numbers Plus](https://github.com/Balastrong/trello-card-numbers-plus), adapting its MutationObserver settle-rescan, config-driven rendering, and idempotent injection patterns. RocketLane differs in that task IDs are not natively visible in the DOM, requiring the multi-strategy extraction pipeline.
