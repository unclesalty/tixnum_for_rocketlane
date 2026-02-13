import { ExtractionResult, ViewType } from '../../shared/types';
import { LOG_PREFIX } from '../../shared/constants';
import { extractFromDOM } from './dom-extractor';
import { extractFromNetwork } from './network-extractor';
import { extractFromURL } from './url-extractor';

let debugMode = false;

export function setDebugMode(enabled: boolean): void {
  debugMode = enabled;
}

export function extractTaskId(element: Element): ExtractionResult | null {
  // Strategy 1: DOM attributes
  const domResult = extractFromDOM(element);
  if (domResult) {
    if (debugMode) {
      console.log(`${LOG_PREFIX} DOM extraction success:`, domResult);
    }
    return domResult;
  }

  // Strategy 2: Network cache (task name matching)
  const networkResult = extractFromNetwork(element);
  if (networkResult) {
    if (debugMode) {
      console.log(`${LOG_PREFIX} Network extraction success:`, networkResult);
    }
    return networkResult;
  }

  // Strategy 3: URL parsing — only for detail views to avoid assigning the
  // same URL-derived ID to every element on list/kanban pages
  const urlResult = extractFromURL(window.location.href);
  if (urlResult.taskId && urlResult.viewType === ViewType.Detail) {
    if (debugMode) {
      console.log(`${LOG_PREFIX} URL extraction success: taskId=${urlResult.taskId}`);
    }
    return {
      taskId: urlResult.taskId,
      source: 'url',
      confidence: 'medium',
    };
  }

  if (debugMode) {
    console.log(`${LOG_PREFIX} All extraction strategies failed for element:`, element);
  }

  return null;
}
