#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { ROOT, discoverCanonicalSkills, loadCatalog } = require('./catalog-lib');

const EXPECTED_SKILL_COUNT = 54;
const SUPPORTED_HOSTS = new Set(['cursor', 'claude-code', 'codex', 'antigravity', 'pi']);
const LIFECYCLES = new Set(['still-required', 'optional-compatibility', 'deprecated', 'removable']);
const DOC_STATUSES = new Set(['complete', 'partial', 'specialized', 'missing']);
const REQUIRED_SKILL_SCALARS = ['id', 'category', 'primary_purpose', 'preferred_context', 'headline_output'];
// One line on a card: a longer text wraps to a third line and reads as a description.
const MAX_HEADLINE_LENGTH = 80;
const REQUIRED_NONEMPTY_ARRAYS = ['tags', 'use_when', 'avoid_when', 'expected_outputs', 'example_prompts'];
const OPTIONAL_ARRAYS = ['related_skills', 'workflow_membership', 'recommended_changes'];

const TOUCHES_KEYS = ['reads', 'writes', 'runs', 'network', 'posts'];
// The programs and hosts of each shipped script have one source, the script reach test.
const SCRIPT_REACH = path.join(__dirname, 'test-script-reach.py');

function loadScriptReach(errors) {
  try {
    const block = fs.readFileSync(SCRIPT_REACH, 'utf8').match(/^EXPECTED = (\{\n[\s\S]*?^\})/m);
    if (!block) throw new Error('the EXPECTED list is not found');
    // Turn the Python literal into JSON. Strings match first, so their content does not change.
    const json = block[1].replace(/"(?:\\.|[^"\\])*"|FROM_CALLER|[()]|,(?=\s*[\])}])/g, (token) => {
      if (token.startsWith('"')) return token;
      return { FROM_CALLER: '"from caller"', '(': '[', ')': ']', ',': '' }[token];
    });
    return Object.entries(JSON.parse(json));
  } catch (error) {
    errors.push(`scripts/test-script-reach.py: ${error.message}`);
    return [];
  }
}

// A whole word: "git" is not in "github.com", and "github.com" is not in "api.github.com".
function namesWord(items, word) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`(?<![\\w.-])${escaped}(?![\\w-]|\\.\\w)`);
  return items.some((item) => pattern.test(item));
}

function validateTouches(errors, prefix, skill, scriptReach) {
  const touches = skill.touches;
  if (!touches || typeof touches !== 'object' || Array.isArray(touches)) {
    errors.push(`${prefix}: touches must be an object`);
    return;
  }
  const valid = new Set(TOUCHES_KEYS.filter((key) => validateStringArray(errors, prefix, `touches.${key}`, touches[key], true)));
  if ('note' in touches && !isNonEmptyString(touches.note)) errors.push(`${prefix}: touches.note must be a non-empty string`);
  for (const [script, [programs, hosts]] of scriptReach) {
    if (!script.startsWith(`skills/${skill.id}/`)) continue;
    for (const [key, words] of [['runs', programs], ['network', hosts]]) {
      if (!valid.has(key)) continue;
      for (const word of words) {
        if (!namesWord(touches[key], word)) errors.push(`${prefix}: touches.${key} does not name ${word}, which ${script} names`);
      }
    }
  }
}

function unique(values) {
  return new Set(values).size === values.length;
}

function asArray(value) {
  return Array.isArray(value) ? value : null;
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function validateStringArray(errors, prefix, key, value, allowEmpty) {
  if (!Array.isArray(value) || (!allowEmpty && value.length === 0) || value.some((item) => !isNonEmptyString(item))) {
    errors.push(`${prefix}: ${key} must be an array of non-empty strings${allowEmpty ? '' : ' with at least one item'}`);
    return false;
  }
  return true;
}

function validateChoosers(errors, choosers, canonicalIds) {
  if (!Array.isArray(choosers)) {
    errors.push('catalog.choosers must be an array');
    return;
  }
  const titles = new Set();
  for (const [index, chooser] of choosers.entries()) {
    if (!chooser || typeof chooser !== 'object') {
      errors.push(`chooser ${index + 1}: must be an object`);
      continue;
    }
    const prefix = `chooser ${isNonEmptyString(chooser.title) ? chooser.title : index + 1}`;
    if (!isNonEmptyString(chooser.title)) errors.push(`${prefix}: title must be a non-empty string`);
    if (titles.has(chooser.title)) errors.push(`${prefix}: duplicate title`);
    titles.add(chooser.title);
    const listed = validateStringArray(errors, prefix, 'skills', chooser.skills, false) ? chooser.skills : [];
    if (!unique(listed)) errors.push(`${prefix}: duplicate skills`);
    for (const id of listed) {
      if (!canonicalIds.has(id)) errors.push(`${prefix}: unknown skill ${id}`);
    }
    if (!Array.isArray(chooser.rows) || !chooser.rows.length) {
      errors.push(`${prefix}: rows must be a non-empty array`);
      continue;
    }
    const answered = new Set();
    for (const [position, row] of chooser.rows.entries()) {
      if (!row || typeof row !== 'object') {
        errors.push(`${prefix} row ${position + 1}: must be an object`);
        continue;
      }
      if (!isNonEmptyString(row.question)) errors.push(`${prefix} row ${position + 1}: question must be a non-empty string`);
      if (!listed.includes(row.skill)) errors.push(`${prefix} row ${position + 1}: skill ${row.skill} is not in the skills of this chooser`);
      answered.add(row.skill);
    }
    for (const id of listed) {
      if (!answered.has(id)) errors.push(`${prefix}: no row names the skill ${id}`);
    }
  }
}

function validateHostClaim(errors, prefix, claim) {
  const hosts = Array.isArray(claim) ? claim : claim && (claim.hosts || claim.supported_hosts || claim.default_hosts);
  if (!validateStringArray(errors, prefix, 'host compatibility', hosts, false)) return;
  if (!unique(hosts)) errors.push(`${prefix}: duplicate host compatibility IDs`);
  if (hosts.some((host) => !SUPPORTED_HOSTS.has(host))) errors.push(`${prefix}: unsupported host claim`);
}

// Every row of the README host table, and the host fields that must hold its commands.
const README_TABLE_HEADER = '| Host | Install | Update | Call a skill |';
const README_ROWS = {
  'Claude Code': ['claude-code', 'install_commands'],
  Codex: ['codex', 'install_commands'],
  Antigravity: ['antigravity', 'install_commands'],
  'Pi (not tested)': ['pi', 'install_commands'],
  'Grok Build (formerly Cursor)': ['cursor', 'install_commands'],
  'Cursor CLI (local clone)': ['cursor', 'local_install_commands']
};

function compareCommands(errors, label, readme, catalog) {
  const missing = readme.filter((command) => !catalog.includes(command));
  const extra = catalog.filter((command) => !readme.includes(command));
  for (const command of missing) errors.push(`${label}: the catalog lacks the README command: ${command}`);
  for (const command of extra) errors.push(`${label}: README.md lacks the catalog command: ${command}`);
  if (!missing.length && !extra.length && JSON.stringify(readme) !== JSON.stringify(catalog)) {
    errors.push(`${label}: README.md and the catalog list the commands in a different order or number`);
  }
}

function validateReadmeCommands(errors, root, hostRecords) {
  let readme;
  try {
    readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  } catch (error) {
    errors.push(`README.md: ${error.message}`);
    return;
  }
  const lines = readme.split(/\r?\n/);
  const header = lines.indexOf(README_TABLE_HEADER);
  if (header === -1) {
    errors.push(`README.md: missing the host table with the header ${README_TABLE_HEADER}`);
    return;
  }
  const commandsOf = (host, key) => (host && Array.isArray(host[key]) ? host[key] : []);
  const hostById = (id) => hostRecords.find((host) => host && host.id === id);
  const seen = new Set();
  // The line after the header is the separator.
  for (let index = header + 2; index < lines.length && lines[index].startsWith('|'); index += 1) {
    const [name, install = '', update = ''] = lines[index].split('|').slice(1, -1).map((cell) => cell.trim());
    if (!Object.prototype.hasOwnProperty.call(README_ROWS, name)) {
      errors.push(`README.md: unknown host table row: ${name}`);
      continue;
    }
    seen.add(name);
    const [id, installKey] = README_ROWS[name];
    const host = hostById(id);
    const spans = (cell) => Array.from(cell.matchAll(/`([^`]+)`/g), (match) => match[1]);
    compareCommands(errors, `host ${id} ${installKey}`, spans(install), commandsOf(host, installKey));
    compareCommands(errors, `host ${id} update_commands (README row ${name})`, spans(update), commandsOf(host, 'update_commands'));
  }
  for (const name of Object.keys(README_ROWS)) {
    if (!seen.has(name)) errors.push(`README.md: missing host table row: ${name}`);
  }
  // The portal must show no development command that the README does not have.
  for (const host of hostRecords) {
    for (const command of commandsOf(host, 'local_install_commands')) {
      if (!readme.includes(command)) errors.push(`host ${host.id} local_install_commands: README.md lacks the catalog command: ${command}`);
    }
  }
}

function validate(root = ROOT) {
  const errors = [];
  let catalog;
  try {
    catalog = loadCatalog(root);
  } catch (error) {
    return [`catalog/agent-toolbelt.json: ${error.message}`];
  }

  const canonical = discoverCanonicalSkills(root);
  errors.push(...canonical.errors);
  if (canonical.skills.length !== EXPECTED_SKILL_COUNT) {
    errors.push(`canonical skill count is ${canonical.skills.length}; expected ${EXPECTED_SKILL_COUNT}`);
  }

  const canonicalIds = new Set(canonical.skills.map((skill) => skill.id));
  const catalogInfo = catalog.catalog;
  let categories = [];
  let discoveryTags = [];
  if (!catalogInfo || typeof catalogInfo !== 'object') {
    errors.push('catalog.catalog must be an object');
  } else {
    if (catalog.schema_version !== 1) errors.push('catalog.schema_version must be 1');
    if (catalogInfo.id !== 'agent-toolbelt') errors.push('catalog.catalog.id must be agent-toolbelt');
    if (!isNonEmptyString(catalogInfo.display_name)) errors.push('catalog.catalog.display_name must be a non-empty string');
    if (!isNonEmptyString(catalogInfo.description)) errors.push('catalog.catalog.description must be a non-empty string');
    categories = asArray(catalogInfo.categories) || [];
    if (categories.length < 6 || categories.length > 9 || !unique(categories) || categories.some((category) => !isNonEmptyString(category))) {
      errors.push('catalog.catalog.categories must contain 6–9 unique categories');
    }
    const categoryGuidance = catalogInfo.category_guidance;
    if (!categoryGuidance || typeof categoryGuidance !== 'object' || Array.isArray(categoryGuidance)) {
      errors.push('catalog.catalog.category_guidance must be an object');
    } else {
      const guidanceIds = Object.keys(categoryGuidance);
      if (!unique(guidanceIds) || guidanceIds.length !== categories.length || guidanceIds.some((category) => !categories.includes(category))) {
        errors.push('catalog.catalog.category_guidance must cover each category exactly once');
      }
      for (const category of categories) {
        if (!isNonEmptyString(categoryGuidance[category])) errors.push(`category guidance ${category}: must be a non-empty string`);
      }
    }
    discoveryTags = asArray(catalogInfo.discovery_tags) || [];
    if (!discoveryTags.length || !unique(discoveryTags) || discoveryTags.some((tag) => !isNonEmptyString(tag))) {
      errors.push('catalog.catalog.discovery_tags must contain unique non-empty strings');
    }
    const hostPolicy = catalogInfo.host_compatibility;
    if (!hostPolicy || typeof hostPolicy !== 'object' || !asArray(hostPolicy.default_hosts) ||
        hostPolicy.default_hosts.length !== SUPPORTED_HOSTS.size ||
        !unique(hostPolicy.default_hosts) ||
        hostPolicy.default_hosts.some((host) => !SUPPORTED_HOSTS.has(host))) {
      errors.push('catalog.catalog.host_compatibility.default_hosts must be cursor, claude-code, codex, antigravity, and pi exactly once');
    }
    const hostRecords = hostPolicy && asArray(hostPolicy.hosts);
    if (!hostRecords || hostRecords.length !== SUPPORTED_HOSTS.size) {
      errors.push('catalog.catalog.host_compatibility.hosts must contain exactly five host records');
    } else {
      const hostIds = hostRecords.map((host) => host && host.id);
      if (!unique(hostIds) || hostIds.some((id) => !SUPPORTED_HOSTS.has(id))) {
        errors.push('catalog.catalog.host_compatibility.hosts must use supported host IDs exactly once');
      }
      for (const host of hostRecords) {
        const prefix = `host ${host && host.id ? host.id : '<missing id>'}`;
        for (const key of ['id', 'name', 'invocation_template', 'browser_hint']) {
          if (!host || !isNonEmptyString(host[key])) errors.push(`${prefix}: ${key} must be a non-empty string`);
        }
        if (host && isNonEmptyString(host.invocation_template) && !host.invocation_template.includes('{skill_id}')) errors.push(`${prefix}: invocation_template must contain {skill_id}`);
        validateStringArray(errors, prefix, 'installation', host && host.installation, false);
        validateStringArray(errors, prefix, 'install_commands', host && host.install_commands, false);
        validateStringArray(errors, prefix, 'local_install_commands', host && host.local_install_commands, true);
        if (validateStringArray(errors, prefix, 'update_commands', host && host.update_commands, true) &&
            host.update_commands.length === 0 && !isNonEmptyString(host.update_note)) {
          errors.push(`${prefix}: update_note must be a non-empty string when update_commands is empty`);
        }
        if (!host || typeof host.implicit_matching !== 'boolean') errors.push(`${prefix}: implicit_matching must be boolean`);
      }
    }
    if (hostRecords) validateReadmeCommands(errors, root, hostRecords);
    if (!isNonEmptyString(hostPolicy && hostPolicy.native_skill_surface)) errors.push('catalog.catalog.host_compatibility.native_skill_surface must be a non-empty string');
    if (!isNonEmptyString(hostPolicy && hostPolicy.workflow_membership_note)) errors.push('catalog.catalog.host_compatibility.workflow_membership_note must be a non-empty string');
    if (!isNonEmptyString(catalogInfo.surface_note) || !catalogInfo.surface_note.includes('not native plugin skills')) {
      errors.push('catalog.catalog.surface_note must distinguish tooling surfaces from native plugin skills');
    }
  }

  const catalogSkills = asArray(catalog.skills);
  if (!catalogSkills) {
    errors.push('catalog.skills must be an array');
  } else {
    const ids = catalogSkills.map((skill) => skill && skill.id);
    if (!unique(ids)) errors.push('catalog.skills contains duplicate skill IDs');
    for (const id of ids) {
      if (!canonicalIds.has(id)) errors.push(`catalog skill is not canonical: ${id}`);
    }
    for (const id of canonicalIds) {
      if (!ids.includes(id)) errors.push(`canonical skill missing from catalog: ${id}`);
    }
    const categorySet = new Set(categories);
    const aliases = [];
    const scriptReach = loadScriptReach(errors);
    for (const skill of catalogSkills) {
      if (!skill || typeof skill !== 'object') {
        errors.push('catalog.skills entries must be objects');
        continue;
      }
      const prefix = `skill ${skill.id || '<missing id>'}`;
      const required = [
        'id', 'category', 'tags', 'primary_purpose', 'use_when', 'avoid_when',
        'preferred_context', 'headline_output', 'expected_outputs', 'touches', 'example_prompts', 'related_skills',
        'workflow_membership', 'documentation_completeness', 'recommended_changes'
      ];
      for (const key of required) {
        if (!(key in skill)) errors.push(`${prefix}: missing required metadata ${key}`);
      }
      for (const key of REQUIRED_SKILL_SCALARS) {
        if (!isNonEmptyString(skill[key])) errors.push(`${prefix}: ${key} must be a non-empty string`);
      }
      if (isNonEmptyString(skill.headline_output) && skill.headline_output.length > MAX_HEADLINE_LENGTH) {
        errors.push(`${prefix}: headline_output is longer than ${MAX_HEADLINE_LENGTH} characters`);
      }
      validateTouches(errors, prefix, skill, scriptReach);
      if (!categorySet.has(skill.category)) errors.push(`${prefix}: invalid category ${skill.category}`);
      for (const key of REQUIRED_NONEMPTY_ARRAYS) validateStringArray(errors, prefix, key, skill[key], false);
      for (const key of OPTIONAL_ARRAYS) validateStringArray(errors, prefix, key, skill[key], true);
      for (const key of ['tags', 'expected_outputs', 'example_prompts', 'related_skills', 'workflow_membership']) {
        if (asArray(skill[key]) && !unique(skill[key])) errors.push(`${prefix}: duplicate ${key}`);
      }
      if (asArray(skill.aliases)) {
        validateStringArray(errors, prefix, 'aliases', skill.aliases, true);
        if (!unique(skill.aliases)) errors.push(`${prefix}: duplicate aliases`);
        aliases.push(...skill.aliases);
      }
      if (skill.documentation_completeness && typeof skill.documentation_completeness === 'object') {
        if (!DOC_STATUSES.has(skill.documentation_completeness.status)) errors.push(`${prefix}: invalid documentation completeness status`);
        if (!isNonEmptyString(skill.documentation_completeness.notes)) errors.push(`${prefix}: documentation completeness needs non-empty notes`);
      }
      if (asArray(skill.related_skills)) {
        for (const related of skill.related_skills) {
          if (!canonicalIds.has(related)) errors.push(`${prefix}: broken related skill reference ${related}`);
          if (related === skill.id) errors.push(`${prefix}: skill cannot relate to itself`);
        }
      }
      if (skill.hosts || skill.supported_hosts || skill.host_compatibility) {
        validateHostClaim(errors, prefix, skill.hosts || skill.supported_hosts || skill.host_compatibility);
      }
    }
    if (!unique(aliases)) errors.push('catalog.skills contains duplicate aliases');
    for (const discoveryTag of discoveryTags) {
      if (!catalogSkills.some((skill) => Array.isArray(skill.tags) && skill.tags.includes(discoveryTag))) {
        errors.push(`catalog discovery tag is unused: ${discoveryTag}`);
      }
    }
  }

  validateChoosers(errors, catalog.choosers, canonicalIds);

  const workflows = asArray(catalog.workflows);
  const workflowIds = new Set();
  if (!workflows) {
    errors.push('catalog.workflows must be an array');
  } else {
    for (const workflow of workflows) {
      if (!workflow || typeof workflow !== 'object') {
        errors.push('catalog.workflows entries must be objects');
        continue;
      }
      if (!isNonEmptyString(workflow.id)) errors.push('workflow is missing an id');
      if (workflowIds.has(workflow.id)) errors.push(`duplicate workflow id: ${workflow.id}`);
      workflowIds.add(workflow.id);
      if (!isNonEmptyString(workflow.name)) errors.push(`workflow ${workflow.id}: missing name`);
      if (!isNonEmptyString(workflow.purpose)) errors.push(`workflow ${workflow.id}: missing purpose`);
      if (!Array.isArray(workflow.stages) || workflow.stages.length === 0) {
        errors.push(`workflow ${workflow.id}: stages must be a non-empty array`);
        continue;
      }
      const stageSkills = [];
      for (const [index, stage] of workflow.stages.entries()) {
        const prefix = `workflow ${workflow.id} stage ${index + 1}`;
        if (!stage || typeof stage !== 'object') {
          errors.push(`${prefix}: must be an object`);
          continue;
        }
        for (const key of ['skill', 'rationale', 'example_invocation', 'next_steps']) {
          if (!(key in stage)) errors.push(`${prefix}: missing ${key}`);
        }
        if (!canonicalIds.has(stage.skill)) errors.push(`${prefix}: broken skill reference ${stage.skill}`);
        if (canonicalIds.has(stage.skill)) stageSkills.push(stage.skill);
        if ('gate' in stage && stage.gate !== 'human') errors.push(`${prefix}: gate must be "human" when present`);
        if (!isNonEmptyString(stage.rationale)) errors.push(`${prefix}: rationale must be non-empty`);
        if (!isNonEmptyString(stage.example_invocation)) errors.push(`${prefix}: example_invocation must be non-empty`);
        if (!validateStringArray(errors, prefix, 'next_steps', stage.next_steps, true)) continue;
        if (!unique(stage.next_steps)) errors.push(`${prefix}: duplicate next_steps`);
        if (stage.next_steps.some((next) => !canonicalIds.has(next))) errors.push(`${prefix}: next_steps must reference canonical skills only`);
      }
      if (!unique(stageSkills)) errors.push(`workflow ${workflow.id}: duplicate stage skill IDs`);
    }
  }
  if (catalogSkills && workflows) {
    for (const skill of catalogSkills) {
      if (Array.isArray(skill.workflow_membership)) {
        for (const workflowId of skill.workflow_membership) {
          if (!workflowIds.has(workflowId)) errors.push(`skill ${skill.id}: broken workflow reference ${workflowId}`);
        }
      }
    }
  }

  const tooling = asArray(catalog.tooling_audit);
  if (!tooling) {
    errors.push('catalog.tooling_audit must be an array');
  } else {
    const ids = tooling.map((entry) => entry && entry.id);
    if (!unique(ids)) errors.push('catalog.tooling_audit contains duplicate IDs');
    for (const entry of tooling) {
      if (!entry || typeof entry !== 'object') {
        errors.push('catalog.tooling_audit entries must be objects');
        continue;
      }
      for (const key of ['id', 'label', 'kind', 'lifecycle', 'purpose', 'recommendation']) {
        if (!isNonEmptyString(entry[key])) errors.push(`tooling audit ${entry.id || '<missing>'}: missing ${key}`);
      }
      if (!LIFECYCLES.has(entry.lifecycle)) errors.push(`tooling audit ${entry.id || '<missing>'}: invalid lifecycle`);
      if (typeof entry.native_skill_surface !== 'boolean') errors.push(`tooling audit ${entry.id || '<missing>'}: native_skill_surface must be boolean`);
      const prefix = `tooling audit ${entry.id || '<missing>'}`;
      const paths = entry.paths == null ? [] : entry.paths;
      const optionalPaths = entry.optional_paths == null ? [] : entry.optional_paths;
      const absentPaths = entry.absent_paths == null ? [] : entry.absent_paths;
      validateStringArray(errors, prefix, 'paths', paths, true);
      const validOptionalPaths = validateStringArray(errors, prefix, 'optional_paths', optionalPaths, true);
      validateStringArray(errors, prefix, 'absent_paths', absentPaths, true);
      if (!paths.length && !optionalPaths.length && !absentPaths.length) errors.push(`${prefix}: paths, optional_paths, or absent_paths must identify an audited surface`);
      for (const relativePath of paths) {
        const resolved = path.resolve(root, relativePath);
        if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) {
          errors.push(`${prefix}: path escapes repository root: ${relativePath}`);
        } else if (!fs.existsSync(resolved)) {
          errors.push(`${prefix}: required path is missing: ${relativePath}`);
        }
      }
      for (const relativePath of validOptionalPaths ? optionalPaths : []) {
        const resolved = path.resolve(root, relativePath);
        if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) {
          errors.push(`${prefix}: optional path escapes repository root: ${relativePath}`);
        }
      }
      for (const relativePath of absentPaths) {
        const resolved = path.resolve(root, relativePath);
        if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) {
          errors.push(`${prefix}: absent path escapes repository root: ${relativePath}`);
        } else if (fs.existsSync(resolved)) {
          errors.push(`${prefix}: intentionally absent path exists: ${relativePath}`);
        }
      }
    }
  }
  return errors;
}

function main() {
  const root = path.resolve(__dirname, '..');
  const errors = validate(root);
  if (errors.length) {
    console.error(`Catalog validation failed (${errors.length} issue${errors.length === 1 ? '' : 's'}):`);
    for (const error of errors) console.error(`- ${error}`);
    process.exitCode = 1;
    return;
  }
  console.log('Catalog validation passed: 54 standard skills, 11 workflows, and tooling audit are consistent.');
}

if (require.main === module) main();

module.exports = { EXPECTED_SKILL_COUNT, SUPPORTED_HOSTS, validate };
