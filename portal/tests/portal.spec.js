const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const { PAGES, readChangelog, skillMarks } = require('../../scripts/build-portal');
const { readPayload } = require('../../scripts/check-portal');

const pageURL = (file) => pathToFileURL(path.resolve(__dirname, '../generated', file)).href;
const portalURL = pageURL('index.html');
const diagnostics = new WeakMap();

async function capture(page, testInfo, name) {
  const target = path.resolve(__dirname, '../../.atb-work/portal/screenshots', testInfo.project.name, `${name}.png`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  await page.screenshot({ path: target, animations: 'disabled' });
  await testInfo.attach(name, { path: target, contentType: 'image/png' });
}

// With reduced motion, each element changes its style through a very short transition: after a new theme or a new
// window width, the page shows the old style for a moment. Without transitions, it shows the final style at once.
async function endTransitions(page) {
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' });
}

async function checkAccessibility(page, testInfo, name) {
  await endTransitions(page);
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  await testInfo.attach(`${name}-accessibility`, {
    body: JSON.stringify({ violations: results.violations, incomplete: results.incomplete }, null, 2),
    contentType: 'application/json',
  });
  expect(results.violations, `${name}: ${JSON.stringify(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) })))}`).toEqual([]);
}

async function checkLayout(page) {
  await endTransitions(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

test.beforeEach(async ({ page }) => {
  const problems = { errors: [], remoteRequests: [] };
  diagnostics.set(page, problems);
  page.on('pageerror', (error) => problems.errors.push(error.message));
  page.on('request', (request) => { if (/^https?:/.test(request.url())) problems.remoteRequests.push(request.url()); });
  await page.goto(portalURL);
  await expect(page.locator('#skills-grid .skill-card')).toHaveCount(54);
  await page.evaluate(() => document.fonts.ready);
});

test('readable catalog, filters, and skill details', async ({ page }, testInfo) => {
  const { errors, remoteRequests } = diagnostics.get(page);

  await expect(page.locator('#result-summary')).toHaveText('Showing all 54 skills');
  await expect(page.locator('html')).toHaveAttribute('data-theme', testInfo.project.use.colorScheme);
  await expect(page.getByRole('searchbox', { name: 'Search skills' })).toBeInViewport();
  await expect(page.getByRole('navigation', { name: 'Primary navigation' })).toBeVisible();
  await expect(page.locator('#skill-count')).toHaveText('54');
  await expect(page.getByRole('button', { name: 'Reset filters', exact: true })).toBeVisible();
  await checkLayout(page);
  await capture(page, testInfo, 'home');
  await checkAccessibility(page, testInfo, 'catalog');
  await checkTaskShortcuts(page);

  const guide = page.locator('.discovery-walkthrough');
  await expect(guide).not.toHaveAttribute('open');
  await guide.locator('summary').click();
  const bucket = page.locator('[data-category-bucket]').first();
  await bucket.click();
  await expect(bucket).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#category-bucket-panel')).toBeVisible();
  await expect(page.locator('#category-bucket-skills .category-skill-card').first()).toBeVisible();
  await checkLayout(page);
  await bucket.click();
  await expect(page.locator('#category-bucket-panel')).toBeHidden();
  await guide.locator('summary').click();

  const search = page.getByRole('searchbox', { name: 'Search skills' });
  await search.fill('pr-review');
  const category = page.locator('#category-filters').getByRole('button', { name: 'Review & Quality', exact: true });
  await category.click();
  await expect(category).toHaveAttribute('aria-pressed', 'true');
  await expect(category).toBeFocused();
  const tag = page.locator('#tag-filters').getByRole('button', { name: '#review', exact: true });
  await tag.click();
  await expect(tag).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#result-summary')).toContainText('match your filters');
  const card = page.locator('#skills-grid .skill-card').filter({ has: page.locator('.skill-id', { hasText: /^pr-review$/ }) });
  await expect(card).toHaveCount(1);
  await search.scrollIntoViewIfNeeded();
  await capture(page, testInfo, 'finder');
  await checkAccessibility(page, testInfo, 'filtered-catalog');
  await page.locator('.results-bar').evaluate((element) => element.scrollIntoView({ block: 'start' }));
  await capture(page, testInfo, 'results');

  const open = card.locator('.card-open');
  await open.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('#detail-title')).toContainText('PR Review');
  await checkLayout(page);
  await capture(page, testInfo, 'skill-details');
  await checkAccessibility(page, testInfo, 'skill-details');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(open).toBeFocused();

  await search.fill('no-such-skill-908172');
  await expect(page.locator('#empty-state')).toBeVisible();
  await page.locator('#empty-clear').click();
  await expect(page.locator('#skills-grid .skill-card')).toHaveCount(54);

  await page.locator('#category-filters').getByRole('button', { name: 'Review & Quality', exact: true }).click();
  await expect(page.locator('#result-summary')).toContainText('match your filters');
  await page.getByRole('button', { name: 'Reset filters', exact: true }).click();
  await expect(page.locator('#result-summary')).toHaveText('Showing all 54 skills');

  await expect(page.getByRole('navigation', { name: 'Primary navigation' }).locator('[aria-current="page"]')).toHaveText('Skill library');
  await expect(page.locator('#workflow-list, #use-case-list, #host-setup-list')).toHaveCount(0);
  expect(errors).toEqual([]);
  expect(remoteRequests).toEqual([]);
});

test('workflows page shows the index, then one workflow at a time', async ({ page }, testInfo) => {
  const { errors, remoteRequests } = diagnostics.get(page);
  await page.goto(pageURL('workflows.html'));
  await expect(page.getByRole('navigation', { name: 'Primary navigation' }).locator('[aria-current="page"]')).toHaveText('Workflows');
  const cards = page.locator('#start-here-list .start-card');
  await expect(cards).toHaveCount(11);
  await expect(page.locator('#workflow-detail')).toBeHidden();
  await expect(cards.first().locator('.start-card-first')).toHaveText('User Research Synthesis');
  await expect(cards.first().locator('.start-card-last')).toHaveText('Product Outcome Review');
  await expect(cards.first().locator('.start-card-count')).toHaveText('6 stages, 3 gates');
  await checkLayout(page);
  await capture(page, testInfo, 'workflows');
  await checkAccessibility(page, testInfo, 'workflow-index');

  await cards.first().click();
  await expect(page).toHaveURL(/#workflow\/product-learning$/);
  await expect(page.locator('#start-here-list')).toBeHidden();
  await expect(page.locator('#workflow-list .workflow-card')).toHaveCount(1);
  await expect(page.locator('#workflow-rail-list [aria-current="true"]')).toHaveText('Product decisions and learning');
  await checkLayout(page);
  await capture(page, testInfo, 'workflow-stages');
  await checkProductLearningWorkflow(page, testInfo);

  await page.locator('#workflow-rail-list').getByRole('link', { name: 'Technical health and modernization' }).click();
  const improvement = page.locator('#workflow-codebase-improvement');
  await expect(improvement.locator('.stage-skill').first()).toHaveText('Technical Debt Discovery');
  await expect(improvement.locator('.stage-skill[data-open-skill="tech-backlog-assessment"]')).toHaveText('Tech Backlog Assessment');
  await expect(page.locator('#workflow-product-learning')).toHaveCount(0);
  await page.goto(`${pageURL('workflows.html')}#workflow/security-sensitive-change`);
  const architecture = page.locator('#workflow-security-sensitive-change');
  await expect(architecture.locator('.stage-skill').first()).toHaveText('System Design');
  await expect(architecture.locator('.stage-skill[data-open-skill="threat-model"]')).toHaveText('Threat Model');

  await page.locator('#workflow-back').click();
  await expect(cards).toHaveCount(11);
  await expect(page.locator('#start-here-list')).toBeVisible();
  await expect(page.locator('#workflow-detail')).toBeHidden();
  expect(errors).toEqual([]);
  expect(remoteRequests).toEqual([]);
});

// Two boxes overlap, or a text line is wider than its box.
const stripProblems = (page) => page.locator('#workflow-list .flow-strip').evaluateAll((strips) => strips.flatMap((strip) => {
  const boxes = Array.from(strip.querySelectorAll('.flow-box'), (box) => box.getBoundingClientRect());
  const overlaps = boxes.flatMap((a, i) => boxes.slice(i + 1)
    .filter((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)
    .map(() => `boxes overlap: ${i}`));
  const wide = Array.from(strip.querySelectorAll('.flow-stage text')).filter((text) => {
    const box = text.parentNode.querySelector('.flow-box').getBoundingClientRect();
    const line = text.getBoundingClientRect();
    return line.width && (line.left < box.left || line.right > box.right);
  }).map((text) => `text is wider than its box: ${text.textContent}`);
  return [...overlaps, ...wide];
}));

test('each workflow strip fits its boxes at phone and desktop width', async ({ page }) => {
  await page.goto(pageURL('workflows.html'));
  const workflows = await page.evaluate(() => window.AGENT_TOOLBELT_DATA.workflows.map(({ id, stages }) => ({ id, stages: stages.length })));
  expect(workflows).toHaveLength(11);
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const { id, stages } of workflows) {
      await page.goto(`${pageURL('workflows.html')}#workflow/${id}`);
      await expect(page.locator(`#workflow-${id} .flow-primary .flow-box`)).toHaveCount(stages);
      expect(await stripProblems(page), `${id} at ${width}px`).toEqual([]);
      await checkLayout(page);
    }
  }
});

test('workflow strip boxes move to their stage and mark it in both places', async ({ page }) => {
  await page.goto(`${pageURL('workflows.html')}#workflow/feature-delivery`);
  const workflow = page.locator('#workflow-feature-delivery');
  const boxes = workflow.locator('.flow-primary').getByRole('button');
  const items = workflow.locator('.workflow-stage');
  await expect(boxes).toHaveCount(8);
  for (const [index, key] of [[4, null], [6, 'Enter'], [2, ' ']]) {
    if (key) await boxes.nth(index).press(key);
    else await boxes.nth(index).click();
    await expect(page.locator(`#feature-delivery-stage-${index + 1}`)).toBeFocused();
    await expect(page.locator(`#feature-delivery-stage-${index + 1}`)).toBeInViewport();
    await expect(boxes.nth(index)).toHaveAttribute('aria-current', 'step');
    await expect(items.nth(index)).toHaveAttribute('aria-current', 'step');
    await expect(items.nth(index).locator('.stage-current')).toBeVisible();
    await expect(workflow.locator('[aria-current="step"]')).toHaveCount(2);
  }
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page).toHaveURL(/#workflow\/feature-delivery$/);
});

test('workflow strip comparison names the shared skills and passes the accessibility scan', async ({ page }, testInfo) => {
  const { errors, remoteRequests } = diagnostics.get(page);
  for (const id of ['security-sensitive-change', 'codebase-improvement']) {
    await page.goto(`${pageURL('workflows.html')}#workflow/${id}`);
    const strip = page.locator(`#workflow-${id} .workflow-flow`);
    await strip.scrollIntoViewIfNeeded();
    await capture(page, testInfo, `strip-${id}`);
    await strip.screenshot({ path: path.resolve(__dirname, '../../.atb-work/portal/screenshots', testInfo.project.name, `strip-only-${id}.png`) });
  }
  await checkAccessibility(page, testInfo, 'workflow-strip');
  await page.goto(`${pageURL('workflows.html')}#workflow/bug-fixing`);
  const workflow = page.locator('#workflow-bug-fixing');
  await checkAccessibility(page, testInfo, 'workflow-strip-bug-fixing');
  const select = workflow.getByLabel('Compare with');
  await select.focus();
  await select.selectOption('pr-review');
  await expect(select).toBeFocused();
  await expect(workflow.locator('.flow-strip')).toHaveCount(2);
  await expect(workflow.locator('.flow-compare-summary')).toHaveText('Both use: PR Review.');
  await expect(workflow.locator('.flow-stage.is-shared .flow-shared')).toHaveText(['in both', 'in both']);
  await expect(workflow.locator('.flow-stage.is-shared .flow-shared').first()).toBeVisible();
  await expect(workflow.locator('.flow-primary').getByRole('button', { name: /in both workflows/ })).toHaveCount(1);
  expect(await stripProblems(page)).toEqual([]);
  await checkLayout(page);
  await capture(page, testInfo, 'workflow-compare');
  await checkAccessibility(page, testInfo, 'workflow-strip-compare');
  await select.selectOption('');
  await expect(workflow.locator('.flow-strip')).toHaveCount(1);
  await expect(workflow.locator('.is-shared')).toHaveCount(0);
  await expect(workflow.getByRole('button', { name: /in both workflows/ })).toHaveCount(0);
  expect(errors).toEqual([]);
  expect(remoteRequests).toEqual([]);
});

test('use cases page groups by role, filters, and links to skill details', async ({ page }, testInfo) => {
  const { errors } = diagnostics.get(page);
  await page.goto(pageURL('use-cases.html'));
  await expect(page.getByRole('navigation', { name: 'Primary navigation' }).locator('[aria-current="page"]')).toHaveText('Use cases');
  const cards = page.locator('#use-case-list .use-case-card');
  const total = await cards.count();
  expect(total).toBeGreaterThan(0);
  expect(await page.locator('#use-case-list .use-case-section').count()).toBeGreaterThan(1);
  const summaries = await page.evaluate(() => window.AGENT_TOOLBELT_DATA.use_cases.map((useCase) => useCase.summary));
  expect((await page.locator('.use-case-summary').allTextContents()).sort()).toEqual(summaries.sort());
  await checkLayout(page);
  await capture(page, testInfo, 'use-cases');
  await checkAccessibility(page, testInfo, 'use-cases');
  const qa = page.locator('#use-case-groups').getByRole('button', { name: 'QA and test' });
  await qa.click();
  await expect(qa).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#use-case-list .use-case-section')).toHaveCount(1);
  const qaCount = await cards.count();
  expect(qaCount).toBeGreaterThan(0);
  expect(qaCount).toBeLessThan(total);
  await expect(page.locator('#use-case-list .use-case-group-name')).toHaveText('QA and test');
  await checkAccessibility(page, testInfo, 'use-cases-filtered');
  await cards.first().locator('.detail-related button').first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('.detail-use-cases li').first()).toBeVisible();
  await page.locator('.detail-workflows button').first().click();
  await expect(page).toHaveURL(/workflows\.html#workflow\//);
  await expect(page.locator('#workflow-list .workflow-card')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('a use case opens in its own view from a card and a deep link, and the way back keeps the role', async ({ page }, testInfo) => {
  const { errors, remoteRequests } = diagnostics.get(page);
  const slug = 'journey-bug-report-to-regression-test';
  await page.goto(pageURL('use-cases.html'));
  const role = page.locator('#use-case-groups').getByRole('button', { name: 'End-to-end journeys' });
  await role.click();
  const title = page.locator(`#use-case-${slug} h3 a`);
  await title.click();
  const view = page.locator('#use-case-view');
  await expect(page).toHaveURL(new RegExp(`#use-case/${slug}$`));
  await expect(page.locator('#use-case-index')).toBeHidden();
  await expect(view.locator('h1')).toBeFocused();
  await expect(view.locator('table').first()).toBeVisible();
  await expect(view.locator('pre').first()).toBeVisible();
  await expect(view.locator('li').first()).toBeVisible();
  await checkLayout(page);
  await capture(page, testInfo, 'use-case');
  await checkAccessibility(page, testInfo, 'use-case');

  await page.locator('#use-case-back').click();
  await expect(page).toHaveURL(/use-cases\.html$/);
  await expect(role).toHaveAttribute('aria-pressed', 'true');
  await expect(title).toBeFocused();
  await title.click();
  await expect(view).toBeVisible();
  await page.goBack();
  await expect(page.locator('#use-case-index')).toBeVisible();
  await expect(role).toHaveAttribute('aria-pressed', 'true');

  await page.goto(`${pageURL('use-cases.html')}#use-case/no-such-use-case`);
  await expect(page.locator('#use-case-index')).toBeVisible();
  await expect(page.locator('#use-case-detail')).toBeHidden();
  expect(errors).toEqual([]);
  expect(remoteRequests).toEqual([]);
});

test('a use case view opens skill dialogs and keeps its place when one closes', async ({ page }) => {
  const { errors, remoteRequests } = diagnostics.get(page);
  const address = `${pageURL('use-cases.html')}#use-case/dev-run-agents-in-parallel`;
  await page.goto(address);
  const view = page.locator('#use-case-view');
  await expect(view.locator('h1')).toBeVisible();
  for (const opener of [view.locator('.use-case-skills button').first(), view.locator('.use-case-body a[href^="#skill/"]').first()]) {
    await opener.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page).toHaveURL(address);
    await expect(view).toBeVisible();
    await expect(opener).toBeFocused();
  }

  await page.goto(`${portalURL}#skill/worktree`);
  await page.locator('.detail-use-cases a').first().click();
  await expect(page).toHaveURL(/use-cases\.html#use-case\//);
  await expect(view.locator('h1')).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();

  await page.goto(`${pageURL('use-cases.html')}#use-case/ops-gate-each-phase`);
  const link = view.locator('.use-case-body a[href*="/uc-"]').first();
  const target = (await link.getAttribute('href')).split('/').pop();
  await link.click();
  await expect(view.locator(`#${target}`)).toBeFocused();
  await expect(view.locator(`#${target}`)).toBeInViewport();
  expect(errors).toEqual([]);
  expect(remoteRequests).toEqual([]);
});

test('each use case fits the window, and a wide table scrolls in its own box', async ({ page }, testInfo) => {
  const { errors } = diagnostics.get(page);
  await page.goto(pageURL('use-cases.html'));
  const slugs = await page.evaluate(() => window.AGENT_TOOLBELT_DATA.use_cases.map((useCase) => useCase.slug));
  await endTransitions(page);
  const wide = [];
  for (const slug of slugs) {
    await page.evaluate((value) => { window.location.hash = `#use-case/${value}`; }, slug);
    await expect(page.locator('#use-case-view h1')).toBeFocused();
    const fit = await page.evaluate(() => ({
      page: document.documentElement.scrollWidth <= window.innerWidth,
      scrolls: Array.from(document.querySelectorAll('.use-case-scroll')).some((box) => box.scrollWidth > box.clientWidth)
    }));
    if (!fit.page) wide.push(slug);
    if (testInfo.project.use.isMobile && slug === 'journey-bug-report-to-regression-test') expect(fit.scrolls).toBe(true);
  }
  expect(wide).toEqual([]);
  expect(errors).toEqual([]);
});

test('setup page shows host install commands', async ({ page }, testInfo) => {
  const { errors, remoteRequests } = diagnostics.get(page);
  await page.goto(pageURL('setup.html'));
  await expect(page.getByRole('navigation', { name: 'Primary navigation' }).locator('[aria-current="page"]')).toHaveText('Setup');
  const hostCards = page.locator('#host-setup-list .host-setup-card');
  await expect(hostCards).toHaveCount(5);
  const hosts = await page.evaluate(() => window.AGENT_TOOLBELT_DATA.hosts);
  for (const [index, host] of hosts.entries()) {
    const card = hostCards.nth(index);
    await expect(card.locator('h3')).toHaveText(host.name);
    await expect(card.locator('.host-steps li')).toHaveText(host.installation);
    await expect(card.locator('.host-block h4').first()).toHaveText('Install');
    await expect(card.locator('.host-command-list').first().locator('.host-command')).toHaveText(host.install_commands);
    await expect(card.getByRole('button', { name: `Copy ${host.name} install commands` })).toHaveAttribute('data-copy-text', host.install_commands.join('\n'));
  }
  await expect(hostCards.filter({ has: page.getByRole('heading', { name: 'Claude Code' }) })).toContainText('claude --plugin-dir /path/to/agent-toolbelt');
  await expect(hostCards.filter({ has: page.getByRole('heading', { name: 'Pi', exact: true }) })).not.toContainText('For development from a clone');
  await checkLayout(page);
  await capture(page, testInfo, 'setup');
  await checkAccessibility(page, testInfo, 'setup');
  expect(errors).toEqual([]);
  expect(remoteRequests).toEqual([]);
});

test('setup page lists each command and the optional plugins, not the inventory', async ({ page }, testInfo) => {
  const { errors } = diagnostics.get(page);
  await page.goto(pageURL('setup.html'));
  const folder = path.resolve(__dirname, '../../commands');
  const names = fs.readdirSync(folder).filter((file) => file.endsWith('.md') && file !== 'README.md').map((file) => `/${file.slice(0, -3)}`).sort();
  const rows = page.locator('.command-table tbody tr');
  await expect(rows).toHaveCount(names.length);
  expect((await rows.locator('td:first-child').allTextContents()).sort()).toEqual(names);
  await expect(page.locator('#optional-plugin-list li')).toContainText(['agent-toolbelt-auto-agent']);
  await expect(page.locator('body')).not.toContainText(/cataloged surfaces|compatibility inventory|legacy surfaces|removable/i);
  await checkLayout(page);
  await capture(page, testInfo, 'setup-commands');
  await checkAccessibility(page, testInfo, 'setup-commands');
  expect(errors).toEqual([]);
});

test('setup page filters the commands', async ({ page }) => {
  await page.goto(pageURL('setup.html'));
  const rows = page.locator('.command-table tbody tr');
  const total = await rows.count();
  const filter = page.getByRole('searchbox', { name: 'Filter commands' });
  await filter.fill('/code-smell');
  await expect(rows).toHaveCount(1);
  await expect(page.locator('#command-count')).toHaveText(`1 of ${total} commands`);
  await filter.fill('no-such-command');
  await expect(page.locator('#command-list')).toHaveText('No commands match this filter.');
  await filter.fill('');
  await expect(rows).toHaveCount(total);
});

test('setup page links a command to its skill dialog', async ({ page }) => {
  await page.goto(pageURL('setup.html'));
  await page.getByRole('searchbox', { name: 'Filter commands' }).fill('/code-smell');
  await page.locator('.command-table .skill-chip').click();
  await expect(page.getByRole('dialog').locator('#detail-title')).toHaveText('Simplify Code');
  await expect(page.locator('.detail-commands code')).toContainText(['/code-smell', '/simplify-code']);
});

test('setup page shows a command with no description by its name', async ({ page }) => {
  await page.goto(pageURL('setup.html'));
  await page.evaluate(() => window.AGENT_TOOLBELT_DATA.commands.push({ name: 'bare-command', description: '', skill: null }));
  await page.getByRole('searchbox', { name: 'Filter commands' }).fill('bare-command');
  await expect(page.locator('.command-table tbody td')).toHaveText(['/bare-command', '', '']);
});

test('setup page receives the old capabilities link', async ({ page }) => {
  await page.goto(`${portalURL}#capabilities`);
  await expect(page).toHaveURL(/setup\.html#commands$/);
});

test('links to the earlier one-page portal reach the new pages', async ({ page }) => {
  await page.goto(`${portalURL}#workflow/bug-fixing`);
  await expect(page).toHaveURL(/workflows\.html#workflow\/bug-fixing$/);
  await expect(page.locator('#workflow-bug-fixing')).toBeVisible();
  await page.goto(`${portalURL}#use-cases`);
  await expect(page).toHaveURL(/use-cases\.html$/);
  await page.goto(`${portalURL}#hosts`);
  await expect(page).toHaveURL(/setup\.html$/);
  await page.goto(`${portalURL}#skill/pr-review`);
  await expect(page.locator('#detail-title')).toHaveText('PR Review');
});

test('theme preference persists and keyboard focus is visible', async ({ page }, testInfo) => {
  const initial = testInfo.project.use.colorScheme;
  const next = initial === 'dark' ? 'light' : 'dark';
  const toggle = page.locator('#theme-toggle');
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', next);
  await expect(toggle).toHaveAccessibleName(`Use ${initial} theme`);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', next);
  await expect(page.locator('#skills-grid .skill-card')).toHaveCount(54);
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  const outline = await skip.evaluate((element) => {
    const style = getComputedStyle(element);
    return { width: parseFloat(style.outlineWidth), style: style.outlineStyle };
  });
  expect(outline.width).toBeGreaterThanOrEqual(2);
  expect(outline.style).not.toBe('none');
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('searchbox', { name: 'Search skills' })).toBeFocused();
  await expect(page.getByRole('searchbox', { name: 'Search skills' })).toBeInViewport();
});

test('hero install tabs switch hosts and copy commands', async ({ page, context }, testInfo) => {
  test.skip(testInfo.project.name.startsWith('mobile'), 'The hero install block is hidden on phones.');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const tabs = page.getByRole('tablist', { name: 'Install commands by agent host' });
  const panel = page.locator('#hero-install-panel');
  const claude = ['claude plugin marketplace add Ryan-Thurman/agent-toolbelt', 'claude plugin install agent-toolbelt@agent-toolbelt'];
  await expect(tabs.getByRole('tab')).toHaveCount(5);
  await expect(tabs.getByRole('tab').first()).toHaveText('Claude Code');
  await expect(tabs.getByRole('tab', { name: 'Claude Code' })).toHaveAttribute('aria-selected', 'true');
  await expect(panel.locator('.install-line')).toHaveText(claude.map((command) => `$${command}`));
  expect(await tabs.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  await expect(page.locator('.hero-install-link')).toBeHidden();
  await tabs.getByRole('tab', { name: 'Codex' }).click();
  await expect(panel.locator('.install-line')).toHaveCount(2);
  await expect(panel).toContainText('codex plugin add agent-toolbelt@agent-toolbelt');
  await page.keyboard.press('ArrowLeft');
  await expect(tabs.getByRole('tab', { name: 'Claude Code' })).toBeFocused();
  await expect(tabs.getByRole('tab', { name: 'Claude Code' })).toHaveAttribute('aria-selected', 'true');
  const copy = page.getByRole('button', { name: 'Copy Claude Code install commands' }).first();
  await copy.click();
  await expect(copy.locator('.copy-status')).toHaveText('Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(claude.join('\n'));
});

test('hero install tabs fit above the phone breakpoint', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.startsWith('mobile'), 'The hero install block is hidden on phones.');
  const tabs = page.getByRole('tablist', { name: 'Install commands by agent host' });
  for (const width of [601, 800, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await expect(tabs).toBeVisible();
    expect(await tabs.evaluate((element) => element.scrollWidth <= element.clientWidth), `tabs at ${width}px`).toBe(true);
    for (const tab of await tabs.getByRole('tab').all()) {
      await expect(tab).toBeInViewport({ ratio: 1 });
    }
  }
});

test('phone first screen has the install link and the search field', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('mobile'), 'The install link shows only on phones.');
  const link = page.getByRole('link', { name: 'Install', exact: true });
  await expect(link).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('searchbox', { name: 'Search skills' })).toBeInViewport({ ratio: 1 });
  await link.click();
  await expect(page).toHaveURL(/setup\.html$/);
});

test('primary navigation fits across its responsive breakpoints', async ({ page }) => {
  // The fonts of another system can be wider, so check one wide font on each system.
  await page.addStyleTag({ content: '* { font-family: Verdana, "DejaVu Sans", sans-serif !important; }' });
  for (const width of [320, 390, 600, 601, 700, 701, 800, 801, 900, 901]) {
    await page.setViewportSize({ width, height: 844 });
    await checkLayout(page);
    for (const link of await page.locator('.top-nav a').all()) {
      await expect(link).toBeInViewport({ ratio: 1 });
    }
  }
});

test('skill search sits at the top of the library page at each width', async ({ page }) => {
  const field = page.locator('.search-field');
  for (const width of [320, 390, 601, 1200, 1201, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await checkLayout(page);
    const box = await field.boundingBox();
    expect(box.y + box.height, `search field at ${width}px`).toBeLessThanOrEqual(200);
    for (const link of await page.locator('.top-nav a').all()) {
      await expect(link).toBeInViewport({ ratio: 1 });
    }
  }
});

test('skill search shows the best match while the reader types', async ({ page }) => {
  const search = page.getByRole('searchbox', { name: 'Search skills' });
  await search.pressSequentially('review');
  const first = page.locator('#skills-grid .skill-card').first();
  await expect(first.locator('h3')).toContainText(/review/i);
  await expect(first.locator('.skill-match')).toHaveText('Best match: name');
  await expect(page.locator('.skill-match')).toHaveCount(1);
  await expect(first.locator('h3')).toBeInViewport({ ratio: 1 });
  const header = await page.locator('.site-header').boundingBox();
  expect((await first.locator('h3').boundingBox()).y).toBeGreaterThanOrEqual(header.y + header.height);
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(page.locator('#skills-grid .skill-card')).toHaveCount(54);
  await expect(search).toBeFocused();
});

test('skill search explains output, prompt, and other text matches', async ({ page }) => {
  const search = page.getByRole('searchbox', { name: 'Search skills' });
  for (const query of ['commit', 'checkpoint', 'confidence']) {
    await search.fill(query);
    await expect(page.locator('#skills-grid .skill-card').first().locator('.skill-match')).toHaveText(/Best match: (output or prompt|other skill text)/);
    await expect(page.locator('.skill-match')).toHaveCount(1);
  }
  await search.fill('how do i the a to');
  await expect(page.locator('.skill-match')).toHaveCount(0);
});

test('skill search field shows only where there are results', async ({ page }) => {
  await page.goto(pageURL('workflows.html'));
  await expect(page.locator('#skill-search')).toBeHidden();
});

async function openSkill(page, id) {
  await page.goto(`${portalURL}#skill/${id}`);
  await expect(page.locator('#skill-detail .skill-id')).toHaveText(id);
}

test('skill dialog has the invocation inside its first 600 pixels', async ({ page }, testInfo) => {
  const ids = await page.evaluate(() => window.AGENT_TOOLBELT_DATA.skills.map((skill) => skill.id));
  const low = [];
  for (const id of ids) {
    await openSkill(page, id);
    const bottom = await page.locator('#skill-dialog').evaluate((dialog) => dialog.querySelector('.detail-invoke').getBoundingClientRect().bottom - dialog.getBoundingClientRect().top + dialog.scrollTop);
    if (bottom > 600) low.push(`${id}: ${bottom}`);
    expect(await page.locator('#skill-dialog').evaluate((dialog) => dialog.scrollWidth <= dialog.clientWidth), `${id} is wider than the dialog`).toBe(true);
  }
  expect(low).toEqual([]);
  await openSkill(page, 'pr-review');
  await capture(page, testInfo, 'skill-dialog-first-screen');
});

test('skill dialog copies the invocation of the chosen host', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openSkill(page, 'pr-review');
  const block = page.locator('.detail-invoke');
  await block.getByLabel('Host').selectOption('codex');
  await expect(block.locator('.invoke-command')).toHaveText('$agent-toolbelt:pr-review');
  const copy = block.getByRole('button', { name: 'Copy Codex invocation' });
  await copy.click();
  await expect(copy.locator('.copy-status')).toHaveText('Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('$agent-toolbelt:pr-review');
  await openSkill(page, 'worktree');
  await expect(page.locator('.invoke-command')).toHaveText('$agent-toolbelt:worktree');
});

test('skill dialog shows the catalog touches, and nothing for an empty list', async ({ page }) => {
  await openSkill(page, 'pr-review');
  const values = page.locator('.touch-list dd');
  const touches = await page.evaluate(() => window.AGENT_TOOLBELT_DATA.skills.find((skill) => skill.id === 'pr-review').touches);
  for (const [index, key] of ['reads', 'writes', 'runs', 'network', 'posts'].entries()) {
    if (touches[key].length) await expect(values.nth(index).locator('li')).toHaveText(touches[key]);
    else await expect(values.nth(index)).toHaveText('nothing');
  }
  // No catalog skill has five empty lists, so make one.
  await page.evaluate(() => {
    window.AGENT_TOOLBELT_DATA.skills.find((skill) => skill.id === 'worktree').touches = { reads: [], writes: [], runs: [], network: [], posts: [] };
    window.location.hash = 'skill/worktree';
  });
  await expect(page.locator('#detail-title')).toHaveText('Worktree');
  await expect(values).toHaveText(['nothing', 'nothing', 'nothing', 'nothing', 'nothing']);
});

test('skill dialog strip names and links the skills before and after', async ({ page }, testInfo) => {
  await openSkill(page, 'threat-model');
  const strip = page.locator('.detail-neighbors .near-strip').first();
  await expect(strip.locator('desc')).toHaveText('Before: System Design. After: Test Case Design, Security Audit.');
  await strip.scrollIntoViewIfNeeded();
  await capture(page, testInfo, 'skill-dialog-strip');
  const overflow = await page.locator('.near-strip .near-stage text').evaluateAll((texts) => texts.filter((text) => {
    const box = text.parentNode.querySelector('.flow-box').getBoundingClientRect();
    const line = text.getBoundingClientRect();
    return line.left < box.left || line.right > box.right || line.top < box.top || line.bottom > box.bottom;
  }).map((text) => text.textContent));
  expect(overflow).toEqual([]);
  await checkLayout(page);
  await strip.getByRole('link', { name: 'System Design' }).click();
  await expect(page).toHaveURL(/#skill\/system-design$/);
  await expect(page.locator('#detail-title')).toHaveText('System Design');
  expect(await page.locator('#skill-dialog').evaluate((dialog) => dialog.scrollTop)).toBe(0);
});

test('skill dialog of a skill in no workflow passes the accessibility scan', async ({ page }, testInfo) => {
  const { errors, remoteRequests } = diagnostics.get(page);
  await openSkill(page, 'worktree');
  const block = page.locator('.detail-neighbors');
  await expect(block).toContainText('not part of a workflow');
  await expect(block.locator('.near-strip')).toHaveCount(0);
  expect(await block.locator('.skill-chip').count()).toBeGreaterThan(0);
  await checkLayout(page);
  await checkAccessibility(page, testInfo, 'skill-dialog-no-workflow');
  await openSkill(page, 'pr-review');
  await checkLayout(page);
  await checkAccessibility(page, testInfo, 'skill-dialog-staged');
  expect(errors).toEqual([]);
  expect(remoteRequests).toEqual([]);
});

async function checkTaskShortcuts(page) {
  const tasks = [
    { id: 'product-discovery', title: 'Product Discovery' },
    { id: 'bug-to-fix', title: 'Bug To Fix' },
    { id: 'pr-review', title: 'PR Review' },
    { id: 'user-research-synthesis', title: 'User Research Synthesis' },
    { id: 'tech-debt-discovery', title: 'Technical Debt Discovery' },
    { id: 'system-design', title: 'System Design' },
  ];
  for (const task of tasks) {
    const shortcut = page.locator(`#task-shortcuts [data-open-skill="${task.id}"]`);
    await shortcut.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.locator('#detail-title')).toHaveText(task.title);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(shortcut).toBeFocused();
  }
}


async function checkProductLearningWorkflow(page, testInfo) {
  const learning = page.locator('#workflow-product-learning');
  const stages = learning.getByRole('list', { name: 'Product decisions and learning stages' });
  await expect(stages.getByRole('listitem')).toHaveCount(6);
  const firstStage = stages.getByRole('listitem').first();
  await expect(firstStage.locator('.stage-category')).toHaveText('Discovery & Planning');
  await expect(firstStage.locator('.stage-output')).toContainText('Evidence-linked themes');
  const prompt = firstStage.locator('.stage-prompt');
  await expect(prompt.locator('.stage-example')).toBeHidden();
  await prompt.locator('summary').click();
  await expect(prompt.locator('.stage-example')).toHaveText('Synthesize this customer research.');
  await expect(prompt.locator('.stage-example')).toBeVisible();
  await checkAccessibility(page, testInfo, 'workflow-example');
  await prompt.locator('summary').click();
  const first = learning.locator('.workflow-start');
  await first.click();
  await expect(page.locator('#detail-title')).toHaveText('User Research Synthesis');
  await page.keyboard.press('Escape');
  await expect(first).toBeFocused();
  await expect(page).toHaveURL(/#workflow\/product-learning$/);
  // The timeline shows the following stage, so only branches appear as handoff links.
  await expect(firstStage.locator('.next-link')).toHaveCount(0);
  const handoff = stages.getByRole('listitem').nth(1).locator('.next-link[data-open-skill="product-outcome-review"]');
  await handoff.click();
  await expect(page.locator('#detail-title')).toHaveText('Product Outcome Review');
  await page.keyboard.press('Escape');
  await expect(handoff).toBeFocused();
  const outcome = learning.locator('.stage-skill[data-open-skill="product-outcome-review"]');
  await outcome.click();
  await expect(page.locator('#detail-title')).toHaveText('Product Outcome Review');
  await expect(page.getByRole('dialog')).toContainText('population');
  await page.keyboard.press('Escape');
  await expect(outcome).toBeFocused();
}

// A copy of the built portal whose releases come from a small fixture changelog.
const fixtureChangelog = [
  '# Changelog', '',
  '## v9.1.0 - 2026-02-02', '',
  '### Added', '', '- `screenshot-to-code` skill: finds code.', '',
  '### Changed', '',
  '- `pr-review` reads each line of [the diff](https://example.com/diff).', '  Before: It read a `sample`.',
  '- The page shows <img src=x onerror=alert(1)> and **stars** as `<b>text</b>`.', '',
  '## v9.0.0 - 2026-01-01', '',
  '### Added', '', '- A first script.', '- A second script.', '',
  '### Removed', '', '- The old script.', ''
].join('\n');

function fixturePortal(testInfo) {
  const generated = path.resolve(__dirname, '../generated');
  const output = testInfo.outputPath('portal');
  fs.cpSync(generated, output, { recursive: true });
  const payload = readPayload(generated);
  payload.releases = readChangelog(fixtureChangelog);
  payload.skill_marks = skillMarks(payload.releases, Array.from(payload.skills, (skill) => skill.id));
  fs.writeFileSync(path.join(output, 'data.js'), `window.AGENT_TOOLBELT_DATA = ${JSON.stringify(payload)};\n`);
  return (file) => pathToFileURL(path.join(output, file)).href;
}

test('what changed shows each release with counts and before and after cards', async ({ page }, testInfo) => {
  const { errors } = diagnostics.get(page);
  await page.goto(fixturePortal(testInfo)('changes.html'));
  await expect(page.getByRole('navigation', { name: 'Primary navigation' }).locator('[aria-current="page"]')).toHaveText('What changed');
  const releases = page.locator('.change-release');
  await expect(releases.locator('h2')).toHaveText(['v9.1.0 2026-02-02', 'v9.0.0 2026-01-01']);
  await expect(releases.nth(0).locator('.change-counts li')).toHaveText(['1 added', '2 changed', '0 removed']);
  await expect(releases.nth(1).locator('.change-counts li')).toHaveText(['2 added', '0 changed', '1 removed']);

  const two = page.locator('#change-v9-1-0-changed-1');
  await expect(two.locator('.change-label')).toHaveText(['Before', 'After']);
  await expect(two.locator('.change-text')).toHaveText(['It read a sample.', 'pr-review reads each line of the diff.']);
  await expect(two.getByRole('link', { name: 'the diff' })).toHaveAttribute('href', 'https://example.com/diff');
  const columns = await two.locator('.change-column').evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().toJSON()));
  if (testInfo.project.use.isMobile) expect(columns[1].top).toBeGreaterThanOrEqual(columns[0].bottom);
  else expect(columns[1].left).toBeGreaterThanOrEqual(columns[0].right);

  const one = page.locator('#change-v9-1-0-changed-2');
  await expect(one.locator('.change-column')).toHaveCount(1);
  await expect(one.locator('.change-label')).toHaveCount(0);
  await expect(one.locator('.change-text')).toContainText('<img src=x onerror=alert(1)> and **stars** as <b>text</b>.');
  await expect(page.locator('#change-list img, #change-list b')).toHaveCount(0);
  await checkLayout(page);
  await capture(page, testInfo, 'changes-fixture');
  await checkAccessibility(page, testInfo, 'changes-fixture');
  expect(errors).toEqual([]);
});

test('what changed filter hides groups and keeps them for the browser search', async ({ page }, testInfo) => {
  const url = fixturePortal(testInfo)('changes.html');
  await page.goto(url);
  const chips = page.locator('#change-filters');
  const groups = page.locator('.change-group');
  const hidden = () => groups.evaluateAll((elements) => elements.map((element) => element.getAttribute('hidden')));
  await expect(groups).toHaveCount(4);
  await chips.getByRole('button', { name: 'Changed', exact: true }).click();
  await expect(chips.getByRole('button', { name: 'Changed', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(await hidden()).toEqual(['until-found', null, 'until-found', 'until-found']);
  await expect(page.locator('.change-card')).toHaveCount(6);
  // A hidden group takes no space, and the release headings and counts stay.
  expect(await groups.first().evaluate((element) => element.getBoundingClientRect().height)).toBe(0);
  await expect(page.locator('.change-release h2').nth(1)).toBeVisible();
  await checkAccessibility(page, testInfo, 'changes-fixture-filtered');

  // A text link uses the search of the browser, which opens hidden="until-found". window.find() does not open it.
  await page.goto(`${url}#:~:text=finds%20code`);
  await expect(chips.getByRole('button', { name: 'All', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(await hidden()).toEqual([null, null, null, null]);
});

test('what changed keeps entries searchable when until-found is unsupported', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    // Older browsers have no beforematch event handler property.
    delete HTMLElement.prototype.onbeforematch;
  });
  await page.goto(fixturePortal(testInfo)('changes.html'));
  expect(await page.evaluate(() => 'onbeforematch' in document.createElement('div'))).toBe(false);
  const chips = page.locator('#change-filters');
  for (const name of ['Added', 'Changed', 'Removed']) {
    await expect(chips.getByRole('button', { name, exact: true })).toBeDisabled();
  }
  await expect(chips.getByRole('button', { name: 'All', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Filtering is unavailable in this browser. All entries stay visible so browser search can find them.')).toBeVisible();
  await expect(page.locator('.change-group[hidden]')).toHaveCount(0);
  for (const card of await page.locator('.change-card').all()) await expect(card).toBeVisible();
  expect(await page.evaluate(() => window.find('screenshot-to-code'))).toBe(true);
  await checkAccessibility(page, testInfo, 'changes-unsupported');
});

test('what changed marks a skill card and the mark opens the entry', async ({ page }, testInfo) => {
  await page.goto(fixturePortal(testInfo)('index.html'));
  const card = (id) => page.locator(`#skills-grid .skill-card[data-skill-id="${id}"]`);
  await expect(card('screenshot-to-code').locator('.skill-mark')).toHaveText('new');
  await expect(card('pr-review').locator('.skill-mark')).toHaveText('changed');
  await expect(page.locator('#skills-grid .skill-mark')).toHaveCount(2);
  await checkLayout(page);
  await checkAccessibility(page, testInfo, 'marked-catalog');

  await card('pr-review').getByRole('link', { name: /^changed: PR Review/ }).click();
  await expect(page).toHaveURL(/changes\.html#change-v9-1-0-changed-1$/);
  await expect(page.locator('#change-v9-1-0-changed-1')).toBeInViewport();
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('what changed page shows every release of the changelog', async ({ page }, testInfo) => {
  const { errors, remoteRequests } = diagnostics.get(page);
  const releases = readChangelog(fs.readFileSync(path.resolve(__dirname, '../../CHANGELOG.md'), 'utf8'));
  await page.goto(pageURL('changes.html'));
  await expect(page.locator('.change-release')).toHaveCount(releases.length);
  await checkLayout(page);
  await capture(page, testInfo, 'changes');
  await checkAccessibility(page, testInfo, 'changes');
  await page.locator('#change-filters').getByRole('button', { name: 'Added', exact: true }).click();
  await checkLayout(page);
  await checkAccessibility(page, testInfo, 'changes-filtered');

  // A link to an entry that the filter hides shows all entries again.
  const target = releases[releases.length - 2].groups.find((group) => group.name === 'Changed').entries[0].id;
  await page.evaluate((id) => { window.location.hash = id; }, target);
  await expect(page.locator(`#${target}`)).toBeInViewport();

  await page.goto(portalURL);
  await expect(page.locator('#skills-grid .skill-mark').first()).toBeVisible();
  await checkLayout(page);
  await capture(page, testInfo, 'marks');
  await checkAccessibility(page, testInfo, 'marks');
  // The navigation and the cards fit between the phone and desktop widths too.
  for (const width of [320, 640, 700, 801]) {
    await page.setViewportSize({ width, height: 844 });
    await checkLayout(page);
  }
  expect(errors).toEqual([]);
  expect(remoteRequests).toEqual([]);
});

test('library groups the cards by category and compares similar skills', async ({ page }, testInfo) => {
  const { categories, skills } = await page.evaluate(() => window.AGENT_TOOLBELT_DATA);
  await expect(page.locator('#skills-grid .skill-group-title')).toHaveText(categories);
  const table = page.getByRole('table', { name: 'Which one? Review a change' });
  for (const skill of skills.filter((entry) => entry.category === 'Review & Quality')) {
    await expect(table.locator(`[data-open-skill="${skill.id}"]`).first()).toBeVisible();
  }
  const chip = table.locator('[data-open-skill="pr-review"]');
  await chip.click();
  await expect(page.locator('#detail-title')).toHaveText('PR Review');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(chip).toBeFocused();
  await table.scrollIntoViewIfNeeded();
  await capture(page, testInfo, 'chooser');
  await checkLayout(page);
  await checkAccessibility(page, testInfo, 'grouped-library');
  await page.setViewportSize({ width: 320, height: 844 });
  await checkLayout(page);
});

test('library search shows one ranked list without categories or tables', async ({ page }) => {
  const headings = page.locator('#skills-grid .skill-group-title');
  const tables = page.locator('#skills-grid table');
  await page.getByRole('searchbox', { name: 'Search skills' }).fill('review');
  await expect(headings).toHaveCount(0);
  await expect(tables).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(headings).toHaveCount(8);
  await expect(tables).toHaveCount(3);
});

test('library card and workflow stage show the same result line', async ({ page }) => {
  const cards = await page.locator('#skills-grid .skill-card').evaluateAll((elements) => elements.map((card) => [
    card.querySelector('.card-open').textContent,
    card.querySelector('.skill-output p').textContent,
  ]));
  const lineByName = new Map(cards);
  await page.goto(`${pageURL('workflows.html')}#workflow/feature-delivery`);
  const stages = page.locator('#workflow-feature-delivery .workflow-stage');
  await expect(stages).toHaveCount(8);
  for (const stage of await stages.all()) {
    const name = await stage.locator('.stage-skill').textContent();
    await expect(stage.locator('.stage-output p')).toHaveText(lineByName.get(name));
  }
});

test('no text is smaller than 12 pixels at phone and desktop width', async ({ page }) => {
  // Most small text is in views that no page shows at first: the skill dialog, a workflow and a use case.
  const views = [
    ...PAGES.map(({ file }) => [file, '']),
    ['index.html', '#skill/pr-review'],
    ['workflows.html', '#workflow/feature-delivery'],
    ['use-cases.html', '#use-case/journey-bug-report-to-regression-test'],
  ];
  const ready = {
    'index.html': '#skills-grid .skill-card',
    'workflows.html': '#start-here-list .start-card',
    'use-cases.html': '#use-case-list .use-case-card',
    'setup.html': '#command-list tbody tr',
    'changes.html': '#change-list .change-card',
    '#skill/pr-review': '.detail-neighbors .near-strip',
    '#workflow/feature-delivery': '#workflow-feature-delivery .workflow-stage',
    '#use-case/journey-bug-report-to-regression-test': '#use-case-view h1',
  };
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    for (const [file, hash] of views) {
      const view = `${file}${hash} at ${width}px`;
      // A change of only the hash does not load the page again.
      await page.goto('about:blank');
      await page.goto(`${pageURL(file)}${hash}`);
      await expect(page.locator(ready[hash || file]).first(), view).toBeAttached();
      await page.evaluate(() => document.fonts.ready);
      await endTransitions(page);
      const small = await page.evaluate(() => {
        const found = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const text = walker.currentNode.textContent.trim();
          const element = walker.currentNode.parentElement;
          if (!text || element.closest('script, style, title, desc') || !element.checkVisibility()) continue;
          // The computed size of SVG text does not show how much the drawing is scaled.
          const scale = element instanceof SVGElement ? element.getScreenCTM().a : 1;
          const size = parseFloat(getComputedStyle(element).fontSize) * scale;
          if (size < 11.99) found.push(`${Math.round(size * 10) / 10}px ${text.slice(0, 40)}`);
        }
        return found;
      });
      expect(small, view).toEqual([]);
      await checkLayout(page);
    }
  }
});
