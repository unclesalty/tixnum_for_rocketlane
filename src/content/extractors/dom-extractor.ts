import { ExtractionResult } from '../../shared/types';

// RocketLane uses AG Grid — task IDs live in the `row-id` attribute on row elements.
// Attributes where any embedded digits are likely a task ID
const TASK_ID_ATTRS = ['row-id', 'data-row-key', 'data-task-id', 'data-id'];
// Attributes that require exact numeric match or task-related pattern
const TASK_ID_PATTERN_ATTRS = ['data-testid', 'data-rbd-draggable-id'];
// Generic `id` — only accept purely numeric values (e.g. Kanban card ids)
const GENERIC_ID_ATTRS = ['id'];
const EMBEDDED_DIGIT_PATTERN = /(\d+)/;
const EXACT_DIGIT_PATTERN = /^(\d+)$/;
const TASK_ATTR_PATTERN = /task[_-]?\w*?[_-]?(\d+)/i;
const HREF_TASK_PATTERN = /tasks?\/(\d+)/;

function extractTaskIdFromHref(href: string): number | null {
  const match = href.match(HREF_TASK_PATTERN);
  return match ? parseInt(match[1], 10) : null;
}

export function extractFromDOM(element: Element): ExtractionResult | null {
  // Priority 1a: Task-specific data attributes (accept any embedded digits)
  for (const attr of TASK_ID_ATTRS) {
    const value = element.getAttribute(attr);
    if (value) {
      const match = value.match(EMBEDDED_DIGIT_PATTERN);
      if (match) {
        return { taskId: parseInt(match[1], 10), source: 'data-attr', confidence: 'high' };
      }
    }
  }

  // Priority 1b: Generic data attributes (require exact numeric value or task-related pattern)
  for (const attr of TASK_ID_PATTERN_ATTRS) {
    const value = element.getAttribute(attr);
    if (value) {
      const exactMatch = value.match(EXACT_DIGIT_PATTERN);
      if (exactMatch) {
        return { taskId: parseInt(exactMatch[1], 10), source: 'data-attr', confidence: 'high' };
      }
      const taskMatch = value.match(TASK_ATTR_PATTERN);
      if (taskMatch) {
        return { taskId: parseInt(taskMatch[1], 10), source: 'data-attr', confidence: 'high' };
      }
    }
  }

  // Priority 1c: Generic `id` attribute — exact numeric match only
  for (const attr of GENERIC_ID_ATTRS) {
    const value = element.getAttribute(attr);
    if (value) {
      const exactMatch = value.match(EXACT_DIGIT_PATTERN);
      if (exactMatch) {
        return { taskId: parseInt(exactMatch[1], 10), source: 'data-attr', confidence: 'high' };
      }
    }
  }

  // Priority 2: Anchor href parsing (element itself, then child links)
  const selfHref = element.getAttribute('href');
  if (selfHref) {
    const taskId = extractTaskIdFromHref(selfHref);
    if (taskId !== null) {
      return { taskId, source: 'href', confidence: 'high' };
    }
  }

  for (const link of element.querySelectorAll('a[href]')) {
    const href = link.getAttribute('href');
    if (href) {
      const taskId = extractTaskIdFromHref(href);
      if (taskId !== null) {
        return { taskId, source: 'href', confidence: 'high' };
      }
    }
  }

  return null;
}
