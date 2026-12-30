#!/usr/bin/env node
'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { parse } = require('yaml');

const repo = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(repo, file), 'utf8');
const text = read('templates/review-on-open-github.yml');
const reference = read('skills/review-on-open/references/ci-event.md');
const workflow = parse(text);

assert(!text.includes('pull_request_target'), 'the template must not name pull_request_target');
assert.deepStrictEqual(Object.keys(workflow.on), ['pull_request']);
assert.deepStrictEqual(workflow.permissions, { contents: 'read', 'pull-requests': 'write' });

const jobs = Object.values(workflow.jobs);
assert.strictEqual(jobs.length, 1);
const [job] = jobs;
assert.strictEqual(job.name, 'agent-review');
assert.strictEqual(typeof job['timeout-minutes'], 'number');
assert(!('if' in job), 'a skipped job counts as passed for a required check');
assert(!('permissions' in job));

const uses = job.steps.filter((step) => step.uses).map((step) => step.uses);
assert(uses.length > 0);
for (const value of uses) {
  assert.match(value, /@[0-9a-f]{40}$/);
  const line = text.split('\n').find((item) => item.includes(`uses: ${value}`));
  assert.match(line, /# v\d+\.\d+\.\d+$/);
  assert(reference.includes(value), `ci-event.md must use ${value}`);
}

const checkout = job.steps.find((step) => (step.uses || '').startsWith('actions/checkout@'));
assert.strictEqual(checkout.with['persist-credentials'], false);
assert.strictEqual(checkout.with['fetch-depth'], 0);

const install = job.steps.map((step) => step.run || '').find((run) => run.includes('@anthropic-ai/claude-code'));
assert.match(install, /@anthropic-ai\/claude-code@\d+\.\d+\.\d+$/);
// The GitHub copy and the Azure sketch.
const documented = reference.match(/npm install -g @anthropic-ai\/claude-code\S*/g);
assert.deepStrictEqual(documented, [install.trim(), install.trim()]);

assert(job.steps.every((step) => !('continue-on-error' in step)));

const draft = job.steps[0];
assert.strictEqual(draft.name, 'Stop for a draft');
assert.strictEqual(draft.id, 'draft');
assert.strictEqual(draft.if, 'github.event.pull_request.draft == true');

const last = job.steps[job.steps.length - 1];
assert.strictEqual(last.name, 'Read the verdict for the head commit');
assert.strictEqual(last.if, "${{ !cancelled() && steps.draft.outcome != 'failure' }}");
const review = job.steps.find((step) => step.name === 'Review the PR');
assert(job.steps.indexOf(review) < job.steps.length - 1);
assert.strictEqual(typeof review['timeout-minutes'], 'number');

// The tool lists must allow each script that the review skill calls in a CI run.
const files = (folder) => fs.readdirSync(path.join(repo, folder), { recursive: true })
  .map((file) => `${folder}/${file.split(path.sep).join('/')}`);
const skillText = files('skills/pr-review').filter((file) => file.endsWith('.md')).map(read).join('\n');
// Only paths below these folders count, because the skill has example paths such as src/auth/session.ts.
const named = new Set((skillText.match(/(?:\.agents|skills|shared|templates)\/[\w./-]+\.(?:py|sh|bash|js|mjs)\b/g) || [])
  .map((file) => file.replace(/^\.agents\//, '')));
for (const file of files('skills/pr-review/scripts')) {
  if (fs.statSync(path.join(repo, file)).isFile() && skillText.includes(path.basename(file))) named.add(file);
}
const NOT_IN_CI = {
  'skills/pr-review/scripts/check-lines.py': 'it reads saved files, Write is denied, and the skill skips it',
  'skills/pr-review/scripts/review-verdict.py': 'a workflow step runs it after the review, not the reviewer',
  'hooks/ready-gate/ready-evidence.sh': 'only /pr-ready-check runs it'
};
for (const file of Object.keys(NOT_IN_CI)) assert(named.has(file), `NOT_IN_CI has a stale entry: ${file}`);
const required = [...named].filter((file) => !(file in NOT_IN_CI));
// SKILL.md names this one only through typescript-react-baseline.md. Do not follow every shared
// reference here, because they also name scripts of other workflows.
required.push('shared/contracts/scripts/react-rule-scan.py');

const problems = (list) => {
  const found = [];
  const allowed = new Set();
  for (const entry of list.split(',')) {
    if (/^((Write|Edit)\b|Bash$)/.test(entry)) found.push(`denied tool: ${entry}`);
    if (!/^Bash\((python3?|bash|sh|node)\b/.test(entry)) continue;
    const match = entry.match(/^Bash\(python3 \.agents\/([\w./-]+):\*\)$/);
    if (!match) found.push(`not an exact script path: ${entry}`);
    else if (!fs.existsSync(path.join(repo, match[1]))) found.push(`no such script: ${match[1]}`);
    else if (match[1] in NOT_IN_CI) found.push(`not for CI: ${match[1]}`);
    else allowed.add(match[1]);
  }
  return found.concat(required.filter((file) => !allowed.has(file)).map((file) => `missing: ${file}`));
};

const lists = (source, flag) => [...source.matchAll(new RegExp(`--${flag}="([^"]*)"`, 'g'))].map((match) => match[1]);
const allowLists = [...lists(text, 'allowedTools'), ...lists(reference, 'allowedTools')];
const denyLists = [...lists(text, 'disallowedTools'), ...lists(reference, 'disallowedTools')];
// One in the template, and the GitHub copy and the Azure sketch in ci-event.md.
assert.strictEqual(allowLists.length, 3);
assert.strictEqual(denyLists.length, 3);
for (const list of denyLists) {
  for (const tool of ['Write', 'Edit']) assert(list.split(',').includes(tool), `${tool} must stay denied`);
}
for (const list of allowLists) {
  assert.deepStrictEqual(problems(list), []);
  for (const file of required) {
    const entry = `Bash(python3 .agents/${file}:*)`;
    const without = list.split(',').filter((item) => item !== entry).join(',');
    assert.deepStrictEqual(problems(without), [`missing: ${file}`]);
  }
  const unknown = 'skills/pr-review/scripts/does-not-exist.py';
  assert.deepStrictEqual(problems(`${list},Bash(python3 .agents/${unknown}:*)`), [`no such script: ${unknown}`]);
  assert.deepStrictEqual(problems(`${list},Bash(python3:*)`), ['not an exact script path: Bash(python3:*)']);
  for (const tool of ['Write', 'Edit', 'Bash']) {
    assert.deepStrictEqual(problems(`${list},${tool}`), [`denied tool: ${tool}`]);
  }
}

// Run the template shell steps against stubs. No host or model is contacted.
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'toolbelt-review-workflow-'));
try {
  const environment = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));
  const project = path.join(root, 'project');
  const tools = path.join(root, 'bin');
  fs.mkdirSync(project);
  fs.mkdirSync(tools);
  const draftResult = spawnSync('bash', ['--noprofile', '--norc', '-eo', 'pipefail', '-c', draft.run], {
    cwd: project, env: environment, encoding: 'utf8'
  });
  assert.strictEqual(draftResult.status, 1, draftResult.stdout + draftResult.stderr);
  assert.match(draftResult.stdout, /::error::agent review: red reason=draft\./);

  const claudeCalled = path.join(root, 'claude-called');
  fs.writeFileSync(path.join(tools, 'claude'), '#!/bin/sh\n: > "$CLAUDE_CALLED"\n', { mode: 0o755 });
  const reviewEnvironment = {
    ...environment,
    PATH: `${tools}${path.delimiter}${environment.PATH}`,
    ANTHROPIC_API_KEY: '',
    GH_TOKEN: '',
    PR: '1',
    CLAUDE_CALLED: claudeCalled
  };
  // Verify the stub can record a call before testing that the guard prevents it.
  const stubResult = spawnSync('claude', [], { cwd: project, env: reviewEnvironment });
  assert.strictEqual(stubResult.status, 0);
  assert(fs.existsSync(claudeCalled));
  fs.unlinkSync(claudeCalled);
  const noKey = spawnSync('bash', ['--noprofile', '--norc', '-eo', 'pipefail', '-c', review.run], {
    cwd: project, env: reviewEnvironment, encoding: 'utf8'
  });
  assert.strictEqual(noKey.status, 1, noKey.stdout + noKey.stderr);
  assert.match(noKey.stdout, /::error::This run has no ANTHROPIC_API_KEY/);
  assert(!fs.existsSync(claudeCalled), 'the missing-key guard must stop before Claude runs');

  const git = (...args) => execFileSync('git', args, {
    cwd: project, env: environment, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']
  }).trim();
  const commit = (message) => {
    git('add', '--all');
    git('commit', '--quiet', '--allow-empty', '-m', message);
    return git('rev-parse', 'HEAD');
  };
  git('init', '--quiet', '--initial-branch=main');
  git('config', 'user.name', 'Review workflow tests');
  git('config', 'user.email', 'workflow-tests@example.invalid');
  git('config', 'commit.gpgsign', 'false');
  git('config', 'core.hooksPath', path.join(root, 'empty-hooks'));
  const without = commit('A base with no script');
  const script = last.env.VERDICT_SCRIPT;
  assert.strictEqual(script, '.agents/skills/pr-review/scripts/review-verdict.py');
  fs.mkdirSync(path.join(project, path.dirname(script)), { recursive: true });
  fs.copyFileSync(path.join(repo, 'skills/pr-review/scripts/review-verdict.py'), path.join(project, script));
  const installed = commit('A base with the script');
  // The work folder must not be the source of the script.
  fs.writeFileSync(path.join(project, script), 'raise SystemExit(0)\n');

  const stepFile = path.join(root, 'step.sh');
  fs.writeFileSync(stepFile, last.run);
  const head = 'a'.repeat(40);
  const approval = [{
    id: 1, user: { login: 'github-actions[bot]' }, state: 'COMMENTED', commit_id: head,
    submitted_at: '2026-01-01T00:00:00Z', body: `<!-- pr-review:head=${head} tier=light verdict=approve -->`
  }];

  const run = (name, reviews, base) => {
    const folder = path.join(root, name);
    fs.mkdirSync(folder);
    const reply = path.join(folder, 'reply.json');
    if (reviews) fs.writeFileSync(reply, JSON.stringify(reviews));
    fs.writeFileSync(path.join(tools, 'gh'), reviews ? `#!/bin/sh\ncat '${reply}'\n` : '#!/bin/sh\nexit 1\n', { mode: 0o755 });
    const summary = path.join(folder, 'summary.md');
    const done = spawnSync('bash', ['--noprofile', '--norc', '-eo', 'pipefail', stepFile], {
      cwd: project,
      encoding: 'utf8',
      env: {
        ...environment,
        PATH: `${tools}${path.delimiter}${environment.PATH}`,
        RUNNER_TEMP: folder,
        GITHUB_STEP_SUMMARY: summary,
        REPO: 'example/example',
        PR: '1',
        HEAD_SHA: head,
        BASE_SHA: base,
        REVIEW_AUTHORS: last.env.REVIEW_AUTHORS,
        VERDICT_SCRIPT: script
      }
    });
    return { ...done, summary: fs.existsSync(summary) ? fs.readFileSync(summary, 'utf8') : '' };
  };

  const approved = run('approve', approval, installed);
  assert.strictEqual(approved.status, 0, approved.stdout + approved.stderr);
  assert.match(approved.summary, /^review-verdict: green reason=approve /);

  const empty = run('empty', [], installed);
  assert.strictEqual(empty.status, 1, empty.stdout + empty.stderr);
  assert.match(empty.summary, /^review-verdict: red reason=no-record /);
  assert.match(empty.stdout, /::error::review-verdict: red/);

  // Forks and Dependabot have no key. The verdict step still reads the empty record.
  const afterNoKey = run('after-no-key', [], installed);
  assert.strictEqual(afterNoKey.status, 1, afterNoKey.stdout + afterNoKey.stderr);
  assert.match(afterNoKey.summary, /^review-verdict: red reason=no-record /);
  assert(!fs.existsSync(claudeCalled));

  // A rerun reads the existing record for the same head without posting another review.
  for (const verdict of ['approve', 'request-changes', 'needs-discussion']) {
    const records = [{
      ...approval[0], body: `<!-- pr-review:head=${head} tier=light verdict=${verdict} -->`
    }];
    const first = run(`${verdict}-first`, records, installed);
    const repeated = run(`${verdict}-rerun`, records, installed);
    const colour = verdict === 'approve' ? 'green' : 'red';
    assert.strictEqual(first.status, verdict === 'approve' ? 0 : 1, first.stdout + first.stderr);
    assert.strictEqual(first.summary,
      `review-verdict: ${colour} reason=${verdict} head=${head} review=1 tier=light\n`);
    assert.strictEqual(repeated.status, first.status, repeated.stdout + repeated.stderr);
    assert.strictEqual(repeated.summary, first.summary);
    assert.strictEqual(repeated.stdout, first.stdout);
  }

  const missing = run('no-script', approval, without);
  assert.strictEqual(missing.status, 1, missing.stdout + missing.stderr);
  assert.match(missing.stdout, /reason=no-script/);

  const failed = run('gh-fails', null, installed);
  assert.notStrictEqual(failed.status, 0, failed.stdout + failed.stderr);
  assert(!failed.summary.includes('green'));
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}

console.log('Review workflow checks passed: trigger, permissions, pins, documented copy, tool lists, draft, missing key, verdict, and same-head reruns.');
