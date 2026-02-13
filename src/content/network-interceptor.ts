// MAIN world script — patches window.fetch to intercept RocketLane's internal API responses.
// This file runs in the page's JS context (world: "MAIN"), NOT in the extension's isolated world.
// Communication with the content script is via window.postMessage only.

interface TaskEntry {
  taskId: number;
  taskName: string;
  projectId?: number;
}

const TIXNUM_SOURCE = 'tixnum-network';

const originalFetch = window.fetch;

window.fetch = async function (...args: Parameters<typeof fetch>): Promise<Response> {
  const response = await originalFetch.apply(this, args);

  try {
    let url = '';
    if (typeof args[0] === 'string') {
      url = args[0];
    } else if (args[0] instanceof Request) {
      url = args[0].url;
    }

    if (url && (url.includes('/task') || url.includes('/project'))) {
      const clone = response.clone();
      clone.json().then((data: unknown) => {
        const tasks = extractTasks(data);
        if (tasks.length > 0) {
          window.postMessage({
            source: TIXNUM_SOURCE,
            type: 'TASK_DATA',
            tasks,
          }, window.location.origin);
        }
      }).catch(() => {
        // Not JSON or parsing failed — ignore
      });
    }
  } catch {
    // Never break the original fetch
  }

  return response;
};

function extractTasks(data: unknown): TaskEntry[] {
  const seen = new Set<number>();
  const tasks: TaskEntry[] = [];

  function addTask(entry: TaskEntry | null): void {
    if (entry && !seen.has(entry.taskId)) {
      seen.add(entry.taskId);
      tasks.push(entry);
    }
  }

  if (!data || typeof data !== 'object') return tasks;

  // Check the top-level object first
  addTask(parseTaskEntry(data));

  // Handle array of tasks
  if (Array.isArray(data)) {
    for (const item of data) {
      addTask(parseTaskEntry(item));
    }
    return tasks;
  }

  // Handle object with nested task arrays or single task values
  const obj = data as Record<string, unknown>;
  for (const key of Object.keys(obj)) {
    const value = obj[key];
    if (Array.isArray(value)) {
      for (const item of value) {
        addTask(parseTaskEntry(item));
      }
    } else {
      addTask(parseTaskEntry(value));
    }
  }

  return tasks;
}

function parseTaskEntry(item: unknown): TaskEntry | null {
  if (!item || typeof item !== 'object') return null;
  const obj = item as Record<string, unknown>;

  const taskId = obj['taskId'] ?? obj['task_id'] ?? obj['id'];
  const taskName = obj['taskName'] ?? obj['task_name'] ?? obj['name'];

  if (typeof taskId === 'number' && typeof taskName === 'string') {
    return {
      taskId,
      taskName,
      projectId: typeof obj['projectId'] === 'number' ? obj['projectId'] : undefined,
    };
  }
  return null;
}
