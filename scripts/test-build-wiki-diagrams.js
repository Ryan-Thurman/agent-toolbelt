#!/usr/bin/env node
'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { escapeLabel, renderDiagram, run } = require('./build-wiki-diagrams');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-diagrams-'));
process.on('exit', () => fs.rmSync(root, { recursive: true, force: true }));

function write(file, text) {
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  fs.writeFileSync(path.join(root, file), text);
}

function skill(id, displayName) {
  write(`skills/${id}/SKILL.md`, `---\nname: ${id}\ndescription: Test skill.\n---\n`);
  write(`skills/${id}/agents/openai.yaml`,
    `interface:\n  display_name: ${displayName}\n  short_description: Test.\n  default_prompt: Test.\n`);
}

const stage = (id, next, gate) => ({ skill: id, next_steps: next, ...(gate ? { gate } : {}) });
const first = { id: 'first', stages: [stage('plan', ['build', 'check', 'elsewhere']), stage('build', [], 'human'), stage('check', [])] };
const second = { id: 'second', stages: [stage('check', [])] };
const catalog = (...workflows) => write('catalog/agent-toolbelt.json', JSON.stringify({ workflows }));
const wiki = () => fs.readFileSync(path.join(root, 'wiki/Workflows.md'), 'utf8');

skill('plan', 'Plan');
skill('build', 'Build');
skill('check', 'Check');
catalog(first, second);

const header = '<!-- Generated from catalog/agent-toolbelt.json by scripts/build-wiki-diagrams.js. Do not edit. -->';
const firstBlock = [
  '', header, '', '```mermaid', 'flowchart TD',
  '  n1["Plan"]', '  n2{{"Build (you decide)"}}', '  n3["Check"]',
  '  n1 --> n2', '  n1 --> n3', '  n2 --> n3',
  '```', ''
].join('\n');
const secondBlock = ['', header, '', '```mermaid', 'flowchart TD', '  n1["Check"]', '```', ''].join('\n');
const pair = (id, body = '\n') => `<!-- workflow:${id}:start -->${body}<!-- workflow:${id}:end -->`;

const messages = [];
console.log = console.error = (message) => messages.push(message);

// A branch and a gate give the exact block, a next skill outside the workflow gives no edge,
// and all text outside the markers stays byte for byte.
for (const eol of ['\n', '\r\n']) {
  const page = (one, two) => `# Title  ${eol}$& text\t${eol}${one}${eol}between \n${two}${eol}after   `;
  const blank = page(pair('first', eol), pair('second', eol));
  write('wiki/Workflows.md', blank);
  assert.strictEqual(run(root, { check: true }), 1);
  assert.strictEqual(wiki(), blank);
  assert.strictEqual(run(root), 0);
  assert.strictEqual(wiki(), page(
    pair('first', firstBlock.replaceAll('\n', eol)),
    pair('second', secondBlock.replaceAll('\n', eol))
  ));
  assert.strictEqual(run(root, { check: true }), 0);
}

// A changed catalog fails the check and leaves the file.
const written = wiki();
catalog(first, { id: 'second', stages: [stage('plan', [])] });
messages.length = 0;
assert.strictEqual(run(root, { check: true }), 1);
assert.match(messages[0], /not current: second\. Run node scripts\/build-wiki-diagrams\.js/);
assert.strictEqual(wiki(), written);
catalog(first, second);

// A marker error writes nothing.
for (const page of [
  pair('first'),
  `${pair('first')}\n${pair('second')}\n${pair('second')}`,
  `${pair('first')}\n<!-- workflow:second:start -->`,
  `${pair('first')}\n<!-- workflow:second:end -->\n<!-- workflow:second:start -->`,
  `${pair('first')}\n${pair('second')}\n${pair('other')}`,
  pair('first', `\n${pair('second')}\n`)
]) {
  write('wiki/Workflows.md', page);
  assert.strictEqual(run(root), 1, page);
  assert.strictEqual(wiki(), page);
}

// A name with special characters stays inside one node line.
const name = '1. A "b" [c] `d`\ne #f';
assert.strictEqual(escapeLabel(name), '1#46; A #34;b#34; #91;c#93; #96;d#96; e #35;f');
const lines = renderDiagram(second, new Map([['check', name]])).split('\n');
assert.strictEqual(lines[4], `  n1["${escapeLabel(name)}"]`);
assert.strictEqual(lines[5], '```');

process.stdout.write('Wiki diagram tests passed.\n');
