import { MAX_CACHE_SIZE } from '../shared/constants';

export class TaskCache {
  private cache = new Map<string, number>();

  get(key: string): number | undefined {
    return this.cache.get(key);
  }

  set(key: string, taskId: number): void {
    if (this.cache.size >= MAX_CACHE_SIZE) {
      this.cache.clear();
    }
    this.cache.set(key, taskId);
  }

  has(key: string): boolean {
    return this.cache.has(key);
  }

  clear(): void {
    this.cache.clear();
  }

  get size(): number {
    return this.cache.size;
  }
}
