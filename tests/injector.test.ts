import { describe, it, expect, beforeEach } from 'vitest';
import { injectBadge, removeBadges, formatTicketNumber } from '../src/content/injector';
import { DEFAULT_CONFIG, TixNumConfig } from '../src/shared/types';
import { TIXNUM_BADGE_CLASS, TIXNUM_HIDDEN_CLASS } from '../src/shared/constants';

describe('Injector', () => {
  let container: HTMLElement;
  const config: TixNumConfig = { ...DEFAULT_CONFIG };

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  describe('formatTicketNumber', () => {
    it('replaces %id with task ID', () => {
      expect(formatTicketNumber(201, '#%id')).toBe('#201');
    });

    it('handles RL- prefix', () => {
      expect(formatTicketNumber(201, 'RL-%id')).toBe('RL-201');
    });

    it('handles plain id format', () => {
      expect(formatTicketNumber(42, '%id')).toBe('42');
    });

    it('handles bracket format', () => {
      expect(formatTicketNumber(99, '[%id]')).toBe('[99]');
    });
  });

  describe('injectBadge', () => {
    it('creates a badge element', () => {
      injectBadge(container, 201, config);

      const badge = container.querySelector(`.${TIXNUM_BADGE_CLASS}`);
      expect(badge).not.toBeNull();
      expect(badge!.textContent).toBe('[201]');
    });

    it('is idempotent — calling twice produces one badge', () => {
      injectBadge(container, 201, config);
      injectBadge(container, 201, config);

      const badges = container.querySelectorAll(`.${TIXNUM_BADGE_CLASS}`);
      expect(badges.length).toBe(1);
    });

    it('updates existing badge when config changes', () => {
      injectBadge(container, 201, config);

      const newConfig = { ...config, numberFormat: 'RL-%id', badgeColor: '#ff0000' };
      injectBadge(container, 201, newConfig);

      const badge = container.querySelector(`.${TIXNUM_BADGE_CLASS}`) as HTMLElement;
      expect(badge.textContent).toBe('RL-201');
      expect(badge.style.color).toBe('rgb(255, 0, 0)');
    });

    it('applies hidden class when isActive is false', () => {
      const inactiveConfig = { ...config, isActive: false };
      injectBadge(container, 201, inactiveConfig);

      const badge = container.querySelector(`.${TIXNUM_BADGE_CLASS}`);
      expect(badge!.classList.contains(TIXNUM_HIDDEN_CLASS)).toBe(true);
    });

    it('applies bold style from config', () => {
      injectBadge(container, 201, { ...config, isBold: false });

      const badge = container.querySelector(`.${TIXNUM_BADGE_CLASS}`) as HTMLElement;
      expect(badge.style.fontWeight).toBe('normal');
    });
  });

  describe('removeBadges', () => {
    it('removes all badges from the DOM', () => {
      injectBadge(container, 201, config);
      injectBadge(document.createElement('div'), 202, config);

      // Add second badge to body
      const el2 = document.createElement('div');
      document.body.appendChild(el2);
      injectBadge(el2, 202, config);

      removeBadges();

      const remaining = document.querySelectorAll(`.${TIXNUM_BADGE_CLASS}`);
      expect(remaining.length).toBe(0);
    });
  });
});
