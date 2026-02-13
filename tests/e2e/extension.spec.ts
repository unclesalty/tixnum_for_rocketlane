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

// Mock HTML simulating RocketLane kanban view (Ant Design card layout)
const MOCK_KANBAN_VIEW_HTML = `<!DOCTYPE html>
<html><head><title>RocketLane Kanban</title></head>
<body>
  <div id="root">
    <div class="board">
      <div id="32420501" class="Kanban_taskWrapper__80YQm" draggable="true">
        <div class="ant-card ant-card-hoverable task-card__Card-bsotBL">
          <div class="ant-card-body">
            <div class="task-card__ContentWrapper-bLSDkN">
              <div class="task-card__Flex-btupkA">
                <div data-cy="task-card-title" class="task-card__TitleWrapper-kluMUE">
                  <div title="Card task one" class="task-card__Title-cyHoCv">Card task one</div>
                  <div class="task-card__SubTitle-dPSBeb">Project Alpha</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div id="32420602" class="Kanban_taskWrapper__80YQm" draggable="true">
        <div class="ant-card ant-card-hoverable task-card__Card-bsotBL">
          <div class="ant-card-body">
            <div class="task-card__ContentWrapper-bLSDkN">
              <div class="task-card__Flex-btupkA">
                <div data-cy="task-card-title" class="task-card__TitleWrapper-kluMUE">
                  <div title="Card task two" class="task-card__Title-cyHoCv">Card task two</div>
                  <div class="task-card__SubTitle-dPSBeb">Project Beta</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;

// Mock HTML for task detail drawer with subtasks
const MOCK_DETAIL_VIEW_HTML = `<!DOCTYPE html>
<html><head><title>RocketLane Task Detail</title></head>
<body>
  <div id="root">
    <div class="ag-root-wrapper"></div>
    <div class="ant-drawer ant-drawer-open">
      <div class="ant-drawer-content" role="dialog">
        <div class="ant-drawer-wrapper-body">
          <div class="ant-drawer-body">
            <div class="header-taskname__Wrapper-cclBcc">
              <header>
                <div class="task-name-input_wrapper__Eu1mE">
                  <textarea data-cy="task-drawer.task-name" class="ant-input task-name-input_input__chxQ1">Fix critical bug</textarea>
                </div>
              </header>
            </div>
            <div class="ant-collapse">
              <table>
                <tbody class="ant-table-tbody">
                  <tr data-row-key="32464152">
                    <td class="task-name">
                      <div class="task-name-cell__Container-fPIIiA">
                        <div data-cy="tasks.section-task.name" title="Enable Country Picklists" class="task-name-cell__TaskName-gWtAnZ">
                          <div class="project-template-task">Enable Country Picklists</div>
                        </div>
                      </div>
                    </td>
                  </tr>
                  <tr data-row-key="32464293">
                    <td class="task-name">
                      <div class="task-name-cell__Container-fPIIiA">
                        <div data-cy="tasks.section-task.name" title="Industry clean up" class="task-name-cell__TaskName-gWtAnZ">
                          <div class="project-template-task">Industry clean up</div>
                        </div>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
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

const BADGE_TIMEOUT = 10000;

test.describe('Extension loading', () => {
  test('extension loads without errors', async ({ context }) => {
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.route('https://app.rocketlane.com/projects/1/tasks**', mockRoute(MOCK_LIST_VIEW_HTML));
    await page.goto('https://app.rocketlane.com/projects/1/tasks');
    await page.waitForSelector('.tixnum-badge', { timeout: BADGE_TIMEOUT }).catch(() => {});
    await page.waitForTimeout(1000);

    expect(errors.filter(e => e.includes('TixNum'))).toHaveLength(0);
    await page.close();
  });
});

test.describe('List view badge injection', () => {
  test('injects badges on AG Grid task rows via row-id', async ({ context }) => {
    const page = await context.newPage();
    await page.route('https://app.rocketlane.com/projects/1/tasks**', mockRoute(MOCK_LIST_VIEW_HTML));
    await page.goto('https://app.rocketlane.com/projects/1/tasks');
    await page.waitForSelector('.tixnum-badge', { timeout: BADGE_TIMEOUT });

    const badges = await page.locator('.tixnum-badge').all();
    console.log(`Found ${badges.length} badges`);

    expect(badges.length).toBeGreaterThan(0);

    const firstBadge = page.locator('.tixnum-badge').first();
    const text = await firstBadge.textContent();
    console.log(`First badge text: "${text}"`);
    // Default format is %client-%shortid; no client name on mock page → "-XXXX"
    expect(text).toMatch(/-\d{4}$/);

    await page.close();
  });

  test('badges have correct task IDs from row-id attributes', async ({ context }) => {
    const page = await context.newPage();
    await page.route('https://app.rocketlane.com/projects/1/tasks**', mockRoute(MOCK_LIST_VIEW_HTML));
    await page.goto('https://app.rocketlane.com/projects/1/tasks');
    await page.waitForSelector('.tixnum-badge', { timeout: BADGE_TIMEOUT });

    const badgeTexts = await page.locator('.tixnum-badge').allTextContents();
    console.log('All badge texts:', badgeTexts);

    // Default format %client-%shortid with no client name → last 4 digits
    expect(badgeTexts).toContain('-1099');
    expect(badgeTexts).toContain('-1200');
    expect(badgeTexts).toContain('-1301');

    await page.close();
  });

  test('badges are placed before the task name, not at row start', async ({ context }) => {
    const page = await context.newPage();
    await page.route('https://app.rocketlane.com/projects/1/tasks**', mockRoute(MOCK_LIST_VIEW_HTML));
    await page.goto('https://app.rocketlane.com/projects/1/tasks');
    await page.waitForSelector('.tixnum-badge', { timeout: BADGE_TIMEOUT });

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
    await page.waitForSelector('.tixnum-badge', { timeout: BADGE_TIMEOUT });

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
    await page.waitForSelector('.tixnum-badge', { timeout: BADGE_TIMEOUT });

    const badgeTexts = await page.locator('.tixnum-badge').allTextContents();
    console.log('Kanban badge texts:', badgeTexts);

    // Default format %client-%shortid with no client name → last 4 digits
    expect(badgeTexts).toContain('-0501');
    expect(badgeTexts).toContain('-0602');

    await page.close();
  });
});

test.describe('Task detail drawer', () => {
  test('injects badges on drawer subtask rows', async ({ context }) => {
    const page = await context.newPage();
    await page.route('https://app.rocketlane.com/projects/1/tasks/789**', mockRoute(MOCK_DETAIL_VIEW_HTML));
    await page.goto('https://app.rocketlane.com/projects/1/tasks/789');
    await page.waitForSelector('.tixnum-badge', { timeout: BADGE_TIMEOUT });

    const badges = await page.locator('.tixnum-badge').all();
    console.log(`Drawer badges: ${badges.length}`);
    const badgeTexts = await page.locator('.tixnum-badge').allTextContents();
    console.log('Drawer badge texts:', badgeTexts);

    // Should have at least the 2 subtask badges
    expect(badges.length).toBeGreaterThanOrEqual(2);
    // Subtask IDs: 32464152 → -4152, 32464293 → -4293
    expect(badgeTexts).toContain('-4152');
    expect(badgeTexts).toContain('-4293');

    await page.close();
  });

});

test.describe('Popup UI', () => {
  test('popup renders with all controls', async ({ context, extensionId }) => {
    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/popup/popup.html`);
    await page.waitForSelector('h1', { timeout: 5000 });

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
    await expect(page.locator('#customDomain')).toBeVisible();
    await expect(page.locator('#debugMode')).not.toBeChecked();

    await page.close();
  });

  test('popup toggle saves state', async ({ context, extensionId }) => {
    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/popup/popup.html`);
    await page.waitForSelector('#isActive', { timeout: 5000 });

    await page.locator('#isActive').uncheck();
    await page.waitForTimeout(500);

    await page.reload();
    await page.waitForSelector('#isActive', { timeout: 5000 });
    await expect(page.locator('#isActive')).not.toBeChecked();

    await page.close();
  });
});

test.describe('Badge styling', () => {
  test('badges have correct CSS properties', async ({ context }) => {
    const page = await context.newPage();
    await page.route('https://app.rocketlane.com/projects/1/tasks**', mockRoute(MOCK_LIST_VIEW_HTML));
    await page.goto('https://app.rocketlane.com/projects/1/tasks');
    await page.waitForSelector('.tixnum-badge', { timeout: BADGE_TIMEOUT });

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
