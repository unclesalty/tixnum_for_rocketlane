# TixNum for RocketLane — RocketLane Platform Analysis

> **Status:** Design Phase  
> **Version:** 0.1.0-design  
> **Last Updated:** 2026-02-13  
> **Parent:** [Technical Design](./02-technical-design.md)

---

## 1. Purpose

This document analyzes RocketLane's frontend application to determine viable strategies for extracting task identifiers. Since RocketLane's DOM structure is not publicly documented, this analysis combines:

- Known facts from RocketLane's public API documentation
- Inferences from RocketLane's help center documentation
- React SPA behavioral patterns
- A **mandatory Discovery Phase** protocol for live DOM reconnaissance

## 2. What We Know

### 2.1 RocketLane Application Facts

| Property | Value | Source |
|---|---|---|
| App URL | `https://app.rocketlane.com` | Public knowledge |
| Frontend Framework | React | Developer docs (widget system uses React components) |
| API Base URL | `https://api.rocketlane.com/api/1.0/` | [Developer docs](https://developer.rocketlane.com/docs/overview) |
| API Auth | Header-based (`api-key: <key>`) | [Developer docs](https://developer.rocketlane.com/docs/overview) |
| Task ID type | Numeric integer (e.g., `201`) | [API examples](https://developer.rocketlane.com/docs/examples) |
| Project ID type | Numeric integer (e.g., `201`) | [API examples](https://developer.rocketlane.com/docs/examples) |
| Task data model | `taskId`, `taskName`, `status`, `assignee`, `priority`, dates | API reference |
| Task views | List, Kanban, Gantt, Detail modal | [Help center](https://help.rocketlane.com/support/solutions/67000387995) |
| Chrome extension | **None exists** | Research confirmed |
| Integrations | Jira, Slack, Salesforce, HubSpot, Zapier, Workato | [Integrations page](https://www.rocketlane.com/integrations) |

### 2.2 RocketLane API Task Data Model

From the API documentation and examples, a task object contains:

```json
{
  "taskId": 201,
  "taskName": "Configure SSO integration",
  "projectId": 201,
  "status": {
    "value": 2,
    "label": "In progress"
  },
  "assignee": {
    "emailId": "john@example.com",
    "userId": 201,
    "firstName": "John",
    "lastName": "Doe"
  },
  "priority": "HIGH",
  "startDate": "2023-03-28",
  "dueDate": "2023-04-15",
  "effort": 8,
  "progress": 42,
  "createdAt": 1681319726000,
  "updatedAt": 1681319726000
}
```

**Key observation:** The `taskId` is the canonical identifier we want to display. It is a simple numeric integer, which aligns with a clean display format like `#201` or `RL-201`.

### 2.3 Project Response Data Model

```json
{
  "projectId": 201,
  "projectName": "Acme onboarding",
  "status": { "value": 2, "label": "In progress" },
  "customer": {
    "companyId": 201,
    "companyName": "Acme Inc"
  },
  "owner": {
    "emailId": "john@example.com",
    "userId": 201,
    "firstName": "John",
    "lastName": "Doe"
  },
  "progressPercentage": 42
}
```

## 3. What We Don't Know (Requires Discovery)

The following unknowns **must be resolved through live DOM inspection** before implementation can begin:

### 3.1 DOM Structure Questions

| # | Question | Why It Matters | Discovery Method |
|---|---|---|---|
| D1 | What HTML element wraps each task row in List View? | Defines the injection target | DevTools inspect on task list |
| D2 | Do task elements have `data-*` attributes containing task IDs? | Enables Strategy 1 (DOM extraction) | DevTools attribute inspection |
| D3 | Do task elements have `href` links containing task IDs? | Enables Strategy 1 (href parsing) | DevTools inspect on task name |
| D4 | What CSS class or selector uniquely identifies a task row? | Defines `MutationObserver` filter & `querySelectorAll` target | DevTools inspect |
| D5 | What CSS class/selector identifies the task name text element? | Defines badge insertion point | DevTools inspect |
| D6 | Does the Kanban card element differ from the List row element? | May need separate selector sets per view | DevTools inspect both views |
| D7 | Does task detail modal/panel have a distinct container? | Enables badge on detail view | DevTools inspect open task |
| D8 | Are there `data-testid` attributes (common in React apps)? | High-confidence selectors | DevTools attribute search |

### 3.2 Network Behavior Questions

| # | Question | Why It Matters | Discovery Method |
|---|---|---|---|
| N1 | What API endpoints does RocketLane call when loading a task list? | Enables Strategy 2 (network interception) | DevTools Network tab |
| N2 | Do internal API responses include `taskId` fields? | Confirms network strategy viability | DevTools Network response inspection |
| N3 | Is data loaded via GraphQL, REST, or a custom protocol? | Affects intercept approach | DevTools Network tab |
| N4 | Are responses paginated? | Affects cache strategy | DevTools Network tab |
| N5 | Does the internal API use the same `taskId` as the public API? | Ensures ID consistency | Compare internal vs public API responses |
| N6 | Does RocketLane use WebSockets for real-time updates? | May need WebSocket interception | DevTools Network tab (WS filter) |

### 3.3 URL Structure Questions

| # | Question | Why It Matters | Discovery Method |
|---|---|---|---|
| U1 | What is the URL pattern for a project's task list? | Enables project context extraction | Navigate and observe URL |
| U2 | What is the URL pattern when a task detail is opened? | May contain `taskId` in URL/hash | Navigate and observe URL |
| U3 | Does the URL change on Kanban view vs List view? | View type detection | Navigate and observe URL |
| U4 | Are task IDs present in URL hash fragments? | Alternative extraction path | Navigate and observe URL |

## 4. Discovery Phase Protocol

Before any code is written, a structured DOM reconnaissance must be performed. This is the **most critical pre-implementation activity**.

### 4.1 Discovery Checklist

```markdown
## Discovery Phase Checklist

### Prerequisites
- [ ] Active RocketLane account with at least one project containing 5+ tasks
- [ ] Chrome browser with DevTools accessible
- [ ] Network tab recording enabled (preserve log)

### Task List View Discovery
- [ ] Navigate to a project's task list
- [ ] Record the URL pattern: ____________________________
- [ ] Open DevTools → Elements panel
- [ ] Right-click a task row → Inspect
- [ ] Record the task row element tag and classes: ____________________________
- [ ] Record all `data-*` attributes on the task row: ____________________________
- [ ] Check for `data-testid` attribute: ____________________________
- [ ] Check for anchor `<a>` tags within the task row
- [ ] Record `href` value of task link: ____________________________
- [ ] Does `href` contain a numeric ID? Yes/No: ____
- [ ] Record the task name text element tag and classes: ____________________________
- [ ] Record the task name text element's parent: ____________________________
- [ ] Take a screenshot of the Elements panel showing task row structure

### Task Detail View Discovery
- [ ] Click on a task to open its detail view
- [ ] Record URL change (if any): ____________________________
- [ ] Does URL contain a task ID? Yes/No: ____
- [ ] Record the detail container element: ____________________________
- [ ] Record the task title element: ____________________________

### Kanban View Discovery
- [ ] Switch to Kanban view
- [ ] Record URL change: ____________________________
- [ ] Right-click a card → Inspect
- [ ] Record the card element tag and classes: ____________________________
- [ ] Record all `data-*` attributes on the card: ____________________________
- [ ] Are card elements different from list row elements? Yes/No: ____

### Network Analysis
- [ ] Clear Network tab → Reload the task list page
- [ ] Record all XHR/Fetch requests to rocketlane.com:
  - [ ] Request 1: Method ___ URL ___ Response contains taskId? ___
  - [ ] Request 2: Method ___ URL ___ Response contains taskId? ___
  - [ ] (continue for all task-related requests)
- [ ] Is the data source REST, GraphQL, or other? ____
- [ ] Record a sample task object from the response: ____________________________

### React Fiber Analysis (Advanced)
- [ ] In DevTools Console, select a task element ($0)
- [ ] Run: Object.keys($0).filter(k => k.startsWith('__react'))
- [ ] Record React fiber key names: ____________________________
- [ ] Run: $0[Object.keys($0).find(k => k.startsWith('__reactFiber'))]?.memoizedProps
- [ ] Does memoizedProps contain a task ID? Yes/No: ____
- [ ] Record relevant prop names: ____________________________
```

### 4.2 Expected DOM Patterns (Hypotheses)

Based on React SPA conventions and RocketLane's architecture, we hypothesize these DOM patterns. Each must be validated during Discovery:

**Hypothesis H1: Task rows have data attributes**
```html
<!-- Likely List View task row -->
<div class="task-row" data-task-id="201" data-project-id="45">
  <div class="task-name">
    <a href="/projects/45/tasks/201">Configure SSO integration</a>
  </div>
  <div class="task-assignee">John Doe</div>
  <div class="task-status">In progress</div>
</div>
```

**Hypothesis H2: Task rows use React drag-and-drop IDs**
```html
<!-- Kanban card with react-beautiful-dnd -->
<div data-rbd-draggable-id="task-201" data-rbd-draggable-context-id="0">
  <div class="card-content">
    <span class="card-title">Configure SSO integration</span>
  </div>
</div>
```

**Hypothesis H3: Task IDs embedded in React fiber props**
```javascript
// Accessing React internals (fragile but possible)
taskElement.__reactFiber$abc123.memoizedProps.task.id // => 201
```

**Hypothesis H4: Tasks loaded via internal REST endpoint**
```
GET https://app.rocketlane.com/api/internal/projects/45/tasks
Response: { tasks: [{ id: 201, name: "Configure SSO...", ... }] }
```

## 5. Selector Resilience Strategy

RocketLane's DOM **will** change over time. Our selector strategy must be layered:

### 5.1 Selector Priority Tiers

```typescript
interface SelectorConfig {
  // Tier 1: Most stable (data attributes set by RocketLane for testing/accessibility)
  tier1: {
    taskRow: string;      // e.g., '[data-testid="task-row"]'
    taskName: string;     // e.g., '[data-testid="task-name"]'
    taskCard: string;     // e.g., '[data-testid="kanban-card"]'
  };

  // Tier 2: Moderately stable (semantic HTML, ARIA roles)
  tier2: {
    taskRow: string;      // e.g., 'tr[role="row"]', 'li.task-item'
    taskName: string;     // e.g., '.task-name', '[role="link"]'
    taskCard: string;     // e.g., '.kanban-card'
  };

  // Tier 3: Fragile (class names that may change with builds)
  tier3: {
    taskRow: string;      // e.g., '.css-1a2b3c', '.sc-abc123'
    taskName: string;
    taskCard: string;
  };
}

function findElement(container: Element, tiers: string[]): Element | null {
  for (const selector of tiers) {
    try {
      const el = container.querySelector(selector);
      if (el) return el;
    } catch {
      // Invalid selector, skip
    }
  }
  return null;
}
```

### 5.2 Selector Configuration (User-Overridable)

For advanced users, the extension should allow custom selectors via the popup settings. This enables:
- Immediate user-side fixes when RocketLane updates break selectors
- Community-shared selector configurations
- Testing new selectors without extension updates

```typescript
// In TixNumConfig
interface AdvancedConfig {
  customSelectors?: {
    taskRow?: string;
    taskName?: string;
    taskCard?: string;
    taskDetailTitle?: string;
  };
}
```

## 6. Trello vs RocketLane: Architectural Comparison

### 6.1 Why Trello Is Easy

Trello's architecture made the card number extension trivial:

1. **IDs exist in the DOM** — Each card's short ID is rendered as a `<span>` with a `hide` class. The extension literally just unhides it.
2. **Stable selectors** — Trello uses `data-testid` attributes explicitly for third-party/testing consumption.
3. **URL contains card ID** — Opening a card shows `trello.com/c/SHORTID/card-name`.
4. **Simple DOM structure** — Lists → Cards is a flat hierarchy.

### 6.2 Why RocketLane Is Hard

RocketLane presents several challenges the Trello extension didn't face:

| Challenge | Detail | Impact |
|---|---|---|
| **No visible IDs** | Task IDs are not rendered in the DOM at all | Cannot simply "unhide" — must inject |
| **Unknown DOM structure** | No public documentation on DOM patterns | Requires live Discovery Phase |
| **React SPA** | Virtual DOM reconciliation causes frequent DOM mutations | Observer must be more sophisticated |
| **Multiple view types** | List, Kanban, Gantt, Detail all have different structures | Need multiple selector sets |
| **No guaranteed data attributes** | May not have `data-testid` or `data-task-id` | May need to fall back to network/API |
| **API key required** | Fallback strategy needs user configuration | Increases setup friction |
| **Enterprise application** | May have CSP headers blocking script injection | Requires testing; may need `MAIN` world |

### 6.3 Adaptation Strategy

Given these differences, our adaptation from the Trello model:

| Trello Pattern | RocketLane Adaptation |
|---|---|
| Read existing DOM attribute | **Multi-strategy extraction pipeline** (DOM → Network → URL → API) |
| Single `data-testid` selector | **Tiered selector strategy** with fallbacks |
| Board-level exclusion | **Project-level exclusion** |
| Card short ID format | **Configurable prefix format** (`#%id`, `RL-%id`, `PROJ-%id`) |
| Simple MutationObserver | **Enhanced observer with React-aware filtering** |
| No API calls needed | **Optional API enrichment** with auth configuration |

## 7. Network Interception Deep Dive

### 7.1 What to Intercept

When a user navigates to a task list in RocketLane, the React app fetches task data from the server. We want to capture this data before (or as) it renders.

**Expected request patterns to look for during Discovery:**

```
GET  /api/internal/tasks?projectId=45&page=1&size=50
GET  /api/v1/projects/45/tasks
GET  /graphql  (body: { query: "{ tasks(projectId: 45) { id name ... } }" })
POST /api/internal/query  (generic query endpoint)
```

### 7.2 Interception Architecture

```
┌─────────────────────────────────────────────┐
│           RocketLane React App               │
│                                              │
│   fetch('/api/internal/tasks')               │
│        │                                     │
│        ▼                                     │
│   ┌──────────────────┐                      │
│   │ Patched fetch()  │ ◀── TixNum MAIN      │
│   │                  │     world script      │
│   │ 1. Call original │                      │
│   │ 2. Clone response│                      │
│   │ 3. Parse JSON    │                      │
│   │ 4. Extract taskIds│                     │
│   │ 5. Store in cache│                      │
│   └────────┬─────────┘                      │
│            │                                 │
│            ▼                                 │
│   (Original response continues to React)     │
│                                              │
└─────────────────────────────────────────────┘
         │
         │ postMessage (task data)
         ▼
┌─────────────────────────────────────────────┐
│      Content Script (ISOLATED world)         │
│                                              │
│  Receives task data → Updates taskCache      │
│  MutationObserver triggers → Match tasks     │
│  Inject badges with cached taskIds           │
│                                              │
└─────────────────────────────────────────────┘
```

### 7.3 MAIN World vs ISOLATED World

If network interception is needed, we require two content scripts:

```json
{
  "content_scripts": [
    {
      "matches": ["https://app.rocketlane.com/*"],
      "js": ["content/network-interceptor.js"],
      "world": "MAIN",
      "run_at": "document_start"
    },
    {
      "matches": ["https://app.rocketlane.com/*"],
      "js": ["content/index.js"],
      "css": ["content/styles.css"],
      "run_at": "document_idle"
    }
  ]
}
```

Communication between MAIN world and ISOLATED world uses `window.postMessage`:

```typescript
// MAIN world script
window.postMessage({
  source: 'tixnum-network',
  type: 'TASK_DATA',
  tasks: extractedTasks
}, '*');

// ISOLATED world script
window.addEventListener('message', (event) => {
  if (event.data?.source === 'tixnum-network') {
    taskCache.update(event.data.tasks);
  }
});
```

## 8. Matching Strategy: Task Name → Task ID

When we have task data from the API/network but need to match it to DOM elements, we use the task name as the matching key:

```typescript
function matchTaskToElement(element: Element, taskCache: Map<string, TaskEntry>): TaskEntry | null {
  const textContent = element.textContent?.trim();
  if (!textContent) return null;

  // Exact match first
  const exactMatch = taskCache.get(textContent);
  if (exactMatch) return exactMatch;

  // Normalized match (handle whitespace, case)
  const normalized = textContent.toLowerCase().replace(/\s+/g, ' ');
  for (const [name, task] of taskCache) {
    if (name.toLowerCase().replace(/\s+/g, ' ') === normalized) {
      return task;
    }
  }

  // Partial match (task name starts with DOM text or vice versa)
  for (const [name, task] of taskCache) {
    if (normalized.startsWith(name.toLowerCase()) || name.toLowerCase().startsWith(normalized)) {
      return task;
    }
  }

  return null;
}
```

**Risks of text matching:**
- Duplicate task names across projects
- Truncated task names in the DOM
- Encoding differences (entities, special characters)
- Performance with large task lists

**Mitigation:** This is strictly a fallback strategy. DOM attributes and network interception are strongly preferred.

---

*Previous: [Technical Design](./02-technical-design.md)*  
*Next: [Change Log](./04-change-log.md)*
