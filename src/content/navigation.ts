import { URL_POLL_INTERVAL_MS } from '../shared/constants';

// Detects SPA navigations via URL polling and popstate events.
// History API patching is not used because the content script runs in the
// isolated world, where patches to history.pushState/replaceState do not
// intercept calls made by the page's JavaScript (e.g., React Router).
export class NavigationDetector {
  private lastUrl: string;
  private pollIntervalId: number | undefined;

  constructor(private onNavigate: (url: string) => void) {
    this.lastUrl = window.location.href;
    this.startPolling();
    window.addEventListener('popstate', this.handlePopState);
  }

  destroy(): void {
    if (this.pollIntervalId) {
      window.clearInterval(this.pollIntervalId);
      this.pollIntervalId = undefined;
    }
    window.removeEventListener('popstate', this.handlePopState);
  }

  private startPolling(): void {
    this.pollIntervalId = window.setInterval(() => {
      this.checkUrl();
    }, URL_POLL_INTERVAL_MS);
  }

  private handlePopState = (): void => {
    this.checkUrl();
  };

  private checkUrl(): void {
    const currentUrl = window.location.href;
    if (currentUrl !== this.lastUrl) {
      this.lastUrl = currentUrl;
      this.onNavigate(currentUrl);
    }
  }
}
