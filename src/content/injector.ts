import { TixNumConfig } from '../shared/types';
import { TIXNUM_BADGE_CLASS, TIXNUM_HIDDEN_CLASS } from '../shared/constants';
import { SELECTORS, findElement } from './selectors';

export function formatTicketNumber(taskId: number, format: string): string {
  return format.replace('%id', String(taskId));
}

function applyBadgeStyles(badge: HTMLElement, config: TixNumConfig): void {
  badge.style.color = config.badgeColor;
  badge.style.fontWeight = config.isBold ? 'bold' : 'normal';
  badge.classList.toggle(TIXNUM_HIDDEN_CLASS, !config.isActive);
}

export function injectBadge(
  taskElement: Element,
  taskId: number,
  config: TixNumConfig
): void {
  const existing = taskElement.querySelector(`.${TIXNUM_BADGE_CLASS}`) as HTMLElement | null;

  if (existing) {
    existing.textContent = formatTicketNumber(taskId, config.numberFormat);
    applyBadgeStyles(existing, config);
    return;
  }

  // Find the task name element within the row to inject badge next to the name
  const nameEl = findElement(taskElement, SELECTORS.taskName);

  const badge = document.createElement('span');
  badge.className = TIXNUM_BADGE_CLASS;
  badge.textContent = formatTicketNumber(taskId, config.numberFormat);
  badge.title = `Task ID: ${taskId}`;
  applyBadgeStyles(badge, config);

  if (nameEl && nameEl.parentElement) {
    // Insert before the task name so it reads: [123] Task Name
    nameEl.parentElement.insertBefore(badge, nameEl);
  } else {
    // Fallback: prepend inside the element
    taskElement.prepend(badge);
  }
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
