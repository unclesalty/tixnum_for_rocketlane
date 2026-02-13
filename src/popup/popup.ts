import { TixNumConfig } from '../shared/types';
import { loadConfig, saveConfig } from '../shared/config';

const TOGGLE_IDS = [
  'isActive',
  'isBold',
  'showOnListView',
  'showOnKanbanView',
  'showOnTaskDetail',
  'debugMode',
] as const;

const TEXT_IDS = ['numberFormat', 'excludedProjects', 'customDomain'] as const;

const debounceTimers = new Map<string, number>();

function getElement<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

function debounce(id: string, fn: () => void, ms: number): void {
  const existing = debounceTimers.get(id);
  if (existing) window.clearTimeout(existing);
  debounceTimers.set(
    id,
    window.setTimeout(() => {
      debounceTimers.delete(id);
      fn();
    }, ms)
  );
}

function populateForm(config: TixNumConfig): void {
  for (const id of TOGGLE_IDS) {
    const el = getElement<HTMLInputElement>(id);
    el.checked = config[id];
  }

  getElement<HTMLInputElement>('numberFormat').value = config.numberFormat;
  getElement<HTMLInputElement>('badgeColor').value = config.badgeColor;
  getElement<HTMLTextAreaElement>('excludedProjects').value = config.excludedProjects;
  getElement<HTMLInputElement>('customDomain').value = config.customDomain;
}

function wireToggle(id: typeof TOGGLE_IDS[number]): void {
  const el = getElement<HTMLInputElement>(id);
  el.addEventListener('change', () => {
    saveConfig({ [id]: el.checked });
  });
}

function wireTextInput(id: typeof TEXT_IDS[number]): void {
  const el = getElement<HTMLInputElement | HTMLTextAreaElement>(id);
  el.addEventListener('input', () => {
    debounce(id, () => {
      saveConfig({ [id]: el.value });
    }, 300);
  });
}

function wireColorInput(): void {
  const el = getElement<HTMLInputElement>('badgeColor');
  el.addEventListener('input', () => {
    saveConfig({ badgeColor: el.value });
  });
}

async function init(): Promise<void> {
  const config = await loadConfig();
  populateForm(config);

  for (const id of TOGGLE_IDS) {
    wireToggle(id);
  }

  for (const id of TEXT_IDS) {
    wireTextInput(id);
  }

  wireColorInput();
}

document.addEventListener('DOMContentLoaded', init);
