import { TixNumConfig, ViewType } from '../shared/types';
import { loadConfig, onConfigChanged } from '../shared/config';
import { LOG_PREFIX, TIXNUM_BADGE_CLASS, TIXNUM_DEBUG_OVERLAY_CLASS } from '../shared/constants';
import { SELECTORS, SelectorConfig, findAllElements } from './selectors';
import { extractTaskId, setDebugMode } from './extractors/index';
import { initNetworkExtractor, clearNetworkCache, getNetworkCacheSize } from './extractors/network-extractor';
import { extractFromURL } from './extractors/url-extractor';
import { injectBadge, updateAllBadges } from './injector';
import { TaskCache } from './cache';
import { DOMObserver } from './observer';
import { NavigationDetector } from './navigation';

let config: TixNumConfig;
const cache = new TaskCache();
let debugOverlay: HTMLElement | null = null;

function isViewEnabled(viewType: ViewType): boolean {
  switch (viewType) {
    case ViewType.List:
      return config.showOnListView;
    case ViewType.Kanban:
      return config.showOnKanbanView;
    case ViewType.Detail:
      return config.showOnTaskDetail;
    default:
      return true;
  }
}

function getSelectorForView(viewType: ViewType): SelectorConfig {
  switch (viewType) {
    case ViewType.Kanban:
      return SELECTORS.taskCard;
    case ViewType.Detail:
      return SELECTORS.taskDetailTitle;
    default:
      return SELECTORS.taskRow;
  }
}

function isProjectExcluded(projectId: number | undefined): boolean {
  if (!projectId || !config.excludedProjects.trim()) return false;
  const excluded = config.excludedProjects.split(',').map((s) => s.trim());
  return excluded.includes(String(projectId));
}

function scan(): void {
  if (!config.isActive) return;

  const urlData = extractFromURL(window.location.href);
  if (!isViewEnabled(urlData.viewType)) return;
  if (isProjectExcluded(urlData.projectId)) return;

  const viewType = urlData.viewType;
  const selectorConfig = getSelectorForView(viewType);
  const taskElements = findAllElements(document, selectorConfig);
  let extractedCount = 0;
  let cacheHits = 0;

  for (const element of taskElements) {
    const cacheKey = getCacheKey(element);
    let taskId: number | undefined;

    if (cacheKey && cache.has(cacheKey)) {
      taskId = cache.get(cacheKey);
      cacheHits++;
    } else {
      const result = extractTaskId(element);
      if (result) {
        taskId = result.taskId;
        extractedCount++;
        if (cacheKey) {
          cache.set(cacheKey, result.taskId);
        }
      }
    }

    if (taskId !== undefined) {
      injectBadge(element, taskId, config);
    }
  }

  if (config.debugMode) {
    updateDebugOverlay({
      elementsFound: taskElements.length,
      idsExtracted: extractedCount + cacheHits,
      cacheHits,
      cacheSize: cache.size,
      networkCacheSize: getNetworkCacheSize(),
      viewType,
    });
  }
}

interface DebugStats {
  elementsFound: number;
  idsExtracted: number;
  cacheHits: number;
  cacheSize: number;
  networkCacheSize: number;
  viewType: ViewType;
}

function updateDebugOverlay(stats: DebugStats): void {
  if (!debugOverlay) {
    debugOverlay = document.createElement('div');
    debugOverlay.className = TIXNUM_DEBUG_OVERLAY_CLASS;
    document.body.appendChild(debugOverlay);
  }

  debugOverlay.textContent = [
    `${LOG_PREFIX} Debug`,
    `View: ${stats.viewType}`,
    `Elements: ${stats.elementsFound}`,
    `IDs: ${stats.idsExtracted}`,
    `Cache: ${stats.cacheSize} (hits: ${stats.cacheHits})`,
    `Network cache: ${stats.networkCacheSize}`,
    `Last scan: ${new Date().toLocaleTimeString()}`,
  ].join('\n');
}

function removeDebugOverlay(): void {
  if (debugOverlay) {
    debugOverlay.remove();
    debugOverlay = null;
  }
}

function getCacheKey(element: Element): string | undefined {
  // Use data attributes as cache key (stable across scans)
  const dataId =
    element.getAttribute('data-task-id') ||
    element.getAttribute('data-id') ||
    element.getAttribute('data-testid');
  if (dataId) return `data:${dataId}`;

  // Use text content excluding injected badge text (which changes after first scan)
  const clone = element.cloneNode(true) as Element;
  for (const badge of clone.querySelectorAll(`.${TIXNUM_BADGE_CLASS}`)) {
    badge.remove();
  }
  const text = clone.textContent?.trim().slice(0, 100);
  if (text) return `text:${text}`;

  return undefined;
}

function handleConfigChange(newConfig: TixNumConfig): void {
  config = newConfig;
  setDebugMode(config.debugMode);
  updateAllBadges(config);

  if (config.debugMode) {
    console.log(`${LOG_PREFIX} Config updated:`, config);
  } else {
    removeDebugOverlay();
  }

  scan();
}

function handleNavigation(url: string): void {
  cache.clear();
  clearNetworkCache();

  if (config.debugMode) {
    console.log(`${LOG_PREFIX} Navigation detected:`, url);
  }

  // Re-scan immediately so badges appear promptly after SPA navigation
  scan();
}

async function init(): Promise<void> {
  config = await loadConfig();
  setDebugMode(config.debugMode);

  if (config.debugMode) {
    console.log(`${LOG_PREFIX} Initialized with config:`, config);
  }

  onConfigChanged(handleConfigChange);
  initNetworkExtractor();

  // Navigation detector patches History API and polls for URL changes
  new NavigationDetector(handleNavigation);

  const observer = new DOMObserver(scan);
  observer.start();
}

init();
