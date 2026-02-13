import { TixNumConfig } from '../shared/types';
import { TIXNUM_BADGE_CLASS, TIXNUM_HIDDEN_CLASS } from '../shared/constants';
import { SELECTORS, SelectorConfig, findElement } from './selectors';

export function formatTicketNumber(taskId: number, format: string, clientName?: string): string {
  const tokens: Record<string, string> = {
    '%shortid': String(taskId).padStart(4, '0').slice(-4),
    '%client': clientName || '',
    '%id': String(taskId),
  };
  return format.replace(/%(?:shortid|client|id)/g, (match) => tokens[match]);
}

function applyBadgeStyles(badge: HTMLElement, config: TixNumConfig): void {
  badge.style.color = config.badgeColor;
  badge.style.fontWeight = config.isBold ? 'bold' : 'normal';
  badge.classList.toggle(TIXNUM_HIDDEN_CLASS, !config.isActive);
}

export function injectBadge(
  taskElement: Element,
  taskId: number,
  config: TixNumConfig,
  nameSelector?: SelectorConfig,
  clientName?: string
): void {
  const existing = taskElement.querySelector(`.${TIXNUM_BADGE_CLASS}`) as HTMLElement | null;

  if (existing) {
    existing.textContent = formatTicketNumber(taskId, config.numberFormat, clientName);
    applyBadgeStyles(existing, config);
    return;
  }

  // Find the task name element within the row — only inject if found
  const nameEl = findElement(taskElement, nameSelector || SELECTORS.taskName);
  if (!nameEl || !nameEl.parentElement) return;

  const badge = document.createElement('span');
  badge.className = TIXNUM_BADGE_CLASS;
  badge.textContent = formatTicketNumber(taskId, config.numberFormat, clientName);
  badge.title = `Task ID: ${taskId}`;
  applyBadgeStyles(badge, config);

  nameEl.parentElement.insertBefore(badge, nameEl);
}

export function removeBadges(): void {
  const badges = document.querySelectorAll(`.${TIXNUM_BADGE_CLASS}`);
  for (const badge of badges) {
    badge.remove();
  }
}

export function updateAllBadges(config: TixNumConfig): void {
  const badges = document.querySelectorAll(`.${TIXNUM_BADGE_CLASS}`) as NodeListOf<HTMLElement>;
  for (const badge of badges) {
    applyBadgeStyles(badge, config);
  }
}
