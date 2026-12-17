#!/usr/bin/env node
'use strict';

// Public-leak sanitizer. It scans the files that a public repository publishes and
// reports each finding as FAIL or WARN. The result is PASS, WARN, or FAIL.
//
//   FAIL  dangerous-file  a credential file, log, database, or private report path
//   FAIL  secret          a token or private key pattern
//   FAIL  private-name    a private repository, tool, or other private term
//   WARN  personal-path   a home folder path with a real user name
//   WARN  email           an email address outside the reserved example domains
//   WARN  private-terms   no private term list was loaded
//
// Private names are never stored in this repository. The sanitizer reads them from:
//   ATB_PRIVATE_TERMS       terms, one for each line or separated by commas (a CI secret)
//   ATB_PRIVATE_TERMS_FILE  a path to a private file with one term on each line
// A term is a name, a phrase, or 'sha256:<hex>' (the hash of a lowercase name).
// Lines that start with '#' are comments. The built-in hashes of check-public-content.js
// always apply.
//
// Usage:
//   node scripts/sanitize-public-content.js [root]        scan the Git index of root
//   node scripts/sanitize-public-content.js --package dir  scan all files in dir
// Options:
//   --strict                  a WARN result also exits with status 1
//   --require-private-terms   a missing private term list is a FAIL (or ATB_REQUIRE_PRIVATE_TERMS=1)
//   --config file             use another public rule file

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { sha256, lineWords, isPrivatePath, PRIVATE_NAME_HASHES } = require('./check-public-content');

const SECRET_PATTERNS = [
  ['aws-access-key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['github-token', /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36}\b/],
  ['github-token', /\bgithub_pat_[A-Za-z0-9_]{22,}/],
  ['anthropic-key', /\bsk-ant-[A-Za-z0-9_-]{20,}/],
  ['openai-key', /\bsk-(?:proj-)?[A-Za-z0-9]{32,}\b/],
  ['slack-token', /\bxox[abprs]-[A-Za-z0-9-]{10,}/],
  ['google-api-key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['npm-token', /\bnpm_[A-Za-z0-9]{36}\b/],
  ['private-key', /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/],
];

const EMAIL = /[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})/g;
// A home path starts the line or follows a character that cannot be part of a URL or path.
const HOME_PATHS = [
  /(?:^|[^A-Za-z0-9._~:/-])\/(?:Users|home)\/([A-Za-z0-9._-]+)/g,
  /(?:^|[^A-Za-z0-9._~:\\-])[A-Za-z]:\\Users\\([A-Za-z0-9._-]+)/g,
];

function loadConfig(file = path.join(__dirname, 'public-leak-config.json')) {
  const config = JSON.parse(fs.readFileSync(file, 'utf8'));
  return {
    allowedEmailDomains: new Set((config.allowedEmailDomains || []).map((d) => d.toLowerCase())),
    allowedEmailSuffixes: (config.allowedEmailSuffixes || []).map((s) => s.toLowerCase()),
    placeholderHomeNames: new Set((config.placeholderHomeNames || []).map((n) => n.toLowerCase())),
    warningExemptPaths: config.warningExemptPaths || [],
  };
}

// Parse a private term list. Single words go into the hash set, so that a match uses the
// same word rules as check-public-content.js. Phrases match as lowercase substrings.
function parsePrivateTerms(text) {
  const hashes = new Set();
  const phrases = [];
  for (const raw of text.split(/[\n,]/)) {
    const term = raw.trim();
    if (!term || term.startsWith('#')) continue;
    const hash = /^sha256:([0-9a-f]{64})$/i.exec(term);
    if (hash) hashes.add(hash[1].toLowerCase());
    else if (/^[a-z0-9-]+$/i.test(term)) hashes.add(sha256(term.toLowerCase()));
    else phrases.push(term.toLowerCase());
  }
  return { hashes, phrases };
}

function loadPrivateTerms(env = process.env) {
  const parts = [];
  const sources = [];
  if (env.ATB_PRIVATE_TERMS && env.ATB_PRIVATE_TERMS.trim()) {
    parts.push(env.ATB_PRIVATE_TERMS);
    sources.push('ATB_PRIVATE_TERMS');
  }
  if (env.ATB_PRIVATE_TERMS_FILE) {
    if (!fs.existsSync(env.ATB_PRIVATE_TERMS_FILE)) throw new Error('ATB_PRIVATE_TERMS_FILE names a file that does not exist.');
    parts.push(fs.readFileSync(env.ATB_PRIVATE_TERMS_FILE, 'utf8'));
    sources.push('ATB_PRIVATE_TERMS_FILE');
  }
  const terms = parsePrivateTerms(parts.join('\n'));
  return { ...terms, loaded: sources.length > 0 && (terms.hashes.size + terms.phrases.length) > 0 };
}

function hasPrivateTerm(text, terms) {
  for (const word of lineWords(text)) {
    if (terms.hashes.has(sha256(word))) return true;
  }
  const lower = text.toLowerCase();
  return terms.phrases.some((phrase) => lower.includes(phrase));
}

function emailAllowed(domain, config) {
  const lower = domain.toLowerCase();
  if (config.allowedEmailDomains.has(lower)) return true;
  if ([...config.allowedEmailDomains].some((d) => lower.endsWith(`.${d}`))) return true;
  return config.allowedEmailSuffixes.some((suffix) => lower.endsWith(suffix));
}

// Scan file entries ({ name, text }) and return findings. A finding never holds the
// matched value, so the report cannot repeat a secret or a private name.
function scanFiles(files, { terms, config }) {
  const findings = [];
  const add = (level, rule, location, detail) => findings.push({ level, rule, location, detail });
  for (const { name, text } of files) {
    if (isPrivatePath(name)) {
      add('FAIL', 'dangerous-file', name, 'private or credential file');
      continue;
    }
    if (hasPrivateTerm(name, terms)) add('FAIL', 'private-name', name, 'file path names a private term');
    if (text.includes('\0')) continue;
    const warnExempt = config.warningExemptPaths.some((prefix) => name.startsWith(prefix));
    text.split('\n').forEach((line, index) => {
      const location = `${name}:${index + 1}`;
      for (const [rule, pattern] of SECRET_PATTERNS) {
        if (pattern.test(line)) {
          add('FAIL', 'secret', location, rule);
          break;
        }
      }
      if (hasPrivateTerm(line, terms)) add('FAIL', 'private-name', location, 'line names a private term');
      if (warnExempt) return;
      for (const pattern of HOME_PATHS) {
        for (const match of line.matchAll(pattern)) {
          if (!config.placeholderHomeNames.has(match[1].toLowerCase())) {
            add('WARN', 'personal-path', location, 'home path with a user name');
            break;
          }
        }
      }
      for (const match of line.matchAll(EMAIL)) {
        if (!emailAllowed(match[1], config)) {
          add('WARN', 'email', location, 'email address outside the example domains');
          break;
        }
      }
    });
  }
  return findings;
}

function readText(file) {
  return fs.readFileSync(file, 'utf8');
}

function trackedFiles(root) {
  const result = spawnSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' });
  if (result.error || result.status !== 0) throw new Error('Cannot inspect the Git index.');
  return result.stdout.split('\0').filter(Boolean)
    .filter((name) => {
      const full = path.join(root, name);
      return fs.existsSync(full) && fs.statSync(full).isFile();
    })
    .map((name) => ({ name, text: isPrivatePath(name) ? '' : readText(path.join(root, name)) }));
}

function packageFiles(root) {
  const files = [];
  function visit(directory, prefix = '') {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (isPrivatePath(relative)) files.push({ name: relative, text: '' });
        else visit(path.join(directory, entry.name), relative);
      } else if (entry.isFile()) {
        files.push({ name: relative, text: isPrivatePath(relative) ? '' : readText(path.join(directory, entry.name)) });
      }
    }
  }
  visit(root);
  return files;
}

function sanitize(files, { env = process.env, config = loadConfig(), requireTerms = false } = {}) {
  const privateTerms = loadPrivateTerms(env);
  const terms = {
    hashes: new Set([...PRIVATE_NAME_HASHES, ...privateTerms.hashes]),
    phrases: privateTerms.phrases,
  };
  const findings = scanFiles(files, { terms, config });
  if (!privateTerms.loaded) {
    findings.push({
      level: requireTerms ? 'FAIL' : 'WARN',
      rule: 'private-terms',
      location: '-',
      detail: 'no private term list loaded; set ATB_PRIVATE_TERMS or ATB_PRIVATE_TERMS_FILE',
    });
  }
  const result = findings.some((f) => f.level === 'FAIL') ? 'FAIL' : findings.length ? 'WARN' : 'PASS';
  return { result, findings };
}

function parseArgs(argv) {
  const options = { root: null, packageDir: null, strict: false, requireTerms: false, config: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--strict') options.strict = true;
    else if (arg === '--require-private-terms') options.requireTerms = true;
    else if (arg === '--package' || arg === '--config') {
      if (!argv[i + 1]) throw new Error(`${arg} requires a path`);
      if (arg === '--package') options.packageDir = argv[i += 1];
      else options.config = argv[i += 1];
    } else if (arg.startsWith('-')) throw new Error(`Unknown option: ${arg}`);
    else options.root = arg;
  }
  return options;
}

function main(argv = process.argv.slice(2), env = process.env) {
  const options = parseArgs(argv);
  const requireTerms = options.requireTerms || env.ATB_REQUIRE_PRIVATE_TERMS === '1';
  const config = loadConfig(options.config ? path.resolve(options.config) : undefined);
  const files = options.packageDir
    ? packageFiles(path.resolve(options.packageDir))
    : trackedFiles(path.resolve(options.root || path.join(__dirname, '..')));
  const { result, findings } = sanitize(files, { env, config, requireTerms });
  for (const f of findings) console.log(`${f.level} ${f.rule} ${f.location} (${f.detail})`);
  const fails = findings.filter((f) => f.level === 'FAIL').length;
  console.log(`Public-leak sanitizer: ${result} (${fails} fail, ${findings.length - fails} warn, ${files.length} files).`);
  return result === 'FAIL' || (options.strict && result === 'WARN') ? 1 : 0;
}

if (require.main === module) {
  try { process.exitCode = main(); } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { parsePrivateTerms, loadPrivateTerms, scanFiles, sanitize, loadConfig, main };
