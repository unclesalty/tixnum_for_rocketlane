import { TixNumConfig, ViewType } from '../shared/types';
import { loadConfig, onConfigChanged } from '../shared/config';
import { TIXNUM_DEBUG_OVERLAY_CLASS } from '../shared/constants';
import { SELECTORS, SelectorConfig, findAllElements } from './selectors';
import { extractTaskId, setDebugMode } from './extractors/index';
import { initNetworkExtractor, clearNetworkCache, getNetworkCacheSize } from './extractors/network-extractor';
import { extractFromURL } from './extractors/url-extractor';
import { injectBadge, updateAllBadges } from './injector';
import { TaskCache } from './cache';
import { NavigationDetector } from './navigation';

let config: TixNumConfig;
const cache = new TaskCache();
let debugOverlay: HTMLElement | null = null;
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- kept for future teardown
let scanTimerId: number | undefined;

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
  try {
    if (!config?.isActive) return;

    const urlData = extractFromURL(window.location.href);
    if (!isViewEnabled(urlData.viewType)) return;
    if (isProjectExcluded(urlData.projectId)) return;

    const viewType = urlData.viewType;
    const selectorConfig = getSelectorForView(viewType);
    const taskElements = findAllElements(document, selectorConfig);
    let injectedCount = 0;

    for (const element of taskElements) {
      const cacheKey = getCacheKey(element);
      let taskId: number | undefined;

      if (cacheKey && cache.has(cacheKey)) {
        taskId = cache.get(cacheKey);
      } else {
        const result = extractTaskId(element);
        if (result) {
          taskId = result.taskId;
          if (cacheKey) {
            cache.set(cacheKey, result.taskId);
          }
        }
      }

      if (taskId !== undefined) {
        injectBadge(element, taskId, config);
        injectedCount++;
      }
    }

    if (config.debugMode) {
      updateDebugOverlay(viewType, taskElements.length, injectedCount);
    }
  } catch {
    // Silently handle scan errors
  }
}

function updateDebugOverlay(viewType: ViewType, elements: number, injected: number): void {
  if (!debugOverlay) {
    debugOverlay = document.createElement('div');
    debugOverlay.className = TIXNUM_DEBUG_OVERLAY_CLASS;
    document.body.appendChild(debugOverlay);
  }
  debugOverlay.textContent = [
    `[TixNum] Debug`,
    `View: ${viewType} | Elements: ${elements} | Injected: ${injected}`,
    `Cache: ${cache.size} | Network: ${getNetworkCacheSize()}`,
    `Last: ${new Date().toLocaleTimeString()}`,
  ].join('\n');
}

function removeDebugOverlay(): void {
  if (debugOverlay) {
    debugOverlay.remove();
    debugOverlay = null;
  }
}

function getCacheKey(element: Element): string | undefined {
  const dataId =
    element.getAttribute('row-id') ||
    element.getAttribute('data-task-id') ||
    element.getAttribute('data-id') ||
    element.getAttribute('data-testid');
  if (dataId) return `data:${dataId}`;
  return undefined;
}

function handleConfigChange(newConfig: TixNumConfig): void {
  config = newConfig;
  setDebugMode(config.debugMode);
  updateAllBadges(config);

  if (!config.debugMode) {
    removeDebugOverlay();
  }

  scan();
}

function handleNavigation(): void {
  cache.clear();
  clearNetworkCache();
  scan();
}

// Simple interval-based scanning instead of MutationObserver.
// AG Grid's constant DOM mutations made MutationObserver too noisy.
function startScanning(): void {
  scan();
  scanTimerId = window.setInterval(scan, 2000);
}

async function init(): Promise<void> {
  try {
    config = await loadConfig();
    setDebugMode(config.debugMode);

    onConfigChanged(handleConfigChange);
    initNetworkExtractor();
    new NavigationDetector(handleNavigation);

    // Wait for AG Grid to finish initial render
    setTimeout(startScanning, 2000);
  } catch {
    // Init failed
  }
}

init();
