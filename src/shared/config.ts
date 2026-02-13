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

const HOSTNAME_PATTERN = /^[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?)+$/;
const COLOR_PATTERN = /^#[0-9a-fA-F]{3,8}$/;

function sanitizeConfig(config: TixNumConfig): TixNumConfig {
  const sanitized = { ...config };

  // Validate customDomain — must be a valid hostname with at least one dot
  if (sanitized.customDomain) {
    const trimmed = sanitized.customDomain.trim();
    if (trimmed && !HOSTNAME_PATTERN.test(trimmed)) {
      sanitized.customDomain = '';
    }
  }

  // Validate badgeColor — must be a hex color
  if (sanitized.badgeColor && !COLOR_PATTERN.test(sanitized.badgeColor)) {
    sanitized.badgeColor = DEFAULT_CONFIG.badgeColor;
  }

  // Limit numberFormat length
  if (sanitized.numberFormat && sanitized.numberFormat.length > 100) {
    sanitized.numberFormat = sanitized.numberFormat.slice(0, 100);
  }

  return sanitized;
}

export async function saveConfig(partial: Partial<TixNumConfig>): Promise<void> {
  const current = await loadConfig();
  const merged = sanitizeConfig({ ...current, ...partial });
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
