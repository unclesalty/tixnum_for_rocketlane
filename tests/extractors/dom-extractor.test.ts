import { describe, it, expect } from 'vitest';
import { extractFromDOM } from '../../src/content/extractors/dom-extractor';

describe('DOM Extractor', () => {
  it('extracts taskId from row-id attribute (AG Grid)', () => {
    const el = document.createElement('div');
    el.setAttribute('row-id', '32811099');

    const result = extractFromDOM(el);

    expect(result).toEqual({
      taskId: 32811099,
      source: 'data-attr',
      confidence: 'high',
    });
  });

  it('extracts taskId from data-task-id attribute', () => {
    const el = document.createElement('div');
    el.setAttribute('data-task-id', '201');

    const result = extractFromDOM(el);

    expect(result).toEqual({
      taskId: 201,
      source: 'data-attr',
      confidence: 'high',
    });
  });

  it('extracts taskId from data-testid attribute', () => {
    const el = document.createElement('div');
    el.setAttribute('data-testid', 'task-row-456');

    const result = extractFromDOM(el);

    expect(result).toEqual({
      taskId: 456,
      source: 'data-attr',
      confidence: 'high',
    });
  });

  it('extracts taskId from child anchor href', () => {
    const el = document.createElement('div');
    const link = document.createElement('a');
    link.setAttribute('href', '/projects/45/tasks/201');
    el.appendChild(link);

    const result = extractFromDOM(el);

    expect(result).toEqual({
      taskId: 201,
      source: 'href',
      confidence: 'high',
    });
  });

  it('extracts taskId from element itself if it is an anchor', () => {
    const el = document.createElement('a');
    el.setAttribute('href', '/task/789');

    const result = extractFromDOM(el);

    expect(result).toEqual({
      taskId: 789,
      source: 'href',
      confidence: 'high',
    });
  });

  it('returns null for elements with no extractable ID', () => {
    const el = document.createElement('div');
    el.textContent = 'Some task name';

    const result = extractFromDOM(el);

    expect(result).toBeNull();
  });

  it('returns null for elements with non-numeric data attributes', () => {
    const el = document.createElement('div');
    el.setAttribute('data-task-id', 'not-a-number');

    // Our regex looks for any digits, so 'not-a-number' has no digits
    // Wait, actually it does NOT have digits, so this should be null
    const result = extractFromDOM(el);
    expect(result).toBeNull();
  });

  it('extracts from data-rbd-draggable-id (kanban drag-drop)', () => {
    const el = document.createElement('div');
    el.setAttribute('data-rbd-draggable-id', 'task-303');

    const result = extractFromDOM(el);

    expect(result).toEqual({
      taskId: 303,
      source: 'data-attr',
      confidence: 'high',
    });
  });
});
