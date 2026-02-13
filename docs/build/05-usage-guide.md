# TixNum for RocketLane — Usage & Development Guide

> **Status:** Design Phase  
> **Version:** 0.2.0-design  
> **Last Updated:** 2026-02-13  
> **Parent:** [Solution Overview](./01-solution-overview.md)

---

## Zero-Config Philosophy

This extension works **immediately after installation** with no setup required. There are no API keys to configure, no accounts to create, no credentials to enter. Just install and go.

---

## 1. Development Setup

### 1.1 Prerequisites

| Tool | Version | Purpose |
|---|---|---|
| Node.js | >= 18.x | Runtime for build tools (development only) |
| npm or pnpm | Latest | Package management |
| Chrome | >= 120 | Extension testing target |
| TypeScript | >= 5.x | Source language |
| esbuild | >= 0.19.x | TypeScript compiler/bundler |

**Note:** Node.js and esbuild are only needed during development to compile TypeScript. The extension itself runs as plain JavaScript in Chrome with zero runtime dependencies.

### 1.2 Project Initialization

```bash
# Clone the repository
git clone <repository-url>
cd tixnum-rocketlane

# Install dependencies
npm install

# Start development build (with watch mode)
npm run dev

# Production build
npm run build
```

### 1.3 Loading the Extension in Chrome

1. Run `npm run build` to generate the `dist/` directory
2. Open Chrome → Navigate to `chrome://extensions/`
3. Enable **Developer mode** (toggle in top-right)
4. Click **Load unpacked** → Select the `dist/` directory
5. The TixNum icon should appear in the Chrome toolbar
6. Navigate to `https://app.rocketlane.com` to verify injection

### 1.4 Development Workflow

```
┌─────────────────┐
│ Edit TypeScript  │
│ source files     │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ npm run build   │ (or `npm run watch` for auto-rebuild)
│ esbuild → dist/ │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Reload extension │ (chrome://extensions → ↻ button)
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Refresh          │
│ RocketLane tab   │
└─────────────────┘
```

**Important:** Chrome extensions don't hot-reload. After rebuilding:
- Content script changes require a page refresh
- Service worker changes require extension reload (↻ button) + page refresh
- Popup changes are visible on re-open

Use `npm run watch` to auto-rebuild on file changes, but you still need to manually reload the extension/page.

## 2. Configuration Guide

### 2.1 Popup UI Settings

The extension popup provides the following settings:

| Setting | Type | Default | Description |
|---|---|---|---|
| **Enable TixNum** | Toggle | ON | Master switch for badge display |
| **Number Format** | Text input | `#%id` | Format template. `%id` is replaced with the task ID |
| **Badge Color** | Color picker | `#5e6c84` | Badge text color |
| **Bold Numbers** | Toggle | ON | Whether badge text is bold |
| **Show on List View** | Toggle | ON | Display badges in list view |
| **Show on Kanban View** | Toggle | ON | Display badges on kanban cards |
| **Show on Task Detail** | Toggle | ON | Display badge in task detail panel |
| **Excluded Projects** | Text area | (empty) | Comma-separated project IDs to exclude |
| **Debug Mode** | Toggle | OFF | Show extraction diagnostics overlay |

**Note:** There are no API key settings. The extension extracts task IDs entirely from data RocketLane already loads — no credentials required.

### 2.2 Number Format Examples

| Format String | Task ID `201` | Output |
|---|---|---|
| `#%id` | 201 | `#201` |
| `RL-%id` | 201 | `RL-201` |
| `TASK-%id` | 201 | `TASK-201` |
| `[%id]` | 201 | `[201]` |
| `%id` | 201 | `201` |

## 3. Architecture for Maintainers

### 3.1 Key Files

| File | Responsibility | When to Modify |
|---|---|---|
| `src/content/selectors.ts` | RocketLane DOM selectors | When RocketLane updates break element selection |
| `src/content/extractors/*.ts` | ID extraction strategies | When extraction logic needs updating |
| `src/content/injector.ts` | Badge creation and insertion | When badge display needs changing |
| `src/content/observer.ts` | MutationObserver config | When observation tuning is needed |
| `src/content/cache.ts` | In-memory task ID cache | When caching behavior needs tuning |
| `src/shared/config.ts` | Configuration schema | When adding new settings |
| `public/manifest.json` | Extension permissions & metadata | When permissions or targeting changes |

### 3.2 Selector Maintenance

**This is the most likely maintenance task.** When RocketLane updates their frontend:

1. Open RocketLane in Chrome with DevTools
2. Inspect the task elements that are no longer getting badges
3. Identify the new selector (class, data attribute, or structure)
4. Update `src/content/selectors.ts` with the new selector
5. Add the old selector as a Tier 2/3 fallback (don't remove old selectors unless they cause false positives)
6. Rebuild and test

### 3.3 Adding a New View

To add badge injection for a new RocketLane view (e.g., Gantt timeline):

1. **Discover:** Use DevTools to inspect the new view's DOM structure
2. **Add selectors:** Create new selector entries in `selectors.ts`
3. **Add config toggle:** Add a `showOnGanttView` option to `TixNumConfig`
4. **Update injector:** Add view-specific injection logic if the badge insertion point differs
5. **Update observer:** Ensure MutationObserver detects the new view's DOM changes
6. **Update popup:** Add the toggle to the popup UI
7. **Test:** Verify badges appear correctly and don't interfere with view functionality

## 4. Testing Strategy

### 4.1 Unit Tests (Jest or Vitest)

```
tests/
├── extractors/
│   ├── dom-extractor.test.ts
│   ├── url-extractor.test.ts
│   └── network-extractor.test.ts
├── injector.test.ts
├── config.test.ts
├── observer.test.ts
└── shared/
    └── formatting.test.ts
```

**What to unit test:**
- Extraction functions with mocked DOM elements
- URL parsing against known RocketLane URL patterns
- Number formatting with various format strings
- Config serialization/deserialization
- Cache TTL and invalidation logic

**What NOT to unit test:**
- Actual Chrome API calls (mock `chrome.*`)
- Full DOM rendering (use E2E for that)

### 4.2 E2E Tests (Playwright)

```typescript
// Example E2E test
test('badge appears on task list view', async ({ page }) => {
  // Load extension
  // Navigate to RocketLane task list
  // Wait for tasks to render
  // Assert .tixnum-badge elements exist
  // Assert badge text matches expected format
});
```

**Note:** E2E testing of Chrome extensions with Playwright requires the `--disable-extensions-except` and `--load-extension` flags.

### 4.3 Manual Testing Checklist

```markdown
## Manual Test Checklist

### Basic Functionality
- [ ] Badges appear on List View tasks
- [ ] Badges appear on Kanban View cards
- [ ] Badge appears on Task Detail panel
- [ ] Badges update when switching between views
- [ ] Badges survive SPA navigation (no page reload)
- [ ] Badges don't duplicate after rapid navigation

### Configuration
- [ ] Toggle ON/OFF hides/shows badges immediately
- [ ] Number format changes apply without reload
- [ ] Color changes apply immediately
- [ ] Bold toggle applies immediately
- [ ] Project exclusion works correctly
- [ ] Settings persist across browser restart

### Edge Cases
- [ ] Extension works after Chrome update
- [ ] Extension works after RocketLane deploy (check weekly)
- [ ] No console errors from the extension
- [ ] No visible layout shift when badges inject
- [ ] Performance: no noticeable slowdown with 100+ tasks
- [ ] Handles empty task lists gracefully
- [ ] Handles tasks with very long names
```

## 5. Chrome Web Store Submission

### 5.1 Submission Checklist

| Item | Requirement |
|---|---|
| Manifest valid | `manifest.json` passes Chrome validation |
| Icons | 16x16, 32x32, 48x48, 128x128 PNG |
| Screenshots | Min 1, max 5; 1280x800 or 640x400 |
| Description | < 132 chars for short; < 16k chars for detailed |
| Privacy policy | Required (can be a simple GitHub page) |
| Permission justification | Justify each permission in the submission form |
| Category | Productivity > Workflow & Planning |

### 5.2 Privacy Policy Template

```markdown
# TixNum for RocketLane — Privacy Policy

TixNum for RocketLane does not collect, store, or transmit any personal data.

## Data Handling
- **User Configuration:** Stored locally in Chrome's sync storage. Never transmitted to third parties.
- **API Key:** If provided by the user, used exclusively to communicate with RocketLane's API (api.rocketlane.com). Never transmitted elsewhere.
- **Task Data:** Cached locally for performance. Never transmitted to third parties.
- **Analytics:** None. No telemetry, tracking, or usage data is collected.

## Permissions
- **storage:** Store user preferences
- **tabs:** Detect navigation for SPA support
- **activeTab:** Access current tab URL
- **host_permissions (app.rocketlane.com):** Inject content scripts
- **host_permissions (api.rocketlane.com):** Fetch task data (if API key configured)
```

## 6. Troubleshooting

### 6.1 Common Issues

| Symptom | Likely Cause | Resolution |
|---|---|---|
| No badges appear | Selectors outdated (RocketLane update) | Enable Debug Mode; check console for `[TixNum]` logs; update selectors |
| Badges duplicate | Idempotency check failing | Check if `.tixnum-badge` class is being stripped by React re-render |
| Badges disappear on navigation | SPA navigation not detected | Check NavigationDetector; verify history API patch |
| "API Error" in debug overlay | Invalid API key or rate limit | Verify API key in settings; check rate limit headers |
| Extension icon greyed out | Not on RocketLane domain | Navigate to `app.rocketlane.com` |
| Console errors from extension | Various | Check `chrome://extensions` for error logs |

### 6.2 Debug Mode

When Debug Mode is enabled, the extension:
- Logs all extraction attempts to the browser console with `[TixNum]` prefix
- Shows a floating overlay with:
  - Number of task elements found
  - Number of successful ID extractions
  - Active extraction strategy
  - Cache hit/miss ratio
  - Last scan timestamp

---

*Previous: [Change Log](./04-change-log.md)*  
*Back to: [README](./README.md)*
