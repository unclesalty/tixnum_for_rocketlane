import { TixNumConfig, ViewType, DEFAULT_DOMAIN } from '../shared/types';
import { loadConfig, onConfigChanged } from '../shared/config';
import { LOG_PREFIX, TIXNUM_DEBUG_OVERLAY_CLASS, SCAN_INTERVAL_MS, SCAN_INITIAL_DELAY_MS } from '../shared/constants';
import { SELECTORS, SelectorConfig, findElement, findAllElements } from './selectors';
import { extractTaskId, setDebugMode } from './extractors/index';
import { initNetworkExtractor, clearNetworkCache, getNetworkCacheSize } from './extractors/network-extractor';
import { extractFromURL } from './extractors/url-extractor';
import { injectBadge, updateAllBadges } from './injector';
import { TaskCache } from './cache';
import { NavigationDetector } from './navigation';

function isDomainMatch(config: TixNumConfig): boolean {
  const hostname = window.location.hostname;
  const customDomain = config.customDomain?.trim();
  if (customDomain) {
    return hostname === customDomain || hostname.endsWith('.' + customDomain);
  }
  return hostname === DEFAULT_DOMAIN || hostname.endsWith('.' + DEFAULT_DOMAIN);
}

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

function getNameSelectorForView(viewType: ViewType): SelectorConfig {
  switch (viewType) {
    case ViewType.Kanban:
      return SELECTORS.taskCardName;
    default:
      return SELECTORS.taskName;
  }
}

function extractClientName(): string {
  const el = findElement(document, SELECTORS.clientName);
  if (!el?.textContent) return '';
  const firstWord = el.textContent.trim().split(/\s+/)[0];
  return firstWord || '';
}

function isProjectExcluded(projectId: number | undefined): boolean {
  if (!projectId || !config.excludedProjects.trim()) return false;
  const excluded = config.excludedProjects.split(',').map((s) => s.trim());
  return excluded.includes(String(projectId));
}

function resolveTaskId(element: Element): number | undefined {
  const cacheKey = getCacheKey(element);
  if (cacheKey && cache.has(cacheKey)) {
    return cache.get(cacheKey);
  }
  const result = extractTaskId(element);
  if (result) {
    if (cacheKey) cache.set(cacheKey, result.taskId);
    return result.taskId;
  }
  return undefined;
}

function scan(): void {
  try {
    if (!config?.isActive) return;
    if (!isDomainMatch(config)) return;

    const urlData = extractFromURL(window.location.href);
    if (!isViewEnabled(urlData.viewType)) return;
    if (isProjectExcluded(urlData.projectId)) return;

    const viewType = urlData.viewType;
    const selectorConfig = getSelectorForView(viewType);
    const nameSelector = getNameSelectorForView(viewType);
    const clientName = extractClientName();
    const taskElements = findAllElements(document, selectorConfig);
    let injectedCount = 0;

    for (const element of taskElements) {
      const taskId = resolveTaskId(element);
      if (taskId !== undefined) {
        injectBadge(element, taskId, config, nameSelector, clientName);
        injectedCount++;
      }
    }

    // Also scan any open drawer (slide-out task detail panel)
    injectedCount += scanDrawer(clientName);

    if (config.debugMode) {
      updateDebugOverlay(viewType, taskElements.length, injectedCount);
    }
  } catch (e) {
    if (config?.debugMode) console.error(LOG_PREFIX, 'Scan error:', e);
  }
}

function scanDrawer(clientName: string): number {
  const drawer = findElement(document, SELECTORS.drawerContainer);
  if (!drawer) return 0;

  let injected = 0;
  const subtaskRows = findAllElements(drawer as Element, SELECTORS.drawerSubtaskRow);

  for (const row of subtaskRows) {
    const taskId = resolveTaskId(row);
    if (taskId !== undefined) {
      injectBadge(row, taskId, config, SELECTORS.drawerSubtaskName, clientName);
      injected++;
    }
  }

  return injected;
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
    element.getAttribute('data-row-key') ||
    element.getAttribute('data-task-id') ||
    element.getAttribute('data-id') ||
    element.getAttribute('data-testid') ||
    element.getAttribute('id');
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
  window.setInterval(scan, SCAN_INTERVAL_MS);
}

async function init(): Promise<void> {
  try {
    config = await loadConfig();
    if (!isDomainMatch(config)) return;

    setDebugMode(config.debugMode);

    // Activate MAIN-world network interceptor on custom domains.
    // On *.rocketlane.com the interceptor auto-activates; custom domains need this signal.
    // Include hostname so the interceptor can verify it matches the current page.
    window.postMessage(
      { source: 'tixnum-activate', hostname: window.location.hostname },
      window.location.origin
    );

    onConfigChanged(handleConfigChange);
    initNetworkExtractor();
    new NavigationDetector(handleNavigation);

    // Wait for AG Grid to finish initial render
    setTimeout(startScanning, SCAN_INITIAL_DELAY_MS);
  } catch (e) {
    console.error(LOG_PREFIX, 'Init failed:', e);
  }
}

init();
