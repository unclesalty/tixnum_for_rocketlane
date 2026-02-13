import { describe, it, expect, beforeEach } from 'vitest';
import './setup';
import { loadConfig, saveConfig, onConfigChanged } from '../src/shared/config';
import { DEFAULT_CONFIG } from '../src/shared/types';
import { storage } from './setup';

describe('Config', () => {
  beforeEach(() => {
    // Clear storage
    for (const key of Object.keys(storage)) {
      delete storage[key];
    }
  });

  describe('loadConfig', () => {
    it('returns defaults when storage is empty', async () => {
      const config = await loadConfig();
      expect(config).toEqual(DEFAULT_CONFIG);
    });

    it('merges stored values with defaults', async () => {
      storage['tixnum_config'] = { badgeColor: '#ff0000' };

      const config = await loadConfig();
      expect(config.badgeColor).toBe('#ff0000');
      expect(config.numberFormat).toBe('%client-%shortid'); // default preserved
      expect(config.isActive).toBe(true); // default preserved
    });
  });

  describe('saveConfig', () => {
    it('saves partial config merged with current', async () => {
      await saveConfig({ badgeColor: '#00ff00' });

      const config = await loadConfig();
      expect(config.badgeColor).toBe('#00ff00');
      expect(config.numberFormat).toBe('%client-%shortid');
    });

    it('overwrites existing values', async () => {
      await saveConfig({ numberFormat: 'RL-%id' });
      await saveConfig({ numberFormat: 'TASK-%id' });

      const config = await loadConfig();
      expect(config.numberFormat).toBe('TASK-%id');
    });
  });

  describe('onConfigChanged', () => {
    it('fires callback when config changes', async () => {
      let received: unknown = null;
      onConfigChanged((config) => {
        received = config;
      });

      await saveConfig({ isBold: false });

      expect(received).not.toBeNull();
      expect((received as Record<string, unknown>).isBold).toBe(false);
    });
  });
});
