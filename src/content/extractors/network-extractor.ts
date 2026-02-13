import { ExtractionResult } from '../../shared/types';
import { MAX_CACHE_SIZE } from '../../shared/constants';

interface TaskEntry {
  taskId: number;
  taskName: string;
  normalizedName: string;
  projectId?: number;
}

const TIXNUM_SOURCE = 'tixnum-network';

// Task name-to-ID map populated from intercepted network responses
const taskMap = new Map<string, TaskEntry>();
// Deduplicated map for partial matching with pre-computed normalized names
const taskById = new Map<number, TaskEntry>();

let initialized = false;

export function initNetworkExtractor(): void {
  if (initialized) return;
  initialized = true;

  window.addEventListener('message', (event: MessageEvent) => {
    // Only accept messages from our own origin (same-page MAIN world script)
    if (event.origin !== window.location.origin) return;
    if (event.data?.source !== TIXNUM_SOURCE) return;
    if (event.data.type === 'TASK_DATA' && Array.isArray(event.data.tasks)) {
      for (const task of event.data.tasks as { taskId: number; taskName: string; projectId?: number }[]) {
        if (task.taskName && task.taskId) {
          if (taskById.size >= MAX_CACHE_SIZE) {
            clearNetworkCache();
          }
          const normalizedName = normalizeText(task.taskName);
          const entry: TaskEntry = { ...task, normalizedName };
          taskMap.set(task.taskName.trim(), entry);
          taskMap.set(normalizedName, entry);
          taskById.set(task.taskId, entry);
        }
      }
    }
  });
}

export function extractFromNetwork(element: Element): ExtractionResult | null {
  const textContent = element.textContent?.trim();
  if (!textContent) return null;

  // Exact match
  const exact = taskMap.get(textContent);
  if (exact) {
    return { taskId: exact.taskId, source: 'network', confidence: 'medium' };
  }

  // Normalized match
  const normalized = normalizeText(textContent);
  const normMatch = taskMap.get(normalized);
  if (normMatch) {
    return { taskId: normMatch.taskId, source: 'network', confidence: 'medium' };
  }

  // Partial match — require minimum length to avoid false positives
  if (normalized.length >= 8) {
    for (const task of taskById.values()) {
      if (task.normalizedName.length >= 8 &&
          (normalized.startsWith(task.normalizedName) || task.normalizedName.startsWith(normalized))) {
        return { taskId: task.taskId, source: 'network', confidence: 'low' };
      }
    }
  }

  return null;
}

export function clearNetworkCache(): void {
  taskMap.clear();
  taskById.clear();
}

export function getNetworkCacheSize(): number {
  return taskMap.size;
}

function normalizeText(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}
