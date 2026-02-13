import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import {
  initNetworkExtractor,
  extractFromNetwork,
  clearNetworkCache,
  getNetworkCacheSize,
} from '../../src/content/extractors/network-extractor';

describe('Network Extractor', () => {
  beforeAll(() => {
    initNetworkExtractor();
  });

  beforeEach(() => {
    clearNetworkCache();
  });

  function postTaskData(tasks: Array<{ taskId: number; taskName: string }>) {
    // Dispatch a MessageEvent with correct origin (jsdom's postMessage doesn't set origin reliably)
    const event = new MessageEvent('message', {
      data: { source: 'tixnum-network', type: 'TASK_DATA', tasks },
      origin: window.location.origin,
    });
    window.dispatchEvent(event);
  }

  it('looks up taskId by exact task name after receiving data', async () => {
    postTaskData([
      { taskId: 201, taskName: 'Configure SSO integration' },
      { taskId: 202, taskName: 'Set up email templates' },
    ]);

    // Wait for message to be processed
    await new Promise((r) => setTimeout(r, 10));

    expect(getNetworkCacheSize()).toBeGreaterThan(0);

    const el = document.createElement('div');
    el.textContent = 'Configure SSO integration';

    const result = extractFromNetwork(el);

    expect(result).toEqual({
      taskId: 201,
      source: 'network',
      confidence: 'medium',
    });
  });

  it('returns null when no matching task name found', async () => {
    postTaskData([{ taskId: 201, taskName: 'Configure SSO integration' }]);
    await new Promise((r) => setTimeout(r, 10));

    const el = document.createElement('div');
    el.textContent = 'Unknown task name';

    const result = extractFromNetwork(el);

    expect(result).toBeNull();
  });

  it('clears cache correctly', async () => {
    postTaskData([{ taskId: 201, taskName: 'Some task' }]);
    await new Promise((r) => setTimeout(r, 10));

    expect(getNetworkCacheSize()).toBeGreaterThan(0);

    clearNetworkCache();

    expect(getNetworkCacheSize()).toBe(0);
  });

  it('returns null for empty text content', () => {
    const el = document.createElement('div');
    el.textContent = '';

    const result = extractFromNetwork(el);
    expect(result).toBeNull();
  });
});
