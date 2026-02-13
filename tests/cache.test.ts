import { describe, it, expect, beforeEach } from 'vitest';
import { TaskCache } from '../src/content/cache';

describe('TaskCache', () => {
  let cache: TaskCache;

  beforeEach(() => {
    cache = new TaskCache();
  });

  it('stores and retrieves a taskId', () => {
    cache.set('element-1', 201);
    expect(cache.get('element-1')).toBe(201);
  });

  it('returns undefined for unknown keys', () => {
    expect(cache.get('unknown')).toBeUndefined();
  });

  it('reports has correctly', () => {
    cache.set('key', 100);
    expect(cache.has('key')).toBe(true);
    expect(cache.has('other')).toBe(false);
  });

  it('clears all entries', () => {
    cache.set('a', 1);
    cache.set('b', 2);
    cache.clear();

    expect(cache.has('a')).toBe(false);
    expect(cache.has('b')).toBe(false);
    expect(cache.size).toBe(0);
  });

  it('tracks size', () => {
    expect(cache.size).toBe(0);
    cache.set('a', 1);
    expect(cache.size).toBe(1);
    cache.set('b', 2);
    expect(cache.size).toBe(2);
  });
});
