import { describe, it, expect } from 'vitest';
import { extractFromURL } from '../../src/content/extractors/url-extractor';
import { ViewType } from '../../src/shared/types';

describe('URL Extractor', () => {
  it('extracts taskId and projectId from project task detail URL', () => {
    const result = extractFromURL('https://app.rocketlane.com/projects/45/tasks/201');

    expect(result.taskId).toBe(201);
    expect(result.projectId).toBe(45);
    expect(result.viewType).toBe(ViewType.Detail);
  });

  it('extracts taskId from standalone task URL', () => {
    const result = extractFromURL('https://app.rocketlane.com/tasks/201');

    expect(result.taskId).toBe(201);
    expect(result.viewType).toBe(ViewType.Detail);
  });

  it('detects list view from tasks URL without specific task', () => {
    const result = extractFromURL('https://app.rocketlane.com/projects/45/tasks');

    expect(result.projectId).toBe(45);
    expect(result.taskId).toBeUndefined();
    expect(result.viewType).toBe(ViewType.List);
  });

  it('detects kanban view from board URL', () => {
    const result = extractFromURL('https://app.rocketlane.com/projects/45/board');

    expect(result.projectId).toBe(45);
    expect(result.viewType).toBe(ViewType.Kanban);
  });

  it('detects kanban view from kanban URL', () => {
    const result = extractFromURL('https://app.rocketlane.com/projects/45/kanban');

    expect(result.projectId).toBe(45);
    expect(result.viewType).toBe(ViewType.Kanban);
  });

  it('returns unknown for unrecognized URLs', () => {
    const result = extractFromURL('https://app.rocketlane.com/settings');

    expect(result.viewType).toBe(ViewType.Unknown);
    expect(result.taskId).toBeUndefined();
  });

  it('handles invalid URLs gracefully', () => {
    const result = extractFromURL('not-a-url');

    expect(result.viewType).toBe(ViewType.Unknown);
  });
});
