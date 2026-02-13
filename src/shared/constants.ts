export const TIXNUM_BADGE_CLASS = 'tixnum-badge';
export const TIXNUM_HIDDEN_CLASS = 'tixnum-hidden';
export const TIXNUM_DEBUG_OVERLAY_CLASS = 'tixnum-debug';
export const LOG_PREFIX = '[TixNum]';

// Scanning — initial delay kept short since content script runs at document_idle
// (AG Grid is usually rendered by then). Interval is 1s for responsiveness.
export const SCAN_INTERVAL_MS = 1000;
export const SCAN_INITIAL_DELAY_MS = 500;

// URL polling
export const URL_POLL_INTERVAL_MS = 500;

// Cache limits
export const MAX_CACHE_SIZE = 5000;
