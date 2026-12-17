#!/usr/bin/env node
'use strict';

const crypto = require('crypto');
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

// SHA-256 hashes of lowercase private repository and tool names. Public files must not name them.
// The hashes keep the names out of this public file. To add a name, run:
//   printf %s 'name' | shasum -a 256
const PRIVATE_NAME_HASHES = new Set([
  '275abf1991ffd15489e28a280c84dce495e79462ad36f7a606aac90bb98275c7',
  'fd90fd4de0346132283387e64fb5aa125489cc5b45e2261e5811999e35760853',
  '4d52b50e08d5814bc954ef309b54774ec246e9928cacd3575689de5d3dca4c99',
  '561e89042146eeec61ffba5bc9fcc680bd8eb8ae3c330af0fdd1ef218c20cf2c',
  'fd80552428640a883b817e16eee5557ed32a02b673396583f1c7f1bbd8beadcd',
  '89bfb498f9727997eaf7764fd8716411e9c6cafce243ace4b85f02e2a3e1cd06',
  '8fee74074d76fcc8cbc7ec9a8334a8f45939e8852edd3b73a1b51ba5335142e4',
  'b07618afd1ed4a0dd8e6070240af2ed2a76f9882528542047b50742eadec3720',
  '40fcef2f44a6704d4b956cd32538c685cfe89273ded0544252e33eabd69b08e8',
  'fb44868c7ab15f2ca70880d023b6e6b6f2478b596d9ed51e6914c01424894d45',
]);

function sha256(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

// Words split at hyphens, and also whole hyphenated words, so both 'a' and 'a-b' match.
function lineWords(line) {
  const lower = line.toLowerCase();
  return new Set([...lower.split(/[^a-z0-9]+/), ...lower.split(/[^a-z0-9-]+/)].filter(Boolean));
}

function privateReferences(files, hashes = PRIVATE_NAME_HASHES) {
  const found = [];
  for (const { name, text } of files) {
    if (text.includes('\0')) continue;
    text.split('\n').forEach((line, index) => {
      for (const word of lineWords(line)) {
        if (hashes.has(sha256(word))) {
          found.push(`${name}:${index + 1}`);
          break;
        }
      }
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

function checkPackage(root, hashes = PRIVATE_NAME_HASHES) {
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
  const references = privateReferences(files, hashes);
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

module.exports = {
  sha256, lineWords, isPrivatePath, PRIVATE_NAME_HASHES, privatePaths, privateReferences, trackedPrivatePaths, trackedPrivateReferences, checkPackage,
};
