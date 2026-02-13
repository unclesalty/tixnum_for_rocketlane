import { ViewType } from '../../shared/types';

export interface UrlExtractionResult {
  projectId?: number;
  taskId?: number;
  viewType: ViewType;
}

export function extractFromURL(url: string): UrlExtractionResult {
  let pathname: string;
  try {
    pathname = new URL(url).pathname;
  } catch {
    return { viewType: ViewType.Unknown };
  }

  const segments = pathname.split('/').filter(Boolean);
  const result: UrlExtractionResult = { viewType: ViewType.Unknown };

  for (let i = 0; i < segments.length; i++) {
    if (segments[i] === 'projects' && segments[i + 1] && /^\d+$/.test(segments[i + 1])) {
      result.projectId = parseInt(segments[i + 1], 10);
    }
    if (segments[i] === 'tasks' && segments[i + 1] && /^\d+$/.test(segments[i + 1])) {
      result.taskId = parseInt(segments[i + 1], 10);
      result.viewType = ViewType.Detail;
    }
  }

  // Detect view type from URL if not already set
  if (result.viewType === ViewType.Unknown) {
    if (pathname.includes('kanban') || pathname.includes('board')) {
      result.viewType = ViewType.Kanban;
    } else if (pathname.includes('tasks')) {
      result.viewType = ViewType.List;
    }
  }

  return result;
}
