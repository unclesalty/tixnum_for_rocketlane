export interface SelectorConfig {
  tier1: string[];
  tier2: string[];
  tier3: string[];
}

export interface SelectorSet {
  taskRow: SelectorConfig;
  taskName: SelectorConfig;
  taskCard: SelectorConfig;
  taskCardName: SelectorConfig;
  taskDetailTitle: SelectorConfig;
  clientName: SelectorConfig;
  drawerContainer: SelectorConfig;
  drawerSubtaskRow: SelectorConfig;
  drawerSubtaskName: SelectorConfig;
}

// Validated selectors based on live RocketLane DOM inspection.
// RocketLane uses AG Grid for task list rendering.
export const SELECTORS: SelectorSet = {
  taskRow: {
    tier1: ['div[role="row"][row-id]'],
    tier2: ['.ag-row[row-id]'],
    tier3: [],
  },
  taskName: {
    tier1: ['span[data-cy^="grid.task-title."]'],
    tier2: ['.ag-group-value span[title]'],
    tier3: [],
  },
  taskCard: {
    // Kanban view — validated from live RocketLane DOM.
    // Card wrappers have numeric `id` attr and CSS-modules class with "Kanban_taskWrapper" prefix.
    tier1: ['[class*="Kanban_taskWrapper"]'],
    tier2: ['div[draggable="true"]:has([data-cy="task-card-title"])'],
    tier3: [],
  },
  taskCardName: {
    // Task title inside kanban card — div[title] inside the data-cy wrapper
    tier1: ['[data-cy="task-card-title"] div[title]'],
    tier2: ['[class*="task-card__Title-"]'],
    tier3: [],
  },
  clientName: {
    // Company/client name in project header
    tier1: ['a[href*="/accounts/"][href*="/overview"]'],
    tier2: ['[class*="CompanyName"]'],
    tier3: [],
  },
  taskDetailTitle: {
    tier1: ['[data-testid="task-detail-title"]'],
    tier2: ['[role="heading"]', '.task-detail-title'],
    tier3: ['.detail-title', '.modal-title'],
  },
  drawerContainer: {
    tier1: ['.ant-drawer-body'],
    tier2: ['.ant-drawer-content [role="dialog"]'],
    tier3: [],
  },
  drawerSubtaskRow: {
    // Subtask rows inside the Ant Design drawer — IDs in data-row-key.
    // Used with findAllElements on the drawer body container itself.
    tier1: ['tr[data-row-key]'],
    tier2: [],
    tier3: [],
  },
  drawerSubtaskName: {
    // Subtask name inside drawer table rows
    tier1: ['div[data-cy="tasks.section-task.name"]'],
    tier2: ['[class*="task-name-cell__TaskName"]'],
    tier3: [],
  },
};

function flattenTiers(selectorConfig: SelectorConfig): string[] {
  return [
    ...selectorConfig.tier1,
    ...selectorConfig.tier2,
    ...selectorConfig.tier3,
  ];
}

export function findElement(
  container: Element | Document,
  selectorConfig: SelectorConfig
): Element | null {
  for (const selector of flattenTiers(selectorConfig)) {
    try {
      const el = container.querySelector(selector);
      if (el) return el;
    } catch {
      // Invalid selector, skip
    }
  }
  return null;
}

// First-tier-wins: returns all elements matching the first successful selector.
export function findAllElements(
  container: Element | Document,
  selectorConfig: SelectorConfig
): Element[] {
  for (const selector of flattenTiers(selectorConfig)) {
    try {
      const elements = container.querySelectorAll(selector);
      if (elements.length > 0) return Array.from(elements);
    } catch {
      // Invalid selector, skip
    }
  }
  return [];
}
