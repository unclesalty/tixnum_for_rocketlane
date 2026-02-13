import { describe, it, expect, beforeEach } from 'vitest';
import { injectBadge, removeBadges, formatTicketNumber } from '../src/content/injector';
import { DEFAULT_CONFIG, TixNumConfig } from '../src/shared/types';
import { TIXNUM_BADGE_CLASS, TIXNUM_HIDDEN_CLASS } from '../src/shared/constants';
import { SELECTORS } from '../src/content/selectors';

// Helper: create a mock AG Grid row with a task name element
function createMockRow(taskName: string): HTMLElement {
  const row = document.createElement('div');
  row.setAttribute('role', 'row');
  row.setAttribute('row-id', '12345');
  const spacer = document.createElement('div');
  spacer.className = 'spacer spacer-medium';
  const name = document.createElement('span');
  name.setAttribute('data-cy', `grid.task-title.${taskName}`);
  name.textContent = taskName;
  spacer.appendChild(name);
  row.appendChild(spacer);
  return row;
}

describe('Injector', () => {
  let container: HTMLElement;
  const config: TixNumConfig = { ...DEFAULT_CONFIG };

  beforeEach(() => {
    // Clean up DOM between tests to prevent leakage
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    container = createMockRow('Test task');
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

    it('replaces %shortid with last 4 digits', () => {
      expect(formatTicketNumber(32420505, '%shortid')).toBe('0505');
    });

    it('replaces %client with first word of client name', () => {
      expect(formatTicketNumber(201, '%client-%shortid', 'Hilco')).toBe('Hilco-0201');
    });

    it('handles %client when no client name provided', () => {
      expect(formatTicketNumber(201, '%client-%shortid')).toBe('-0201');
    });

    it('handles combined format with all tokens', () => {
      expect(formatTicketNumber(32420505, '%client-%shortid [%id]', 'Acme')).toBe('Acme-0505 [32420505]');
    });
  });

  describe('injectBadge', () => {
    it('creates a badge element before the task name', () => {
      injectBadge(container, 201, { ...config, numberFormat: '[%id]' });

      const badge = container.querySelector(`.${TIXNUM_BADGE_CLASS}`);
      expect(badge).not.toBeNull();
      expect(badge!.textContent).toBe('[201]');
    });

    it('skips injection when no task name element exists', () => {
      const plainDiv = document.createElement('div');
      injectBadge(plainDiv, 201, config);

      const badge = plainDiv.querySelector(`.${TIXNUM_BADGE_CLASS}`);
      expect(badge).toBeNull();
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

  describe('drawer subtask injection', () => {
    function createMockSubtaskRow(taskName: string, rowKey: string): HTMLElement {
      const tr = document.createElement('tr');
      tr.setAttribute('data-row-key', rowKey);
      const td = document.createElement('td');
      td.className = 'task-name';
      const wrapper = document.createElement('div');
      wrapper.className = 'task-name-cell__Container-fPIIiA';
      const nameDiv = document.createElement('div');
      nameDiv.setAttribute('data-cy', 'tasks.section-task.name');
      nameDiv.setAttribute('title', taskName);
      nameDiv.textContent = taskName;
      wrapper.appendChild(nameDiv);
      td.appendChild(wrapper);
      tr.appendChild(td);
      return tr;
    }

    it('injects badge on drawer subtask rows using drawerSubtaskName selector', () => {
      const subtaskRow = createMockSubtaskRow('Enable Country Picklists', '32464152');
      document.body.appendChild(subtaskRow);

      injectBadge(subtaskRow, 32464152, { ...config, numberFormat: '[%id]' }, SELECTORS.drawerSubtaskName);

      const badge = subtaskRow.querySelector(`.${TIXNUM_BADGE_CLASS}`);
      expect(badge).not.toBeNull();
      expect(badge!.textContent).toBe('[32464152]');
    });

    it('places badge before the subtask name div', () => {
      const subtaskRow = createMockSubtaskRow('Industry clean up', '32464293');
      document.body.appendChild(subtaskRow);

      injectBadge(subtaskRow, 32464293, { ...config, numberFormat: '%client-%shortid' }, SELECTORS.drawerSubtaskName, 'Hilco');

      const badge = subtaskRow.querySelector(`.${TIXNUM_BADGE_CLASS}`);
      expect(badge).not.toBeNull();
      expect(badge!.textContent).toBe('Hilco-4293');
      // Badge should be a sibling of the name div
      const nameDiv = subtaskRow.querySelector('[data-cy="tasks.section-task.name"]');
      expect(badge!.nextElementSibling).toBe(nameDiv);
    });
  });

  describe('removeBadges', () => {
    it('removes all badges from the DOM', () => {
      injectBadge(container, 201, config);

      const el2 = createMockRow('Second task');
      document.body.appendChild(el2);
      injectBadge(el2, 202, config);

      removeBadges();

      const remaining = document.querySelectorAll(`.${TIXNUM_BADGE_CLASS}`);
      expect(remaining.length).toBe(0);
    });
  });
});
