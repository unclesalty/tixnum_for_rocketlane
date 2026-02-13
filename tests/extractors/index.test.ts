import { describe, it, expect } from 'vitest';
import { extractTaskId } from '../../src/content/extractors/index';

describe('Extraction Pipeline', () => {
  it('returns DOM result first when available', () => {
    const el = document.createElement('div');
    el.setAttribute('data-task-id', '201');

    const result = extractTaskId(el);

    expect(result).not.toBeNull();
    expect(result!.taskId).toBe(201);
    expect(result!.source).toBe('data-attr');
  });

  it('returns null when no strategy succeeds', () => {
    const el = document.createElement('div');
    el.textContent = 'Random text';

    const result = extractTaskId(el);

    // URL extractor might return a result if jsdom window.location contains task pattern
    // In test environment, location is typically about:blank, so all should fail
    // The URL strategy checks window.location.href which in jsdom is some default
    expect(result).toBeNull();
  });

  it('prefers DOM extraction over network extraction', () => {
    const el = document.createElement('div');
    el.setAttribute('data-task-id', '100');
    el.textContent = 'Some task name';

    const result = extractTaskId(el);

    expect(result!.source).toBe('data-attr');
    expect(result!.taskId).toBe(100);
  });
});
