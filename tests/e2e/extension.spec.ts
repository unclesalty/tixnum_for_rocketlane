import { test, expect } from './fixtures';

// Mock HTML simulating RocketLane's AG Grid list view
const MOCK_LIST_VIEW_HTML = `<!DOCTYPE html>
<html><head><title>RocketLane Tasks</title></head>
<body>
  <div id="root">
    <div class="ag-root-wrapper">
      <div class="ag-body-viewport">
        <div role="row" row-id="32811099" row-index="0" class="ag-row ag-row-level-0">
          <div role="gridcell" col-id="status" class="ag-cell">
            <span class="ag-cell-wrapper ag-cell-expandable ag-row-group">
              <span class="ag-group-value">
                <div class="spacer spacer-medium">
                  <span class="status-indicator task-field-value" data-cy="status-indicator-icon" data-value="In progress"></span>
                  <span title="Design homepage" data-cy="grid.task-title.Design homepage" class="task__TaskTitleWrapper-hbGbPE hPGpzF">Design homepage</span>
                </div>
              </span>
            </span>
          </div>
        </div>
        <div role="row" row-id="32811200" row-index="1" class="ag-row ag-row-level-0">
          <div role="gridcell" col-id="status" class="ag-cell">
            <span class="ag-cell-wrapper ag-cell-expandable ag-row-group">
              <span class="ag-group-value">
                <div class="spacer spacer-medium">
                  <span class="status-indicator task-field-value" data-cy="status-indicator-icon" data-value="To do"></span>
                  <span title="Implement login" data-cy="grid.task-title.Implement login" class="task__TaskTitleWrapper-hbGbPE hPGpzF">Implement login</span>
                </div>
              </span>
            </span>
          </div>
        </div>
        <div role="row" row-id="32811301" row-index="2" class="ag-row ag-row-level-0">
          <div role="gridcell" col-id="status" class="ag-cell">
            <span class="ag-cell-wrapper ag-cell-expandable ag-row-group">
              <span class="ag-group-value">
                <div class="spacer spacer-medium">
                  <span class="status-indicator task-field-value" data-cy="status-indicator-icon" data-value="Done"></span>
                  <span title="Write tests" data-cy="grid.task-title.Write tests" class="task__TaskTitleWrapper-hbGbPE hPGpzF">Write tests</span>
                </div>
              </span>
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;

// Mock HTML simulating RocketLane kanban view
const MOCK_KANBAN_VIEW_HTML = `<!DOCTYPE html>
<html><head><title>RocketLane Kanban</title></head>
<body>
  <div id="root">
    <div class="board">
      <div data-rbd-draggable-id="501" class="kanban-card">
        <span class="card-title">Card task one</span>
      </div>
      <div data-rbd-draggable-id="602" class="kanban-card">
        <span class="card-title">Card task two</span>
      </div>
    </div>
  </div>
</body>
</html>`;

// Mock HTML for task detail view
const MOCK_DETAIL_VIEW_HTML = `<!DOCTYPE html>
<html><head><title>RocketLane Task Detail</title></head>
<body>
  <div id="root">
    <div class="task-detail">
      <h1 role="heading" class="task-detail-title" data-testid="task-detail-title">Fix critical bug</h1>
      <div class="task-body">Task description here</div>
    </div>
  </div>
</body>
</html>`;

function mockRoute(html: string) {
  return (route: any) => {
    route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: html,
    });
  };
}

test.describe('Extension loading', () => {
  test('extension loads without errors', async ({ context }) => {
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.route('https://app.rocketlane.com/projects/1/tasks**', mockRoute(MOCK_LIST_VIEW_HTML));
    await page.goto('https://app.rocketlane.com/projects/1/tasks');
    await page.waitForTimeout(3000);

    expect(errors.filter(e => e.includes('TixNum'))).toHaveLength(0);
    await page.close();
  });
});

test.describe('List view badge injection', () => {
  test('injects badges on AG Grid task rows via row-id', async ({ context }) => {
    const page = await context.newPage();
    await page.route('https://app.rocketlane.com/projects/1/tasks**', mockRoute(MOCK_LIST_VIEW_HTML));
    await page.goto('https://app.rocketlane.com/projects/1/tasks');
    await page.waitForTimeout(4000);

    const badges = await page.locator('.tixnum-badge').all();
    console.log(`Found ${badges.length} badges`);

    expect(badges.length).toBeGreaterThan(0);

    const firstBadge = page.locator('.tixnum-badge').first();
    const text = await firstBadge.textContent();
    console.log(`First badge text: "${text}"`);
    expect(text).toMatch(/^\[\d+\]$/);

    await page.close();
  });

  test('badges have correct task IDs from row-id attributes', async ({ context }) => {
    const page = await context.newPage();
    await page.route('https://app.rocketlane.com/projects/1/tasks**', mockRoute(MOCK_LIST_VIEW_HTML));
    await page.goto('https://app.rocketlane.com/projects/1/tasks');
    await page.waitForTimeout(4000);

    const badgeTexts = await page.locator('.tixnum-badge').allTextContents();
    console.log('All badge texts:', badgeTexts);

    expect(badgeTexts).toContain('[32811099]');
    expect(badgeTexts).toContain('[32811200]');
    expect(badgeTexts).toContain('[32811301]');

    await page.close();
  });

  test('badges are placed before the task name, not at row start', async ({ context }) => {
    const page = await context.newPage();
    await page.route('https://app.rocketlane.com/projects/1/tasks**', mockRoute(MOCK_LIST_VIEW_HTML));
    await page.goto('https://app.rocketlane.com/projects/1/tasks');
    await page.waitForTimeout(4000);

    // Badge should be a sibling immediately before the task name span
    const badgeParent = await page.locator('.tixnum-badge').first().evaluate(el => el.parentElement?.className || '');
    console.log('Badge parent class:', badgeParent);
    // Should be inside the spacer div, not at the row level
    expect(badgeParent).toContain('spacer');

    await page.close();
  });

  test('badges are not duplicated on re-scan', async ({ context }) => {
    const page = await context.newPage();
    await page.route('https://app.rocketlane.com/projects/1/tasks**', mockRoute(MOCK_LIST_VIEW_HTML));
    await page.goto('https://app.rocketlane.com/projects/1/tasks');
    await page.waitForTimeout(4000);

    const countBefore = await page.locator('.tixnum-badge').count();

    await page.evaluate(() => {
      const el = document.createElement('div');
      el.textContent = 'trigger mutation';
      document.body.appendChild(el);
    });
    await page.waitForTimeout(3000);

    const countAfter = await page.locator('.tixnum-badge').count();
    expect(countAfter).toBe(countBefore);

    await page.close();
  });
});

test.describe('Kanban view badge injection', () => {
  test('injects badges on kanban cards', async ({ context }) => {
    const page = await context.newPage();
    await page.route('https://app.rocketlane.com/projects/1/kanban**', mockRoute(MOCK_KANBAN_VIEW_HTML));
    await page.goto('https://app.rocketlane.com/projects/1/kanban');
    await page.waitForTimeout(4000);

    const badgeTexts = await page.locator('.tixnum-badge').allTextContents();
    console.log('Kanban badge texts:', badgeTexts);

    expect(badgeTexts).toContain('[501]');
    expect(badgeTexts).toContain('[602]');

    await page.close();
  });
});

test.describe('Task detail view', () => {
  test('injects badge on task detail title', async ({ context }) => {
    const page = await context.newPage();
    await page.route('https://app.rocketlane.com/projects/1/tasks/789**', mockRoute(MOCK_DETAIL_VIEW_HTML));
    await page.goto('https://app.rocketlane.com/projects/1/tasks/789');
    await page.waitForTimeout(4000);

    const badges = await page.locator('.tixnum-badge').all();
    console.log(`Detail view badges: ${badges.length}`);
    const badgeTexts = await page.locator('.tixnum-badge').allTextContents();
    console.log('Detail badge texts:', badgeTexts);

    expect(badges.length).toBeGreaterThan(0);

    await page.close();
  });
});

test.describe('Popup UI', () => {
  test('popup renders with all controls', async ({ context, extensionId }) => {
    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/popup/popup.html`);
    await page.waitForTimeout(1000);

    await expect(page.locator('h1')).toHaveText('TixNum for RocketLane');

    const isActive = page.locator('#isActive');
    await expect(isActive).toBeVisible();
    await expect(isActive).toBeChecked();

    const format = page.locator('#numberFormat');
    await expect(format).toBeVisible();

    await expect(page.locator('#badgeColor')).toBeVisible();
    await expect(page.locator('#showOnListView')).toBeChecked();
    await expect(page.locator('#showOnKanbanView')).toBeChecked();
    await expect(page.locator('#showOnTaskDetail')).toBeChecked();
    await expect(page.locator('#debugMode')).not.toBeChecked();

    await page.close();
  });

  test('popup toggle saves state', async ({ context, extensionId }) => {
    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/popup/popup.html`);
    await page.waitForTimeout(1000);

    await page.locator('#isActive').uncheck();
    await page.waitForTimeout(500);

    await page.reload();
    await page.waitForTimeout(1000);
    await expect(page.locator('#isActive')).not.toBeChecked();

    await page.close();
  });
});

test.describe('Badge styling', () => {
  test('badges have correct CSS properties', async ({ context }) => {
    const page = await context.newPage();
    await page.route('https://app.rocketlane.com/projects/1/tasks**', mockRoute(MOCK_LIST_VIEW_HTML));
    await page.goto('https://app.rocketlane.com/projects/1/tasks');
    await page.waitForTimeout(4000);

    const badge = page.locator('.tixnum-badge').first();
    if (await badge.count() > 0) {
      await expect(badge).toBeVisible();

      const color = await badge.evaluate((el) => el.style.color);
      const fontWeight = await badge.evaluate((el) => el.style.fontWeight);
      console.log(`Badge style — color: ${color}, fontWeight: ${fontWeight}`);

      expect(color).toBeTruthy();
      expect(fontWeight).toBe('bold');
    }

    await page.close();
  });
});
