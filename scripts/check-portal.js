#!/usr/bin/env node
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, discoverCanonicalSkills, loadCatalog } = require('./catalog-lib');
const { GENERATED_FILES, PAGES, readRelease } = require('./build-portal');

function readPayload(outputDirectory) {
  const scriptPath = path.join(outputDirectory, 'data.js');
  const source = fs.readFileSync(scriptPath, 'utf8');
  const context = { window: {} };
  vm.runInNewContext(source, context, { filename: scriptPath });
  return context.window.AGENT_TOOLBELT_DATA;
}

// Each link must point to an anchor on its page, to another generated page, or to an anchor on that page.
function checkLinks(pages, label) {
  const idsByFile = new Map(Array.from(pages, ([file, html]) => [file, new Set(Array.from(html.matchAll(/\bid="([^"]+)"/g), (match) => match[1]))]));
  pages.forEach((html, file) => {
    Array.from(html.matchAll(/\bhref="([^"]*)"/g), (match) => match[1]).forEach((href) => {
      if (!href.startsWith('#') && !/\.html(#|$)/.test(href)) return;
      const [target, anchor] = href.split('#');
      const targetFile = target || file;
      assert(idsByFile.has(targetFile), `${label} ${file} links to a page that does not exist: ${href}`);
      if (anchor) assert(idsByFile.get(targetFile).has(anchor), `${label} ${file} has a broken anchor: ${href}`);
    });
  });
}

// A strip has one box for each stage, and no arrow that the catalog does not hold.
function checkFlow(workflow) {
  const svg = workflow.flow_svg || '';
  const count = (pattern) => (svg.match(pattern) || []).length;
  assert.strictEqual(count(/class="flow-box[ "]/g), workflow.stages.length, `flow strip needs one box for each stage: ${workflow.id}`);
  assert.strictEqual(count(/>you decide<\/text>/g), workflow.stages.filter((stage) => stage.gate === 'human').length, `flow strip needs "you decide" for each gate: ${workflow.id}`);
  assert(svg.includes('<title ') && svg.includes('<desc '), `flow strip needs a title and a description: ${workflow.id}`);
  Array.from(svg.matchAll(/data-from="(\d+)" data-to="(\d+)"/g)).forEach((match) => {
    const [from, to] = [Number(match[1]), Number(match[2])];
    const next = workflow.stages[from].next_steps;
    const held = next.length ? next.includes(workflow.stages[to].skill) : to === from + 1;
    assert(held, `flow strip has an arrow that the catalog does not hold: ${workflow.id} ${from + 1} to ${to + 1}`);
  });
}

// A skill has one strip for each workflow where it is a stage, and no neighbor that the catalog does not hold.
function checkNeighbors(skill, workflows) {
  const staged = workflows.filter((workflow) => workflow.stages.some((stage) => stage.skill === skill.id));
  assert.strictEqual(JSON.stringify(Array.from(skill.neighbors, (entry) => entry.workflow)), JSON.stringify(Array.from(staged, (workflow) => workflow.id)), `skill ${skill.id} needs one neighbor strip for each workflow where it is a stage`);
  skill.neighbors.forEach((entry) => {
    const { stages } = workflows.find((workflow) => workflow.id === entry.workflow);
    // A stage with no next_steps leads to the next stage.
    const leadsTo = (from, to) => stages.some((stage, index) => stage.skill === from
      && (stage.next_steps.length ? stage.next_steps.includes(to) : Boolean(stages[index + 1]) && stages[index + 1].skill === to));
    entry.before.forEach((id) => assert(leadsTo(id, skill.id), `neighbor strip of ${skill.id} has a skill before it that the catalog does not hold: ${entry.workflow} ${id}`));
    entry.after.forEach((id) => assert(leadsTo(skill.id, id), `neighbor strip of ${skill.id} has a skill after it that the catalog does not hold: ${entry.workflow} ${id}`));
  });
}

// The committed page shows every release of the changelog and never its "Unreleased" part.
function checkChanges(payload, changelog, skillIds) {
  assert(payload.releases.every((release) => release.version), 'generated portal must not hold the "Unreleased" part of CHANGELOG.md: build it again without --unreleased');
  const sections = changelog.split(/^## /m).slice(1).filter((section) => !/^Unreleased\s*$/.test(section.split('\n')[0]));
  assert.strictEqual(payload.releases.length, sections.length, 'generated portal must hold each release of CHANGELOG.md');
  const ids = payload.releases.flatMap((release) => release.groups.flatMap((group) => Array.from(group.entries, (entry) => entry.id)));
  assert.strictEqual(new Set(ids).size, ids.length, 'change entry IDs must be unique');
  Object.entries(payload.skill_marks).forEach(([skill, mark]) => {
    assert(skillIds.has(skill), `skill mark names an unknown skill: ${skill}`);
    assert(ids.includes(mark.entry), `skill mark of ${skill} links to an entry that does not exist: ${mark.entry}`);
  });
}

// Lists the command files itself, not through the build, so that a fault there cannot hide a missing file.
function checkCommands(payload, root, skillIds) {
  const files = fs.readdirSync(path.join(root, 'commands')).filter((file) => file.endsWith('.md') && file !== 'README.md').map((file) => file.slice(0, -'.md'.length));
  assert.strictEqual(JSON.stringify(Array.from(payload.commands, (command) => command.name).sort()), JSON.stringify(files.sort()), 'generated portal must list each command file one time');
  payload.commands.forEach((command) => assert(command.skill === null || skillIds.has(command.skill), `command names an unknown skill: ${command.name}`));
  const plugins = fs.readdirSync(path.join(root, 'plugins'))
    .map((entry) => path.join(root, 'plugins', entry, '.claude-plugin', 'plugin.json'))
    .filter((manifest) => fs.existsSync(manifest))
    .map((manifest) => JSON.parse(fs.readFileSync(manifest, 'utf8')))
    .map(({ name, description }) => ({ name, description }))
    .sort((a, b) => a.name.localeCompare(b.name));
  assert.strictEqual(JSON.stringify(payload.optional_plugins), JSON.stringify(plugins), 'generated optional plugins must be the plugin manifests');
}

// The tags that the converter of the build writes, each with the attributes that it can have.
const USE_CASE_TAGS = {
  h2: ['id'], h3: ['id'], h4: ['id'], h5: ['id'], h6: ['id'], p: [], ul: [], ol: ['start'], li: [], pre: [], code: [], strong: [],
  a: ['href', 'target', 'rel'], div: ['class', 'role', 'tabindex', 'aria-label'], table: [], thead: [], tbody: [], tr: [], th: ['scope'], td: []
};

// Lists the use case files itself, as checkCommands does. The page view takes the HTML as markup.
function checkUseCases(payload, root, skillIds) {
  const files = fs.readdirSync(path.join(root, 'wiki', 'use-cases')).filter((file) => file.endsWith('.md') && file !== 'README.md').map((file) => file.slice(0, -'.md'.length));
  assert.strictEqual(JSON.stringify(Array.from(payload.use_cases, (useCase) => useCase.slug).sort()), JSON.stringify(files.sort()), 'generated portal must list each use-case file one time');
  const slugs = new Set(files);
  payload.use_cases.forEach(({ slug, html }) => {
    assert(html, `use case has no HTML: ${slug}`);
    html.split('<').slice(1).forEach((part) => {
      const tag = part.match(/^(\/?)([a-z0-9]+)((?: [a-z-]+="[^"<>]*")*)>/);
      assert(tag && Object.hasOwn(USE_CASE_TAGS, tag[2]), `use case ${slug} has markup that is not allowed: <${part.slice(0, 40)}`);
      Array.from(tag[3].matchAll(/ ([a-z-]+)="([^"]*)"/g)).forEach(([, name, value]) => {
        assert(!tag[1] && USE_CASE_TAGS[tag[2]].includes(name), `use case ${slug} has an attribute that is not allowed: ${tag[2]} ${name}`);
        if (name !== 'href') return;
        const inside = value.match(/^#(use-case|skill)\/([^/]+)/);
        assert(inside || value === 'use-cases.html' || value.startsWith('https://'), `use case ${slug} has a link that is not allowed: ${value}`);
        if (inside) assert((inside[1] === 'skill' ? skillIds : slugs).has(inside[2]), `use case ${slug} links to an unknown ${inside[1]}: ${value}`);
      });
    });
  });
}

// No text of the portal is smaller than 12 pixels. A size that is relative to its parent needs a floor in pixels.
function checkFontSizes(styles) {
  const number = '(?:[0-9]+(?:\\.[0-9]+)?|\\.[0-9]+)';
  const pixels = new RegExp(`^${number}px$`, 'i');
  const length = new RegExp(`^${number}(?:px|em|rem|vw|vh|%)$`, 'i');
  const safePixels = (value) => pixels.test(value) && parseFloat(value) >= 12;
  function safeSize(size) {
    if (safePixels(size)) return true;
    // Keep expressions flat: accepting a numeric token inside arbitrary math cannot prove a floor.
    const expression = size.match(/^(max|clamp)\(([^()]*)\)$/i);
    if (!expression) return false;
    const args = expression[2].split(',').map((arg) => arg.trim());
    if (!args.every((arg) => length.test(arg))) return false;
    return expression[1].toLowerCase() === 'max'
      ? args.length >= 2 && args.some(safePixels)
      : args.length === 3 && safePixels(args[0]);
  }
  const declarations = styles.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?<![-\w])(font(?:-size)?)\s*:\s*([^;}]+)/gi);
  const small = Array.from(declarations).filter(([, property, raw]) => {
    const value = raw.replace(/\s*!important\s*$/i, '').trim();
    if (/^inherit$/i.test(value)) return false;
    if (property.toLowerCase() === 'font-size') return !safeSize(value);
    // A slash is a line-height separator only after the complete size expression.
    const shorthand = value.match(/^(?:(?:normal|italic|oblique|small-caps|bold|bolder|lighter|[1-9]00)\s+)*([a-z]+\([^()]*\)|[^\s/]+)(?:\s*\/\s*[^\s]+)?\s+.+$/i);
    return !shorthand || !safeSize(shorthand[1]);
  }).map(([, property, value]) => `${property}: ${value.trim()}`);
  assert(!small.length, `portal styles set a font size that can be under 12px: ${small.join(', ')}`);
}

function check(outputDirectory, root = ROOT) {
  const output = path.resolve(outputDirectory);
  GENERATED_FILES.forEach((file) => assert(fs.existsSync(path.join(output, file)), `missing generated portal file: ${file}`));
  const pages = new Map(PAGES.map((page) => [page.file, fs.readFileSync(path.join(output, page.file), 'utf8')]));
  const index = pages.get('index.html');
  const allPages = Array.from(pages.values()).join('\n');
  const styles = fs.readFileSync(path.join(output, 'styles.css'), 'utf8');
  const app = fs.readFileSync(path.join(output, 'app.js'), 'utf8');
  checkFontSizes(styles);
  checkLinks(pages, 'generated portal page');
  assert(index.includes('href="#browse"') && index.includes('id="browse"'), 'the skill library must keep the Browse results anchor: #browse');
  pages.forEach((html, file) => {
    assert(html.includes('href="styles.css"'), `${file} must reference styles.css`);
    assert(html.includes('src="data.js"'), `${file} must reference data.js`);
    assert(html.includes('src="app.js"'), `${file} must reference app.js`);
    assert(html.includes('aria-labelledby="detail-title"'), `${file}: dialog must label itself with detail-title`);
    assert(/<h1[ >]/.test(html), `${file} must have a level-one heading`);
    assert((html.match(/aria-current="page"/g) || []).length === 1, `${file} must mark one navigation link as the current page`);
    assert(!/\{\{/.test(html), `${file} has a layout placeholder with no value`);
  });
  assert(pages.get('setup.html').includes('id="hosts"'), 'the setup page must include host setup guidance');
  assert(pages.get('workflows.html').includes('id="workflow-list"'), 'the workflows page must include the workflow stages target');
  assert(pages.get('use-cases.html').includes('id="use-case-list"'), 'the use-cases page must include the use-case list target');
  assert(pages.get('changes.html').includes('id="change-list"'), 'the changes page must include the change list target');
  assert(index.includes('id="category-buckets"'), 'portal must include the guided category walkthrough');
  assert(index.includes('id="category-bucket-panel"'), 'portal must include the category bucket panel');
  assert(!/fetch\s*\(|\bimport\s*\(/.test(`${allPages}\n${styles}\n${app}`), 'portal runtime must not fetch or import remote data');
  assert(!/https?:\/\//.test(`${allPages}\n${styles}\n${app}`), 'portal shell must not depend on remote URLs');
  assert(!/https?:\/\//.test(allPages), 'portal pages must not include remote assets');
  assert(styles.includes('.search-field'), 'portal must style the search control');
  assert(styles.includes('grid-column: 1 / -1'), 'search control should use a compact full-width row');
  const payload = readPayload(output);
  assert(payload && payload.skills && payload.workflows, 'generated data payload is incomplete');
  const { version } = JSON.parse(fs.readFileSync(path.join(root, 'plugin.json'), 'utf8'));
  const { released } = readRelease(root);
  assert.strictEqual(payload.version, version, 'generated portal version must be the version of plugin.json');
  assert.strictEqual(payload.released, released, 'generated portal release date must be the date in CHANGELOG.md');
  pages.forEach((html, file) => assert(html.includes(`Version ${version}, released on ${released}<`), `${file} must show the version and its release date`));
  const canonical = discoverCanonicalSkills(root).skills;
  assert.strictEqual(payload.skills.length, 54, 'generated portal must contain 54 standard skills');
  assert.strictEqual(JSON.stringify(Array.from(payload.skills, (skill) => skill.id).sort()), JSON.stringify(canonical.map((skill) => skill.id).sort()), 'generated skill IDs must match canonical IDs');
  assert.strictEqual(payload.workflows.length, 11, 'generated portal must contain eleven workflows');
  assert(Array.isArray(payload.use_cases) && payload.use_cases.length > 0, 'generated portal must list the use-case pages');
  const skillIds = new Set(payload.skills.map((skill) => skill.id));
  payload.use_cases.forEach((useCase) => {
    assert(useCase.title && useCase.summary && useCase.group, `use case is incomplete: ${useCase.slug}`);
    assert(!/`|\]\(/.test(useCase.summary), `use-case summary must be plain text, not Markdown: ${useCase.slug}`);
    assert(fs.existsSync(path.join(root, useCase.source_path)), `use-case source is missing: ${useCase.source_path}`);
    useCase.skills.forEach((id) => assert(skillIds.has(id), `use case ${useCase.slug} names an unknown skill: ${id}`));
  });
  checkUseCases(payload, root, skillIds);
  checkCommands(payload, root, skillIds);
  assert(!('tooling_audit' in payload), 'the maintainer inventory must stay out of the portal');
  const setup = pages.get('setup.html');
  assert(setup.includes('id="command-filter"') && setup.includes('id="command-list"'), 'the setup page must include the command filter and table target');
  assert(!/cataloged surfaces|compatibility inventory|legacy surfaces|removable/i.test(`${allPages}\n${app}`), 'the portal must not show the maintainer inventory');
  checkChanges(payload, fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8'), skillIds);
  assert.strictEqual(JSON.stringify(Object.keys(payload.category_guidance)), JSON.stringify(Array.from(payload.categories)), 'generated category guidance must cover the catalog taxonomy exactly');
  payload.categories.forEach((category) => assert(payload.category_guidance[category].trim(), `generated category guidance is empty: ${category}`));
  assert(payload.hosts.length === 5 && payload.hosts.every((host) => host.id && host.name && host.invocation_template && host.invocation_template.includes('{skill_id}') && host.install_commands && host.install_commands.length && Array.isArray(host.update_commands) && host.installation && host.installation.length), 'generated host records are incomplete');
  assert.strictEqual(payload.hosts[0].id, 'claude-code', 'Claude Code must be the first host');
  const hostCommands = (key) => JSON.stringify(Object.fromEntries(payload.hosts.map((host) => [host.id, Array.from(host[key])])));
  assert.strictEqual(hostCommands('install_commands'), JSON.stringify({
    'claude-code': ['claude plugin marketplace add Ryan-Thurman/agent-toolbelt', 'claude plugin install agent-toolbelt@agent-toolbelt'],
    codex: ['codex plugin marketplace add Ryan-Thurman/agent-toolbelt', 'codex plugin add agent-toolbelt@agent-toolbelt'],
    antigravity: ['agy plugin install https://github.com/Ryan-Thurman/agent-toolbelt'],
    pi: ['pi install git:github.com/Ryan-Thurman/agent-toolbelt'],
    cursor: ['./build-cursor-plugin.sh ~/.cursor/plugins/local/agent-toolbelt']
  }), 'host install commands changed');
  assert.strictEqual(hostCommands('update_commands'), JSON.stringify({
    'claude-code': ['claude plugin marketplace update agent-toolbelt', 'claude plugin update agent-toolbelt@agent-toolbelt'],
    codex: ['codex plugin marketplace upgrade agent-toolbelt', 'codex plugin add agent-toolbelt@agent-toolbelt'],
    antigravity: [],
    pi: ['pi update --extensions'],
    cursor: ['git pull']
  }), 'host update commands changed');
  assert.strictEqual(hostCommands('local_install_commands'), JSON.stringify({
    'claude-code': ['claude --plugin-dir /path/to/agent-toolbelt'],
    codex: ['codex plugin marketplace add /path/to/agent-toolbelt', 'codex plugin add agent-toolbelt@agent-toolbelt'],
    antigravity: ['agy plugin install /path/to/agent-toolbelt'],
    pi: [],
    cursor: ['cursor-agent --plugin-dir /path/to/agent-toolbelt']
  }), 'host development commands changed');
  assert(Array.isArray(payload.discovery_tags) && payload.discovery_tags.length === 10 && payload.discovery_tags.every((tag) => payload.skills.some((skill) => skill.tags.includes(tag))), 'curated discovery tags must be present and used');
  assert(app.includes('copy-status'), 'copy behavior must preserve structured host markup with a status element');
  assert(app.includes("copyStatus.setAttribute('role', 'status')"), 'copy status must be announceable');
  assert(app.includes('() => done(true), () => done(fallbackCopy(text))'), 'copy rejection must not be treated as success');
  assert(app.includes("done(fallbackCopy(text))"), 'copy rejection must use the bounded local fallback');
  assert(app.includes('invocationFor(host, skill.id)'), 'skill host invocations must use centralized host templates');
  assert(app.includes('detailTitle.id = \'detail-title\''), 'rendered dialog title must receive detail-title');
  assert(app.includes('dialogReturnFocus'), 'dialog should restore focus after close or Escape');
  const catalog = loadCatalog(root);
  const touchesById = new Map(catalog.skills.map((entry) => [entry.id, entry.touches]));
  const headlineById = new Map(catalog.skills.map((entry) => [entry.id, entry.headline_output]));
  assert.strictEqual(JSON.stringify(payload.choosers), JSON.stringify(catalog.choosers), 'generated choosers must be the catalog choosers');
  payload.skills.forEach((skill) => {
    assert.strictEqual(JSON.stringify(skill.touches), JSON.stringify(touchesById.get(skill.id)), `skill ${skill.id} touches must be the catalog touches`);
    assert.strictEqual(skill.headline_output, headlineById.get(skill.id), `skill ${skill.id} headline_output must be the catalog line`);
    checkNeighbors(skill, payload.workflows);
    ['reads', 'writes', 'runs', 'network', 'posts'].forEach((key) => assert(Array.isArray(skill.touches && skill.touches[key]), `skill ${skill.id} lacks the touches.${key} list`));
    assert(fs.existsSync(path.join(root, skill.source_path)), `missing skill source: ${skill.source_path}`);
    skill.related_skills.forEach((related) => assert(payload.skills.some((candidate) => candidate.id === related), `missing related skill: ${related}`));
    skill.workflow_membership.forEach((workflow) => assert(payload.workflows.some((candidate) => candidate.id === workflow), `missing workflow membership: ${workflow}`));
  });
  payload.workflows.forEach((workflow) => checkFlow(workflow));
  payload.workflows.forEach((workflow) => workflow.stages.forEach((stage) => {
    assert(payload.skills.some((skill) => skill.id === stage.skill), `missing workflow stage skill: ${stage.skill}`);
    stage.next_steps.forEach((next) => assert(payload.skills.some((skill) => skill.id === next), `missing workflow next skill: ${next}`));
  }));
  return payload;
}

function main() {
  const output = process.argv[2] || path.join(ROOT, 'portal', 'generated');
  try {
    for (const size of ['calc(12px / 2)', '8pt', '0.5vw', 'min(12px, .9em)', '11px', '.9em', '80%', 'small', 'var(--size)', '-12px', 'clamp(8px, 2vw, 24px)']) {
      for (const declaration of [`font-size: ${size}`, `font: italic 600 ${size}/1.2 sans-serif`]) {
        assert.throws(() => checkFontSizes(`.sample { ${declaration}; }`), /under 12px/, declaration);
      }
    }
    for (const declaration of ['font-size: 12px', 'font-size: 12.5px !important', 'font-size: inherit', 'font: inherit', 'font: 14px/1 sans-serif', 'font: italic 600 12px/8px sans-serif', 'font-size: max(12px, .9em)', 'font-size: clamp(24px, 2.6vw, 30px)', 'font: 600 clamp(12px, 2vw, 24px)/1.2 sans-serif']) {
      assert.doesNotThrow(() => checkFontSizes(`.sample { ${declaration}; }`), declaration);
    }
    const payload = check(output, ROOT);
    console.log(`Portal output check passed: ${payload.skills.length} skills, ${payload.workflows.length} workflows, local sources, and offline references are valid.`);
  } catch (error) {
    console.error(`Portal output check failed: ${error.message}`);
    process.exitCode = 1;
  }
}

if (require.main === module) main();

module.exports = { check, readPayload };
