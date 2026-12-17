#!/usr/bin/env node
'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { sha256 } = require('./check-public-content');
const { parsePrivateTerms, loadPrivateTerms, sanitize, loadConfig } = require('./sanitize-public-content');

const script = path.join(__dirname, 'sanitize-public-content.js');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-toolbelt-sanitizer-'));
const config = loadConfig();

// Build synthetic secrets at run time, so that this file does not hold a token pattern.
const fakeGithub = ['ghp', '_', 'A'.repeat(36)].join('');
const fakeKey = ['-----BEGIN', 'RSA PRIVATE KEY-----'].join(' ');
const fakeAws = ['AKIA', 'B'.repeat(16)].join('');

function rules(result, level) {
  return result.findings.filter((f) => !level || f.level === level).map((f) => `${f.rule} ${f.location}`);
}

function runCli(args, env, cwd) {
  return spawnSync('node', [script, ...args], { cwd, encoding: 'utf8', env: { PATH: process.env.PATH, ...env } });
}

try {
  // The private term list accepts names, phrases, hashes, and comments.
  const parsed = parsePrivateTerms('# comment\nzqx\nSecret-Kit, acme internal\nsha256:' + sha256('hidden') + '\n');
  assert(parsed.hashes.has(sha256('zqx')));
  assert(parsed.hashes.has(sha256('secret-kit')));
  assert(parsed.hashes.has(sha256('hidden')));
  assert.deepStrictEqual(parsed.phrases, ['acme internal']);
  assert.strictEqual(loadPrivateTerms({}).loaded, false);
  assert.throws(() => loadPrivateTerms({ ATB_PRIVATE_TERMS_FILE: path.join(temp, 'missing') }), /does not exist/);

  const env = { ATB_PRIVATE_TERMS: 'zqx\nacme internal' };
  const files = [
    { name: 'README.md', text: 'Plain public text.\nMail test@example.com or a@b.example.test.\n' },
    { name: 'a.md', text: `token ${fakeGithub}\n` },
    { name: 'b.md', text: `${fakeKey}\n` },
    { name: 'c.md', text: `key=${fakeAws}\n` },
    { name: 'd.md', text: 'See the zqx-dist repo.\nThe ACME Internal wiki.\nzqxa is fine.\n' },
    { name: 'zqx/notes.md', text: 'ok\n' },
    { name: 'e.md', text: 'Run from /Users/alice/src.\nUse /Users/<you>/src or /home/user/src.\n' },
    { name: 'f.md', text: 'Open C:\\Users\\bob\\repo.\nSee https://example.com/home/x/page.\n' },
    { name: 'g.md', text: 'Mail real.person@corp.io.\n' },
    { name: 'nested/.env.local', text: '' },
    { name: 'scripts/test-fixture.py', text: 'path = "/Users/alice/x"\n' },
  ];
  const result = sanitize(files, { env, config });
  assert.strictEqual(result.result, 'FAIL');
  assert.deepStrictEqual(rules(result, 'FAIL').sort(), [
    'dangerous-file nested/.env.local',
    'private-name d.md:1',
    'private-name d.md:2',
    'private-name zqx/notes.md',
    'secret a.md:1',
    'secret b.md:1',
    'secret c.md:1',
  ]);
  assert.deepStrictEqual(rules(result, 'WARN').sort(), [
    'email g.md:1',
    'personal-path e.md:1',
    'personal-path f.md:1',
  ]);
  // A finding never repeats the matched value.
  const report = JSON.stringify(result.findings);
  for (const value of [fakeGithub, fakeAws, 'zqx-dist', 'alice', 'real.person']) assert(!report.includes(value), value);

  // Clean files pass when a term list is loaded, and warn when none is loaded.
  const clean = [{ name: 'README.md', text: 'Plain public text.\n' }];
  assert.strictEqual(sanitize(clean, { env, config }).result, 'PASS');
  const noTerms = sanitize(clean, { env: {}, config });
  assert.strictEqual(noTerms.result, 'WARN');
  assert.deepStrictEqual(rules(noTerms), ['private-terms -']);
  assert.strictEqual(sanitize(clean, { env: {}, config, requireTerms: true }).result, 'FAIL');

  // The command line reads the term file and sets the exit status.
  const repo = path.join(temp, 'repo');
  fs.mkdirSync(repo);
  spawnSync('git', ['init', '-q'], { cwd: repo });
  fs.writeFileSync(path.join(repo, 'README.md'), 'Plain public text.\n');
  spawnSync('git', ['add', 'README.md'], { cwd: repo });
  const termFile = path.join(temp, 'private-terms.txt');
  fs.writeFileSync(termFile, '# private\nzqx\n');
  let cli = runCli([repo], { ATB_PRIVATE_TERMS_FILE: termFile });
  assert.strictEqual(cli.status, 0, cli.stdout + cli.stderr);
  assert.match(cli.stdout, /: PASS/);
  cli = runCli([repo], {});
  assert.strictEqual(cli.status, 0);
  assert.match(cli.stdout, /: WARN/);
  assert.strictEqual(runCli([repo, '--strict'], {}).status, 1);
  assert.strictEqual(runCli([repo], { ATB_REQUIRE_PRIVATE_TERMS: '1' }).status, 1);
  fs.writeFileSync(path.join(repo, 'README.md'), 'Copy it from zqx.\n');
  cli = runCli([repo], { ATB_PRIVATE_TERMS_FILE: termFile });
  assert.strictEqual(cli.status, 1);
  assert.match(cli.stdout, /FAIL private-name README\.md:1/);
  assert(!cli.stdout.includes('zqx'), 'the report must not print the private term');

  // Package mode scans a folder and rejects a private report folder.
  const pkg = path.join(temp, 'package');
  fs.mkdirSync(path.join(pkg, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(pkg, 'docs', 'report.md'), 'x\n');
  cli = runCli(['--package', pkg], { ATB_PRIVATE_TERMS_FILE: termFile });
  assert.strictEqual(cli.status, 1);
  assert.match(cli.stdout, /FAIL dangerous-file docs/);

  console.log('Public-leak sanitizer tests passed: secrets, private terms from a private source, dangerous files, personal paths, emails, and exit status.');
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
