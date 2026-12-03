#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

function isPrivatePath(name) {
  const parts = name.split('/');
  const base = parts[parts.length - 1];
  if (/^(docs|evals|notes|repos|\.atb-work)(\/|$)/.test(name) || name === 'roadmap.md') return true;
  if (/(^|\/)benchmarks\/(results\.md|eval-ledger\.jsonl)$/.test(name)) return true;
  if (/^\.env(?:\.|$)/.test(base) && !/^\.env(?:\..+)?\.(example|template)$/.test(base)) return true;
  if (parts.some((part) => ['.aws', '.ssh', '.auth'].includes(part))) return true;
  return /\.(pem|key|p12|pfx|log|sqlite|sqlite3|db)$/.test(base) || /^id_(rsa|ed25519|ecdsa)$/.test(base);
}

// Names of private repositories and tools. Public files must not link to them or name them.
const PRIVATE_REFERENCE = /\b(?:rct|rct-dist|RyansContextToolbelt|agent-toolbelt-private)\b/i;
// These files hold the pattern itself.
const REFERENCE_CHECK_FILES = new Set(['scripts/check-public-content.js', 'scripts/test-public-content.js']);

function privateReferences(files) {
  const found = [];
  for (const { name, text } of files) {
    if (REFERENCE_CHECK_FILES.has(name) || text.includes('\0')) continue;
    text.split('\n').forEach((line, index) => {
      if (PRIVATE_REFERENCE.test(line)) found.push(`${name}:${index + 1}`);
    });
  }
  return found;
}

function privatePaths(paths) {
  return paths.filter(isPrivatePath);
}

function trackedPrivatePaths(root) {
  const result = spawnSync('git', ['ls-files', '-z'], {
    cwd: root, encoding: 'utf8',
  });
  if (result.error || result.status !== 0) throw new Error('Cannot inspect the Git index for private content.');
  return privatePaths(result.stdout.split('\0').filter(Boolean));
}

function trackedPrivateReferences(root) {
  const result = spawnSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' });
  if (result.error || result.status !== 0) throw new Error('Cannot inspect the Git index for private references.');
  const files = result.stdout.split('\0').filter(Boolean)
    .filter((name) => fs.existsSync(path.join(root, name)) && fs.statSync(path.join(root, name)).isFile())
    .map((name) => ({ name, text: fs.readFileSync(path.join(root, name), 'utf8') }));
  return privateReferences(files);
}

function checkPackage(root) {
  const leaked = [];
  const files = [];
  function visit(directory, prefix = '') {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (isPrivatePath(relative)) leaked.push(relative);
      else if (entry.isDirectory()) visit(path.join(directory, entry.name), relative);
      else if (entry.isFile()) files.push({ name: relative, text: fs.readFileSync(path.join(directory, entry.name), 'utf8') });
    }
  }
  visit(root);
  if (leaked.length) throw new Error(`Package contains private content: ${leaked.join(', ')}`);
  const references = privateReferences(files);
  if (references.length) throw new Error(`Package contains private content references: ${references.join(', ')}`);
}

function main() {
  if (process.argv[2] === '--package') {
    if (!process.argv[3]) throw new Error('--package requires a directory');
    checkPackage(path.resolve(process.argv[3]));
    console.log('Package content check passed: private reports, credential artifacts, and private repository names are excluded.');
    return;
  }
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const leaked = trackedPrivatePaths(root);
  if (leaked.length) throw new Error(`Git index contains private content: ${leaked.join(', ')}`);
  const references = trackedPrivateReferences(root);
  if (references.length) throw new Error(`Tracked files name a private repository: ${references.join(', ')}`);
  console.log('Public content check passed: private reports, credential artifacts, and private repository names are absent from the Git index.');
}

if (require.main === module) {
  try { main(); } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { privatePaths, privateReferences, trackedPrivatePaths, trackedPrivateReferences, checkPackage };
