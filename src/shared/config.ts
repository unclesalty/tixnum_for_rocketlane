import { TixNumConfig, DEFAULT_CONFIG } from './types';

const STORAGE_KEY = 'tixnum_config';

export async function loadConfig(): Promise<TixNumConfig> {
  try {
    const result = await chrome.storage.sync.get(STORAGE_KEY);
    const stored = result[STORAGE_KEY];
    if (stored && typeof stored === 'object') {
      return { ...DEFAULT_CONFIG, ...stored };
    }
  } catch {
    // Storage unavailable or malformed — use defaults
  }
  return { ...DEFAULT_CONFIG };
}

export async function saveConfig(partial: Partial<TixNumConfig>): Promise<void> {
  const current = await loadConfig();
  const merged = { ...current, ...partial };
  await chrome.storage.sync.set({ [STORAGE_KEY]: merged });
}

export function onConfigChanged(callback: (config: TixNumConfig) => void): void {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && changes[STORAGE_KEY]) {
      const newValue = changes[STORAGE_KEY].newValue;
      if (newValue && typeof newValue === 'object') {
        callback({ ...DEFAULT_CONFIG, ...newValue });
      }
    }
  });
}
