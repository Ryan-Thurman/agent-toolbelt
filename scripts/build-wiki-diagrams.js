#!/usr/bin/env node
'use strict';

// Build one Mermaid flowchart for each catalog workflow in wiki/Workflows.md.
//
// Usage: build-wiki-diagrams.js [--check]
//
// Each workflow of catalog/agent-toolbelt.json has exactly one marker pair in the wiki file:
//   <!-- workflow:<workflow-id>:start -->
//   <!-- workflow:<workflow-id>:end -->
// The script replaces the text between the markers and keeps all other text.
// It writes nothing and exits 1 when a marker is missing, duplicated, reversed, or unknown.
// --check writes nothing and exits 1 when a diagram is not current.

const fs = require('fs');
const path = require('path');
const { ROOT, discoverCanonicalSkills, loadCatalog, workflowGraph } = require('./catalog-lib');

const WIKI_FILE = 'wiki/Workflows.md';
const MARKER = /<!-- workflow:([^\n]*?):(start|end) -->/g;

// A Mermaid entity for each other character, so that a name cannot end its label or start a Markdown list.
function escapeLabel(text) {
  return String(text)
    .replace(/\s+/g, ' ')
    .replace(/[^\p{L}\p{N} ]/gu, (character) => `#${character.codePointAt(0)};`);
}

function renderDiagram(workflow, nameById) {
  const { stages, edges } = workflowGraph(workflow);
  const nodes = stages.map(({ skill, isGate }, index) => {
    const label = escapeLabel(nameById.get(skill) || skill);
    return isGate ? `  n${index + 1}{{"${label} (you decide)"}}` : `  n${index + 1}["${label}"]`;
  });
  return [
    '<!-- Generated from catalog/agent-toolbelt.json by scripts/build-wiki-diagrams.js. Do not edit. -->',
    '',
    '```mermaid',
    'flowchart TD',
    ...nodes,
    ...edges.map(({ from, to }) => `  n${from + 1} --> n${to + 1}`),
    '```',
    ''
  ].join('\n');
}

// Returns the new text, the ids whose diagram changed, and the marker errors.
// With an error, the text is the input text.
function updateText(text, workflows, nameById) {
  const byId = new Map(workflows.map((workflow) => [workflow.id, workflow]));
  const markers = [...text.matchAll(MARKER)].map((match) => ({
    id: match[1], side: match[2], start: match.index, end: match.index + match[0].length
  }));
  const errors = [];

  for (const id of new Set(markers.map((marker) => marker.id))) {
    if (!byId.has(id)) errors.push(`unknown catalog workflow ${id}`);
  }
  for (const id of byId.keys()) {
    const sides = markers.filter((marker) => marker.id === id).map((marker) => marker.side);
    if (sides.join() !== 'start,end') {
      errors.push(`workflow ${id} needs one start marker and then one end marker`);
    }
  }
  // A pair inside another pair would be lost when the outer block is replaced.
  if (!errors.length && markers.some((marker, index) => index % 2 === 0 && markers[index + 1].id !== marker.id)) {
    errors.push('marker pairs must not overlap');
  }
  if (errors.length) return { text, changed: [], errors };

  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const changed = [];
  let result = '';
  let position = 0;
  for (let index = 0; index < markers.length; index += 2) {
    const [start, end] = [markers[index], markers[index + 1]];
    const block = `\n${renderDiagram(byId.get(start.id), nameById)}`.replaceAll('\n', eol);
    if (text.slice(start.end, end.start) !== block) changed.push(start.id);
    result += text.slice(position, start.end) + block;
    position = end.start;
  }
  return { text: result + text.slice(position), changed, errors };
}

function run(root = ROOT, { check = false } = {}) {
  const { skills, errors: skillErrors } = discoverCanonicalSkills(root);
  if (skillErrors.length) {
    skillErrors.forEach((error) => console.error(error));
    return 1;
  }
  const nameById = new Map(skills.map((skill) => [skill.id, skill.display_name]));
  const filePath = path.join(root, WIKI_FILE);
  const current = fs.readFileSync(filePath, 'utf8');
  const { text, changed, errors } = updateText(current, loadCatalog(root).workflows, nameById);
  if (errors.length) {
    errors.forEach((error) => console.error(`${WIKI_FILE}: ${error}`));
    return 1;
  }
  if (check) {
    if (changed.length) {
      console.error(`${WIKI_FILE}: diagrams are not current: ${changed.join(', ')}. Run node scripts/build-wiki-diagrams.js.`);
      return 1;
    }
    console.log('Wiki diagrams match the catalog.');
    return 0;
  }
  if (changed.length) fs.writeFileSync(filePath, text);
  console.log(`Updated ${changed.length} wiki diagram(s).`);
  return 0;
}

if (require.main === module) process.exitCode = run(ROOT, { check: process.argv.includes('--check') });

module.exports = { escapeLabel, renderDiagram, run, updateText };
