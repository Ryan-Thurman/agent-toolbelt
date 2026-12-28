#!/usr/bin/env node
'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { validate } = require('./validate-catalog');
const { isCurrent, render } = require('./generate-skill-taxonomy-audit');

const REPO_ROOT = path.resolve(__dirname, '..');

function makeFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-toolbelt-catalog-'));
  fs.cpSync(path.join(REPO_ROOT, 'skills'), path.join(root, 'skills'), { recursive: true });
  fs.mkdirSync(path.join(root, 'catalog'), { recursive: true });
  const catalog = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'catalog', 'agent-toolbelt.json'), 'utf8'));
  fs.copyFileSync(path.join(REPO_ROOT, 'catalog', 'agent-toolbelt.json'), path.join(root, 'catalog', 'agent-toolbelt.json'));
  for (const entry of catalog.tooling_audit) {
    for (const relativePath of entry.paths || []) {
      const target = path.join(root, relativePath);
      if (fs.existsSync(path.join(REPO_ROOT, relativePath)) && fs.statSync(path.join(REPO_ROOT, relativePath)).isDirectory()) {
        fs.mkdirSync(target, { recursive: true });
      } else {
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, 'fixture path\n');
      }
    }
  }
  fs.mkdirSync(path.join(root, '.atb-work', 'reports'), { recursive: true });
  fs.copyFileSync(path.join(REPO_ROOT, 'README.md'), path.join(root, 'README.md'));
  return root;
}

function catalogPath(root) {
  return path.join(root, 'catalog', 'agent-toolbelt.json');
}

function readCatalog(root) {
  return JSON.parse(fs.readFileSync(catalogPath(root), 'utf8'));
}

function writeCatalog(root, catalog) {
  fs.writeFileSync(catalogPath(root), JSON.stringify(catalog, null, 2));
}

// The negative cases share one fixture, because a copy of skills/ for each case is slow.
const sharedRoot = makeFixture();
process.on('exit', () => fs.rmSync(sharedRoot, { recursive: true, force: true }));
const pristineCatalog = fs.readFileSync(catalogPath(sharedRoot));

// Undo the changes that the cases make: the catalog, README.md, a removed skill, and an added command.
function restoreFixture(root) {
  fs.writeFileSync(catalogPath(root), pristineCatalog);
  fs.copyFileSync(path.join(REPO_ROOT, 'README.md'), path.join(root, 'README.md'));
  const skill = path.join('skills', 'cover');
  if (!fs.existsSync(path.join(root, skill))) fs.cpSync(path.join(REPO_ROOT, skill), path.join(root, skill), { recursive: true });
  fs.rmSync(path.join(root, 'commands', 'feature-start.md'), { force: true });
}

function expectValidationFailure(label, mutate, pattern) {
  try {
    mutate(sharedRoot);
    const errors = validate(sharedRoot);
    assert(errors.some((error) => pattern.test(error)), `${label}: expected ${pattern}, got ${errors.join('; ')}`);
  } finally {
    restoreFixture(sharedRoot);
  }
}

{
  const root = makeFixture();
  try {
    const localPaths = ['.cursor/rules', 'notes', 'repos'];
    for (const relativePath of localPaths) {
      assert(!fs.existsSync(path.join(root, relativePath)), `${relativePath} must be absent from the clean fixture`);
    }
    assert.deepStrictEqual(validate(root), [], 'catalog must validate without local maintainer directories');
    for (const relativePath of localPaths) fs.mkdirSync(path.join(root, relativePath), { recursive: true });
    assert.deepStrictEqual(validate(root), [], 'local maintainer directories must remain optional when present');
    assert(render(root).includes('optional: `notes`'), 'audit must label optional paths');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

expectValidationFailure(
  'optional path outside repository',
  (root) => { const c = readCatalog(root); c.tooling_audit[0].optional_paths = ['../outside']; writeCatalog(root, c); },
  /optional path escapes repository root/
);

expectValidationFailure(
  'malformed optional paths',
  (root) => { const c = readCatalog(root); c.tooling_audit[0].optional_paths = 'notes'; writeCatalog(root, c); },
  /optional_paths must be an array/
);

expectValidationFailure(
  'missing canonical skill',
  (root) => fs.rmSync(path.join(root, 'skills', 'cover'), { recursive: true }),
  /catalog skill is not canonical: cover/
);

expectValidationFailure(
  'nonexistent catalog skill',
  (root) => { const c = readCatalog(root); c.skills[0].id = 'not-a-real-skill'; writeCatalog(root, c); },
  /catalog skill is not canonical: not-a-real-skill/
);

expectValidationFailure(
  'duplicate skill IDs',
  (root) => { const c = readCatalog(root); c.skills[1].id = c.skills[0].id; writeCatalog(root, c); },
  /duplicate skill IDs/
);

expectValidationFailure(
  'duplicate aliases',
  (root) => { const c = readCatalog(root); c.skills[0].aliases = ['shared-alias']; c.skills[1].aliases = ['shared-alias']; writeCatalog(root, c); },
  /duplicate aliases/
);

expectValidationFailure(
  'broken related skill',
  (root) => { const c = readCatalog(root); c.skills[0].related_skills.push('missing-skill'); writeCatalog(root, c); },
  /broken related skill reference/
);

expectValidationFailure(
  'unknown stage gate',
  (root) => { const c = readCatalog(root); c.workflows[0].stages[0].gate = 'robot'; writeCatalog(root, c); },
  /gate must be "human" when present/
);

expectValidationFailure(
  'broken workflow membership',
  (root) => { const c = readCatalog(root); c.skills[0].workflow_membership.push('missing-workflow'); writeCatalog(root, c); },
  /broken workflow reference/
);

expectValidationFailure(
  'broken workflow stage reference',
  (root) => { const c = readCatalog(root); c.workflows[0].stages[0].skill = 'missing-skill'; writeCatalog(root, c); },
  /broken skill reference/
);

expectValidationFailure(
  'broken workflow next step',
  (root) => { const c = readCatalog(root); c.workflows[0].stages[0].next_steps = ['missing-skill']; writeCatalog(root, c); },
  /next_steps must reference canonical skills/
);

expectValidationFailure(
  'empty required scalar',
  (root) => { const c = readCatalog(root); c.skills[0].primary_purpose = '   '; writeCatalog(root, c); },
  /primary_purpose must be a non-empty string/
);

expectValidationFailure(
  'empty required array',
  (root) => { const c = readCatalog(root); c.skills[0].tags = []; writeCatalog(root, c); },
  /tags must be an array of non-empty strings with at least one item/
);

expectValidationFailure(
  'unsupported host claim',
  (root) => { const c = readCatalog(root); c.skills[0].host_compatibility = { hosts: ['unsupported-host'] }; writeCatalog(root, c); },
  /unsupported host claim/
);

expectValidationFailure(
  'invalid host invocation template',
  (root) => { const c = readCatalog(root); c.catalog.host_compatibility.hosts[0].invocation_template = '/skill-name'; writeCatalog(root, c); },
  /invocation_template must contain \{skill_id\}/
);

expectValidationFailure(
  'unused discovery tag',
  (root) => { const c = readCatalog(root); c.catalog.discovery_tags.push('unused-tag'); writeCatalog(root, c); },
  /catalog discovery tag is unused/
);

expectValidationFailure(
  'missing category guidance',
  (root) => { const c = readCatalog(root); delete c.catalog.category_guidance['Agent Operations']; writeCatalog(root, c); },
  /category_guidance must cover each category exactly once/
);

expectValidationFailure(
  'empty category guidance',
  (root) => { const c = readCatalog(root); c.catalog.category_guidance['Agent Operations'] = ' '; writeCatalog(root, c); },
  /category guidance Agent Operations: must be a non-empty string/
);

expectValidationFailure(
  'missing tooling path',
  (root) => { const c = readCatalog(root); c.tooling_audit[0].paths.push('missing-tooling-path'); writeCatalog(root, c); },
  /required path is missing/
);

expectValidationFailure(
  'deprecated path restored',
  (root) => { const c = readCatalog(root); c.tooling_audit.find((entry) => entry.id === 'legacy-root-hooks').absent_paths.push('skills'); writeCatalog(root, c); },
  /intentionally absent path exists/
);

expectValidationFailure(
  'project lifecycle path restored',
  (root) => { fs.writeFileSync(path.join(root, 'commands', 'feature-start.md'), 'retired project command\n'); },
  /intentionally absent path exists/
);

expectValidationFailure(
  'wrong canonical count',
  (root) => {
    const c = readCatalog(root);
    c.skills = c.skills.filter((skill) => skill.id !== 'cover');
    fs.rmSync(path.join(root, 'skills', 'cover'), { recursive: true });
    writeCatalog(root, c);
  },
  /canonical skill count is 53; expected 54/
);

expectValidationFailure(
  'malformed schema version',
  (root) => { const c = readCatalog(root); c.schema_version = 2; writeCatalog(root, c); },
  /schema_version must be 1/
);

expectValidationFailure(
  'duplicate expected outputs',
  (root) => { const c = readCatalog(root); c.skills[0].expected_outputs[1] = c.skills[0].expected_outputs[0]; writeCatalog(root, c); },
  /duplicate expected_outputs/
);

expectValidationFailure(
  'duplicate tags',
  (root) => { const c = readCatalog(root); c.skills[0].tags[1] = c.skills[0].tags[0]; writeCatalog(root, c); },
  /duplicate tags/
);

expectValidationFailure(
  'duplicate example prompts',
  (root) => { const c = readCatalog(root); c.skills[0].example_prompts[1] = c.skills[0].example_prompts[0]; writeCatalog(root, c); },
  /duplicate example_prompts/
);

expectValidationFailure(
  'duplicate related skills',
  (root) => { const c = readCatalog(root); c.skills[0].related_skills[1] = c.skills[0].related_skills[0]; writeCatalog(root, c); },
  /duplicate related_skills/
);

expectValidationFailure(
  'duplicate workflow membership',
  (root) => { const c = readCatalog(root); c.skills.find((skill) => skill.id === 'code-quality-gate').workflow_membership.push('feature-delivery'); writeCatalog(root, c); },
  /duplicate workflow_membership/
);

expectValidationFailure(
  'duplicate workflow next step',
  (root) => { const c = readCatalog(root); c.workflows[0].stages[0].next_steps.push(c.workflows[0].stages[0].next_steps[0]); writeCatalog(root, c); },
  /duplicate next_steps/
);

expectValidationFailure(
  'duplicate workflow stage skill',
  (root) => { const c = readCatalog(root); c.workflows[0].stages[1].skill = c.workflows[0].stages[0].skill; writeCatalog(root, c); },
  /duplicate stage skill IDs/
);

function editHost(root, id, edit) {
  const c = readCatalog(root);
  edit(c.catalog.host_compatibility.hosts.find((host) => host.id === id));
  writeCatalog(root, c);
}

expectValidationFailure(
  'README install command missing in the catalog',
  (root) => editHost(root, 'claude-code', (host) => host.install_commands.pop()),
  /host claude-code install_commands: the catalog lacks the README command: claude plugin install/
);

expectValidationFailure(
  'catalog update command missing in the README',
  (root) => editHost(root, 'codex', (host) => host.update_commands.push('codex plugin extra')),
  /host codex update_commands.*README\.md lacks the catalog command: codex plugin extra/
);

expectValidationFailure(
  'command changed in the README only',
  (root) => {
    const readme = path.join(root, 'README.md');
    fs.writeFileSync(readme, fs.readFileSync(readme, 'utf8').replace('`pi update --extensions`', '`pi update --all`'));
  },
  /host pi update_commands.*the catalog lacks the README command: pi update --all/
);

expectValidationFailure(
  'development command missing in the README',
  (root) => editHost(root, 'claude-code', (host) => { host.local_install_commands = ['claude --extra-dir /path/to/agent-toolbelt']; }),
  /local_install_commands: README\.md lacks the catalog command/
);

expectValidationFailure(
  'no update command and no update note',
  (root) => editHost(root, 'antigravity', (host) => { delete host.update_note; }),
  /update_note must be a non-empty string/
);

function editSkill(root, id, edit) {
  const c = readCatalog(root);
  edit(c.skills.find((skill) => skill.id === id));
  writeCatalog(root, c);
}

expectValidationFailure(
  'entry without touches',
  (root) => editSkill(root, 'bdd-scenarios', (skill) => { delete skill.touches; }),
  /skill bdd-scenarios: missing required metadata touches/
);

expectValidationFailure(
  'touches without posts',
  (root) => editSkill(root, 'bdd-scenarios', (skill) => { delete skill.touches.posts; }),
  /skill bdd-scenarios: touches\.posts must be an array/
);

expectValidationFailure(
  'host of a skill script not named',
  (root) => editSkill(root, 'experiment-loop', (skill) => { skill.touches.network = []; }),
  /skill experiment-loop: touches\.network does not name github\.com/
);

expectValidationFailure(
  'command of a skill script not named',
  (root) => editSkill(root, 'review-queue', (skill) => { skill.touches.runs = []; }),
  /skill review-queue: touches\.runs does not name sqlite3/
);

// Five empty lists pass for a skill with no scripts.
try {
  editSkill(sharedRoot, 'bdd-scenarios', (skill) => { skill.touches = { reads: [], writes: [], runs: [], network: [], posts: [] }; });
  assert.deepStrictEqual(validate(sharedRoot), [], 'five empty lists must pass for a skill with no scripts');
} finally {
  restoreFixture(sharedRoot);
}

const editChoosers = (change) => (root) => {
  const catalog = readCatalog(root);
  change(catalog.choosers[0]);
  writeCatalog(root, catalog);
};
const editHeadline = (value) => (root) => {
  const catalog = readCatalog(root);
  catalog.skills[0].headline_output = value;
  writeCatalog(root, catalog);
};
expectValidationFailure('no headline', editHeadline(undefined), /missing required metadata headline_output/);
expectValidationFailure('long headline', editHeadline('x'.repeat(81)), /headline_output is longer than 80 characters/);
expectValidationFailure('unknown chooser skill', editChoosers((chooser) => {
  chooser.skills.push('no-such-skill');
  chooser.rows.push({ question: 'Which?', skill: 'no-such-skill' });
}), /chooser Review a change: unknown skill no-such-skill/);
expectValidationFailure('chooser skill with no row', editChoosers((chooser) => { chooser.rows.shift(); }), /chooser Review a change: no row names the skill pr-review/);
expectValidationFailure('row skill that is not listed', editChoosers((chooser) => { chooser.rows[0].skill = 'cover'; }), /row 1: skill cover is not in the skills of this chooser/);
expectValidationFailure('malformed chooser', editChoosers((chooser) => { chooser.rows = [null]; chooser.skills = 'pr-review'; }), /row 1: must be an object/);

// A change that restoreFixture() does not undo would leak into the later cases.
assert.deepStrictEqual(validate(sharedRoot), [], 'the shared fixture must be clean after the negative cases');

{
  const root = makeFixture();
  try {
    const auditPath = path.join(root, '.atb-work', 'reports', 'skill-taxonomy-audit.md');
    fs.writeFileSync(auditPath, `${render(root)}stale\n`);
    assert.strictEqual(isCurrent(root, auditPath), false, 'stale audit should fail freshness check');
    fs.writeFileSync(auditPath, render(root));
    assert.strictEqual(isCurrent(root, auditPath), true, 'fresh audit should pass freshness check');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

{
  const root = makeFixture();
  try {
    const skillPath = path.join(root, 'skills', 'cover', 'SKILL.md');
    fs.writeFileSync(skillPath, fs.readFileSync(skillPath, 'utf8').replace(/^---\n/, '---broken\n'));
    assert.throws(() => render(root), /expected YAML frontmatter/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

console.log('Catalog negative tests passed: required metadata, references, duplicates, hosts, touches, count, and audit freshness/generation failures are detected.');
