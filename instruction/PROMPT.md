# PROMPT.md — Ralph Loop Build Instructions

> **Project:** TixNum for RocketLane
> **Methodology:** Ralph Loop (iterative Claude Code execution)
> **Tickets:** See `/instruction/TICKETS.md`
> **Design Docs:** See `/docs/build/`
> **Archive:** Move completed ticket descriptions to `/archive/`

---

## Instructions

You are building **TixNum for RocketLane**, a Chrome Extension (Manifest V3) that injects task ticket number badges onto RocketLane task elements. The extension uses a zero-config, zero-API architecture — no API keys, no external network requests.

### How to Work

1. Read `/instruction/TICKETS.md` to find the next uncompleted ticket (first `[ ]` status)
2. Mark the ticket as `[~]` (in progress) in TICKETS.md
3. Complete the ticket according to its description and acceptance criteria
4. Run relevant checks (build, lint, test) to verify the ticket passes
5. Mark the ticket as `[x]` (complete) in TICKETS.md
6. Copy the completed ticket's description to `/archive/` as `TIX-{number}.md`
7. Move to the next ticket
8. When ALL tickets are complete, output the completion promise

### Architecture Summary

- **2 execution contexts only:** Content Script + Popup (no service worker)
- **Config flow:** Popup writes to `chrome.storage.sync` -> Content script reads via `chrome.storage.onChanged`
- **Extraction pipeline:** DOM attributes -> Network interception -> URL parsing (first success wins)
- **Observer pattern:** MutationObserver with settle-rescan (150ms interval, 2500ms settle, 50ms debounce)
- **Badge injection:** Idempotent — check for existing `.tixnum-badge` before creating
- **All CSS classes prefixed with `tixnum-`**
- **Zero runtime dependencies** — only dev dependencies for build tooling

### Key Constraints

- No outbound network requests from the extension
- No service worker (removed from design)
- No `fs-extra` — use Node built-in `fs` for build script
- No `!important` in CSS except `.tixnum-hidden`
- No hardcoded CSS selectors outside `src/content/selectors.ts`
- All injected DOM elements use `tixnum-` class prefix
- Extension only modifies DOM by *adding* elements, never modifying RocketLane's DOM

### Documentation Lookup

- Use Context7 (`resolve-library-id` then `query-docs`) for Chrome Extension MV3 APIs, esbuild, and Vitest documentation
- Fall back to web search if Context7 doesn't have what you need
- Design docs in `docs/build/` contain detailed specifications for each component

### Phase 9: Final Quality Gates

When you reach Phase 9 tickets, run these plugins/tools:

- **TIX-090:** Use the `code-simplifier` agent (code minimizer) on all `src/` files
- **TIX-091:** Use the `/code-review` skill on the codebase
- **TIX-092:** Perform security analysis: grep for dangerous patterns (dynamic code execution, innerHTML assignments, outbound fetch/XHR calls not in the interceptor, credential storage). Verify manifest permissions are minimal.
- **TIX-093:** Use Context7 to verify Chrome MV3 APIs, esbuild config, and Vitest setup against latest docs
- **TIX-094:** Run `npm run build && npm run lint && npm run test` — all must pass

---

## Success Criteria Per Ticket

Each ticket must meet its acceptance criteria in TICKETS.md. Additionally:

### Phase 0 — Design Cleanup
- **TIX-001 success:** `grep -ri "api.key\|api-key\|api_key\|apikey\|api.rocketlane\|API proxy\|api rate" docs/build/` returns zero results
- **TIX-002 success:** `grep -ri "service-worker\|service_worker\|messaging\.ts" docs/build/` returns zero results (excluding changelog historical references)

### Phase 1 — Project Scaffolding
- **TIX-010 success:** `npm install` exits 0 AND `npx tsc --noEmit` exits 0
- **TIX-011 success:** `npm run build` exits 0 AND `ls dist/content/index.js dist/popup/popup.js` exits 0
- **TIX-012 success:** `cat dist/manifest.json | python3 -c "import sys,json; m=json.load(sys.stdin); assert m['manifest_version']==3; print('MANIFEST OK')"` prints "MANIFEST OK"
- **TIX-013 success:** `ls public/icons/icon_16.png public/icons/icon_32.png public/icons/icon_48.png public/icons/icon_128.png` exits 0

### Phase 2 — Shared Types & Config
- **TIX-020 success:** `npx tsc --noEmit` exits 0 AND `grep -l "TixNumConfig" src/shared/types.ts` returns a match
- **TIX-021 success:** `npx tsc --noEmit` exits 0 AND `grep -l "loadConfig\|saveConfig\|onConfigChanged" src/shared/config.ts` returns matches
- **TIX-022 success:** `grep -l "TIXNUM_BADGE_CLASS\|SCAN_INTERVAL_MS" src/shared/constants.ts` returns matches

### Phase 3 — Content Script Core
- **TIX-030 success:** `npx tsc --noEmit` exits 0 AND `grep -l "findElement\|SelectorConfig" src/content/selectors.ts` returns matches
- **TIX-031 success:** `npx tsc --noEmit` exits 0 AND file `src/content/extractors/dom-extractor.ts` exists
- **TIX-032 success:** `npx tsc --noEmit` exits 0 AND file `src/content/extractors/url-extractor.ts` exists
- **TIX-033 success:** `npx tsc --noEmit` exits 0 AND files `src/content/extractors/network-extractor.ts` AND `src/content/network-interceptor.ts` exist
- **TIX-034 success:** `npx tsc --noEmit` exits 0 AND `grep -l "extractTaskId" src/content/extractors/index.ts` returns a match
- **TIX-035 success:** `npx tsc --noEmit` exits 0 AND `grep -l "TaskCache" src/content/cache.ts` returns a match

### Phase 4 — Observer & Injector
- **TIX-040 success:** `npx tsc --noEmit` exits 0 AND `grep -l "DOMObserver\|MutationObserver" src/content/observer.ts` returns matches
- **TIX-041 success:** `npx tsc --noEmit` exits 0 AND `grep -l "injectBadge\|removeBadges\|formatTicketNumber" src/content/injector.ts` returns matches
- **TIX-042 success:** `grep -l "tixnum-badge\|tixnum-hidden" src/content/styles.css` returns matches
- **TIX-043 success:** `npx tsc --noEmit` exits 0 AND `grep -l "NavigationDetector" src/content/navigation.ts` returns a match

### Phase 5 — Entry Point
- **TIX-050 success:** `npm run build` exits 0 AND `ls dist/content/index.js` exits 0

### Phase 6 — Popup UI
- **TIX-060 success:** Files `src/popup/popup.html` AND `src/popup/popup.css` exist AND `npm run build` exits 0
- **TIX-061 success:** `npm run build` exits 0 AND `grep -l "chrome.storage" src/popup/popup.ts` returns a match

### Phase 7 — Testing
- **TIX-070 success:** `npm run test` exits 0 (even with no test files, framework runs)
- **TIX-071 success:** `npm run test` exits 0 AND test files exist in `tests/`
- **TIX-072 success:** `npm run test` exits 0 AND all tests pass
- **TIX-073 success:** `npm run lint` exits 0

### Phase 8 — Integration & Polish
- **TIX-080 success:** `npm run build` exits 0 AND `npm run test` exits 0 AND `npm run lint` exits 0
- **TIX-081 success:** `grep -l "tixnum-debug" src/content/` returns at least one match

### Phase 9 — Final Quality Gates
- **TIX-090 success:** Code simplifier has been run on all src/ files
- **TIX-091 success:** Code review completed with no critical findings
- **TIX-092 success:** No dangerous patterns found in source. Manifest permissions verified minimal.
- **TIX-093 success:** Context7 docs consulted for Chrome MV3, esbuild, Vitest
- **TIX-094 success:** `npm run build && npm run lint && npm run test` all exit 0

---

## Completion Promise

When ALL tickets in TICKETS.md are marked `[x]` and all acceptance criteria are met, output:

<promise>TIXNUM BUILD COMPLETE</promise>

Do NOT output the promise tag until every ticket is complete and verified.

---

## Error Recovery

If a ticket fails:
1. Keep the ticket marked as `[~]`
2. Investigate the failure
3. Fix the issue
4. Re-verify the success criteria
5. Only mark `[x]` when the criteria pass

If you are blocked (e.g., need RocketLane access for TIX-080), mark the ticket as `[!]` and skip to the next unblocked ticket. Document the blocker in TICKETS.md.
