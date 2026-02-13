export interface SelectorConfig {
  tier1: string[];
  tier2: string[];
  tier3: string[];
}

export interface SelectorSet {
  taskRow: SelectorConfig;
  taskName: SelectorConfig;
  taskCard: SelectorConfig;
  taskDetailTitle: SelectorConfig;
}

// Best-guess selectors based on design doc hypotheses.
// These MUST be validated during the Discovery Phase against live RocketLane DOM.
export const SELECTORS: SelectorSet = {
  taskRow: {
    tier1: ['[data-testid="task-row"]', '[data-task-id]'],
    tier2: ['tr[role="row"]', 'li.task-item', '[role="listitem"]'],
    tier3: ['.task-row', '.task-list-item'],
  },
  taskName: {
    tier1: ['[data-testid="task-name"]', '[data-testid="task-title"]'],
    tier2: ['.task-name a', '[role="link"]'],
    tier3: ['.task-name', '.task-title'],
  },
  taskCard: {
    tier1: ['[data-testid="kanban-card"]', '[data-rbd-draggable-id]'],
    tier2: ['[role="article"]', '.kanban-card'],
    tier3: ['.card', '.board-card'],
  },
  taskDetailTitle: {
    tier1: ['[data-testid="task-detail-title"]'],
    tier2: ['[role="heading"]', '.task-detail-title'],
    tier3: ['.detail-title', '.modal-title'],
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
// Each tier is assumed to capture ALL elements of that type. Discovery Phase
// (TIX-080) must validate that each tier's selector is comprehensive.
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
