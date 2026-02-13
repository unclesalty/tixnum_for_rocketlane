# TixNum for RocketLane — Design Documentation

> **Chrome Extension for Displaying Task Ticket Numbers in RocketLane**

---

## Overview

TixNum for RocketLane is a Chrome Extension that injects visible task ticket number badges onto RocketLane task elements across List View, Kanban View, and Task Detail panels. 

### Zero-Config, Zero-API Design

**This extension works immediately after installation with no setup required.** There are no API keys to configure, no credentials to enter, no accounts to create.

Task IDs are derived entirely from data that RocketLane already loads into the browser:
- DOM attributes on task elements
- Intercepted network responses (observing what RocketLane fetches)
- URL patterns (for task detail views)

**No external API calls are made.** This maximizes user experience and eliminates friction.

**Reference Extension:** [Trello Card Numbers Plus](https://chromewebstore.google.com/detail/trello-card-numbers-plus/ncibjlmfhjcjnphnpphgphbflpdpliei) ([source](https://github.com/Balastrong/trello-card-numbers-plus))

---

## Documentation Index

| # | Document | Description |
|---|---|---|
| 0 | [Requirements](./00-requirements.md) | Formal functional, non-functional, technical, and discovery requirements with priorities and acceptance criteria |
| 1 | [Solution Overview](./01-solution-overview.md) | High-level architecture, platform analysis, scope definition, risk assessment |
| 2 | [Technical Design](./02-technical-design.md) | Component architecture, manifest config, extraction pipeline, DOM observation, message passing, caching |
| 3 | [RocketLane Analysis](./03-rocketlane-analysis.md) | Platform analysis, DOM discovery protocol, selector resilience strategy, network interception deep dive |
| 4 | [Change Log](./04-change-log.md) | Design decisions record with rationale and alternatives considered |
| 5 | [Usage Guide](./05-usage-guide.md) | Development setup, configuration, testing strategy, maintenance procedures, Chrome Web Store submission |

---

## Key Architecture Decisions

| Decision | Choice | Rationale |
|---|---|---|
| **API Calls** | **None** | Zero-config UX; no API keys required; observe don't request |
| Manifest | V3 | Required for Chrome Web Store; modern security model |
| Language | TypeScript | Type safety; matches reference extension |
| ID Extraction | 3-tier pipeline (DOM → Network → URL) | Client-side only; no external requests |
| DOM Observation | Settle-rescan MutationObserver | Proven pattern from Trello extension; handles React SPA |
| Configuration | `chrome.storage.sync` | Cross-device sync; event-driven updates |
| Telemetry | None | Privacy-first; enterprise-friendly |

## Critical Path

```
 ┌─────────────────────────────────────────────────┐
 │              DISCOVERY PHASE (Blocking)          │
 │                                                  │
 │  Live DOM inspection of app.rocketlane.com to    │
 │  validate extraction hypotheses and determine    │
 │  actual selectors, data attributes, and network  │
 │  request patterns.                               │
 │                                                  │
 │  See: 03-rocketlane-analysis.md §4               │
 └───────────────────────┬─────────────────────────┘
                         │
            ┌────────────┼────────────┐
            ▼            ▼            ▼
    ┌──────────┐  ┌──────────┐  ┌──────────┐
    │ Content  │  │ Service  │  │  Popup   │
    │ Script   │  │ Worker   │  │  UI      │
    │ Impl.    │  │ Impl.    │  │ Impl.    │
    └────┬─────┘  └────┬─────┘  └────┬─────┘
         │             │             │
         └─────────────┼─────────────┘
                       ▼
               ┌──────────────┐
               │ Integration  │
               │ Testing      │
               └──────┬───────┘
                      ▼
               ┌──────────────┐
               │ Chrome Web   │
               │ Store Submit │
               └──────────────┘
```

## Technology Stack

| Component | Technology |
|---|---|
| Extension Manifest | Chrome Manifest V3 |
| Source Language | TypeScript 5.x |
| Build System | esbuild (dev-time only; no runtime deps) |
| Storage | chrome.storage.sync |
| Testing | Jest/Vitest (unit) + Playwright (E2E) |
| Styling | Plain CSS (namespaced) |
| API Target | RocketLane REST API v1.0 |

## Status

- [x] Requirements defined (v0.2: Zero-API architecture)
- [x] Solution Overview complete
- [x] Technical Design complete
- [x] RocketLane Analysis complete
- [x] Design Decisions documented
- [x] Usage & Development Guide complete
- [ ] **Discovery Phase** (BLOCKING — requires RocketLane access)
- [ ] Implementation
- [ ] Testing
- [ ] Chrome Web Store submission

---

*Design documentation created 2026-02-13*
