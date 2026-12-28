#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { ROOT, discoverCanonicalSkills, frontmatterFields, loadCatalog, workflowGraph } = require('./catalog-lib');
const { validate } = require('./validate-catalog');

const REPOSITORY_URL = 'https://github.com/Ryan-Thurman/agent-toolbelt';
const STATIC_FILES = [
  'styles.css', 'app.js', 'brand-icon.svg',
  'favicon.svg', 'favicon-16.png', 'favicon-32.png', 'favicon-48.png'
];
// Each page is portal/src/layout.html with one fragment from portal/src/pages/ in its main element.
const PAGES = [
  { id: 'index', file: 'index.html', title: 'Agent Toolbelt — Skills for software delivery', description: 'Agent Toolbelt: reusable software delivery skills for Claude Code, Codex, Antigravity, Pi, and Grok Build (formerly Cursor).' },
  { id: 'workflows', file: 'workflows.html', title: 'Workflows — Agent Toolbelt', description: 'Agent Toolbelt workflows: sequences of skills for one task, from the first stage to the last.' },
  { id: 'use-cases', file: 'use-cases.html', title: 'Use cases — Agent Toolbelt', description: 'Agent Toolbelt use cases: the skills on real work, grouped by role.' },
  { id: 'setup', file: 'setup.html', title: 'Setup — Agent Toolbelt', description: 'Install Agent Toolbelt in Claude Code, Codex, Antigravity, Pi, or Grok Build (formerly Cursor), and see its commands.' },
  { id: 'changes', file: 'changes.html', title: 'What changed — Agent Toolbelt', description: 'What changed in each Agent Toolbelt release: the added, changed, and removed skills and scripts.' }
];
const SOURCE_FILES = [...STATIC_FILES, 'layout.html', ...PAGES.map((page) => `pages/${page.file}`)];
const GENERATED_FILES = [...STATIC_FILES, ...PAGES.map((page) => page.file), 'data.js'];

// The footer of each page shows the version of plugin.json and the date in its changelog heading.
function readRelease(root) {
  const { version } = JSON.parse(fs.readFileSync(path.join(root, 'plugin.json'), 'utf8'));
  for (const line of fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8').split(/\r?\n/)) {
    const heading = line.match(/^## v?(\S+)\s+-\s+(\d{4}-\d{2}-\d{2})\s*$/);
    if (heading && heading[1] === version) return { version, released: heading[2] };
  }
  throw new Error(`CHANGELOG.md needs a heading "## v${version} - YYYY-MM-DD" for the version in plugin.json.`);
}

const COUNTED_GROUPS = ['Added', 'Changed', 'Removed'];

const slug = (value) => String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function releaseRecord({ version, released, intro, groups }) {
  const rank = (name) => (COUNTED_GROUPS.includes(name) ? COUNTED_GROUPS.indexOf(name) : COUNTED_GROUPS.length);
  const id = version ? `v${version}` : 'unreleased';
  const ordered = [...groups].sort(([a], [b]) => rank(a) - rank(b)).map(([name, entries]) => ({
    name,
    entries: entries.map((entry, index) => ({
      id: `change-${slug(id)}-${slug(name)}-${index + 1}`,
      name: (entry.text.match(/`([^`]+)`/) || [null, null])[1],
      ...entry
    }))
  }));
  const counts = Object.fromEntries(COUNTED_GROUPS.map((name) => [name.toLowerCase(), (groups.get(name) || []).length]));
  return { id, version, released, intro: intro.join(' '), counts, groups: ordered };
}

// The "What changed" page shows CHANGELOG.md: releases, groups, and entries, in file order. An entry
// of "Changed" has a "before" text only from an indented "Before:" line directly below its first line.
// "Unreleased" is left out unless asked for, so a new entry there changes no committed file.
function readChangelog(text, { unreleased = false } = {}) {
  const releases = [];
  let release = null;
  let group = null;
  let entry = null;
  let item = null;
  let first = false;
  for (const line of String(text).split(/\r?\n/)) {
    const afterFirst = first;
    first = false;
    if (line.startsWith('## ')) {
      const heading = line.match(/^## (?:(Unreleased)|v?(\S+)\s+-\s+(\d{4}-\d{2}-\d{2}))\s*$/);
      if (!heading) throw new Error(`CHANGELOG.md has a release heading that is not "## Unreleased" or "## vX.Y.Z - YYYY-MM-DD": ${line}`);
      release = { version: heading[2] || null, released: heading[3] || null, intro: [], groups: new Map() };
      releases.push(release);
      group = entry = null;
    } else if (!release || !line.trim()) {
      continue;
    } else if (line.startsWith('### ')) {
      const name = line.slice(4).trim();
      if (!release.groups.has(name)) release.groups.set(name, []);
      group = { name, entries: release.groups.get(name) };
      entry = null;
    } else if (group && line.startsWith('- ')) {
      entry = { text: line.slice(2).trim(), before: null, items: [] };
      group.entries.push(entry);
      item = null;
      first = true;
    } else if (!entry) {
      release.intro.push(line.trim());
    } else if (afterFirst && group.name === 'Changed' && /^\s+Before:/.test(line)) {
      entry.before = line.trim().slice('Before:'.length).trim();
    } else if (/^\s+- /.test(line)) {
      item = entry.items.push(line.trim().slice(2).trim()) - 1;
    } else if (item === null) {
      entry.text += ` ${line.trim()}`;
    } else {
      entry.items[item] += ` ${line.trim()}`;
    }
  }
  return releases.filter((found) => found.version || (unreleased && found.groups.size)).map(releaseRecord);
}

// The word on a skill card: the skill is the first code name of an entry in one of the two newest
// releases. It is "new" when that entry is in "Added" and no older release names the skill.
function skillMarks(releases, skillIds) {
  const known = new Set(skillIds);
  const older = new Set(releases.slice(2)
    .flatMap((release) => [release.intro, ...release.groups.flatMap((group) => group.entries.flatMap((entry) => [entry.text, ...entry.items]))])
    .flatMap((value) => Array.from(value.matchAll(/`([^`]+)`/g), (match) => match[1])));
  const marks = {};
  releases.slice(0, 2).forEach((release) => release.groups.forEach((group) => group.entries.forEach((entry) => {
    if (!known.has(entry.name)) return;
    const word = group.name === 'Added' && !older.has(entry.name) ? 'new' : 'changed';
    const held = marks[entry.name];
    if (!held || (word === 'new' && held.word !== 'new')) marks[entry.name] = { word, entry: entry.id };
  })));
  return marks;
}

function renderPage(sourceDirectory, page, release) {
  const layout = fs.readFileSync(path.join(sourceDirectory, 'layout.html'), 'utf8');
  const main = fs.readFileSync(path.join(sourceDirectory, 'pages', page.file), 'utf8');
  const values = { title: page.title, description: page.description, page: page.id, main, version: escapeXml(release.version), released: escapeXml(release.released) };
  const html = layout.replace(/\{\{(title|description|page|main|version|released)\}\}/g, (_, key) => values[key]);
  const navLink = `data-nav="${page.id}"`;
  if (!html.includes(navLink)) throw new Error(`Portal layout has no navigation link for page: ${page.id}`);
  return html.replace(navLink, `${navLink} aria-current="page"`);
}

// The portal shows the summary as plain text, so remove the Markdown marks.
function plainText(markdown) {
  return markdown
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function prepareOutputDirectory(output, generatedFiles) {
  let outputStat = null;
  try { outputStat = fs.lstatSync(output); } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  if (outputStat) {
    if (outputStat.isSymbolicLink()) throw new Error(`Refusing symlink generated output directory: ${output}`);
    if (!outputStat.isDirectory()) throw new Error(`Generated output path is not a directory: ${output}`);
  } else {
    fs.mkdirSync(output, { recursive: true });
  }
  for (const file of generatedFiles) {
    const filePath = path.join(output, file);
    let fileStat = null;
    try { fileStat = fs.lstatSync(filePath); } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    if (!fileStat) continue;
    if (fileStat.isSymbolicLink()) throw new Error(`Refusing symlink generated file: ${filePath}`);
    if (!fileStat.isFile()) throw new Error(`Generated file path is not a file: ${filePath}`);
    fs.unlinkSync(filePath);
  }
}

// The Markdown of the use case pages: headings, paragraphs, lists, tables, fenced code, code spans,
// links, and bold. The patterns read the raw text only, and each piece of it is escaped when it is
// written, so that text of a file cannot become page markup.
const FENCE = /^( *)(`{3,})[^`]*$/;
const LIST_ITEM = /^( {0,3})(-|\d{1,9}\.)( +|$)/;
const TABLE_DIVIDER = /^ *\|( *:?-+:? *\|)+ *$/;
const startsTable = (lines, index) => lines[index].trimStart().startsWith('|') && TABLE_DIVIDER.test(lines[index + 1] || '');

// The end of the code span that opens at "start", or -1 when no run of the same length closes it.
function codeSpanEnd(text, start) {
  const length = text.slice(start).match(/^`+/)[0].length;
  for (const run of text.slice(start + length).matchAll(/`+/g)) {
    if (run[0].length === length) return start + length + run.index + length;
  }
  return -1;
}

// The place of "mark" from "start" on, outside code spans. "open" counts nested brackets.
function findOutsideCode(text, start, mark, open) {
  let depth = 0;
  for (let index = start; index < text.length; index += 1) {
    if (text[index] === '`') {
      const end = codeSpanEnd(text, index);
      index = (end < 0 ? index + text.slice(index).match(/^`+/)[0].length : end) - 1;
    } else if (open && text[index] === open) depth += 1;
    else if (text.startsWith(mark, index)) {
      if (!depth) return index;
      depth -= 1;
    }
  }
  return -1;
}

function inlineHtml(text, resolveLink, inLink = false) {
  let html = '';
  let plain = '';
  const add = (piece) => {
    html += escapeXml(plain) + piece;
    plain = '';
  };
  for (let index = 0; index < text.length;) {
    if (text[index] === '`') {
      const length = text.slice(index).match(/^`+/)[0].length;
      const end = codeSpanEnd(text, index);
      if (end < 0) plain += text.slice(index, index + length);
      else {
        const code = text.slice(index + length, end - length);
        add(`<code>${escapeXml(/^ .*[^ ].* $/.test(code) ? code.slice(1, -1) : code)}</code>`);
      }
      index = end < 0 ? index + length : end;
      continue;
    }
    if (text[index] === '[' && !inLink && text[index - 1] !== '!') {
      const close = findOutsideCode(text, index + 1, ']', '[');
      // A target with a space, a quote mark, or a bracket is not a link.
      const target = close < 0 ? null : text.slice(close + 1).match(/^\(([^()\s"'<>`]+)\)/);
      const link = target && resolveLink(target[1]);
      if (link) {
        const outside = link.external ? ' target="_blank" rel="noopener"' : '';
        add(`<a href="${escapeXml(link.href)}"${outside}>${inlineHtml(text.slice(index + 1, close), resolveLink, true)}</a>`);
        index = close + 1 + target[0].length;
        continue;
      }
    }
    if (text.startsWith('**', index)) {
      const close = findOutsideCode(text, index + 2, '**');
      const inner = close < 0 ? '' : text.slice(index + 2, close);
      if (inner && inner === inner.trim()) {
        add(`<strong>${inlineHtml(inner, resolveLink, inLink)}</strong>`);
        index = close + 2;
        continue;
      }
    }
    plain += text[index];
    index += 1;
  }
  add('');
  return html;
}

// A pipe in a code span does not split a cell, although GitHub splits there: some rows of the
// use case pages have a bare pipe in code, and would lose their last cell.
function tableCells(line) {
  const row = line.trim();
  const cells = [''];
  for (let index = 0; index < row.length;) {
    const end = row[index] === '`' ? codeSpanEnd(row, index) : -1;
    if (end > 0) {
      cells[cells.length - 1] += row.slice(index, end).replace(/\\\|/g, '|');
      index = end;
    } else if (row.startsWith('\\|', index)) {
      cells[cells.length - 1] += '|';
      index += 2;
    } else {
      if (row[index] === '|') cells.push('');
      else cells[cells.length - 1] += row[index];
      index += 1;
    }
  }
  if (cells.length > 1 && !cells[cells.length - 1].trim()) cells.pop();
  return cells.slice(1).map((cell) => cell.trim());
}

function tableHtml(rows, resolveLink) {
  const [head, ...body] = rows.map(tableCells);
  const extra = body.find((cells) => cells.length > head.length);
  if (extra) throw new Error(`A table row has more cells than its header: ${extra.join(' | ')}`);
  const names = head.map((cell) => inlineHtml(cell, resolveLink));
  const label = names.map((name) => name.replace(/<[^>]*>/g, '')).join(', ');
  const headRow = names.map((name) => `<th scope="col">${name}</th>`).join('');
  const bodyRows = body.map((cells) => `<tr>${head.map((_, column) => `<td>${inlineHtml(cells[column] || '', resolveLink)}</td>`).join('')}</tr>`).join('');
  // A box that scrolls must take keyboard focus and have a name.
  return `<div class="use-case-scroll" role="region" tabindex="0" aria-label="Table: ${label}"><table><thead><tr>${headRow}</tr></thead><tbody>${bodyRows}</tbody></table></div>`;
}

// "tight" is for a list item with no blank line: its paragraphs have no <p>.
function blocksHtml(lines, resolveLink, headings, tight = false) {
  const html = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    const fence = line.match(FENCE);
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    const first = line.match(LIST_ITEM);
    if (!line.trim()) {
      index += 1;
    } else if (fence) {
      const close = new RegExp(`^ *${fence[2]}\`* *$`);
      const indent = new RegExp(`^ {0,${fence[1].length}}`);
      const code = [];
      for (index += 1; index < lines.length && !close.test(lines[index]); index += 1) code.push(lines[index].replace(indent, ''));
      if (index === lines.length) throw new Error(`A code fence never closes: ${line.trim()}`);
      index += 1;
      html.push(`<pre><code>${escapeXml(code.join('\n'))}</code></pre>`);
    } else if (heading) {
      // The page title is the h1, so no heading of the text is one.
      const level = Math.max(2, heading[1].length);
      const id = `uc-${slug(plainText(heading[2]))}`;
      const count = (headings.get(id) || 0) + 1;
      headings.set(id, count);
      html.push(`<h${level} id="${count > 1 ? `${id}-${count - 1}` : id}">${inlineHtml(heading[2].trim(), resolveLink)}</h${level}>`);
      index += 1;
    } else if (startsTable(lines, index)) {
      const rows = [line];
      for (index += 2; index < lines.length && lines[index].trimStart().startsWith('|'); index += 1) rows.push(lines[index]);
      html.push(tableHtml(rows, resolveLink));
    } else if (first) {
      const ordered = first[2] !== '-';
      const items = [];
      let marker = first;
      while (marker && (marker[2] !== '-') === ordered) {
        const width = marker[0].length;
        const indent = new RegExp(`^ {0,${width}}`);
        const item = [lines[index].slice(width)];
        const inside = new RegExp(`^ {${marker[1].length + 2}}`);
        for (index += 1; index < lines.length && (!lines[index].trim() || inside.test(lines[index])); index += 1) item.push(lines[index].replace(indent, ''));
        while (item.length && !item[item.length - 1].trim()) item.pop();
        items.push(`<li>${blocksHtml(item, resolveLink, headings, item.every((value) => value.trim()))}</li>`);
        marker = index < lines.length ? lines[index].match(LIST_ITEM) : null;
      }
      const tag = ordered ? 'ol' : 'ul';
      const start = ordered && Number.parseInt(first[2], 10) !== 1 ? ` start="${Number.parseInt(first[2], 10)}"` : '';
      html.push(`<${tag}${start}>${items.join('')}</${tag}>`);
    } else {
      const text = [line.trim()];
      for (index += 1; index < lines.length; index += 1) {
        const next = lines[index];
        // As in GitHub, a numbered list cuts a paragraph only when it starts at 1.
        if (!next.trim() || FENCE.test(next) || /^#{1,6}\s/.test(next) || /^ {0,3}(-|1\.) /.test(next) || startsTable(lines, index)) break;
        text.push(next.trim());
      }
      const inner = inlineHtml(text.join(' '), resolveLink);
      html.push(tight ? inner : `<p>${inner}</p>`);
    }
  }
  return html.join('\n');
}

// The words of the source that the HTML must hold. This reads the file on its own, apart from the
// block parser, so that one fault of the parser cannot hide itself.
function sourceWords(markdown) {
  const kept = [];
  let prose = [];
  let fence = null;
  const flush = () => {
    // Drop link targets. A code span and an image keep theirs, and so does a target that is no link.
    kept.push(prose.join('\n').replace(/(`+)[\s\S]*?\1|!\[[^\]]*\]\([^)]*\)|\]\(([^()\s"'<>`]+)\)/g,
      (all, ticks, target) => (target && !/^(?!https:\/\/)([a-z][a-z0-9+.-]*:|\/\/)/i.test(target) ? ']' : all)));
    prose = [];
  };
  markdown.split(/\r?\n/).forEach((line) => {
    const mark = line.match(/^\s*(?:(?:-|\d+\.) +)?(`{3,})[^`]*$/);
    if (fence) {
      if (mark && mark[1].length >= fence.length && line.trim() === mark[1]) fence = null;
      else kept.push(line);
    } else if (mark) {
      flush();
      fence = mark[1];
    } else if (!line.trim() || TABLE_DIVIDER.test(line)) {
      flush();
    } else {
      prose.push(line.replace(/^\s*(-|\d{1,9}\.)( +|$)/, ''));
    }
  });
  flush();
  return kept.join('\n').match(/[\p{L}\p{N}]+/gu) || [];
}

function checkWords(markdown, html) {
  const entities = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };
  const shown = html.replace(/<[^>]*>/g, ' ').replace(/&(amp|lt|gt|quot|#39);/g, (_, name) => entities[name]).match(/[\p{L}\p{N}]+/gu) || [];
  const source = sourceWords(markdown);
  const length = Math.max(source.length, shown.length);
  for (let index = 0; index < length; index += 1) {
    if (source[index] !== shown[index]) {
      throw new Error(`The HTML does not hold the words of the source. First difference: "${source[index] || ''}" in the source, "${shown[index] || ''}" in the HTML, after "${source.slice(Math.max(0, index - 5), index).join(' ')}".`);
    }
  }
}

function useCaseHtml(markdown, resolveLink) {
  const html = blocksHtml(markdown.split(/\r?\n/), resolveLink, new Map());
  checkWords(markdown, html);
  return html;
}

// Where a link of a use case page goes in the portal. The paths are relative to wiki/use-cases/.
function useCaseLink(target, { root, slug: current, skillIds }) {
  if (target.startsWith('https://')) return { href: target, external: true };
  if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(target)) return null;
  const [file, anchor] = target.split('#');
  const inCase = (name, heading) => ({ href: `#use-case/${name}${heading ? `/uc-${heading}` : ''}` });
  if (!file) return inCase(current, anchor);
  const relative = path.posix.join('wiki/use-cases', file);
  const full = path.join(root, relative);
  if (path.posix.isAbsolute(file) || relative.startsWith('../') || !fs.existsSync(full) || !fs.statSync(full).isFile()) {
    throw new Error(`A link goes to no file of the repository: ${target}`);
  }
  if (relative === 'wiki/use-cases/README.md') return { href: 'use-cases.html' };
  const useCase = relative.match(/^wiki\/use-cases\/([^/]+)\.md$/);
  if (useCase) return inCase(useCase[1], anchor);
  const skill = relative.match(/^skills\/([^/]+)\/SKILL\.md$/);
  if (skill && skillIds.has(skill[1])) return { href: `#skill/${skill[1]}` };
  return { href: `${REPOSITORY_URL}/blob/main/${relative}${anchor ? `#${anchor}` : ''}`, external: true };
}

const USE_CASE_GROUPS = [
  ['qa', 'QA and test'], ['dev', 'Developer'], ['product', 'Product'],
  ['arch', 'Architecture, SRE, and security'], ['sre', 'Architecture, SRE, and security'], ['sec', 'Architecture, SRE, and security'],
  ['lead', 'Tech lead'], ['ops', 'Platform and operators'], ['ui', 'UI and front end'], ['write', 'Writers'], ['journey', 'End-to-end journeys']
];

// Read wiki/use-cases/*.md. The pages own the content; the portal shows the title, the summary,
// the group from the file-name prefix, the skills that the header table names, and the page as HTML.
function loadUseCases(root, skillIds) {
  const folder = path.join(root, 'wiki', 'use-cases');
  if (!fs.existsSync(folder)) return [];
  const useCases = fs.readdirSync(folder).filter((name) => name.endsWith('.md') && name !== 'README.md').sort().map((name) => {
    const slug = name.replace(/\.md$/, '');
    const text = fs.readFileSync(path.join(folder, name), 'utf8');
    const lines = text.split('\n');
    const titleLine = lines.find((line) => line.startsWith('# '));
    if (!titleLine) throw new Error(`Use-case page has no title: wiki/use-cases/${name}`);
    const start = lines.indexOf(titleLine) + 1;
    const summary = [];
    for (const line of lines.slice(start)) {
      if (!line.trim()) { if (summary.length) break; continue; }
      if (line.startsWith('|') || line.startsWith('#')) break;
      summary.push(line.trim());
    }
    const headerRow = lines.find((line, i) => i > start && line.startsWith('|') && !/^\|\s*(Roles|-)/.test(line));
    const cells = headerRow ? headerRow.split('|').slice(1, -1).map((cell) => cell.trim()) : [];
    const named = new Set((text.match(/`([a-z0-9-]+)`/g) || []).map((token) => token.slice(1, -1)));
    const headerSkills = cells[1] ? (cells[1].match(/`\/?([a-z0-9-]+)`/g) || []).map((token) => token.replace(/[`/]/g, '')) : [];
    const skills = [...new Set(headerSkills.filter((id) => skillIds.has(id)))];
    if (!skills.length) named.forEach((id) => { if (skillIds.has(id)) skills.push(id); });
    const prefix = slug.split('-')[0];
    const group = (USE_CASE_GROUPS.find(([key]) => key === prefix) || [null, 'Other'])[1];
    let html;
    try {
      // The view writes the title as its own h1.
      html = useCaseHtml(lines.slice(start).join('\n'), (target) => useCaseLink(target, { root, slug, skillIds }));
    } catch (error) {
      throw new Error(`wiki/use-cases/${name}: ${error.message}`);
    }
    return {
      order: USE_CASE_GROUPS.findIndex(([key]) => key === prefix),
      slug,
      title: titleLine.slice(2).trim(),
      summary: plainText(summary.join(' ')),
      group,
      roles: cells[0] || '',
      skills,
      source_path: `wiki/use-cases/${name}`,
      source_url: `${REPOSITORY_URL}/blob/main/wiki/use-cases/${name}`,
      html
    };
  });
  const bySlug = new Map(useCases.map((useCase) => [useCase.slug, useCase]));
  useCases.forEach((useCase) => {
    for (const [, target, heading] of useCase.html.matchAll(/<a href="#use-case\/([^"/]+)\/(uc-[^"]*)"/g)) {
      if (!bySlug.get(target).html.includes(` id="${heading}"`)) throw new Error(`${useCase.source_path}: A link goes to a heading that does not exist: ${target}#${heading.slice(3)}`);
    }
  });
  return useCases
    // Show the groups in role order (USE_CASE_GROUPS), not in file-name order.
    .sort((a, b) => (a.order < 0 ? 99 : a.order) - (b.order < 0 ? 99 : b.order) || a.slug.localeCompare(b.slug))
    .map(({ order, ...useCase }) => useCase);
}

// The setup page shows each file of commands/ but the guide README.md. The file name is the command name.
function loadCommands(root, skillIds) {
  const folder = path.join(root, 'commands');
  return fs.readdirSync(folder).filter((file) => file.endsWith('.md') && file !== 'README.md').map((file) => {
    const text = fs.readFileSync(path.join(folder, file), 'utf8');
    // Read only the "Follow the" line: other lines, and the router table, name skills that the command does not run.
    const named = text.match(/^Follow the [^`\n]*`([a-z0-9-]+)` skill\b/m);
    return {
      name: file.slice(0, -'.md'.length),
      description: frontmatterFields(text).description || '',
      skill: named && skillIds.has(named[1]) ? named[1] : null
    };
  }).sort((a, b) => a.name.localeCompare(b.name));
}

function loadOptionalPlugins(root) {
  const folder = path.join(root, 'plugins');
  return fs.readdirSync(folder)
    .map((entry) => path.join(folder, entry, '.claude-plugin', 'plugin.json'))
    .filter((manifest) => fs.existsSync(manifest))
    .map((manifest) => {
      const { name, description } = JSON.parse(fs.readFileSync(manifest, 'utf8'));
      return { name, description };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

// A workflow strip: one box for each stage, an arrow for each catalog next step, and no other arrow.
// Sizes are in pixels. The portal shows the SVG at this size and scrolls it sideways when it is wider.
const FLOW = { boxWidth: 116, gap: 24, pad: 8, point: 10, lineHeight: 15, laneHeight: 10, chars: 13, maxRow: 12 };
// Where a line leaves or enters a box, as a part of its width. All four differ, so vertical parts never merge.
const FLOW_PORTS = { bottom: { from: 0.65, to: 0.25 }, top: { from: 0.85, to: 0.45 } };

function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, (mark) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[mark]);
}

function wrapName(name) {
  const lines = [];
  let line = '';
  for (const word of String(name).split(/\s+/).filter(Boolean)) {
    if (line && `${line} ${word}`.length <= FLOW.chars) { line = `${line} ${word}`; continue; }
    if (line) lines.push(line);
    let rest = word;
    while (rest.length > FLOW.chars) { lines.push(rest.slice(0, FLOW.chars)); rest = rest.slice(FLOW.chars); }
    line = rest;
  }
  if (line) lines.push(line);
  return lines;
}

// Give each horizontal part the first lane where it does not overlap or touch another one. Short spans go first.
function assignLanes(edges) {
  const lanes = [];
  [...edges].sort((a, b) => (a.right - a.left) - (b.right - b.left) || a.left - b.left).forEach((edge) => {
    let lane = lanes.findIndex((spans) => spans.every((span) => edge.right + 4 < span.left || edge.left - 4 > span.right));
    if (lane < 0) lane = lanes.push([]) - 1;
    lanes[lane].push(edge);
    edge.lane = lane;
  });
  return lanes.length;
}

function workflowFlow(workflow, nameById) {
  const { boxWidth, gap, pad, point, lineHeight, laneHeight } = FLOW;
  const { stages, edges, outside } = workflowGraph(workflow);
  const name = (skill) => nameById.get(skill) || skill;
  const perRow = stages.length > FLOW.maxRow ? Math.ceil(stages.length / 2) : stages.length;
  const names = stages.map((stage) => wrapName(name(stage.skill)));
  // Number, name lines, "you decide", and "in both".
  const boxHeight = 6 + lineHeight * (Math.max(...names.map((lines) => lines.length)) + 3) + 7;

  const row = (index) => Math.floor(index / perRow);
  const left = (index) => pad + (index % perRow) * (boxWidth + gap);
  // Routed lines use the space below their top row: group 0 is below row one, group 1 below row two.
  const groups = [[], []];
  edges.forEach((edge) => {
    edge.main = edge.to === edge.from + 1;
    edge.straight = edge.main && row(edge.from) === row(edge.to);
    if (edge.straight) return;
    const group = Math.min(row(edge.from), row(edge.to));
    edge.startSide = row(edge.from) > group ? 'top' : 'bottom';
    edge.endSide = row(edge.to) > group ? 'top' : 'bottom';
    edge.startX = left(edge.from) + Math.round(boxWidth * FLOW_PORTS[edge.startSide].from);
    edge.endX = left(edge.to) + Math.round(boxWidth * FLOW_PORTS[edge.endSide].to);
    edge.left = Math.min(edge.startX, edge.endX);
    edge.right = Math.max(edge.startX, edge.endX);
    groups[group].push(edge);
  });
  const laneCounts = groups.map(assignLanes);
  const rowCount = row(stages.length - 1) + 1;
  const rowTops = [pad];
  const laneTops = [pad + boxHeight];
  if (rowCount > 1) {
    rowTops.push(laneTops[0] + Math.max(gap, (laneCounts[0] + 1) * laneHeight + 4));
    laneTops.push(rowTops[1] + boxHeight);
  }
  const last = rowCount - 1;
  const height = laneTops[last] + (laneCounts[last] ? (laneCounts[last] + 1) * laneHeight : 0) + pad;
  const width = pad * 2 + perRow * boxWidth + (perRow - 1) * gap;

  const paths = edges.map((edge) => {
    let d;
    if (edge.straight) {
      const y = rowTops[row(edge.from)] + boxHeight / 2;
      const end = left(edge.to);
      d = `M${left(edge.from) + boxWidth} ${y}H${end}M${end - 6} ${y - 4}L${end} ${y}L${end - 6} ${y + 4}`;
    } else {
      const group = Math.min(row(edge.from), row(edge.to));
      const laneY = laneTops[group] + (edge.lane + 1) * laneHeight;
      const edgeY = (side, index) => rowTops[row(index)] + (side === 'top' ? 0 : boxHeight);
      const end = edgeY(edge.endSide, edge.to);
      const back = edge.endSide === 'top' ? -6 : 6;
      d = `M${edge.startX} ${edgeY(edge.startSide, edge.from)}V${laneY}H${edge.endX}V${end}M${edge.endX - 4} ${end + back}L${edge.endX} ${end}L${edge.endX + 4} ${end + back}`;
    }
    return `<path class="flow-line ${edge.main ? 'flow-main' : 'flow-branch'}" data-from="${edge.from}" data-to="${edge.to}" d="${d}"/>`;
  });

  const boxes = stages.map((stage, index) => {
    const x = left(index);
    const y = rowTops[row(index)];
    const middle = x + boxWidth / 2;
    const { isGate } = stage;
    const shape = isGate
      ? `<polygon class="flow-box flow-gate" points="${x},${y + boxHeight / 2} ${x + point},${y} ${x + boxWidth - point},${y} ${x + boxWidth},${y + boxHeight / 2} ${x + boxWidth - point},${y + boxHeight} ${x + point},${y + boxHeight}"/>`
      : `<rect class="flow-box" x="${x}" y="${y}" width="${boxWidth}" height="${boxHeight}" rx="6"/>`;
    const text = (className, line, value) => `<text class="${className}" x="${middle}" y="${y + 6 + lineHeight * line - 3}" text-anchor="middle">${escapeXml(value)}</text>`;
    return [
      `<g class="flow-stage" data-flow-stage="${index}" data-skill="${escapeXml(stage.skill)}">`,
      shape,
      text('flow-number', 1, index + 1),
      ...names[index].map((value, line) => text('flow-name', line + 2, value)),
      isGate ? text('flow-decide', names[index].length + 2, 'you decide') : '',
      text('flow-shared', names[index].length + (isGate ? 3 : 2), 'in both'),
      '</g>'
    ].join('');
  });

  const order = stages.map((stage, index) => `${index + 1}. ${name(stage.skill)}${stage.isGate ? ' (you decide)' : ''}`);
  const sentences = [`Stages in order: ${order.join('; ')}.`];
  const branches = edges.filter((edge) => !edge.main).map((edge) => `${name(stages[edge.from].skill)} to ${name(stages[edge.to].skill)}`);
  if (branches.length) sentences.push(`Branches: ${branches.join('; ')}.`);
  outside.forEach(({ from, skill }) => sentences.push(`${name(stages[from].skill)} can also lead to ${name(skill)}, outside this workflow.`));

  const id = `flow-${escapeXml(workflow.id)}`;
  return [
    `<svg class="flow-strip" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="${id}-title" aria-describedby="${id}-desc">`,
    `<title id="${id}-title">${escapeXml(workflow.name)} flow</title>`,
    `<desc id="${id}-desc">${escapeXml(sentences.join(' '))}</desc>`,
    ...paths,
    ...boxes,
    '</svg>'
  ].join('');
}

// The neighbor strip of the skill dialog: before, this skill, after. It does not scale down, and its width of
// 312 pixels is the room in the dialog on a phone 390 pixels wide.
const NEAR = { boxWidth: 94, gap: 12, pad: 3, space: 8, heading: 18 };

function neighborFlow(skillId, { workflow, name: workflowName, before, after }, nameById) {
  const { boxWidth, gap, pad, space, heading } = NEAR;
  const { lineHeight, point } = FLOW;
  const name = (skill) => nameById.get(skill) || skill;
  const boxHeight = 12 + lineHeight * Math.max(...[skillId, ...before, ...after].map((skill) => wrapName(name(skill)).length));
  const rows = Math.max(1, before.length, after.length);
  const bodyHeight = rows * boxHeight + (rows - 1) * space;
  const width = pad * 2 + 3 * boxWidth + 2 * gap;
  const height = pad * 2 + heading + bodyHeight;
  const left = (column) => pad + column * (boxWidth + gap);
  const centerY = pad + heading + bodyHeight / 2;
  // Each column is centered on the box of this skill.
  const top = (count, index) => centerY - (count * boxHeight + (count - 1) * space) / 2 + index * (boxHeight + space);

  const text = (className, column, y, value) => `<text class="${className}" x="${left(column) + boxWidth / 2}" y="${y}" text-anchor="middle">${escapeXml(value)}</text>`;
  const box = (skill, column, y, className) => {
    const lines = wrapName(name(skill));
    const first = y + (boxHeight - lines.length * lineHeight) / 2 + lineHeight - 3;
    return [
      `<g class="near-stage" data-skill="${escapeXml(skill)}">`,
      `<rect class="flow-box${className}" x="${left(column)}" y="${y}" width="${boxWidth}" height="${boxHeight}" rx="${point / 2}"/>`,
      ...lines.map((value, line) => text('flow-name', column, first + line * lineHeight, value)),
      '</g>'
    ].join('');
  };
  const link = (skill, column, y) => `<a href="#skill/${escapeXml(skill)}" aria-label="${escapeXml(name(skill))}">${box(skill, column, y, '')}</a>`;
  const arrowHead = (x, y) => `M${x - 6} ${y - 4}L${x} ${y}L${x - 6} ${y + 4}`;
  const line = (d) => `<path class="flow-line" d="${d}"/>`;

  const parts = [];
  before.forEach((skill, index) => {
    const y = top(before.length, index) + boxHeight / 2;
    const start = left(0) + boxWidth;
    const end = left(1);
    parts.push(line(`M${start} ${y}H${start + gap / 2}V${centerY}H${end}${arrowHead(end, centerY)}`));
  });
  after.forEach((skill, index) => {
    const y = top(after.length, index) + boxHeight / 2;
    const start = left(1) + boxWidth;
    const end = left(2);
    parts.push(line(`M${start} ${centerY}H${start + gap / 2}V${y}H${end}${arrowHead(end, y)}`));
  });
  ['Before', 'This skill', 'After'].forEach((value, column) => parts.push(text('flow-number', column, pad + 11, value)));
  before.forEach((skill, index) => parts.push(link(skill, 0, top(before.length, index))));
  parts.push(box(skillId, 1, top(1, 0), ' near-current'));
  after.forEach((skill, index) => parts.push(link(skill, 2, top(after.length, index))));
  if (!before.length) parts.push(text('flow-number', 0, centerY + 4, 'none'));
  if (!after.length) parts.push(text('flow-number', 2, centerY + 4, 'none'));

  const list = (skills) => skills.map(name).join(', ') || 'none';
  const id = `near-${escapeXml(skillId)}-${escapeXml(workflow)}`;
  return [
    `<svg class="flow-strip near-strip" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="group" aria-labelledby="${id}-title" aria-describedby="${id}-desc">`,
    `<title id="${id}-title">${escapeXml(`${name(skillId)} in ${workflowName}`)}</title>`,
    `<desc id="${id}-desc">${escapeXml(`Before: ${list(before)}. After: ${list(after)}.`)}</desc>`,
    ...parts,
    '</svg>'
  ].join('');
}

// For each workflow where the skill is a stage, the skills that lead to it and that it leads to.
// The graph is the one of the workflow strips and the wiki diagrams.
function skillNeighbors(skillId, workflows, nameById) {
  return workflows.flatMap((workflow) => {
    const { stages, edges, outside } = workflowGraph(workflow);
    const own = new Set(stages.flatMap((stage, index) => (stage.skill === skillId ? [index] : [])));
    if (!own.size) return [];
    const before = [...new Set(edges.filter((edge) => own.has(edge.to)).map((edge) => stages[edge.from].skill))];
    const after = [...new Set([
      ...edges.filter((edge) => own.has(edge.from)).map((edge) => stages[edge.to].skill),
      ...outside.filter((exit) => own.has(exit.from)).map((exit) => exit.skill)
    ])];
    const entry = { workflow: workflow.id, name: workflow.name, before, after };
    return [{ ...entry, svg: neighborFlow(skillId, entry, nameById) }];
  });
}

function normalizePortalPayload(root = ROOT, options = {}) {
  const release = readRelease(root);
  const errors = validate(root);
  if (errors.length) throw new Error(`Catalog validation failed before portal build:\n${errors.join('\n')}`);
  const catalog = loadCatalog(root);
  const canonicalResult = discoverCanonicalSkills(root);
  const canonicalById = new Map(canonicalResult.skills.map((skill) => [skill.id, skill]));
  const hostPolicy = catalog.catalog.host_compatibility;
  const nameById = new Map(canonicalResult.skills.map((skill) => [skill.id, skill.display_name]));
  const releases = readChangelog(fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8'), options);
  const skills = catalog.skills.map((entry) => {
    const canonical = canonicalById.get(entry.id);
    return {
      id: entry.id,
      display_name: canonical.display_name,
      short_description: canonical.short_description,
      default_prompt: canonical.default_prompt,
      description: canonical.description,
      category: entry.category,
      tags: entry.tags,
      primary_purpose: entry.primary_purpose,
      use_when: entry.use_when,
      avoid_when: entry.avoid_when,
      preferred_context: entry.preferred_context,
      headline_output: entry.headline_output,
      expected_outputs: entry.expected_outputs,
      touches: entry.touches,
      example_prompts: entry.example_prompts,
      related_skills: entry.related_skills,
      workflow_membership: entry.workflow_membership,
      documentation_completeness: entry.documentation_completeness,
      recommended_changes: entry.recommended_changes,
      neighbors: skillNeighbors(entry.id, catalog.workflows, nameById),
      source_path: canonical.skill_path,
      source_url: `${REPOSITORY_URL}/blob/main/${canonical.skill_path}`
    };
  });
  return {
    generated_from: 'catalog/agent-toolbelt.json + skills/*/SKILL.md + skills/*/agents/openai.yaml + plugin.json + CHANGELOG.md + commands/*.md + wiki/use-cases/*.md + plugins/*/.claude-plugin/plugin.json',
    repository_url: REPOSITORY_URL,
    version: release.version,
    released: release.released,
    title: catalog.catalog.display_name,
    description: catalog.catalog.description,
    categories: catalog.catalog.categories,
    category_guidance: catalog.catalog.category_guidance,
    discovery_tags: catalog.catalog.discovery_tags,
    hosts: hostPolicy.hosts,
    native_skill_surface: hostPolicy.native_skill_surface,
    workflow_membership_note: hostPolicy.workflow_membership_note,
    surface_note: catalog.catalog.surface_note,
    skills,
    choosers: catalog.choosers,
    workflows: catalog.workflows.map((workflow) => ({ ...workflow, flow_svg: workflowFlow(workflow, nameById) })),
    use_cases: loadUseCases(root, new Set(skills.map((skill) => skill.id))),
    commands: loadCommands(root, new Set(skills.map((skill) => skill.id))),
    optional_plugins: loadOptionalPlugins(root),
    releases,
    skill_marks: skillMarks(releases, skills.map((skill) => skill.id))
  };
}

function build(outputDirectory, root = ROOT, options = {}) {
  const sourceDirectory = path.join(root, 'portal', 'src');
  const output = path.resolve(outputDirectory || path.join(root, 'portal', 'generated'));
  const payload = normalizePortalPayload(root, options);
  if ([path.resolve(root), path.resolve(path.join(root, 'portal')), path.resolve(sourceDirectory)].includes(output)) {
    throw new Error('Refusing to use the repository root, portal directory, or portal source directory as generated output');
  }
  for (const sourceFile of SOURCE_FILES) {
    if (!fs.existsSync(path.join(sourceDirectory, sourceFile))) throw new Error(`Missing portal source: portal/src/${sourceFile}`);
  }
  prepareOutputDirectory(output, GENERATED_FILES);
  for (const staticFile of STATIC_FILES) fs.copyFileSync(path.join(sourceDirectory, staticFile), path.join(output, staticFile));
  for (const page of PAGES) fs.writeFileSync(path.join(output, page.file), renderPage(sourceDirectory, page, payload));
  const dataScript = `window.AGENT_TOOLBELT_DATA = ${JSON.stringify(payload, null, 2)};\n`;
  fs.writeFileSync(path.join(output, 'data.js'), dataScript);
  return { output, payload };
}

function main() {
  const args = process.argv.slice(2);
  const unreleased = args.includes('--unreleased');
  try {
    // The preview takes no output path, so unreleased entries cannot reach portal/generated.
    if (unreleased && args.length > 1) throw new Error('--unreleased takes no other argument: the preview goes to .atb-work/portal/preview');
    const output = unreleased ? path.join(ROOT, '.atb-work', 'portal', 'preview') : args[0] || path.join(ROOT, 'portal', 'generated');
    const result = build(output, ROOT, { unreleased });
    console.log(`Built portal: ${path.relative(ROOT, result.output)} (${result.payload.skills.length} skills, ${result.payload.workflows.length} workflows)`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

if (require.main === module) main();

module.exports = { build, loadCommands, loadOptionalPlugins, loadUseCases, useCaseHtml, normalizePortalPayload, plainText, prepareOutputDirectory, readChangelog, readRelease, renderPage, skillMarks, skillNeighbors, workflowFlow, GENERATED_FILES, PAGES, REPOSITORY_URL };
