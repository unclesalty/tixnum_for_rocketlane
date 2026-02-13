# TixNum for RocketLane — Design Change Log

> **Status:** Design Phase  
> **Version:** 0.2.0-design  
> **Last Updated:** 2026-02-13

---

## Change Log Format

Each entry records a design decision, its rationale, alternatives considered, and the outcome.

---

## 2026-02-13 — Initial Design Phase

### DCL-001: Extension Name — "TixNum for RocketLane"

**Decision:** Name the extension "TixNum for RocketLane" (short for Ticket Number).

**Rationale:** 
- Clear, descriptive — communicates purpose immediately
- Short enough for Chrome Web Store display
- "TixNum" is unique/searchable; unlikely to collide with existing extensions
- Follows the pattern of "X for Y" (e.g., "Grammarly for Chrome")

**Alternatives Considered:**
- "RocketLane Task Numbers" — too generic
- "RL Card Numbers Plus" — too derivative of Trello extension
- "RocketLane Ticket IDs" — acceptable but less memorable

---

### DCL-002: Manifest V3 (Not V2)

**Decision:** Use Chrome Extension Manifest V3.

**Rationale:**
- Manifest V2 is deprecated; Chrome Web Store no longer accepts MV2 submissions
- MV3 provides stronger security model with service workers instead of persistent background pages
- The reference Trello extension already uses MV3
- Aligns with Chrome's long-term extension platform direction

**Trade-offs:**
- MV3 restricts `webRequestBlocking` (affects network interception strategy)
- Service workers have no persistent state (requires careful cache management)
- Some APIs differ from MV2 examples in existing documentation

---

### DCL-003: Three-Strategy Extraction Pipeline (No API)

**Decision:** Implement a three-tier extraction pipeline (DOM → Network Interception → URL) with **no external API calls**.

**Rationale:**
- RocketLane's DOM structure is unknown and may not contain task IDs at all
- No single extraction method is guaranteed to work
- Layered approach provides resilience against RocketLane updates
- **API calls add user friction** (API key provisioning) and should be avoided

**Alternatives Considered:**
- API-only approach — **rejected**: requires API key; adds 100-500ms latency; depends on rate limits; creates user friction
- DOM-only approach — fastest but may not work if IDs aren't in the DOM
- Network-only approach — works well but requires MAIN world injection (security concerns)
- Four-tier with API fallback — **rejected in v0.2**: API friction outweighs benefit

**Decision Matrix:**

| Strategy | Latency | Reliability | Setup Cost | Fragility |
|---|---|---|---|---|
| DOM attributes | ~0ms | Unknown | None | Medium (selector changes) |
| Network intercept | ~0ms | High (if data exists) | None | Low (API shape stable) |
| URL parsing | ~0ms | Medium (detail view only) | None | Low (URL patterns stable) |
| ~~REST API~~ | ~~100-500ms~~ | ~~High~~ | ~~API key config~~ | ~~Low~~ |

**v0.2 Update:** REST API strategy removed from scope. The data we need is already in the browser — RocketLane fetches it to render the UI. Making redundant API calls adds friction without benefit.

---

### DCL-004: Settle-Rescan MutationObserver Pattern

**Decision:** Adopt the Trello extension's "settle-rescan" MutationObserver pattern with tuned parameters for React.

**Rationale:**
- Proven pattern: the Trello extension has worked reliably with this approach for 3+ years
- Handles React's batch DOM updates gracefully
- Self-limiting: stops scanning after DOM settles
- Debouncing prevents performance degradation during rapid updates

**Parameters (tuned for React):**
- Scan interval: 150ms (vs Trello's 100ms — slightly less aggressive)
- Settle timeout: 2500ms (vs Trello's 2000ms — React hydration takes longer)
- Attribute filter: `['class', 'data-testid', 'aria-expanded', 'href']`

**Alternatives Considered:**
- Single scan on mutation — misses intermediate states during React reconciliation
- Continuous polling — wasteful; performance concern
- React DevTools protocol — too complex; not available in extension context

---

### DCL-005: TypeScript Over JavaScript

**Decision:** Implement the extension in TypeScript.

**Rationale:**
- The reference Trello extension uses TypeScript
- Type safety prevents common DOM manipulation errors
- Better IDE support for refactoring (important as selectors change)
- Interfaces for message passing protocol prevent schema drift

**Build Tool:** esbuild — fast, minimal config, no runtime dependencies. Simpler than Vite for this use case since Chrome extensions don't benefit from HMR (manual reload required anyway).

---

### DCL-006: chrome.storage.sync for Configuration

**Decision:** Store all user configuration in `chrome.storage.sync`.

**Rationale:**
- Cross-device sync (user's settings follow them across machines)
- Chrome-managed encryption at rest
- Same approach as the reference Trello extension
- Event-driven: `chrome.storage.onChanged` enables live config reload
- 100KB limit is more than sufficient for our config object

**Alternatives Considered:**
- `chrome.storage.local` — no cross-device sync
- `localStorage` — not accessible from service worker; no sync
- IndexedDB — overkill for simple config; no sync

---

### DCL-007: No Service Worker for Simple Config; Service Worker for API Proxy

**Decision:** The service worker's primary roles are API proxying and cache management. It does not manage UI state.

**Rationale:**
- Separation of concerns: content script handles DOM, service worker handles network
- Service worker lifecycle is event-driven; state should not be relied upon
- API keys should be sent from the service worker (not content script) to avoid exposure in page context
- Cache management benefits from service worker's cross-tab persistence

---

### DCL-008: Project Exclusion (Not Board Exclusion)

**Decision:** Support project-level exclusion rather than board-level exclusion.

**Rationale:**
- RocketLane's hierarchy is Projects → Tasks (not Boards → Lists → Cards like Trello)
- Users may want to disable ticket numbers on specific projects (e.g., internal projects)
- Project IDs are stable identifiers available from the URL

---

### DCL-009: Mandatory Discovery Phase Before Implementation

**Decision:** Require a structured DOM reconnaissance phase before writing any implementation code.

**Rationale:**
- The entire extraction strategy depends on RocketLane's actual DOM structure
- Guessing selectors wastes time and produces brittle code
- A formal checklist ensures systematic coverage of all views
- Discovery findings feed directly into the selector configuration
- This is the **highest-risk item** in the entire design

**Deliverable:** A completed Discovery Checklist (see [03-rocketlane-analysis.md](./03-rocketlane-analysis.md) §4) with screenshots and recorded selectors.

---

### DCL-010: Idempotent Badge Injection

**Decision:** All badge injection operations are idempotent — calling `injectBadge()` on an element that already has a badge updates it rather than duplicating.

**Rationale:**
- The settle-rescan pattern calls the injection function repeatedly
- React may re-render task elements, triggering re-injection
- Without idempotency, users would see multiplying badge elements
- The Trello extension uses this exact pattern (check for existing element by class)

**Implementation:** Check for `.tixnum-badge` child before creating a new element.

---

### DCL-011: No Analytics / No Telemetry

**Decision:** The extension collects zero usage data, analytics, or telemetry.

**Rationale:**
- Privacy-first design (same as reference extension)
- Simpler privacy policy for Chrome Web Store submission
- No server infrastructure needed
- User trust — enterprise users deploying this may have strict data policies

---

### DCL-012: Scoped v1.0 — List, Kanban, and Detail Views Only

**Decision:** Limit v1.0 to three views: List, Kanban, and Task Detail. Gantt/Timeline is deferred.

**Rationale:**
- List and Kanban are the primary task views (P0)
- Task Detail is naturally surfaced when clicking a task (P1)
- Gantt/Timeline has a fundamentally different DOM structure (SVG-based or canvas)
- Reducing scope accelerates initial release and user feedback

---

---

### DCL-013: Zero-Config, Zero-API Architecture

**Decision:** The extension SHALL NOT require any API keys, authentication tokens, or user credentials. All extraction happens client-side by observing data RocketLane already loads.

**Rationale:**
- **User Experience:** "Install and it works" is infinitely better than "install, find API settings, generate key, paste key, save"
- **Trust:** Users don't need to trust the extension with their RocketLane credentials
- **Security:** No credentials stored = no credentials leaked
- **Reliability:** No dependence on API rate limits, endpoint changes, or authentication flows
- **Performance:** Observed data is instant; API calls add latency

**Trade-offs:**
- If RocketLane's DOM has no task IDs AND network interception fails due to CSP, we have no fallback
- Discovery Phase becomes more critical — must confirm extraction viability before committing to implementation

**Mitigation:** The Discovery Phase (REQ-DR-004, REQ-DR-006) will validate that task IDs are obtainable via DOM or network interception. If neither works, we will revisit this decision — but the bar for adding API dependency should be very high.

---

## Pending Decisions

| ID | Topic | Blocked On |
|---|---|---|
| DCL-P01 | Final selector configuration | Discovery Phase results |
| DCL-P02 | MAIN world requirement for network interception | Discovery Phase: CSP header analysis |
| DCL-P03 | Clipboard copy behavior on badge click | UX decision post-v1.0 |
| DCL-P04 | Composite ticket format (e.g., `PROJ-123` with project prefix) | User research |

---

*Previous: [RocketLane Analysis](./03-rocketlane-analysis.md)*  
*Next: [Usage Guide](./05-usage-guide.md)*
