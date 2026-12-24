#!/usr/bin/env node
'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const {
  sha256, privatePaths, privateReferences, trackedPrivatePaths, trackedPrivateReferences, checkPackage,
} = require('./check-public-content');

const root = path.resolve(__dirname, '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-toolbelt-public-content-'));

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8' });
  assert.strictEqual(result.status, 0, result.stderr || result.stdout);
}

function write(rootPath, name, content) {
  const target = path.join(rootPath, name);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
}

try {
  const source = path.join(temp, 'source');
  fs.mkdirSync(source);
  run('git', ['init', '-q'], source);
  write(source, '.gitignore', '/docs/\n/evals/\n');
  write(source, 'docs/private.md', 'Private maintainer document.\n');
  write(source, 'evals/private.json', '{"private":true}\n');
  write(source, 'skills/sample/SKILL.md', '# Runtime skill\n');
  write(source, 'shared/contracts/references/runtime.md', '# Required runtime reference\n');
  write(source, '.cursor-plugin/plugin.json', fs.readFileSync(path.join(root, '.cursor-plugin/plugin.json')));
  fs.cpSync(path.join(root, 'commands'), path.join(source, 'commands'), { recursive: true });
  fs.copyFileSync(path.join(root, 'build-cursor-plugin.sh'), path.join(source, 'build-cursor-plugin.sh'));
  write(source, 'scripts/check-public-content.js', fs.readFileSync(path.join(root, 'scripts/check-public-content.js')));
  for (const name of ['templates', 'workflows', 'examples']) fs.mkdirSync(path.join(source, name));

  run('git', ['add', '.gitignore', 'skills'], source);
  assert.deepStrictEqual(trackedPrivatePaths(source), [], 'ignored private files should remain local');
  run('git', ['add', '--force', 'docs/private.md', 'evals/private.json'], source);
  assert.deepStrictEqual(trackedPrivatePaths(source).sort(), ['docs/private.md', 'evals/private.json']);
  run('git', ['rm', '--cached', '--', 'docs/private.md', 'evals/private.json'], source);
  assert.deepStrictEqual(trackedPrivatePaths(source), [], 'removal from the index must restore the publication boundary');

  const privateExamples = ['.env', 'nested/.env.local', '.aws/credentials', 'keys/private.pem',
    'id_ed25519', 'debug.log', 'queue.sqlite', 'skills/sample/benchmarks/results.md',
    'skills/sample/benchmarks/eval-ledger.jsonl', 'notes/report.md', 'roadmap.md'];
  assert.deepStrictEqual(privatePaths(privateExamples), privateExamples);
  assert.deepStrictEqual(privatePaths(['.env.example', '.env.local.template',
    'skills/sample/references/method.md', 'skills/sample/benchmarks/style-contract/cases.md']), []);
  write(source, 'nested/.env.local', 'TOKEN=synthetic-test-value\n');
  run('git', ['add', '--force', 'nested/.env.local'], source);
  assert.deepStrictEqual(trackedPrivatePaths(source), ['nested/.env.local']);
  run('git', ['rm', '--cached', '--', 'nested/.env.local'], source);

  // Synthetic names stand in for the real private names, which the check stores only as hashes.
  const synthetic = new Set(['zqx', 'secret-kit'].map(sha256));
  assert.deepStrictEqual(privateReferences([
    { name: 'a.md', text: 'See [zqx](https://github.com/example/zqx-dist).\n' },
    { name: 'b.md', text: 'ok\nCopy from Secret-Kit.\n' },
    { name: 'c.md', text: 'The zqx-acceleration.md file.\n' },
    { name: 'd.md', text: 'Unrelated words such as zqxa, secret, and kit are fine.\n' },
  ], synthetic), ['a.md:1', 'b.md:2', 'c.md:1']);
  assert.deepStrictEqual(trackedPrivateReferences(source), [], 'the real names are absent from the sample');

  const output = path.join(temp, 'package');
  run('bash', [path.join(source, 'build-cursor-plugin.sh'), output], source);
  checkPackage(output);
  assert(fs.existsSync(path.join(output, 'skills/sample/SKILL.md')));
  assert(fs.existsSync(path.join(output, 'shared/contracts/references/runtime.md')));
  assert(fs.existsSync(path.join(output, 'commands/code-smell.md')));
  assert(!fs.existsSync(path.join(output, 'commands/README.md')), 'the build copies only the listed commands');
  const build = (target) => spawnSync('bash', [path.join(source, 'build-cursor-plugin.sh'), target], { cwd: source, encoding: 'utf8' });
  const other = path.join(temp, 'other-folder');
  write(other, 'keep.txt', 'user file\n');
  const copy = path.join(temp, 'source-copy');
  fs.cpSync(output, copy, { recursive: true });
  write(copy, 'build-cursor-plugin.sh', '# a copy of the repository, not a build\n');
  for (const [target, kept] of [[other, 'keep.txt'], [copy, 'build-cursor-plugin.sh'], [path.join(other, 'keep.txt'), '']]) {
    assert.strictEqual(build(target).status, 2, `the build must not replace ${target}`);
    assert(fs.existsSync(path.join(target, kept)));
  }
  const link = path.join(temp, 'link');
  fs.symlinkSync(other, link);
  assert.strictEqual(build(`${link}/`).status, 0, 'the build replaces a symlink');
  assert(!fs.lstatSync(link).isSymbolicLink());
  assert(fs.existsSync(path.join(other, 'keep.txt')), 'the target of the symlink stays');
  write(source, 'skills/sample/.env', 'TOKEN=synthetic-test-value\n');
  const rejected = spawnSync('bash', [path.join(source, 'build-cursor-plugin.sh'), output], { cwd: source, encoding: 'utf8' });
  assert.notStrictEqual(rejected.status, 0, 'a credential file inside a copied skill must block the build');
  assert(rejected.stderr.includes('private content'));
  assert(!fs.existsSync(path.join(output, 'skills/sample/.env')), 'a rejected package must not replace the output');
  fs.rmSync(path.join(source, 'skills/sample/.env'));
  run('bash', [path.join(source, 'build-cursor-plugin.sh'), output], source);
  fs.mkdirSync(path.join(output, 'docs'));
  assert.throws(() => checkPackage(output), /private content/);
  fs.rmSync(path.join(output, 'docs'), { recursive: true });
  fs.mkdirSync(path.join(output, 'evals'));
  assert.throws(() => checkPackage(output), /private content/);
  fs.rmSync(path.join(output, 'evals'), { recursive: true });
  write(output, 'skills/sample/references/extra.md', 'Link: https://github.com/example/zqx-dist\n');
  assert.throws(() => checkPackage(output, synthetic), /private content references/);
  console.log('Public content tests passed: ignored files, forced additions, index removal, private repository names, and actual package exclusion.');
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
