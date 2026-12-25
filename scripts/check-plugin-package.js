#!/usr/bin/env node
/* Cross-host package checks for the tracked root plugin and Cursor build. */

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { STABLE_VERSION } = require("./check-release-version");
const { checkPackage } = require("./check-public-content");

const root = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const errors = [];

function readJson(relativePath) {
  const file = path.join(root, relativePath);
  if (!fs.existsSync(file)) {
    errors.push(`missing JSON file: ${relativePath}`);
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    errors.push(`invalid JSON in ${relativePath}: ${error.message}`);
    return null;
  }
}

const cursor = readJson(".cursor-plugin/plugin.json");
const expectedVersion = cursor?.version;
if (typeof expectedVersion !== "string" || !STABLE_VERSION.test(expectedVersion)) {
  errors.push("Cursor manifest must define a stable major.minor.patch release version");
}
const claude = readJson(".claude-plugin/plugin.json");
const codex = readJson(".codex-plugin/plugin.json");
const claudeMarketplace = readJson(".claude-plugin/marketplace.json");
const codexMarketplace = readJson(".agents/plugins/marketplace.json");
// Antigravity reads plugin.json at the plugin root. Pi reads the "pi" key of package.json.
const antigravity = readJson("plugin.json");
const pi = readJson("package.json")?.pi;
if (JSON.stringify(pi?.skills) !== JSON.stringify(["./skills"])) {
  errors.push('package.json must declare the Pi skills path as ["./skills"]');
}
if (claudeMarketplace?.metadata?.version !== expectedVersion) {
  errors.push(`Claude marketplace metadata version must be ${expectedVersion}`);
}
const autoAgentRoot = "plugins/agent-toolbelt-auto-agent";
const catalog = readJson("catalog/agent-toolbelt.json");
const projectBoundary = catalog?.tooling_audit?.find((entry) => entry.id === "project-workflow-boundary");
if (!projectBoundary?.absent_paths?.includes("skills/ai-feature-delivery")) {
  errors.push("catalog must record the retired project lifecycle paths");
}
const autoAgentManifests = [
  ["Cursor", readJson(`${autoAgentRoot}/.cursor-plugin/plugin.json`)],
  ["Claude Code", readJson(`${autoAgentRoot}/.claude-plugin/plugin.json`)],
  ["Codex", readJson(`${autoAgentRoot}/.codex-plugin/plugin.json`)],
];

const manifests = [
  ["Cursor", cursor],
  ["Claude Code", claude],
  ["Codex", codex],
  ["Antigravity", antigravity],
].filter(([, manifest]) => manifest);

for (const [host, manifest] of manifests) {
  if (manifest.name !== "agent-toolbelt") {
    errors.push(`${host} manifest name must be agent-toolbelt`);
  }
  if (manifest.version !== expectedVersion) {
    errors.push(`${host} manifest version must be ${expectedVersion}`);
  }
  if (!manifest.author || manifest.author.name !== "Ryan Thurman") {
    errors.push(`${host} manifest author must be Ryan Thurman`);
  }
  if (manifest.repository !== "https://github.com/Ryan-Thurman/agent-toolbelt") {
    errors.push(`${host} manifest repository is not canonical`);
  }
  if (manifest.license !== "MIT") {
    errors.push(`${host} manifest license must be MIT`);
  }
  if (manifest.description !== "Reusable AI-agent skills for software delivery workflows.") {
    errors.push(`${host} manifest must have the canonical description`);
  }
  if (Object.prototype.hasOwnProperty.call(manifest, "hooks")) {
    errors.push(`${host} manifest must not declare hooks by default`);
  }
}

if (cursor && cursor.skills !== "./skills/") {
  errors.push("Cursor skills path must be ./skills/");
}
// A command with the name of a skill adds nothing in the plugin, because the skill has that name already.
const pluginCommands = fs.readdirSync(path.join(root, "commands"))
  .filter((file) => file.endsWith(".md") && file !== "README.md")
  .filter((file) => !fs.existsSync(path.join(root, "skills", file.slice(0, -3), "SKILL.md")))
  .map((file) => `./commands/${file}`)
  .sort();
// Grok Build (formerly Cursor) reads .cursor-plugin before .claude-plugin, so both manifests need the list.
for (const [host, manifest] of [["Claude Code", claude], ["Cursor", cursor]]) {
  if (manifest && JSON.stringify([...(manifest.commands || [])].sort()) !== JSON.stringify(pluginCommands)) {
    errors.push(`${host} commands must list each command that has no skill of the same name, and no other command`);
  }
}
for (const file of [...pluginCommands, `${autoAgentRoot}/commands/auto-agent-plan.md`]) {
  const text = fs.readFileSync(path.join(root, file), "utf8");
  if (/(^|[\s(=`])(skills|templates|workflows|shared)\//m.test(text)
    && !/^Toolbelt paths: .*\$\{CLAUDE_PLUGIN_ROOT\}/m.test(text)) {
    errors.push(`${file}: root-relative paths need the "Toolbelt paths:" line for plugin installs`);
  }
}
if (codex && codex.skills !== "./skills/") {
  errors.push("Codex skills path must be ./skills/");
}
if (codex && codex.interface && codex.interface.category !== "Developer Tools") {
  errors.push("Codex interface category must be Developer Tools");
}
if (codex && codex.interface && (!Array.isArray(codex.interface.capabilities) || codex.interface.capabilities.length !== 1 || codex.interface.capabilities[0] !== "Skills")) {
  errors.push("Codex capabilities must advertise the skills-only plugin surface");
}

const skillCount = fs.readdirSync(path.join(root, "skills"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(root, "skills", entry.name, "SKILL.md")))
  .length;
if (skillCount !== 52) {
  errors.push(`expected 52 standard skills, found ${skillCount}`);
}
for (const id of ["auto-agent-contract", "auto-agent-dev-lite"]) {
  if (fs.existsSync(path.join(root, "skills", id))) {
    errors.push(`private skill must not appear in the standard plugin: ${id}`);
  }
  if (!fs.existsSync(path.join(root, autoAgentRoot, "skills", id, "SKILL.md"))) {
    errors.push(`missing private skill: ${id}`);
  }
}
if (fs.existsSync(path.join(root, "commands", "auto-agent-plan.md"))) {
  errors.push("private auto-agent-plan command must not appear in the standard plugin");
}
if (!fs.existsSync(path.join(root, autoAgentRoot, "commands", "auto-agent-plan.md"))) {
  errors.push("missing private auto-agent-plan command");
}
for (const [host, manifest] of autoAgentManifests) {
  if (!manifest) continue;
  if (manifest.name !== "agent-toolbelt-auto-agent" || manifest.version !== expectedVersion || manifest.skills !== "./skills/") {
    errors.push(`${host} Auto Agent manifest must identify the opt-in ${expectedVersion} skills package`);
  }
}

function checkCatalog(catalog, relativePath, sourceResolver, manifestPath) {
  if (!catalog) return;
  if (!Array.isArray(catalog.plugins)) {
    errors.push(`${relativePath} must contain a plugins array`);
    return;
  }
  const entry = catalog.plugins.find((plugin) => plugin && plugin.name === "agent-toolbelt");
  if (!entry) {
    errors.push(`${relativePath} must contain an agent-toolbelt entry`);
    return;
  }
  if ((relativePath === ".claude-plugin/marketplace.json" || entry.version !== undefined) && entry.version !== expectedVersion) {
    errors.push(`${relativePath} plugin version must be ${expectedVersion}`);
  }
  if (entry.description && entry.description !== "Reusable AI-agent skills for software delivery workflows.") {
    errors.push(`${relativePath} plugin description must be the canonical description`);
  }
  const source = typeof entry.source === "string"
    ? entry.source
    : entry.source && entry.source.path;
  if (!source) {
    errors.push(`${relativePath} plugin source is missing`);
    return;
  }
  const resolved = sourceResolver(source);
  if (path.resolve(resolved) !== root) {
    errors.push(`${relativePath} source ${source} must resolve to repository root`);
  }
  if (!fs.existsSync(path.join(resolved, manifestPath))) {
    errors.push(`${relativePath} source ${source} does not contain the plugin root`);
  }
}

checkCatalog(
  claudeMarketplace,
  ".claude-plugin/marketplace.json",
  (source) => path.resolve(root, source),
  ".claude-plugin/plugin.json",
);
checkCatalog(
  codexMarketplace,
  ".agents/plugins/marketplace.json",
  (source) => path.resolve(root, source),
  ".codex-plugin/plugin.json",
);

function checkPrivateCatalog(catalog, relativePath, manifestPath) {
  if (!catalog || !Array.isArray(catalog.plugins)) return;
  const entry = catalog.plugins.find((plugin) => plugin && plugin.name === "agent-toolbelt-auto-agent");
  if (!entry) {
    errors.push(`${relativePath} must contain the opt-in Auto Agent entry`);
    return;
  }
  if ((relativePath === ".claude-plugin/marketplace.json" || entry.version !== undefined) && entry.version !== expectedVersion) {
    errors.push(`${relativePath} Auto Agent version must be ${expectedVersion}`);
  }
  const source = typeof entry.source === "string" ? entry.source : entry.source && entry.source.path;
  const resolved = source && path.resolve(root, source);
  if (resolved !== path.join(root, autoAgentRoot) || !fs.existsSync(path.join(resolved, manifestPath))) {
    errors.push(`${relativePath} Auto Agent source must resolve to ${autoAgentRoot}`);
  }
}
checkPrivateCatalog(claudeMarketplace, ".claude-plugin/marketplace.json", ".claude-plugin/plugin.json");
checkPrivateCatalog(codexMarketplace, ".agents/plugins/marketplace.json", ".codex-plugin/plugin.json");

for (const relativePath of ["hooks/hooks.json", "rules", ".cursor/hooks.json"]) {
  if (fs.existsSync(path.join(root, relativePath))) {
    errors.push(`default root plugin must not expose opt-in payload: ${relativePath}`);
  }
}
for (const relativePath of ["optional/cursor-hooks/hooks.json", "optional/cursor-hooks/doc-sync-guard.sh", "optional/cursor-hooks/review-nudge.sh", "optional/ready-gate/ready-gate.sh", "optional/ready-gate/ready-evidence.sh", "optional/ready-gate/claude-settings.json", "optional/ready-gate/cursor-hooks.json"]) {
  if (!fs.existsSync(path.join(root, relativePath))) {
    errors.push(`missing opt-in hook payload: ${relativePath}`);
  }
}

// Skills copied from MIT projects must ship their notice: the pinned source, and the license text when upstream has one.
const copiedSkills = {
  "use-effect-killer": true,
  "vercel-composition-patterns": false,
  "vercel-react-best-practices": false,
  "vercel-react-native-skills": false,
  "vercel-react-view-transitions": false,
  "vercel-web-interface-guidelines": true,
};
for (const [id, hasLicenseText] of Object.entries(copiedSkills)) {
  const notice = path.join(root, "skills", id, "references/upstream-attribution.md");
  const text = fs.existsSync(notice) ? fs.readFileSync(notice, "utf8") : "";
  if (!/https:\/\/github\.com\/\S+[0-9a-f]{40}/.test(text) || !text.includes("MIT")) {
    errors.push(`skills/${id} must ship an upstream attribution with its pinned source and license`);
  } else if (hasLicenseText && !text.includes("Copyright (c)")) {
    errors.push(`skills/${id} must ship the MIT license text of its source`);
  }
}

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "agent-toolbelt-plugin-check-"));
const build = spawnSync(path.join(root, "build-cursor-plugin.sh"), [tempRoot], {
  cwd: root,
  encoding: "utf8",
});
if (build.status !== 0) {
  errors.push(`Cursor build failed: ${build.stderr || build.stdout}`.trim());
} else {
  try { checkPackage(tempRoot); } catch (error) { errors.push(error.message); }
  const builtManifest = readJsonFrom(tempRoot, ".cursor-plugin/plugin.json");
  if (!builtManifest || builtManifest.name !== "agent-toolbelt" || builtManifest.version !== expectedVersion) {
    errors.push("Cursor build manifest is not aligned with the root plugin");
  }
  const builtSkills = fs.readdirSync(path.join(tempRoot, "skills"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(tempRoot, "skills", entry.name, "SKILL.md")))
    .length;
  if (builtSkills !== skillCount) {
    errors.push(`Cursor build skill count mismatch: root=${skillCount}, build=${builtSkills}`);
  }
  for (const id of ["auto-agent-contract", "auto-agent-dev-lite"]) {
    if (fs.existsSync(path.join(tempRoot, "skills", id))) {
      errors.push(`Cursor default build must omit private skill: ${id}`);
    }
  }
  const builtCommandsDir = path.join(tempRoot, "commands");
  const builtCommands = fs.existsSync(builtCommandsDir)
    ? fs.readdirSync(builtCommandsDir).map((file) => `./commands/${file}`).sort()
    : [];
  if (JSON.stringify(builtCommands) !== JSON.stringify(pluginCommands)) {
    errors.push("Cursor build must contain the commands that its manifest lists, and no other command");
  }
  for (const relativePath of ["hooks", "rules", ".cursor", ".claude", ".agents", "docs", "evals"]) {
    if (fs.existsSync(path.join(tempRoot, relativePath))) {
      errors.push(`Cursor default build must omit opt-in/harness payload: ${relativePath}`);
    }
  }
  for (const relativePath of ["templates", "workflows", "examples"]) {
    if (!fs.existsSync(path.join(tempRoot, relativePath))) {
      errors.push(`Cursor build is missing skill support directory: ${relativePath}`);
    }
  }
}

function checkInstall(args, target, label) {
  fs.mkdirSync(target);
  const result = spawnSync(path.join(root, "install.sh"), [...args, target], {
    cwd: root,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    errors.push(`${label} installer failed: ${result.stderr || result.stdout}`.trim());
    return false;
  }
  if (fs.existsSync(path.join(target, ".atb"))) {
    errors.push(`${label} installer created the retired .atb directory`);
  }
  return true;
}
// Each new capability must also work as a selected compatibility pack.
for (const [id, template] of [
  ["user-research-synthesis", "user-research-synthesis.md"],
  ["product-outcome-review", "product-outcome-review.md"],
  ["tech-debt-discovery", "tech-debt-register.md"],
  ["system-design", "system-design.md"],
]) {
  const target = path.join(tempRoot, `selected-${id}`);
  if (!checkInstall(["--harness", "all", id], target, id)) continue;
  for (const relativePath of [
    `.agents/skills/${id}/SKILL.md`,
    `.agents/templates/${template}`,
    ".agents/shared/contracts/references/evidence-quality.md",
    `.cursor/commands/${id}.md`,
    `.claude/commands/${id}.md`,
  ]) {
    if (!fs.existsSync(path.join(target, relativePath))) errors.push(`${id} selected install is missing ${relativePath}`);
  }
  const installed = fs.readFileSync(path.join(target, ".agents", "skills", id, "SKILL.md"), "utf8");
  if (!installed.includes(`.agents/templates/${template}`)) errors.push(`${id} template path was not rewritten for compatibility installation`);
  if (id === "system-design" && !fs.existsSync(path.join(target, ".agents", "skills", "threat-model", "SKILL.md"))) {
    errors.push("system-design selected install must include its threat-model dependency");
  }
  if (id === "product-outcome-review" && !fs.existsSync(path.join(target, ".agents", "shared", "contracts", "references", "product-measurement.md"))) {
    errors.push("product-outcome-review selected install must include product measurement rules");
  }
}
const standardTarget = path.join(tempRoot, "standard-install");
if (checkInstall(["--harness", "all", "all"], standardTarget, "standard all-pack")) {
  for (const relativePath of [
    ".agents/skills/phased-delivery/SKILL.md",
    ".cursor/commands/dev-plan.md",
    ".agents/templates/phased-delivery-plan.md",
    ".agents/workflows/phased-delivery-workflow.md",
  ]) {
    if (!fs.existsSync(path.join(standardTarget, relativePath))) {
      errors.push(`standard all-pack install is missing Phased Delivery payload: ${relativePath}`);
    }
  }
  if (fs.existsSync(path.join(standardTarget, ".agents", "skills", "dev-lite-workflow"))) {
    errors.push("standard all-pack install must omit the deprecated Dev Lite skill path");
  }
  for (const id of ["auto-agent-contract", "auto-agent-dev-lite"]) {
    if (fs.existsSync(path.join(standardTarget, ".agents", "skills", id))) {
      errors.push(`standard all-pack install must omit private skill: ${id}`);
    }
  }
  if (fs.existsSync(path.join(standardTarget, ".cursor", "commands", "auto-agent-plan.md"))) {
    errors.push("standard all-pack install must omit private auto-agent-plan command");
  }
  const installedCount = fs.readdirSync(path.join(standardTarget, ".agents", "skills"))
    .filter((id) => fs.existsSync(path.join(standardTarget, ".agents", "skills", id, "SKILL.md"))).length;
  if (installedCount !== skillCount) {
    errors.push(`.agents must install exactly ${skillCount} standard skills; found ${installedCount}`);
  }
  for (const host of [".cursor", ".claude"]) {
    for (const command of ["workflow-router", "implementation-plan", "write-tests", "review-diff", "pr-ready-check", "role-review", "plan-review", "user-research-synthesis", "product-outcome-review", "tech-debt-discovery", "system-design"]) {
      if (!fs.existsSync(path.join(standardTarget, host, "commands", `${command}.md`))) {
        errors.push(`shared command helper is missing from ${host}: ${command}`);
      }
    }
  }
  for (const relativePath of projectBoundary?.absent_paths || []) {
    const destinations = relativePath.startsWith("commands/")
      ? [`.cursor/${relativePath}`, `.claude/${relativePath}`]
      : [`.agents/${relativePath}`];
    for (const destination of destinations) {
      if (fs.existsSync(path.join(standardTarget, destination))) {
        errors.push(`standard install restored project lifecycle payload: ${destination}`);
      }
    }
    if (fs.existsSync(path.join(tempRoot, relativePath))) {
      errors.push(`Cursor build restored project lifecycle payload: ${relativePath}`);
    }
  }
  const cursorRules = fs.readdirSync(path.join(standardTarget, ".cursor", "rules"));
  if (cursorRules.length !== 1 || cursorRules[0] !== "agent-toolbelt-router.mdc") {
    errors.push("standard install must contain only the minimal shared Cursor rule");
  }
  for (const name of ["AGENTS.md", "CLAUDE.md"]) {
    const instructions = fs.readFileSync(path.join(standardTarget, name), "utf8");
    if (instructions.trimEnd().split("\n").length > 15 || instructions.includes("### ")) {
      errors.push(`${name} must contain a compact pointer instead of the pack catalog`);
    }
  }
}
// A shared update must preserve a project's lifecycle and same-name adapters.
const projectFiles = [
  ".agents/skills/ai-feature-delivery/SKILL.md",
  ".cursor/commands/workflow-router.md",
  ".claude/commands/implementation-plan.md",
  ".cursor/rules/000-core-process.mdc",
];
for (const relativePath of projectFiles) {
  const targetPath = path.join(standardTarget, relativePath);
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, `Project-owned ${relativePath}\n`);
}
const projectUpdate = spawnSync(path.join(root, "install.sh"), ["--harness", "all", "all", standardTarget], {
  cwd: root,
  encoding: "utf8",
});
if (projectUpdate.status !== 0) {
  errors.push(`project-preserving update failed: ${projectUpdate.stderr || projectUpdate.stdout}`);
}
for (const relativePath of projectFiles) {
  if (fs.readFileSync(path.join(standardTarget, relativePath), "utf8") !== `Project-owned ${relativePath}\n`) {
    errors.push(`shared update changed project-owned content: ${relativePath}`);
  }
}
for (const [label, args, diagnostic] of [
  ["retired-pack", ["--harness", "all", "ai-feature-delivery"], /ai-feature-delivery is project-owned/],
  ["retired-rules", ["--harness", "cursor", "--rules", "full", "all"], /--rules full is retired/],
]) {
  const target = path.join(tempRoot, label);
  const rejected = spawnSync(path.join(root, "install.sh"), [...args, target], { cwd: root, encoding: "utf8" });
  if (rejected.status !== 2 || !diagnostic.test(rejected.stderr) || fs.existsSync(target)) {
    errors.push(`${label} must fail with migration guidance before creating the target`);
  }
}
const legacyTarget = path.join(tempRoot, "legacy-selector-install");
if (checkInstall(["--harness", "all", "dev-lite-workflow"], legacyTarget, "legacy Dev Lite selector")) {
  if (!fs.existsSync(path.join(legacyTarget, ".agents", "skills", "phased-delivery", "SKILL.md"))) {
    errors.push("legacy Dev Lite selector must resolve to the Phased Delivery skill");
  }
}
const privateTarget = path.join(tempRoot, "private-install");
if (checkInstall(["--harness", "all", "auto-agent-contract"], privateTarget, "private pack")) {
  for (const id of ["auto-agent-contract", "auto-agent-dev-lite"]) {
    if (!fs.existsSync(path.join(privateTarget, ".agents", "skills", id, "SKILL.md"))) {
      errors.push(`private pack must install ${id} in .agents/skills`);
    }
  }
  for (const host of [".cursor", ".claude"]) {
    if (!fs.existsSync(path.join(privateTarget, host, "commands", "auto-agent-plan.md"))) {
      errors.push(`private pack must install auto-agent-plan on ${host}`);
    }
  }
}
fs.rmSync(tempRoot, { recursive: true, force: true });

function readJsonFrom(base, relativePath) {
  try {
    return JSON.parse(fs.readFileSync(path.join(base, relativePath), "utf8"));
  } catch {
    return null;
  }
}

if (errors.length) {
  console.error("Plugin package check failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
console.log(`ok: cross-host manifests/catalogs aligned, ${skillCount} standard skills, private pack isolated, Cursor build and installs clean`);
