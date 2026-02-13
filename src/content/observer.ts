import {
  SCAN_INTERVAL_MS,
  SETTLE_TIMEOUT_MS,
  DEBOUNCE_MS,
  TIXNUM_BADGE_CLASS,
  TIXNUM_DEBUG_OVERLAY_CLASS,
} from '../shared/constants';

export class DOMObserver {
  private observer: MutationObserver;
  private settleIntervalId: number | undefined;
  private settleTimeoutId: number | undefined;
  private debounceTimeoutId: number | undefined;

  constructor(private onScan: () => void) {
    this.observer = new MutationObserver(this.handleMutations.bind(this));
  }

  start(): void {
    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'data-testid', 'aria-expanded', 'href', 'row-id', 'row-index'],
    });
    // Initial scan
    this.onScan();
  }

  stop(): void {
    this.observer.disconnect();
    this.clearTimers();
  }

  private handleMutations(mutations: MutationRecord[]): void {
    const isRelevant = mutations.some((m) => this.isRelevantMutation(m));
    if (isRelevant) {
      this.debouncedTrigger();
    }
  }

  private isRelevantMutation(mutation: MutationRecord): boolean {
    // Ignore mutations targeting our own injected elements (badges and debug overlay)
    if (mutation.target instanceof Element) {
      if (mutation.target.classList.contains(TIXNUM_BADGE_CLASS)) return false;
      if (mutation.target.classList.contains(TIXNUM_DEBUG_OVERLAY_CLASS)) return false;
      if (mutation.target.closest(`.${TIXNUM_BADGE_CLASS}`)) return false;
    }

    if (mutation.type === 'attributes') return true;

    if (mutation.type === 'childList') {
      // Ignore mutations where all added/removed nodes are our own badges
      const allNodesBadges = [...mutation.addedNodes, ...mutation.removedNodes].every(
        (node) => node instanceof Element && node.classList.contains(TIXNUM_BADGE_CLASS)
      );
      return !allNodesBadges;
    }

    return false;
  }

  private debouncedTrigger(): void {
    if (this.debounceTimeoutId) {
      window.clearTimeout(this.debounceTimeoutId);
    }
    this.debounceTimeoutId = window.setTimeout(() => {
      this.debounceTimeoutId = undefined;
      this.triggerSettleRescan();
    }, DEBOUNCE_MS);
  }

  private triggerSettleRescan(): void {
    this.onScan();

    if (!this.settleIntervalId) {
      this.settleIntervalId = window.setInterval(() => {
        this.onScan();
      }, SCAN_INTERVAL_MS);
    }

    if (this.settleTimeoutId) {
      window.clearTimeout(this.settleTimeoutId);
    }

    this.settleTimeoutId = window.setTimeout(() => {
      if (this.settleIntervalId) {
        window.clearInterval(this.settleIntervalId);
        this.settleIntervalId = undefined;
      }
      this.settleTimeoutId = undefined;
    }, SETTLE_TIMEOUT_MS);
  }

  private clearTimers(): void {
    if (this.settleIntervalId) {
      window.clearInterval(this.settleIntervalId);
      this.settleIntervalId = undefined;
    }
    if (this.settleTimeoutId) {
      window.clearTimeout(this.settleTimeoutId);
      this.settleTimeoutId = undefined;
    }
    if (this.debounceTimeoutId) {
      window.clearTimeout(this.debounceTimeoutId);
      this.debounceTimeoutId = undefined;
    }
  }
}
