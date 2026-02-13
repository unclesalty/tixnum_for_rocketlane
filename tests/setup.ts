import { vi } from 'vitest';

// Mock chrome.storage.sync
const storage: Record<string, unknown> = {};
const changeListeners: Array<(changes: Record<string, unknown>, area: string) => void> = [];

const chromeMock = {
  storage: {
    sync: {
      get: vi.fn(async (key: string) => {
        return { [key]: storage[key] };
      }),
      set: vi.fn(async (items: Record<string, unknown>) => {
        for (const [key, value] of Object.entries(items)) {
          const oldValue = storage[key];
          storage[key] = value;
          // Fire change listeners
          for (const listener of changeListeners) {
            listener(
              { [key]: { oldValue, newValue: value } },
              'sync'
            );
          }
        }
      }),
    },
    onChanged: {
      addListener: vi.fn((callback: (changes: Record<string, unknown>, area: string) => void) => {
        changeListeners.push(callback);
      }),
    },
  },
};

// @ts-expect-error — mocking global chrome object
globalThis.chrome = chromeMock;

export { storage, changeListeners, chromeMock };
