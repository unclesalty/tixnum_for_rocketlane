import { ExtractionResult } from '../../shared/types';

interface TaskEntry {
  taskId: number;
  taskName: string;
  normalizedName: string;
  projectId?: number;
}

const TIXNUM_SOURCE = 'tixnum-network';

// Task name-to-ID map populated from intercepted network responses
const taskMap = new Map<string, TaskEntry>();
// Separate list for partial matching with pre-computed normalized names
const taskList: TaskEntry[] = [];

let initialized = false;

export function initNetworkExtractor(): void {
  if (initialized) return;
  initialized = true;

  window.addEventListener('message', (event: MessageEvent) => {
    if (event.data?.source !== TIXNUM_SOURCE) return;
    if (event.data.type === 'TASK_DATA' && Array.isArray(event.data.tasks)) {
      for (const task of event.data.tasks as { taskId: number; taskName: string; projectId?: number }[]) {
        if (task.taskName && task.taskId) {
          const normalizedName = normalizeText(task.taskName);
          const entry: TaskEntry = { ...task, normalizedName };
          taskMap.set(task.taskName.trim(), entry);
          taskMap.set(normalizedName, entry);
          taskList.push(entry);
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

  // Partial match — pre-computed normalized names avoid repeated normalizeText calls
  for (const task of taskList) {
    if (normalized.startsWith(task.normalizedName) || task.normalizedName.startsWith(normalized)) {
      return { taskId: task.taskId, source: 'network', confidence: 'low' };
    }
  }

  return null;
}

export function clearNetworkCache(): void {
  taskMap.clear();
  taskList.length = 0;
}

export function getNetworkCacheSize(): number {
  return taskMap.size;
}

function normalizeText(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}
