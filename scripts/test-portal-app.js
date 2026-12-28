#!/usr/bin/env node
'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { build, loadCommands, loadUseCases, useCaseHtml, normalizePortalPayload, plainText, readChangelog, readRelease, skillMarks, skillNeighbors, workflowFlow } = require('./build-portal');
const { categoryBucketState, categorySkillIds, filterCommands, filterSkills, inlineParts, invocationFor, parseHash, serializeHash, clearFilters, skillSearchText, themeState, extraPurpose, rankSkills } = require('../portal/src/app');

const payload = normalizePortalPayload();

// Unsupported engines must keep every entry visible and searchable.
const { filterChangeGroups } = require('../portal/src/app');
for (const supported of [false, true]) {
  const groups = ['added', 'changed', 'removed'].map((name) => ({
    dataset: { changeGroup: name },
    hidden: null,
    setAttribute(key, value) { this[key] = value; },
    removeAttribute(key) { this[key] = null; }
  }));
  assert.strictEqual(filterChangeGroups(groups, 'changed', supported), supported ? 'changed' : 'all');
  assert.deepStrictEqual(groups.map((group) => group.hidden), supported ? ['until-found', null, 'until-found'] : [null, null, null]);
  filterChangeGroups(groups, 'all', supported);
  assert.deepStrictEqual(groups.map((group) => group.hidden), [null, null, null]);
}

assert.deepStrictEqual(payload.discovery_tags, ['planning', 'bug-debugging', 'review', 'testing', 'security', 'refactor', 'documentation', 'release', 'automation', 'react-frontend'], 'discovery tags should be curated by the catalog');
payload.discovery_tags.forEach((tag) => assert(payload.skills.some((skill) => skill.tags.includes(tag)), `discovery tag should be used: ${tag}`));
assert.deepStrictEqual(Object.keys(payload.category_guidance), payload.categories, 'each catalog category should have one guidance summary');
payload.categories.forEach((category) => {
  assert(payload.category_guidance[category].trim(), `category guidance should be non-empty: ${category}`);
  assert(categorySkillIds(payload.skills, category).length > 0, `category should contain skills: ${category}`);
});
assert.strictEqual(categoryBucketState(null, payload.categories[0], payload.categories), payload.categories[0], 'bucket selection should expand a valid category');
assert.strictEqual(categoryBucketState(payload.categories[0], payload.categories[0], payload.categories), null, 'selecting an open bucket should collapse it');
const ranked = (query, options) => rankSkills(payload.skills, { ...options, query });
const holdsWord = (value, word) => new RegExp(`(^|[^a-z0-9])${word}([^a-z0-9]|$)`, 'i').test(value);
assert(ranked('browser flow').some(({ skill }) => skill.id === 'webapp-testing'), 'search should include prompts and use-when text');
assert.match(`${ranked('review')[0].skill.id} ${ranked('review')[0].skill.display_name}`, /review/i, 'a name match ranks first');
assert.strictEqual(ranked('review')[0].reason, 'name', 'the first result says why it matched');
for (const field of ['expected_outputs', 'example_prompts', 'description', 'short_description', 'category', 'primary_purpose', 'preferred_context', 'avoid_when']) {
  const text = 'checkpoint';
  const skill = { id: 'fixture', display_name: 'Fixture', [field]: ['expected_outputs', 'example_prompts', 'avoid_when'].includes(field) ? [text] : text };
  for (const query of [text, 'checkp']) {
    const [result] = rankSkills([skill], { query });
    assert.strictEqual(result.reason, ['expected_outputs', 'example_prompts'].includes(field) ? 'output or prompt' : 'other skill text', `${field} explains a match for ${query}`);
  }
}
for (const query of ['commit', 'checkpoint', 'confidence']) {
  assert(ranked(query)[0].reason, `the catalog's top result explains ${query}`);
}
const commit = ranked('commit')[0].skill;
assert(commit.id !== 'simple-english' || holdsWord(`${commit.id} ${commit.display_name}`, 'commit'), 'a writing skill is not first for commit');
assert(ranked('how do I test?').length > 0, 'common words do not block a search');
assert(ranked('how do I test?').every(({ skill }) => skillSearchText(skill).includes('test')), 'each result holds the term that is left');
['', 'how do i the a to'].forEach((query) => {
  assert.deepStrictEqual(ranked(query).map(({ skill }) => skill.id), payload.skills.map((skill) => skill.id), `all skills in catalog order: "${query}"`);
});
assert(ranked('pr').length > 0 && ranked('pr').every(({ skill }) => holdsWord(skillSearchText(skill), 'pr')), 'a short term matches whole words only');
assert.deepStrictEqual(ranked('plan').map(({ skill }) => skill.id).sort(), payload.skills.filter((skill) => skillSearchText(skill).includes('plan')).map((skill) => skill.id).sort(), 'a longer term still matches a part of a word');
assert(ranked('review', { category: 'Security & Risk', tags: ['security'] }).every(({ skill }) => skill.category === 'Security & Risk' && skill.tags.includes('security')), 'category and tags combine with a query');
assert(filterSkills(payload.skills, { category: 'Security & Risk', tags: ['security'] }).every((skill) => skill.category === 'Security & Risk' && skill.tags.includes('security')), 'combined category and tag filters should narrow results');
assert.strictEqual(ranked('phrase-that-does-not-exist').length, 0, 'no-result search should be empty');
assert.deepStrictEqual(clearFilters(), { query: '', category: 'all', tags: [] }, 'clearFilters should restore the neutral filter state');
assert.deepStrictEqual(parseHash('#skill/pr-review'), { type: 'skill', id: 'pr-review' }, 'skill hash should parse');
assert.deepStrictEqual(parseHash('#workflow/bug-fixing'), { type: 'workflow', id: 'bug-fixing' }, 'workflow hash should parse');
assert.strictEqual(serializeHash('skill', 'pr-review'), '#skill/pr-review', 'skill hash should serialize');
const cursorHost = payload.hosts.find((host) => host.id === 'cursor');
const claudeHost = payload.hosts.find((host) => host.id === 'claude-code');
const codexHost = payload.hosts.find((host) => host.id === 'codex');
assert.strictEqual(invocationFor(cursorHost, 'pr-review'), '/pr-review', 'Cursor invocation should come from its template');
assert.strictEqual(invocationFor(claudeHost, 'pr-review'), '/agent-toolbelt:pr-review', 'Claude Code invocation should come from its template');
assert.strictEqual(invocationFor(codexHost, 'pr-review'), '$agent-toolbelt:pr-review', 'Codex invocation should come from its template');
assert.strictEqual(invocationFor(payload.hosts.find((host) => host.id === 'pi'), 'pr-review'), '/skill:pr-review', 'Pi invocation should come from its template');
assert.deepStrictEqual(themeState('light', true), { theme: 'light', isDark: false, buttonText: 'Dark mode', ariaLabel: 'Use dark theme' }, 'saved light theme should override system dark');
assert.deepStrictEqual(themeState('dark', false), { theme: 'dark', isDark: true, buttonText: 'Light mode', ariaLabel: 'Use light theme' }, 'saved dark theme should update toggle semantics');
assert.deepStrictEqual(themeState(null, true), { theme: 'dark', isDark: true, buttonText: 'Light mode', ariaLabel: 'Use light theme' }, 'system dark should be respected without a saved theme');
assert(skillSearchText(payload.skills.find((skill) => skill.id === 'threat-model')).includes('trust-boundary'), 'search text should include tags and metadata');

assert.strictEqual(plainText('Use [Design a capability](arch-design.md) for a `Needs decision` and **bold** text.'), 'Use Design a capability for a Needs decision and bold text.', 'use-case summaries should be plain text');
assert.deepStrictEqual(parseHash('#use-cases'), { type: 'use-cases', id: null }, 'a section hash of the earlier one-page portal should parse');
const appSource = fs.readFileSync(path.join(__dirname, '..', 'portal', 'src', 'app.js'), 'utf8');
assert(appSource.includes('Copy failed'), 'copy rejection should report failure accurately');

// Flow strips, with small fixture workflows.
const fixtureFlow = (stages, names = []) => workflowFlow(
  { id: 'fixture', name: 'Fixture', stages: stages.map(([skill, next, gate]) => ({ skill, next_steps: next, ...(gate ? { gate } : {}) })) },
  new Map(names)
);
const matches = (svg, pattern) => Array.from(svg.matchAll(pattern), (match) => match.slice(1).join('-'));
const arrows = (svg) => matches(svg, /data-from="(\d+)" data-to="(\d+)"/g);
const branched = fixtureFlow([['a', ['b', 'c', 'elsewhere']], ['b', ['c']], ['c', [], 'human']]);
assert.strictEqual(matches(branched, /class="flow-box[ "]/g).length, 3, 'one box for each stage');
assert.strictEqual(matches(branched, /class="flow-line flow-branch"/g).length, 1, 'one branch line');
assert.deepStrictEqual(arrows(branched).sort(), ['0-1', '0-2', '1-2'], 'a next skill outside the workflow has no line');
assert(branched.includes('a can also lead to elsewhere, outside this workflow.'), 'the description names a next skill outside the workflow');
assert(branched.includes('class="flow-box flow-gate"') && branched.includes('>you decide</text>'), 'a gate has its shape and its words');
assert(branched.includes('Stages in order: 1. a; 2. b; 3. c (you decide).'), 'the description lists the stages in order');
const markup = fixtureFlow([['x', []]], [['x', '<img src=x onerror=1>&"']]);
assert(!markup.includes('<img') && markup.includes('&lt;img') && markup.includes('&amp;&quot;'), 'markup in a name stays text');
assert.deepStrictEqual(arrows(fixtureFlow([['a', ['c']], ['b', ['c']], ['c', []]])).sort(), ['0-2', '1-2'], 'no arrow between neighbors that next_steps does not link');
assert.deepStrictEqual(arrows(fixtureFlow([['a', []], ['b', []]])), ['0-1'], 'a stage with no next_steps leads to the next stage');
const long = fixtureFlow(Array.from({ length: 13 }, (_, index) => [`s${index}`, index < 12 ? [`s${index + 1}`] : ['s0']]));
const corners = matches(long, /<rect class="flow-box" x="(\d+)" y="(\d+)"/g);
assert.strictEqual(new Set(corners).size, 13, 'no two boxes are at the same place');
const rows = [...new Set(corners.map((corner) => corner.split('-')[1]))].map(Number);
assert.strictEqual(rows.length, 2, 'more than 12 stages give two rows');
assert(rows[1] - rows[0] >= Number(long.match(/<rect [^>]*height="(\d+)"/)[1]), 'the two rows do not overlap');
assert.strictEqual(new Set(corners.map((corner) => corner.split('-')[0])).size, 7, 'the boxes of one row do not overlap');
assert(arrows(long).includes('6-7') && arrows(long).includes('12-0'), 'the rows are linked');

// Neighbor strips of the skill dialog.
const fixtureNear = (skill, names = []) => skillNeighbors(skill, [{
  id: 'fixture',
  name: 'Fixture',
  stages: [{ skill: 'a', next_steps: ['b'] }, { skill: 'b', next_steps: ['c', 'elsewhere'] }, { skill: 'c', next_steps: [] }]
}], new Map(names));
const [near] = fixtureNear('b', [['a', 'Alpha'], ['c', 'Gamma']]);
assert.deepStrictEqual([near.before, near.after], [['a'], ['c', 'elsewhere']], 'the strip names the skill before and after');
assert(near.svg.includes('Before: Alpha. After: Gamma, elsewhere.') && ['>Alpha</text>', '>Gamma</text>', 'href="#skill/a"'].every((part) => near.svg.includes(part)), 'the strip shows and links its neighbors');
assert(fixtureNear('a')[0].svg.includes('Before: none. After: b.'), 'an empty side says none');
assert.deepStrictEqual(fixtureNear('elsewhere'), [], 'a skill in no stage has no strip');
const nearMarkup = fixtureNear('b', [['a', '<img src=x>&"']])[0].svg;
assert(!nearMarkup.includes('<img') && nearMarkup.includes('&lt;img'), 'markup in a neighbor name stays text');

assert.strictEqual(extraPurpose('Find drift:  docs that no longer match. Report only.', 'docs that no longer match'), '', 'a purpose that the description says is not repeated');
assert.strictEqual(extraPurpose('Review a diff.', 'Find defects before merge.'), 'Find defects before merge.', 'a different purpose stays');
assert.strictEqual(extraPurpose('Plan phases.', 'Plan phase'), 'Plan phase', 'a part of a word is not the same words');

// The "What changed" data.
const fixtureChangelog = [
  '# Changelog', '', '## Unreleased', '', '### Changed', '',
  '- `alpha` reads more. Before, it read less.', '',
  '## v2.0.0 - 2026-02-02', '', '### Fixed', '', '- A fix.', '',
  '### Changed', '', '- `beta` is faster,', '  and smaller.', '  Before: not a second line.',
  '- `gamma` asks first.', '  Before: It did not ask.', '',
  '### Added', '', '- `delta` skill.', '  - One part,', '    wrapped.', '- `alpha` can also report.', '',
  '### Changed', '', '- `delta` prints.', '',
  '## v1.0.0 - 2026-01-01', '', 'The first release.', '',
  '### Added', '', '- `alpha` skill.', '  Before: not an entry of Changed.', '',
  '### Removed', '', '- The old script.', ''
].join('\n');
const fixtureReleases = readChangelog(fixtureChangelog, { unreleased: true });
assert.deepStrictEqual(fixtureReleases.map((release) => release.id), ['unreleased', 'v2.0.0', 'v1.0.0'], 'releases stay in file order');
const [, second, oldest] = fixtureReleases;
assert.deepStrictEqual(second.counts, { added: 2, changed: 3, removed: 0 }, 'each release has its counts');
assert.deepStrictEqual(oldest.counts, { added: 1, changed: 0, removed: 1 }, 'each release has its counts');
assert.deepStrictEqual(second.groups.map((group) => group.name), ['Added', 'Changed', 'Fixed'], 'groups of one name merge, and the counted groups come first');
const [added, changed] = second.groups;
assert.deepStrictEqual(added.entries[0], { id: 'change-v2-0-0-added-1', name: 'delta', text: '`delta` skill.', before: null, items: ['One part, wrapped.'] }, 'a nested item stays in its entry');
assert.deepStrictEqual([changed.entries[0].text, changed.entries[0].before], ['`beta` is faster, and smaller. Before: not a second line.', null], 'wrapped lines join, and only the second line can hold the earlier text');
assert.deepStrictEqual([changed.entries[1].text, changed.entries[1].before], ['`gamma` asks first.', 'It did not ask.'], 'the Before line is apart from the text');
assert.strictEqual(fixtureReleases[0].groups[0].entries[0].before, null, '"Before," in the text gives no earlier text');
assert.strictEqual(oldest.groups[0].entries[0].before, null, 'only an entry of Changed has an earlier text');
assert.strictEqual(oldest.intro, 'The first release.', 'a release keeps its intro');
assert.deepStrictEqual(readChangelog('## Unreleased\n\n## v1.0.0 - 2026-01-01\n', { unreleased: true }).map((release) => release.id), ['v1.0.0'], 'an empty Unreleased is left out');
assert.throws(() => readChangelog('## Version 2\n'), /release heading/, 'an unknown release heading fails the build');
assert.deepStrictEqual(skillMarks(fixtureReleases, ['alpha', 'beta', 'delta']), {
  alpha: { word: 'changed', entry: 'change-unreleased-changed-1' },
  beta: { word: 'changed', entry: 'change-v2-0-0-changed-1' },
  delta: { word: 'new', entry: 'change-v2-0-0-added-1' }
}, 'a skill of an older release is not new, and an unknown name has no mark');
const releasedOnly = readChangelog(fixtureChangelog);
assert.deepStrictEqual(releasedOnly, fixtureReleases.slice(1), 'without the option, "Unreleased" is left out and each released entry keeps its ID');
assert.deepStrictEqual(skillMarks(releasedOnly, ['alpha']), { alpha: { word: 'new', entry: 'change-v2-0-0-added-2' } }, 'a mark links to a released entry');
const threeReleases = readChangelog([
  '## Unreleased', '### Added', '- `alpha` skill.',
  '## v3.0.0 - 2026-03-03', '### Changed', '- `beta` is faster.',
  '## v2.0.0 - 2026-02-02', '### Changed', '- `gamma` asks first.',
  '## v1.0.0 - 2026-01-01', '### Added', '- `delta` skill.'
].join('\n'));
assert.deepStrictEqual(Object.keys(skillMarks(threeReleases, ['alpha', 'beta', 'gamma', 'delta'])).sort(), ['beta', 'gamma'], 'the marks come from the two newest releases');
assert.deepStrictEqual(inlineParts('Run `a<b>` from [the source](https://example.com/x) now.'), [
  { type: 'text', text: 'Run ' }, { type: 'code', text: 'a<b>' }, { type: 'text', text: ' from ' },
  { type: 'link', text: 'the source', href: 'https://example.com/x' }, { type: 'text', text: ' now.' }
], 'code spans and https links become parts');
const plain = '<verdict> <img src=x> **bold** [x](javascript:alert(1)) [y](b.md)';
assert.deepStrictEqual(inlineParts(plain), [{ type: 'text', text: plain }], 'all other markup stays text');

// The footer version and date come from plugin.json and the matching changelog heading.
assert.strictEqual(payload.version, require('../plugin.json').version, 'the payload holds the version of plugin.json');
assert(/^\d{4}-\d{2}-\d{2}$/.test(payload.released), 'the payload holds the release date');
const releaseRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-toolbelt-portal-release-'));
try {
  const changelog = (text) => fs.writeFileSync(path.join(releaseRoot, 'CHANGELOG.md'), text);
  const output = path.join(releaseRoot, 'output');
  const missing = /CHANGELOG\.md needs a heading "## v1\.2\.3 - YYYY-MM-DD"/;
  fs.writeFileSync(path.join(releaseRoot, 'plugin.json'), '{ "version": "1.2.3" }');
  changelog('# Changelog\n\n## v1.2.30 - 2026-01-03\n\n## v1.2.3 - 2026-01-02\n');
  assert.deepStrictEqual(readRelease(releaseRoot), { version: '1.2.3', released: '2026-01-02' }, 'a longer version does not match');
  ['## v1.2.30 - 2026-01-03\n', '## v1.2.3\n\n2026-01-02\n'].forEach((text) => {
    changelog(text);
    assert.throws(() => build(output, releaseRoot), missing, 'a version with no dated heading fails the build');
    assert(!fs.existsSync(output), 'a failed build writes no output');
  });
} finally {
  fs.rmSync(releaseRoot, { recursive: true, force: true });
}

const tempOutput = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-toolbelt-portal-sentinel-'));
try {
  fs.writeFileSync(path.join(tempOutput, 'unrelated-sentinel.txt'), 'preserve me');
  build(tempOutput);
  assert.strictEqual(fs.readFileSync(path.join(tempOutput, 'unrelated-sentinel.txt'), 'utf8'), 'preserve me', 'portal build must preserve unrelated output files');
} finally {
  fs.rmSync(tempOutput, { recursive: true, force: true });
}

// An "Unreleased" entry changes no committed file, and only a preview shows it. The scripts are a
// copy and not a link: they take the repository root from their real path.
const previewRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-toolbelt-portal-unreleased-'));
try {
  const repository = path.join(__dirname, '..');
  const copied = ['.git', '.atb-work', 'node_modules', 'scripts', 'portal', 'CHANGELOG.md'];
  fs.readdirSync(repository).filter((name) => !copied.includes(name))
    .forEach((name) => fs.symlinkSync(path.join(repository, name), path.join(previewRoot, name)));
  fs.cpSync(__dirname, path.join(previewRoot, 'scripts'), { recursive: true });
  fs.mkdirSync(path.join(previewRoot, 'portal'));
  fs.symlinkSync(path.join(repository, 'portal', 'src'), path.join(previewRoot, 'portal', 'src'));

  const released = fs.readFileSync(path.join(repository, 'CHANGELOG.md'), 'utf8').replace(/^## Unreleased[^]*?(?=^## )/m, '');
  const changelog = (text) => fs.writeFileSync(path.join(previewRoot, 'CHANGELOG.md'), text);
  const generated = path.join(previewRoot, 'portal', 'generated');
  const preview = path.join(previewRoot, '.atb-work', 'portal', 'preview');
  const run = (script, ...args) => spawnSync(process.execPath, [path.join(previewRoot, 'scripts', script), ...args], { encoding: 'utf8' });
  const passes = (script, ...args) => {
    const result = run(script, ...args);
    assert.strictEqual(result.status, 0, `${script} ${args.join(' ')}: ${result.stderr}`);
  };
  const files = () => fs.readdirSync(generated).sort().map((name) => [name, fs.readFileSync(path.join(generated, name), 'base64')]);

  changelog(released);
  passes('build-portal.js');
  const before = files();
  changelog(released.replace(/^## /m, '## Unreleased\n\n### Added\n\n- `pr-review` has a new entry.\n\n## '));
  passes('build-portal.js');
  assert.deepStrictEqual(files(), before, 'an "Unreleased" entry changes no generated file');
  passes('check-portal.js');

  passes('build-portal.js', '--unreleased');
  assert.deepStrictEqual(files(), before, 'the preview leaves portal/generated alone');
  assert(fs.readFileSync(path.join(preview, 'data.js'), 'utf8').includes('change-unreleased-added-1'), 'the preview holds the "Unreleased" entry');

  const refused = run('check-portal.js', preview);
  assert.strictEqual(refused.status, 1, 'the check refuses data with an unreleased part');
  assert(/^Portal output check failed: .*"Unreleased".*\n$/.test(refused.stderr), `the check says why in one line: ${refused.stderr}`);

  assert.strictEqual(run('build-portal.js', '--unreleased', generated).status, 1, 'the preview takes no output path');
  assert.deepStrictEqual(files(), before, 'a refused build writes nothing');
} finally {
  fs.rmSync(previewRoot, { recursive: true, force: true });
}

// The library without a search.
const { librarySections } = require('../portal/src/app');
const sections = librarySections(payload.skills, payload);
assert.deepStrictEqual(sections.map((section) => section.category), payload.categories, 'the categories keep the catalog order');
assert.deepStrictEqual(sections.flatMap((section) => section.skills.map((skill) => skill.id)).sort(), payload.skills.map((skill) => skill.id).sort(), 'each skill shows one time');
assert.deepStrictEqual(sections.flatMap((section) => section.choosers.map((chooser) => chooser.title)).sort(), payload.choosers.map((chooser) => chooser.title).sort(), 'each chooser shows one time');
const planSection = sections.find((section) => section.category === 'Discovery & Planning');
assert(planSection.choosers.some((chooser) => chooser.title === 'Plan the work'), 'the plan table is with the planning skills');
const onlySecurity = librarySections(filterSkills(payload.skills, { category: 'Security & Risk' }), payload);
assert.deepStrictEqual(onlySecurity.map((section) => section.category), ['Security & Risk'], 'a category with no shown skill is left out');
const reviewRows = payload.choosers.find((chooser) => chooser.title === 'Review a change').rows.map((row) => row.skill);
categorySkillIds(payload.skills, 'Review & Quality').forEach((id) => assert(reviewRows.includes(id), `the review table has no row for ${id}`));

// The command table.
const commandRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-toolbelt-portal-commands-'));
try {
  fs.mkdirSync(path.join(commandRoot, 'commands'));
  const write = (name, text) => fs.writeFileSync(path.join(commandRoot, 'commands', name), text);
  write('README.md', '---\ndescription: A guide.\n---\n');
  write('quoted.md', '---\ndescription: "Quoted: text."\n---\n\nUse the `other` skill for a wider job.\n\nFollow the producer lane of the `known` skill.\n');
  write('bare.md', '---\nargument-hint: x\n---\n\nFollow the `gone` skill.\n');
  write('plain.md', 'No front matter. Read the `known` skill.\n');
  assert.deepStrictEqual(loadCommands(commandRoot, new Set(['known', 'other'])), [
    { name: 'bare', description: '', skill: null },
    { name: 'plain', description: '', skill: null },
    { name: 'quoted', description: 'Quoted: text.', skill: 'known' }
  ]);
} finally {
  fs.rmSync(commandRoot, { recursive: true, force: true });
}
const commandSkill = (name) => payload.commands.find((command) => command.name === name).skill;
assert.strictEqual(commandSkill('pr-review'), 'pr-review');
assert.strictEqual(commandSkill('code-smell'), 'simplify-code');
assert.strictEqual(commandSkill('workflow-router'), null);
const found = (query) => filterCommands(payload.commands, query).map((command) => command.name);
assert(found('/PR-Review').includes('pr-review'), 'a leading slash and the letter case do not matter');
assert(found('smells').includes('code-smell'), 'the filter reads the description');
assert(found('simplify-code').includes('code-smell'), 'the filter reads the skill');
assert.strictEqual(found('').length, payload.commands.length);
assert.deepStrictEqual(found('no-such-command'), []);

// The use case pages as HTML, with a small fixture folder.
const useCaseRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-toolbelt-portal-use-cases-'));
try {
  const write = (file, lines) => {
    fs.mkdirSync(path.dirname(path.join(useCaseRoot, file)), { recursive: true });
    fs.writeFileSync(path.join(useCaseRoot, file), lines.join('\n'));
  };
  const convert = (lines, file = 'qa-one.md') => {
    write(`wiki/use-cases/${file}`, ['# One', '', ...lines]);
    return loadUseCases(useCaseRoot, new Set(['known'])).find((useCase) => `${useCase.slug}.md` === file).html;
  };
  ['wiki/use-cases/README.md', 'skills/known/SKILL.md', 'wiki/Home.md'].forEach((file) => write(file, ['# Target']));
  write('wiki/use-cases/dev-two.md', ['# Two', '', '## Its part']);
  const outside = ' target="_blank" rel="noopener"';
  assert.strictEqual(convert([
    'A **bold `x|y`** word',
    'on two lines.',
    '',
    '## Solo mode',
    '',
    '### `run` it',
    '',
    '- One',
    '  wrapped.',
    '  - Nested',
    '',
    '2. Step:',
    '',
    '   ```bash',
    '   echo "a"',
    '     indented',
    '   ```',
    '',
    '   Then.',
    '',
    '| Name | `a|b` |',
    '| --- | --- |',
    '| x \\| y | `c|d` |',
    '| short |',
    '',
    '[case](dev-two.md) [part](dev-two.md#its-part) [list](README.md) [skill](../../skills/known/SKILL.md)',
    '[here](#solo-mode) [home](../Home.md#top) [web](https://example.com/a)',
    '',
    '> quoted ![image](x.png)'
  ]), [
    '<p>A <strong>bold <code>x|y</code></strong> word on two lines.</p>',
    '<h2 id="uc-solo-mode">Solo mode</h2>',
    '<h3 id="uc-run-it"><code>run</code> it</h3>',
    '<ul><li>One wrapped.\n<ul><li>Nested</li></ul></li></ul>',
    '<ol start="2"><li><p>Step:</p>\n<pre><code>echo &quot;a&quot;\n  indented</code></pre>\n<p>Then.</p></li></ol>',
    '<div class="use-case-scroll" role="region" tabindex="0" aria-label="Table: Name, a|b"><table><thead><tr><th scope="col">Name</th><th scope="col"><code>a|b</code></th></tr></thead><tbody><tr><td>x | y</td><td><code>c|d</code></td></tr><tr><td>short</td><td></td></tr></tbody></table></div>',
    `<p><a href="#use-case/dev-two">case</a> <a href="#use-case/dev-two/uc-its-part">part</a> <a href="use-cases.html">list</a> <a href="#skill/known">skill</a> <a href="#use-case/qa-one/uc-solo-mode">here</a> <a href="https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/Home.md#top"${outside}>home</a> <a href="https://example.com/a"${outside}>web</a></p>`,
    '<p>&gt; quoted ![image](x.png)</p>'
  ].join('\n'));

  // Markup of a file is text in each place where text can be.
  for (const attack of ['<script>alert(1)</script>', '<img src=x onerror=1>', '[x](https://a.test/"onmouseover="y)', '[x](javascript:alert(1))']) {
    const html = convert([attack, '', `## ${attack}`, '', `| ${attack} |`, '| --- |', `| ${attack} |`, '', `[${attack}](dev-two.md)`, '', `\`${attack}\``, '', '```', attack, '```']);
    assert(!/<(script|img)|href="javascript:|<a [^>]*onmouseover/.test(html), `markup stays text: ${attack}`);
    assert(!/href="(?!#use-case\/dev-two")/.test(html), `no link comes from ${attack}`);
    const escaped = attack.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    if (attack.startsWith('<')) assert(html.split(escaped).length > 6, `the text of ${attack} shows in each place`);
  }

  const fails = (lines, message) => assert.throws(() => convert(lines), (error) => error.message.startsWith('wiki/use-cases/qa-one.md: ') && message.test(error.message));
  fails(['```', 'open'], /never closes/);
  fails(['| a |', '| --- |', '| b | c |'], /more cells/);
  fails(['[gone](gone.md)'], /no file/);
  fails(['[out](../../../etc/hosts)'], /no file/);
  fails(['[here](#gone)'], /heading that does not exist/);
  fails(['[part](dev-two.md#gone)'], /heading that does not exist/);
  assert.throws(() => useCaseHtml('[a](data:text)', () => ({ href: 'use-cases.html' })), /does not hold the words/, 'a lost word fails');
} finally {
  fs.rmSync(useCaseRoot, { recursive: true, force: true });
}
const useCaseFiles = fs.readdirSync(path.join(__dirname, '..', 'wiki', 'use-cases')).filter((file) => file.endsWith('.md') && file !== 'README.md');
assert.strictEqual(payload.use_cases.filter((useCase) => useCase.html).length, useCaseFiles.length, 'each use case file converts');
assert.deepStrictEqual(parseHash('#use-case/dev-two/uc-its-part'), { type: 'use-case', id: 'dev-two/uc-its-part' });

console.log('Portal app helper tests passed: search, combined filters, clear/no-result, hashes, related identifiers, and host invocations.');
