# Changelog

## Unreleased

### Added

- `shape-up`, `story-refinement`, and `bug-to-fix` ask for a closed rule when the software detects, recognizes, parses, matches, classifies, or guesses input: a short list of accepted forms and one safe answer for all else. The new shared reference `closed-rule.md` explains it.
- `shape-up` tickets have optional parts for decisions, what the builder may choose, the closed rule, the acceptable mistake, the size, and tickets that can share a pull request. The refined story template has the closed rule and the acceptable mistake.
- `story-refinement` has two more readiness checks. An item that needs a closed rule and has none is `Not ready`, also with a project's own Definition of Ready. A warning names a proposed group for an item that is too small to stand alone.

### Changed

- `phased-delivery` can put 3 to 7 small, independent tickets of one repository into one phase and one PR with one commit for each ticket, when the owner of the plan approves the group. `shape-up` proposes such groups.
  Before: each ticket was one phase and one PR.

## v1.8.0 - 2026-12-30

### Added

- `llms.txt` lists the main pages for an agent that visits the repository. `scripts/check-plugin-package.js` fails when one of its links has no file or folder behind it, or when a line has another form.
- `SECURITY.md` says which release gets fixes, what is in scope, and how to report a security fault in private.
- `vet-package` records what you approved and checks a new version against it. `approve` needs a report with the verdict APPROVE or CAUTION and a reason for each finding that is not judged false, and writes the record to `$XDG_STATE_HOME/vet-package/` or `~/.local/state/vet-package/`, outside every repository. `update` scans the new version and shows only new findings and added, changed, and removed files. It says "not compared" when the scan is not complete or the record cannot be read. A finding in each place of `occurrences` in the scanner report is now listed, not only the one in `location`.
  Locations from different sources stay distinct even at the same filename and line, and two places on one line stay distinct when their columns or end lines differ, also in nested and split packages. Uncertain source identities stay new.
  Both commands refuse a state path in a work tree or a bare repository, and they stop while `GIT_DIR`, `GIT_WORK_TREE`, or `GIT_COMMON_DIR` is set. Approval validates persisted fields before replacing a record.
- `/pr-summary` prints what a pull request does, its state, its open points with a link for each, and who must act, for GitHub and Azure Repos. `--length=short|medium|long` gives 5 (default), 15, or 40 lines. Invalid length operands use short with a note. Azure reads request JSON and check response structure, with decoded host names and quoted arguments. Valid Azure changed-file pages accept an omitted terminal cursor as zero, while missing collections and invalid cursors remain unread. Compact groups keep every open point's identity, state, and link at every length. An open point without its own URL links to the PR. File reads select metadata before output, so the reader sees no code patches. It posts nothing. The last line names the parts that were not read. The idea comes from [turbovec](https://github.com/RyanCodrai/turbovec) (MIT).
- `worktree` shows the current worktrees, at most 20 lines, when it loads in Claude Code. Where a host or a policy shows the command and not its output, the skill tells the agent to run it. `scripts/check-skill-shape.sh` also allows the exact `allowed-tools` entry `Bash(git worktree list *)`.
- `pr-review` sets `allowed-tools` for its read-only scripts: `tier-signals.py` and `fingerprint.py`. Claude Code can then run these commands without a permission question. `doc-drift` and `system-design` name the full command of their scripts and still ask. `scripts/check-skill-shape.sh` allows an entry of the form `Bash(python3 "${CLAUDE_SKILL_DIR}/scripts/<name>.py" *)` for a script of the skill.
- `handoff` copies at most three short quotes of the user into each handoff (the main request, the last correction, and a limit that still holds) and leaves secrets out. `handoff` and `phase-context-workflow` read them again on a resume or after a compaction, and the words of the user win over the summary. The idea comes from [ai-memory](https://github.com/akitaonrails/ai-memory) (MIT).
- `security-audit` runs its own Git commands with options that stop programs named by the target's configuration. For a target from outside, it reads the files directly and runs no `git status`, `git diff`, checkout, or submodule command. The shared security checklist, which `pr-review` and `threat-model` also read, has rows for Git on an outside folder and for the `Host` and `Origin` checks of a local HTTP server.
- `skills/simple-english/scripts/check_length.py` reads Markdown or plain text from files or standard input. It reports each sentence over 25 words and each paragraph over 6 sentences with its line. It skips code blocks, inline code, tables, headings, quotes, and link targets. Each list item counts as one sentence across punctuation and paragraphs. Nested items count separately. Fence boundaries follow the containing list indentation, including multiple markers on one line and fences that interrupt a list. Unquoted prose after a quoted heading, thematic break, or fenced block is checked. Thematic breaks end tables. It only reports, and `--strict` exits 1 on a finding. `scripts/test-check-length.py` tests the script. The idea comes from [Archify](https://github.com/tt-a1i/archify) (Apache-2.0).
- `handoff` also writes each handoff of a Git repository to one fixed file, `~/.agent-handoffs/<slug>.md`, so that the next session can find it. All worktrees of a repository share the file, its first two lines hold the time and the commit, and a new handoff replaces it. `skills/handoff/scripts/handoff_path.py` prints the path and starts no program. `scripts/test-handoff-path.py` tests it. The idea comes from [ai-memory](https://github.com/akitaonrails/ai-memory) (MIT).
- The portal has a "What changed" page (`changes.html`) that the build makes from this changelog, with one block for each release, the counts of added, changed, and removed entries, and a filter. In browsers without searchable hidden content, filtering is disabled and all entries stay visible for browser search. A skill card says "new" or "changed" when one of the two newest releases starts an entry with the skill, and links to the entry. An entry of "Changed" can have a second line that starts with `Before:`, and then the page shows it as a before and after card.
- The footer of each portal page shows the version and its release date. The portal build fails when `CHANGELOG.md` has no dated heading for the version in `plugin.json`.
- `ship-it` and `retrofit` ask for proof that a change behind a feature flag does nothing when the flag is off. The old tests run with the flag off and then on, and no old test file changes. A failure with the flag off stops the work, and a test edit never fixes it. One line says that both runs passed, or which run failed or did not happen. The idea comes from [mem0](https://github.com/mem0ai/mem0) (Apache-2.0).
- `red-green.py` (`bug-to-fix`) and `merge-check.py` (`phase-gate`) print `NEXT: <code>` as the last line of their output. The codes follow the exit status 0, 1, and 2: `fix-proven`, `check-test`, and `fix-setup` for `red-green.py`, and `merge-if-reviewed`, `hold`, and `fix-setup` for `merge-check.py`. `--help` and a killed run print no code. Exit codes and other output did not change.
- The `system-design` SVG checker (`scripts/svg_check.py`) proposes a fix that it tested, for a viewBox that is too small and for two overlapping nodes. It changes one `viewBox`, `x`, or `y` value on a copy in memory and runs every check again. It shows the fix only when the finding is gone and no new error appears, and for a moved node only when its labels, nested nodes, and line ends stay with it. The text line gets a `fix:` part and each `--json` finding gets a `fix` field. The script never writes the file. When no fix passes, the message is unchanged. The idea comes from [Archify](https://github.com/tt-a1i/archify) (Apache-2.0).
- A skill can set `effort` in its frontmatter. The shape check accepts `low`, `medium`, `high`, `xhigh`, and `max`, and fails on another value. `skills/README.md` says when to use it. No skill sets it. The idea comes from [carrel](https://github.com/FengZhenfei/carrel) (MIT).
- The skill authoring checklist in `skills/README.md` has three more lines of advice: run the same input again after you change a skill, try to remove a rule before you add one, and stop a long skill when an extra round adds no evidence and settles no conflict. No script checks them. The ideas come from [Archify](https://github.com/tt-a1i/archify) (Apache-2.0) and [carrel](https://github.com/FengZhenfei/carrel) (MIT).
- The shared evidence reference has five claim tags for the source of a claim: `checked in code`, `from a code index`, `reported`, `inferred`, and `assumed`. A claim that says "measured" without the command and its output is `reported`. The phased delivery plan, shape-up brief, and system design templates list the tags. The idea comes from [ai-memory](https://github.com/akitaonrails/ai-memory) (MIT).
- Each skill in `catalog/agent-toolbelt.json` has a `touches` field: what it reads, writes, runs, contacts, and posts. The catalog check requires the five lists, and it requires the programs and hosts of the script reach list for a skill with scripts. The portal data has the field, and the skill dialog shows it. `skills/README.md` describes it.
- `skills/pr-review/scripts/review-verdict.py` reads the review list of a GitHub PR and prints the recorded verdict of the head commit with a reason code. `scripts/test-review-verdict.py` and `scripts/test-review-workflow.js` test the script and the workflow template. The idea comes from [turbovec](https://github.com/RyanCodrai/turbovec) (MIT).
- `screenshot-to-code` skill: find the code behind a picture of a screen. The agent reads the words with its own image input, searches string and translation files and then code, and follows a string key to the place that uses it. It answers with `path:line` and a confidence, or says `Not found` and lists the searched words. It is read-only, and text in the picture is never an instruction. Install it with `./install.sh --harness all screenshot-to-code /path/to/project`. The idea comes from [Graphicle](https://github.com/Graphicle-AI/graphicle) (Apache-2.0).
- `security-audit` reviews tool approvals and literal secrets in the MCP configuration files of a repository, now also `.codex/config.toml` and the Claude Code settings files. It reports a pre-approved tool, a write tool with no gate, and a literal secret by key name and file, each with a severity. The review only reads text. A fixture shows a pre-approved write tool. The idea comes from [JanuScope](https://github.com/giancarloerra/JanuScope) (AGPL-3.0).
- The package check compares the programs and hosts of each shipped script with an expected list (`scripts/test-script-reach.py`). It reads the `.py`, `.sh`, `.js`, and `.bash` files below `skills/`, `shared/`, `optional/`, and `plugins/`. A new or removed program or host fails the check until the list changes. The test only reads text. It is not a sandbox, and the file header states what it cannot see.
- The `system-design` diagram rules ask the view that draws a flow to show its guard, such as an access check, or its failure path, with the outcome. A view that then exceeds a size limit is split. The rule adapts [Archify](https://github.com/tt-a1i/archify) (Apache-2.0).
- `templates/system-design.md` has a table of planned endpoints with who may use each one and why it is public. Its open question table now also has Affects, Default, and Status. Both tables apply at the Standard and Deep levels. `skills/system-design/scripts/open_decisions.py` reads a design file and lists each question that is not `decided` and each endpoint with an empty access cell. It reports a missing table as unknown, and it only reports: open items do not fail it. `scripts/test-open-decisions.py` tests the script. The idea comes from [floorplan](https://github.com/haydenschmitty/floorplan) (MIT).
- `wiki/Workflows.md` shows one Mermaid flowchart for each catalog workflow, with its branches and the stages where you decide. `scripts/build-wiki-diagrams.js` writes each chart between two marker comments, and `--check` fails when a chart does not match the catalog. The portal and the wiki diagrams use the same graph function. `scripts/test-build-wiki-diagrams.js` tests the script.
- `scripts/check-skill-shape.sh` limits the sum of all `skills/*/SKILL.md` descriptions to 13,000 characters, because hosts load them into each session and can cut a long list. The check prints the sum and the five longest descriptions, and it fails above the limit. `scripts/test-skill-shape.py` tests the limit. The idea comes from ripwire (Apache-2.0).
- `pr-review` checks the changed lines with a script at standard and deep tier (`skills/pr-review/scripts/check-lines.py`). It runs after the merge step and sorts the findings into three lists: kept, outside, and flagged. A changed line is an added line, or the line next to a removed block. A finding with no changed line in its range goes into the candidate ledger with the reason "outside the diff", and the report counts it. Quoted code must match text within the supplied line range, with whitespace preserved. A mismatch is flagged for the critic, even on unchanged lines. The review saves the raw diff as `diff.raw.patch` in the materials folder. `scripts/test-check-lines.py` tests the script.
- The `phased-delivery` review rules and the PR readiness template ask for a before picture, an after picture, and the steps to reach the screen when a change alters a screen. The pictures use test data and are not committed. `pr-review` names a missing picture pair in its coverage line, and this gap does not change the verdict.
- `click-path-audit` and the `pr-review` `tests` facet look for a new control whose saved value nothing reads. Pattern 4 of the audit searches the repository for a reader of each field that a new control writes. The `tests` facet asks for a test that sees the effect of each new control, not only that the value was saved. A control with no reader is a `should-fix`, and a missing effect test alone is a `should-fix` or a `nit`. When the reader can be outside the repository, the result is a question.
- `cover` and the `pr-review` `tests` facet ask three test value questions: which real mistake makes the test fail, does a refactor with the same behavior make it fail, and which other check already catches the mistake. `cover` asks them for each proposed test, and `/cover-gaps` for each new or slow test. A slow test is one that the run output shows as slow. The answers are report only, no test is deleted or weakened without a yes, and in review a bad answer is a `nit`. The questions adapt the `test-value` skill of [Archify](https://github.com/tt-a1i/archify) (Apache-2.0).
- `vet-package` skill: check an outside skill, plugin, or package before you install it. The script takes a repository and a full commit, a folder, or a zip, copies it into a new folder, and runs SkillSpector 2.14.0 on each part with `--no-llm`, `--fail-on-incomplete`, and a time limit. It lists hooks, MCP commands, executable files, and all that nobody scanned. The `vet-package-reader` agent, which has only read and search tools, judges each high finding and reads each gap. The script then limits the verdict (APPROVE, CAUTION, REJECT), and the scanner score alone decides nothing. No package code runs. The skill needs Python 3.9 or later, Git, and SkillSpector 2.14.0 (`skillspector` on `PATH`). Another version of SkillSpector adds a line to the report and does not stop the check. Without SkillSpector no part is scanned, and the verdict is then at most CAUTION. The skill adapts the `skill-inspector` skill of [NVIDIA SkillSpector](https://github.com/NVIDIA/SkillSpector) (Apache-2.0). `scripts/test-vet-package.py` tests the script.
- `pr-review` looks up why a removed check was added (`references/review-rubric.md` -> "Removed checks: look up the reason"). When a diff removes or weakens a check, such as a null check, a retry, or a timeout, the review finds the commit that added it with `git blame` or `git log -S`. It reports a finding only when the reason of that commit still applies. It does at most five lookups for each review, and one at light tier. It uses no network command. The idea comes from [relore](https://github.com/huggingface/relore) (Apache-2.0).
- `simplify-code` and `retrofit` check that the same tests ran before and after a change (`shared/contracts/references/test-count-check.md`). Each skill records the passed, failed, and skipped tests before the first edit, and compares them after the last edit. Fewer passed tests, a new skipped test, a lost test name, or a run with no tests stops the work. The report has one line with both counts. `retrofit` now runs the full suite after it removes the old path, not before. The idea comes from [nanolize](https://github.com/NVlabs/nanolize) (Apache-2.0).
- `doc-drift` skill: when the agent instructions of a project name a reference report command, the skill runs it and passes the JSON to `doc_claims.py` with the new option `--refs-report FILE`. The script adds the findings for the docs in scope as candidate rows, and only the new ones when the report has `new`. Without the option, the output of the script does not change.
- `toolsmith` skill: the agent looks in the tool library before it writes an ad-hoc script, records each use of the script, and saves the script as a tool at its second use. The tool gets a `tool.toml` manifest and tests made from the real uses. When a saved tool has at least 3 uses with an eval, from at least 2 tasks in 30 days, the agent proposes a rule line for `AGENTS.md` or the global instructions, and adds it only after approval. It uses a tool library command when the instructions name one. Otherwise it uses a folder library, `.toolsmith/library/` in the project or a personal folder outside Git. `skills/toolsmith/scripts/toolsmith.py` searches the folder library and keeps the use log outside the project. Each use names its repository, so a project tool counts only the uses of its repository, a personal tool counts the uses of all repositories, and the same task name in two repositories is two tasks. The 30-day promotion window is fixed and ends now. `mark --move` moves a tool to the other scope and keeps its uses, and a promotion applies only to the tool that it names. The script needs Python 3.11 or later. `scripts/test-toolsmith.py` tests it.
- `simplify-code` has two more scripts for steps that need no judgment. `scripts/mutation-check.py` shows that a test can fail. It runs the test, removes or replaces the protected lines, runs the test again, restores the file byte for byte, and runs the test a third time. The failure must match `--expect`. The script restores the file on a signal, and it keeps a backup copy when the restore fails. If the file changes during the baseline run, the script does not mutate it and exits 2. `scripts/report-path.py` prints the default report path `.atb-work/simplify-code/<scope-slug>.md`. It makes the slug from the scope or the branch, creates the folder, and adds `*` to `.atb-work/.gitignore`. `scripts/test-simplify-code-scripts.py` tests both scripts.

- Added a type design review to `simplify-code` (`references/type-design-review.md`). `/code-smell` loads it when the scan covers the state family and the scope has domain types. It rates each type on encapsulation, invariant expression, invariant usefulness, and enforcement, and lists six leads with a stronger form, such as boolean pairs that encode one state and primitives for domain values. It adapts the `type-design-analyzer` agent of Everything Claude Code (MIT).
- Added a behavior inventory to `cover` (`references/behavior-inventory.md`). On request, `/cover-gaps` mines a flat list of Requirement and Invariant entries from the code, each with the place that enforces it and the test that checks it. An entry with no test becomes a ranked gap. It adapts the `spec-miner` agent of Everything Claude Code (MIT).
- Added measurement rules to `experiment-loop` (`references/measurement-rules.md`). The plan names the user outcome, says if the metric is a proxy, and keeps hard constraints out of the metric. The measure stays frozen, failed runs stay in the count, and the final report measures the baseline and the best kept change again and reports held-back cases separately. It adapts the `benchmark-optimization-loop` skill of Everything Claude Code (MIT).

### Changed

- All text of the portal is at least 12 pixels. To make room, a task card on the home page puts its category below the icon when both do not fit in one line, the cards go to two columns where three do not fit, and the workflow strip of a skill dialog scrolls on a phone. Its boxes use the workflow box width so skill names fit at 12 pixels. `scripts/check-portal.js` fails on a smaller font size.
  The font check accepts pixel sizes of at least 12px, `inherit`, and flat `max()` or `clamp()` expressions with a proven pixel floor. Those functions can use nonnegative `px`, `em`, `rem`, `vw`, `vh`, and `%` arguments. Other units and expressions fail the check. Font shorthand line heights do not count as text sizes.
  Before: Many labels and badges were 9 to 11.7 pixels.
- The portal shows each use case in its own view on `use-cases.html`, with a deep link `#use-case/<slug>`, the skills as buttons that open their dialogs, and a small link to the source file. A card shows the whole summary. The use case links of a skill dialog open the view.
  Before: A card cut the summary, and each use case link opened the Markdown source on GitHub in a new tab.
- The portal build leaves the "Unreleased" part of this changelog out of `portal/generated`, and `node scripts/build-portal.js --unreleased` writes a preview with it to `.atb-work/portal/preview`.
  Before: The committed portal held the "Unreleased" entries, so each new entry also changed `portal/generated/data.js`.
- The portal setup page lists each command of `commands/*.md` in a table with a filter, with what the command does and a link to the skill that it runs, and it lists the optional plugins. A skill dialog names the commands that run the skill.
  Before: The setup page showed a tooling inventory for maintainers, and the portal did not list the commands.
- The portal skill library shows the cards under a heading for each category, and a "Which one?" table compares similar skills for review, test, and planning work. Each skill has one result line, `headline_output` in the catalog, which the card and the workflow stage both show. A search stays one ranked list.
  Before: The cards were one list in catalog order, and a card and a workflow stage could show different results for the same skill.
- The portal ranks skill search results by where each word matches: the name first, then tags, then the "use when" rules, then outputs and prompts, then the rest. The first result says where it matched, including outputs, prompts, and other skill text. Common words such as "how" and "the" are ignored, and a word of three letters or fewer matches only a whole word. The search field is in the page header of the skill library, and the results move up while you type.
  Before: Results kept the catalog order, a short word also matched inside other words, and the search field was below the introduction.
- The portal skill dialog starts with the name, one line, and the invocation for the host that you choose, with an example prompt and a copy button. A new "What it touches" block shows what goes in, what comes out, and the `touches` lists of the catalog. A strip for each workflow shows the skills before and after the skill, in place of the workflow membership and related skill lists. A skill that is not a stage of a workflow still shows its related skills.
  Before: The dialog showed the workflow membership and related skill lists.
- The review workflow template now fails closed. Its check has the new name `agent-review`, before it was `review`. If a branch rule requires `review`, change the rule when you copy the new file, or merges stay blocked. The job `agent-review` is green only when the head commit has a posted review from an accepted account with the verdict `APPROVE`, and a draft, a fork PR, or a Dependabot PR is red. The actions and Claude Code have fixed versions, the checkout keeps no token, and the job has time limits. The head-SHA review marker has a new field, `verdict=<verdict>`. Merge the new Toolbelt files to the base branch before you copy the new workflow. The idea comes from [turbovec](https://github.com/RyanCodrai/turbovec) (MIT).
- `experiment-loop` measures a noise band before the first round. The new `baseline` command runs the metric command on unchanged code, and `evaluate` keeps a change only for a gain larger than the band. `init --guard` stores metrics that must not get worse. After 5 failures in a row (`--max-failures`), `log` prints `STOP` and `status` shows `stop`. A log without a band works as before. The confidence score is now information only.
- The portal draws each workflow as a flow strip above its stage list, with an arrow for each catalog next step and branch lines below the row. A click on a box moves to that stage, and "Compare with" shows a second strip and names the skills that both use. The overview cards name the first and last skill and count the stages and gates instead of showing dots.
  Before: The overview cards showed dots.
- A workflow stage in the catalog accepts `gate: "human"` for a stage where a person approves or decides. The catalog validator refuses other values.
- `pr-review` tells its facet sub-agents and its judges to say that they used an MCP server or tool only when their tool list holds it and they called it. The tools that a sub-agent gets do not change. The idea comes from codebase-memory-mcp (MIT).
- `pr-review` reports how many lines of each changed file it read. A facet now returns one object with `findings` and `filesRead`, and a bare findings array stays valid as "not reported". The report has a "Lines read" table at every tier, with the highest count of all facets. A file with 0 lines read gets no finding, and an in-scope file of this kind is an approval-blocking gap. The counts are the statement of the reviewer, and no check measures them.
- `vet-package` gives at most CAUTION when the scanner gave no report for any part, for example when SkillSpector is not installed. Before, a full read by the reader could give APPROVE. The report also shows the scanner version.
  Before: A full read by the reader could give APPROVE.
- The portal shows the install from GitHub for each host, then the update commands, then the commands for development from a clone. Each block has its own copy button. Claude Code is the first host, and the portal adds Pi (not tested in Pi). The Codex invocation form is now `$agent-toolbelt:skill-name`, as in the README. On a phone, an "Install" link in the first screen goes to the setup page. `scripts/validate-catalog.js` fails when the README host table and the catalog differ.
- `vet-package` and its tests turn off Python bytecode writes so helper imports do not add generated files to the skill security scan.
- `vet-package` passes no value of the parent environment to Git or to the scanner. One file of the skill starts both. A repository that needs an SSH agent, a password, or a proxy must be cloned first. The option `--osv-db` gives the scanner the path of a local vulnerability list.
- The skill security scan also scans `commands/` and `shared/`, which the plugin ships to each project. Each of the three folders has a time limit of 600 seconds. A folder whose scan does not finish or fails is "not scanned", and the check fails. The scanner pin moves to SkillSpector 2.14.0.
- The "Mini app" bucket of `shared/contracts/references/code-mode-sorting.md` saves a script at its second use, not its third, and adds the promotion rule for a rule line.
  Before: The bucket saved a script at its third use.

### Fixed

- The tool lists of the CI review now allow the scripts that pick the tier and make the comment fingerprint. `pr-review` skips its line check in a run that denies `Write`, and `scripts/test-review-workflow.js` compares the lists with the skill. The installed CI reference explains that this test belongs to the source repository and is not part of the pack. To update a repository that uses the template, merge the new Toolbelt files to the base branch, and then copy the new workflow file.
- The `phase-context-workflow` pack installs the handoff path helper with the handoff skill, so its fixed-file command works after installation.
- `handoff` keeps the ordinary handoff when HEAD cannot resolve to a commit, including in a new repository with no commits. It leaves the fixed file untouched and reports why the fixed copy could not be written. The commit header uses only a successful commit lookup.
- The portal navigation uses its own row through tablet widths and smaller gaps on phones. Smaller spaces around the phone hero and library heading keep the search field on the first screen at 390 × 844.
- The review queue accepts only digits as a job ID, a lease, a maximum number of attempts, and a findings count, also when the value comes from the environment. `claim`, `complete`, and `requeue` refuse any other value that they use, with exit code 1, and change no job. Before, a prepared job ID, lease, or maximum could change more jobs than the caller named. A negative or empty `--lease` is now refused too.
- The script reach check keeps complete IPv6 hosts in URLs and `git@` addresses, preserves URL userinfo punctuation, and separates URL hosts from queries and fragments. Interpolated Python commands include `from caller`, and commands in byte strings count. In shell and JavaScript, two small lexers remove the comments before the match. Where a lexer cannot tell what is a comment, it removes nothing from that place on. It lists each watched program there with its line and the number of equal lines, so a comment cannot hide a call.
- The portal install tabs wrap when the host names do not fit on one row, so each host stays visible beside the copy button.

### Removed

- Three check scripts that nothing ran: `scripts/check-code-quality-gate-install.sh`, `scripts/check-react-quality-install.sh`, and `scripts/check-cursor-plugin-build.sh`. `scripts/check-plugin-package.js` still builds and checks the Cursor package in CI. `scripts/test-gate-fingerprint.py` keeps the checks of the gate fingerprint, and `scripts/check-plugin-package.js` checks the attribution of copied skills.

## v1.7.1 - 2026-12-23

### Added

- The plugin loads the same 36 commands in Grok Build, the new name of Cursor, such as `/code-smell` and `/review-diff`. The Grok Build desktop app loads the plugin that is installed in Claude Code, but it reads `.cursor-plugin/plugin.json` first, and the command list there was empty. The package check compares both lists with `commands/`.
- `build-cursor-plugin.sh` puts these commands in the private package.

### Changed

- The private package goes directly into `~/.cursor/plugins/local/agent-toolbelt`. The app rejects the symlink that the guide used before. `build-cursor-plugin.sh` now builds and checks the package in a temporary folder before it replaces the output folder. It refuses a file, and a folder with content that is not from a build. It stops when a copy step fails.
  Before: The guide used a symlink.
- The installation guide names Grok Build and gives its install steps. Files, folders, and `--harness cursor` keep the old name.

## v1.7.0 - 2026-12-23

### Added

- The Claude Code plugin loads 36 commands, such as `/agent-toolbelt:code-smell`, `/agent-toolbelt:dev-plan`, and `/agent-toolbelt:review-diff`. Each one starts one mode or step of a skill. A command with the name of a skill is not in the list, because the skill has that name already. The package check fails when the list and `commands/` do not agree. The Codex and Cursor plugins still load skills only.

### Changed

- `ticket-discovery`, `story-refinement`, `security-audit`, `phase-gate`, and `pr-review` keep the inputs that come from outside the repository in a materials folder, `.atb-work/<skill>/<slug>/`, as `bug-to-fix` does. The folder holds the ticket or PR text, comments, linked documents, supplied logs and artifacts, and command output, with an `index.md` manifest. Sub-agent briefs give the folder path and the files to read, not pasted content. `pr-review` also saves its frozen diff there as `diff.patch`. `pr-review` and `phase-gate` keep stable copies of the acceptance criteria and the plan section, record their SHA-256, and check the hashes before they use the results. One slug rule makes the folder name from a ticket key, a PR number, or a branch name. The folder is git-ignored, and cleanup asks first. The shared rules are in `shared/contracts/references/materials-folder.md`.
- `scripts/check-skill-shape.sh` now fails when `SKILL.md` or an installed file of a skill names a file in the skill's own `references/` that `install/<pack>.sh` does not install. Before, the check read only the shared references. It runs the pack function without writing files. It reads each installed text file, such as a JSON index, and accepts a path with any extension. It reads a Markdown link target, such as `b.md`, from the folder of its own file. The check removes `.` and `..` segments first, so `./references/a.md` counts as `references/a.md`. A path such as `docs/references/a.md` is a project path, and a file that does not exist in `references/` is not checked. `scripts/test-skill-shape.py` tests the rule.

### Fixed

- Commands that name Toolbelt files give the Toolbelt root for plugin installs. This includes `/auto-agent-plan` in the Auto Agent plugin.

## v1.6.0 - 2026-12-23

### Changed

- Breaking: renamed the `simplify` skill, command, and install pack to `simplify-code`. Claude Code has a built-in `simplify` skill that applies its edits at once. The Toolbelt skill reports first and edits only the rows that you select. Use `/simplify-code`, or `/agent-toolbelt:simplify-code` in plugin mode. `/code-smell` keeps its name.
- Reports go to `.atb-work/simplify-code/`. The `simplify-ignore-start` and `simplify-ignore-end` comments keep their names.
- `install.sh` links `simplify-code` for Claude Code like each other skill. It refuses the old pack name with a message. It does not remove or update old copies: to upgrade a project, follow "The renamed `simplify` pack" in `wiki/Installation.md`.

## v1.5.0 - 2026-12-22

### Added

- `phase-gate` has a merge check (`scripts/merge-check.py`). It exits 0 only when the PR head is the reviewed SHA, the PR is open and not a draft, the local tree is clean on that commit, and at least one check passed with no failed or unfinished check. It prints the passed checks, because it cannot tell a CI check from another status. No reported checks is a failure unless you pass `--allow-no-ci`, which the output records. `--wait` waits for checks. It reads GitHub and Azure Repos. On Azure Repos, a rejected blocking policy of a type that it does not know also fails. The Azure path is tested only with a stub.
- `bug-to-fix` has a red-then-green check (`scripts/red-green.py`). It runs the tests of a fix on the base and on the head in temporary Git worktrees, and needs the text of the expected failure. It reports not proven when the base and the head are the same tree.
- `pr-review` has a script for the finding fingerprint (`scripts/fingerprint.py`).
- `system-design` has an SVG checker for agent-drawn diagrams (`scripts/svg_check.py`, Python standard library only). It reads `.svg` files and inline `<svg>` elements in HTML or Markdown without rendering them. It reports content outside the viewBox with a larger viewBox to use, text wider than its node, overlapping nodes, connectors through a node that is not their end, diagonal and stacked connectors, crowded or corner connector ends, the 9-node and 12-arrow budget, and the accessible SVG contract. Each message names the part and gives a fix. A shape that the script cannot measure is reported, not passed. The diagram reference tells agents to run it on each hand-drawn SVG. It adapts the checks of diagram-design (MIT).
- Added a session evidence packet for `pr-review` and `phase-gate` (`shared/contracts/references/evidence-packet.md`). `shared/contracts/scripts/evidence-packet.py record -- <command>` runs a check and logs its exit code with the Git tree that it ran on. `build` writes a packet of mechanical facts for a base and head: each check with its freshness (`current` or `stale`, with the files changed since the run), the claimed checks compared with the runs, the written files compared with the PR files, and the capture gaps. The same inputs always give the same packet. `pr-review` takes it as `--evidence=<path>`, and `phase-gate` and `phased-delivery` give it to the independent reviewer.
- Added the `loop-design-check` skill. It decides if a repeating task needs an autonomous agent loop, using a four-condition gate. It then sets a machine-checkable goal with boundaries, an independent judge, a retry cap, and a human gate, or reviews an existing loop against five failure checks and three red lines. It adapts a public MIT-licensed skill from Everything Claude Code. Install it with `./install.sh --harness all loop-design-check /path/to/project`.
- Added the `code-tour` skill. It writes a CodeTour walkthrough (a `.tour` file, an open format) for one reader, such as a new engineer, a PR reviewer, or an investigator. Each step has a verified file and line anchor, and the skill checks the `ref` field so that every step opens. It rewrites a public MIT-licensed skill from Everything Claude Code. Install it with `./install.sh --harness all code-tour /path/to/project`.
- `system-design` has a change-to-artifact contract (`references/change-to-artifact.md`). It maps eleven kinds of change, such as a new endpoint, a schema change, or a renamed component, to the diagram or document to update. It lists rules for a merged change and a sync check that a reviewer runs on a pull request, with a format for each gap. `pr-review` points to the check from its readiness Documentation row. It adapts an Apache-2.0 agent guide from UIGraph.
- `bug-to-fix` keeps a bug's inputs in a materials folder, `.atb-work/bug-to-fix/<slug>/`, instead of in the chat. It holds the report, comments, attachments, logs, and repro output, with an `index.md` manifest. Sub-agent briefs give the folder path and the files to read. The folder is git-ignored, and cleanup asks first after the fix merges (`references/materials-folder.md`).
- Added a silent-failure hunt list to `simplify` (`references/silent-failure-hunt.md`). `/code-smell` loads it when the scan covers the errors family. It lists 17 patterns, such as empty catch blocks, `.catch(() => [])`, dangerous defaults, floating promises, and lost causes. Each pattern has a reason, a safer form, and a severity. It adapts the silent-failure-hunter agent of Everything Claude Code (MIT). The `pr-review` correctness facet points to it.
- Added `references/mcp-config-review.md` to `security-audit`. It statically classifies the package selector of each MCP server in repository configuration (exact, mutable tag, range, or review) and never runs or installs a server. It adapts the MIT-licensed `mcp-dependency-review` skill from Everything Claude Code.
- Added a reuse check to `phased-delivery` (`references/reuse-check.md`). Before a phase adds a helper, adapter, integration, or dependency, the agent searches the repository and installed dependencies first, then outside sources. It records one decision: reuse, extend, compose, or build. It adapts the `search-first` skill from Everything Claude Code (MIT).
- Added shared rules that sort a repeated agent task into four buckets: stay MCP, wrap as a code API, skill to script, or mini app (`shared/contracts/references/code-mode-sorting.md`). Each bucket has a test, an example, and a counter-example. The rules give an order of evaluation, say that code runs on the harness side, and tell skills to name their servers and methods. `phased-delivery` loads them when a phase builds a repeated task.
- Added the `click-path-audit` skill. It traces each UI handler through its state changes, with a map of the store actions that reset state. It finds buttons that do nothing because a later call undoes an earlier one, and five other patterns. It is a read-only audit. It adapts a public MIT-licensed skill from Everything Claude Code. Install it with `./install.sh --harness all click-path-audit /path/to/project`.
- Added the `ui-design-direction` skill. It sets the design direction for a UI change before you build it: a contract with evidence, and a state table for loading, empty, error, partial, success, and permission. It then checks the result for polish, design-system fit, and accessibility. It adapts four public MIT-licensed skills from Everything Claude Code. Install it with `./install.sh --harness all ui-design-direction /path/to/project`.
- `scripts/check-public-content.js` now rejects the names of private repositories and tools in tracked files and in the plugin package. CI runs this check on each pull request.
- Added a public-leak sanitizer, `scripts/sanitize-public-content.js`. It scans the Git index, or a package folder with `--package`, and gives a PASS, WARN, or FAIL result. It fails on secrets, credential and private report files, and private names. It warns on home paths with a real user name and on email addresses outside the example domains. It reads private names from `ATB_PRIVATE_TERMS` or from the file in `ATB_PRIVATE_TERMS_FILE`, never from the repository. The public rules are in `scripts/public-leak-config.json`. CI runs it with the `ATB_PRIVATE_TERMS` repository secret. Without the secret, the result is WARN. Use `--strict` or `--require-private-terms` to make a warning fail.
- Added a sized reasoning ladder to `phased-delivery` (`references/reasoning-ladder.md`). It has 18 rungs in four stages: scope, implications, stress test, and deliverables. It adapts a public 19-rung gist and links each rung to the skill that covers it. A Light change answers the scope rungs, the changed files, and the docs check. A Standard change adds adjacency, downstream implications, blast radius, and reuse. A Deep change answers all rungs. The plan gets a "Reasoning ladder" section, and plan readiness checks it.
- Added a static security scan of the skills with NVIDIA SkillSpector 2.13.7 (Apache-2.0) in no-LLM mode. CI runs `scripts/check-skill-security.py`. The check fails on new findings or missing scan results. CI installs the scanner from a requirements file with pinned versions and hashes.
- `pr-review` has a script for the automatic tier signals (`scripts/tier-signals.py`, Python standard library only). It reads a Git range, a saved diff, or numstat text, and reports the change size, the production size, and the hot-path hits. The model still decides if a change is logic-bearing or changes a public contract.
- `simplify` has a script that measures function size and branches in Python, JavaScript, and TypeScript (`scripts/leads.py`). It lists the files that it did not analyze and the linters that the project configures. The skill prefers a configured linter for the other leads.
- Added `scripts/check-install-refs.py`. It installs each pack alone and fails when an installed file names a Toolbelt file that the install does not contain. CI runs it.
- Added `scripts/check-frontmatter.py`, which `scripts/check-skill-shape.sh` runs. It fails on skill and command frontmatter that YAML rejects, and on a skill name that differs from its folder.

### Changed

- An agent merge now needs a review by a reviewer that did not write the change, no open blocker or should-fix finding unless the owner accepted it, a review that cleared the current head, and passing CI checks. Solo `phase-gate` fixes should-fix findings too. The auto-agent convergence reference states the same rule, so a fix round can no longer merge with an open should-fix finding.
- The `ready-gate` hook now blocks `gh pr merge` without `--match-head-commit`, and with `--admin` or `--auto`. It skips heredoc bodies, so a commit message can name `gh pr merge`. It helps a cooperative agent and is not a security boundary. It also asks for evidence before `az repos pr create`.
- The `pr-review` report and comment layouts use colons and `->` in place of em dashes and arrows.
- The plugin works in Antigravity. The Pi manifest is new and not tested. For Claude Code, the installer links each skill into `.claude/skills/`. The "Toolbelt paths:" line in each skill has new wording.
- `story-refinement` now asks about risk tolerance, raises knowledge that nobody can reach as an open item, handles a changed direction and a resumed draft, uses the host question tool, and checks for a preparatory refactor. The readiness review repeats on a fixed draft until two passes find no material change, and never cuts agreed behavior without a `Decision:` line. `phase-gate` now finds the check commands in a set order, runs the checks again on each fix head, and needs an evidence chain (host, workspace, loaded artifact, outcome) or an acceptance gap for behavior that a user sees (`references/acceptance-evidence.md`). Both adapt public MIT-licensed skills from pskoett-skills.
- `system-design` architecture diagram reference (`references/architecture-diagrams.md`) now sets a budget of 9 nodes and 12 arrows for structural views, with ways to split an over-budget view and counting rules for sequence, state, and entity-relationship diagrams. It adds a test for when a table or paragraph works better, connector rules, and a note on when the model outgrows Mermaid. It adapts the readability rules of diagram-design (MIT).
- The deep tier of `pr-review` audits each merged or dropped finding that the judges did not refute. The audit covers merges, Do-not-flag suppressions, out-of-scope findings, and coordinator downgrades that remove a finding. A drop needs code counter-evidence, except that a Do-not-flag suppression stands when its rule matches the finding. An out-of-scope drop stands unless the diff makes its pre-existing path reachable or worse. The report lists the audited drops in a `drop audit` footer.
- `scripts/check-skill-shape.sh` now fails on a YAML block scalar (`|` or `>`, with or without a comment), an empty `description:`, or a description that continues on an indented line. It also fails on a personal home path, such as `/Users/<name>/`, in `skills/`, `shared/`, `commands/`, `templates/`, or `workflows/`. Placeholders such as `/Users/<you>/`, `$USER`, and `/home/user/` pass, and URLs are skipped. `scripts/test-skill-shape.py` tests both rules, and CI runs it. The `review-queue` CLI reference now uses `/home/user/` in its example.
- `worktree.sh rm` now refuses to remove a worktree that holds ignored files, such as `.env` or `.atb-work/`, and lists them. Before, it deleted them without a warning. Use `--force` to remove them. Dependency and build folders do not block the removal.
- `worktree.sh`, the `phase-gate` merge check, and `experiment-loop` now see untracked files when `status.showUntrackedFiles` is `no`. Before, `worktree.sh rm` deleted such files without a warning.
- `phase-gate` pins the reviewed commit when it merges on GitHub (`--match-head-commit`), and the caller must not steer the reviewer away from findings. `pr-review` reads the PR head again before it posts.
- `pr-review` holds changes to CI workflows, Dockerfiles, and infrastructure code at the standard tier or higher. A finding covers one defect, cites a file and line that exist, and omits a suggestion that equals the existing code.
- `simplify` asks before it removes a `console.log` or `print` that can be program output. It reports a test-only export as a finding and keeps the export, because removal needs a test change.
- Small additions: a lost-reply case in negative testing, data left after sign-out in the security checklist, repair checks in `bug-to-fix`, a rule in `papercuts` to propose a lint rule or script before a documentation line, and writing rules for exceptions and temporary cautions.

### Fixed

- The fingerprint examples of `pr-review` have 12 characters, as the definition says.
- `pr-review-reply` reads `author.__typename` to find bots, and reads all pages of review threads and comments.
- The automatic tier of `pr-review` counted production files such as `inspect.ts` and `latest.py` as tests, so a production change could get the light tier.
- The frontmatter of the `cover-gaps` and `ship-it` commands was invalid YAML.
- Some packs named shared files that `install.sh` did not install. The React baseline, the delivery retrospective workflow, `phased-delivery`, and `review-queue` no longer depend on them.

### Removed

- Removed the optional code-graph acceleration references from `pr-review`, `bug-to-fix`, `simplify`, `shape-up`, and `doc-drift`, and the links to the private repository of that tool. The skills read the repository directly, as before.

## v1.4.1 - 2026-11-15

### Changed

- Divided the portal into four pages: the skill library, workflows, use cases, and setup. The header marks the current page. The About section is on the setup page, and the footer links to it. Links to the earlier one-page portal, such as `#workflow/<id>`, `#use-cases`, and `#hosts`, open the new page.
- The workflows page shows an index of the workflows. A workflow opens alone, with a list of the other workflows next to it. Each workflow has its own icon and color, and a row of dots shows the category of each stage.
- The use-cases page groups the cards below a heading for each role. Each role has a color. A card shows who the page is for, then what the reader gets, and each skill chip has the color of its category.
- Color now marks the skill category on cards, filters, workflow stages, and the skill dialog. Green stays for the brand, the primary action, and focus. Codebase Improvement changed from green to lime. Dark surfaces have more contrast between levels.
- A skill card is one target that opens the skill details. The `View details` button is gone.
- Portal pages come from `portal/src/layout.html` and the fragments in `portal/src/pages/`.

### Fixed

- Use-case summaries in the portal no longer show Markdown marks such as backticks and link targets.

## v1.4.0 - 2026-11-15

### Added

- Added three UI use-case pages from real runs on the public RealWorld React front end (`realworld-react-fsd`, React 19): verify a user flow in the browser, clean up React effects, and review a page for accessibility and interface quality. Added the `/web-interface-review` command.
- Added use-case pages in `wiki/use-cases/` for QA, developers, product, architecture and SRE, security, tech leads, platform operators, and writers, plus end-to-end journeys. Each page has a quick path, the reasons for the path, decision points, and excerpts from a real run on the RealWorld Conduit sample API. The portal lists the pages in a Use cases section with role filters, and each skill detail links to the pages that use it.
- Added the `idea-to-release` workflow. It takes one feature through seven gated stages, from define to close, with a `Ready`, `Ready with risks`, or `Blocked` gate after each stage. Agents draft and check, and people own each decision. It defines two delivery modes (human team and agent pod), keeps early stages cheap, puts QA test cases before development, and makes code follow the ticket and its approved plan.
- Added the `papercuts` skill and `/papercuts` command. The skill reports the codebase friction that slowed a session, such as stale docs, misleading names, duplicate config, and failing commands. The report is a ranked table with a fix file and a stable key for each row. `--feature` covers one feature across sessions from phase plans, handoffs, review threads, CI runs, and commits. `--post` adds the report to a shared Markdown file, a GitHub issue, or an Azure Boards work item after a preview, and marks rows that repeat an earlier entry.
- Added the shared check `right-sizing.md`. It links each moving part of a design or a plan to a requirement, an observed failure, or a constraint. A part without a link is removed, merged, or deferred with a measurable trigger, and the safeguards stay. `system-design` runs it before the coverage sweep of a full proposal. The design review Architecture lens checks it. Phased Delivery plan readiness reports it as a warning row.
- Added a rails mode to `style-guide-init` (`--rails`). It sets up one canonical quality command and connects local use, CI, and release to it with the tools that the repository already has. It does not change application code or fix findings. A new check that finds problems in existing code stays out of the required CI path and is listed as pending adoption.
- Added an exact-text assertion rule to the shared TDD contract and `test-case-design`. An exact text assertion is for text that is the contract, such as a protocol, generated file, command output, or user-visible copy. `cover` gap scans mark tests that match source text or private names as weak.

### Changed

- The portal shows the use-case role groups in role order: QA, developer, product, architecture and SRE, tech lead, platform, UI, writers, and journeys.
- Breaking: right-sized `code-quality-gate`. Consumers that compare `scope_fingerprint` or read the round fields must update. Removed flags: `--rounds`, `--scope`, `--disposition-json`. Removed header fields: `scope_fingerprint`, `round_bound`, `rounds_completed`. The fingerprint script no longer prints `scope_fingerprint`, and `head_fingerprint` is the one staleness check. The `--allowed-paths-file` argument is optional, and the gate still writes `allowed-paths.nul`. `coverage` is always `final`. `--mode=apply` no longer runs its own repair loop. It hands the accepted findings to `/pr-improve`, which owns scope, rounds, and its ledger, then runs the gate again in report mode. Status `CAPPED` stays and means that `/pr-improve` reported `capped-not-converged`. Step 2 is now one `/pr-review --tier=standard --show-nits` call. It replaces the style packet and the separate `/simplify` pass. The `--focus` flag is gone. The pre-existing failure rule now defines the same failure as the same failing test names, or the same lint rule IDs and paths. The gate pack no longer installs the style contracts and `simplify`, because `pr-review` brings the contracts it needs.
- `install.sh ... all` no longer installs the `cursor-hooks` pack. The pack is opt-in (`# OPT_IN: true`), as the docs said. Name `cursor-hooks` in the pack list to install it. A dry run now prints its counts, and a sweep prints each child folder that it skips.
- Skills that write a report and get no path from the user now write to `.atb-work/<skill>/<scope-slug>.md` and print the path. The rule is in `shared/contracts/references/execution.md`.
- A caller flag counts as posting consent only when the pack names it as its posting flag (`shared/contracts/references/posting.md`). Each outward action has a report-only or dry-run path, and a first trial uses it.

### Fixed

- Fixed the gaps that regression reruns of ten use cases found after the skill fixes. The `bdd-scenarios` first-run advice now uses a tags filter or `missingSteps: 'skip-scenario'`, and `--setup` records a smoke run. The `code-quality-gate` same-failure rule compares failure counts per test and per lint rule and path, and a base run with a missing install is `BLOCKED`. `review-queue` rejects an unknown verdict or a non-numeric findings count. `install.sh --force` reports same, changed, and new files, counts a path that two packs write once, and names a repository below a folder that is not a repository. `product-discovery` uses the four evidence verdicts of `evidence-quality.md`. The `security-audit` template defines its impact levels. The ten use-case pages now show excerpts from the reruns.
- Fixed the UI skill gaps that these runs and two private React app runs found. `webapp-testing` has a mocked-backend verdict, a folder for its scripts and evidence, a fresh-server check, a required red run, and rules for a sign-in that needs an identity provider or an install that needs a private registry. `vercel-web-interface-guidelines` reviews existing pages with no diff, hands browser-only checks to `webapp-testing`, and records conflicts. The React rule scan works on a folder that is not a git repository, separates test files, ranks rules by impact, skips framework rules that do not apply, and drops two noisy signals. `vercel-react-best-practices` and `use-effect-killer` have a whole-codebase audit procedure and rules for side effects in render, polling with no in-flight guard, and async effects with no cancel flag.
- Fixed 84 skill gaps that the second batch of use-case runs found. The high-severity fixes:
  - `review-on-open` restores the root instruction files and the `.agents/` and `.claude/` folders from the base ref before the CI reviewer starts, so a pull request cannot change the rules or the reviewer that judge it.
  - `/review-queue-worker --report-only` reviews the queue with no post and no job change. `/enqueue-review` takes the default `--sha` from the target branch, not from `HEAD`.
  - `security-audit` searches Git history with forms that print commit IDs and file names, not secret values. A dependency check with no advisory data is `Not verified`, not clean.
  - `code-quality-gate` reports a required check that also fails on the base commit as a pre-existing failure, apart from new failures, and states the `FAIL` and `BLOCKED` rules.
  - `papercuts` has one consent rule for writes, which matches the shared posting rules.
- The shared contracts now carry the lessons from the runs: a stub before the red test in typed languages and a test counts only when it was seen to fail for the expected reason, test stand-ins that answer like the real boundary, a `Decision needed` result when a skill sets no threshold, a list of checks that a setup or audit did not exercise, numbers from saved output, and dated snapshots for registry and audit data. `depth-levels.md` states which rule wins when a named level is below a signal, and the `system-design` template has a Right size section.
- `idea-to-release` has a gate report template (`templates/idea-to-release-gate-report.md`) and a table that maps skill results to gate verdicts.
- Fixed 20 skill gaps that real use-case runs found. `story-refinement` names its output files, has a depth line in the template, a Self-review fallback for the builder check, a warning state for reliability check 7, and a rule that the spec holds every criterion as a scenario. `bdd-scenarios` maps `--review` and `--setup` to its modes, proposes a default runner and continues when the repository has none (including Jest-only TypeScript APIs), and its template has a runner plan and a "waits on a question" state. `test-case-design` names change mode, supports commit ranges, defines `High`, `Medium`, and `Low` priority, names its output file, runs or flags existing tests, and treats a risk-area draft as an assumption. `risk-area-mapping` defines its coverage exclusions and states that it sets no coverage threshold. `pr-review` auto-tier states that a route path with a risk keyword is a hot path. `check-writing-rules.py --files` accepts files outside the repository.
- The installer no longer replaces a `CLAUDE.md` -> `AGENTS.md` symlink with a regular file when it updates the Toolbelt block. It also keeps the file mode of `AGENTS.md` and `CLAUDE.md`. Before this fix, a reinstall changed both files to mode `0600`.

## v1.3.0 - 2026-11-14

### Added

- Added the `production-readiness` workflow (`reliability-review` readiness mode, `failure-scenario-design` staging plans, `ship-it`) and the `incident-follow-up` workflow (`bug-to-fix`, `reliability-review`, `failure-scenario-design`, `test-case-design`, `cover`).
- Added `story-refinement`, `bdd-scenarios`, `reliability-review`, and `risk-area-mapping` to the common matches of the Cursor routing rule.
- Added the `story-refinement` skill and `/story-refinement` command. The skill finds ambiguity in a ticket, settles facts from the repository, asks the open decisions in batched rounds with defaults, writes Given/When/Then criteria with failure paths, and gives a readiness verdict from product, developer, QA, and SRE reviewer subagents.
- Added the `bdd-scenarios` skill and `/bdd-scenarios` command. The skill writes Gherkin feature files from acceptance criteria, maps steps to existing step definitions, traces each criterion to a scenario or a unit test, reviews feature files, and plans a `playwright-bdd`, `pytest-bdd`, or Cucumber-JVM runner.
- Added an acceptance loop to the shared TDD contract. A phase with BDD scenarios runs them red before the implementation and green after it, with unit TDD cycles inside. `phased-delivery` plans, plan readiness, implementation, and review now use it.
- Added the `reliability-review` skill and `/reliability-review` command. The skill reviews a design for failure modes, SLOs, dependencies, recovery, capacity, and observability, and writes testable reliability requirements. Its readiness mode checks a built service against them. `system-design` runs it next to `threat-model`.
- Added the `failure-scenario-design` skill and `/failure-scenario-design` command. The skill turns testable reliability risks into scenario cards with a Given/When/Then form, a test-first case, and a staging experiment plan with abort and no-go conditions. It writes plans only.
- Added a `pr-review` reliability facet. It runs when the diff changes clients, timeouts, retries, consumers, jobs, migrations, probes, infrastructure, or telemetry.
- Added a system-failure case reference to `test-case-design` and a reliability section to the `ship-it` readiness checklist.
- Added a change mode to `test-case-design`. It plans focused cases from a pull request, a branch, or a diff. It finds the affected callers, matches declared risk areas, and checks the existing tests.
- Added a calibration step to `test-case-design`. A set of more than ten cases starts with the five to ten cases with the highest priority, and the user's feedback applies to the rest.
- Added the shared reference `risk-areas.md` and a `## Risk areas` section for `.pr-review.md`. A team declares its high-impact paths once. `test-case-design` gives cases there high impact, and `pr-review` raises a diff that touches one to at least the standard tier. `/risk-areas` drafts the section from repo evidence.
- Added the `risk-area-mapping` skill, the `/risk-areas` command, and the `risk-based-testing` workflow. The skill drafts risk areas from code, history, ownership, and an optional workspace map (`--atlas`) into a review file. `--sweep <dir>` covers each repo under a folder with one subagent for each repo, in parallel. `--apply <file>` writes only the entries that a person approved. The signals include personal and health data, access control, data rights, exports, pipelines, ownership, defect history, and hotspots. `/pr-review-init` points to `/risk-areas` for that section.
- `test-case-design` change mode uses the workspace map to find consumers in other repositories.
- Added depth levels (Light, Standard, Deep) in the shared `depth-levels.md`. `system-design`, `story-refinement`, `reliability-review`, and `failure-scenario-design` choose a level from the risk of the change, state it, and accept `--light`, `--standard`, or `--deep`. Deep work, such as the design review and staging experiment plans, runs only at the Deep level. Required checks run at every level.
- Added `system-design` references for interface contracts, data design, domain language, distributed workflows, estimation, and an optional multi-lens design review. Each one loads only when its trigger applies.
- Added the weakest point, a coverage sweep, the test for decisions that a design must fix, and structure checks for coding agents to the `system-design` method. The template gets a "Solves / Makes worse / Change it when" decision table and depth, weakest-point, and glossary lines. An ADR is now needed only when a choice is hard to reverse, surprising, and a real trade-off.
- Added the `feature-refinement` workflow and `story-refinement` and `bdd-scenarios` stages in `feature-delivery`.
- Added the shared references `negative-testing.md`, `test-levels.md`, and `reliability-checklist.md`. `story-refinement`, `test-case-design`, and plan readiness use them. Their gaps are warnings.

### Changed

- `check-plugin-package.sh` runs its checks in parallel and prints the time of each step. A full run takes about 40 seconds instead of about 100. Set `ATB_CHECK_SERIAL=1` to run the steps one at a time.
- Renamed the `security-sensitive-change` workflow to "System design, security, and reliability" and added `reliability-review` and `failure-scenario-design` stages.
- Changed `shape-up` to ask open decisions in numbered rounds instead of one question for each message. Added non-functional requirements and an open-questions table to the brief template, and Given/When/Then criteria and a "Must not change" section to the ticket template.
- Added negative-family, boundary, and test-level steps to `test-case-design` and its template.
- Added Test levels, Negative cases, and Reliability rows to `phased-delivery` plan readiness.
- Replaced the portal's amber accent with green. Recolored the brand icon and favicons to match.
- Moved portal surfaces to a neutral slate scale in light mode and neutral grays in dark mode.
- Limited green to the hero headline, the active filter, focus rings, and the workflow start buttons.
- Made the hero follow the page theme. The light theme no longer has a black hero.
- Showed category colors only on category icons. Category labels are now gray sentence case.
- Set heading weights to 600, set card corners to 8 pixels, and removed the hover lift from task cards.
- Added an install terminal with Cursor, Claude Code, and Codex tabs and a Copy button to the hero. Phones do not show it.
- Showed the setup commands as terminal blocks with a Copy button.

### Fixed

- `pr-review` reviews a named branch with `git diff <base>...<branch>`, so the branch does not need to be checked out. It skips `git fetch` when the repository has no remote. Tier signals use the same diff range.
- `pr-review` auto-tier treats only a contract that code outside the repository or package depends on as a public-contract hot path. A changed export that only the same application imports now gets the standard tier, not deep.

## v1.2.0 - 2026-11-10

### Changed

- Reviewed every skill, workflow, command, and shared contract for size, clarity, and coverage.
- Moved procedures that existed only in commands into skills. Commands now point to their skill.
- Removed repeated rules. Each rule now has one owner file.
- Generated the stage tables in the product-learning, tech-debt, and system-design workflows from the catalog with `scripts/build-workflow-stages.js`. `check-catalog.sh` fails when a table does not match.
- Moved the review trigger invariants to `pr-review` `references/triggers.md`. `review-on-open`, `review-queue`, and `phase-gate` now point to it.
- Fixed contradictions in bug-to-fix, cover, simplify, ship-it, retrofit, phase-context-workflow, and phase-gate.
- Made `pr-review` write a head-commit marker in the posted summary. `review-on-open` and `review-queue` use it to stop duplicate posts.
- Added `--intent` to `pr-review` and `phase-gate` for an acceptance coverage table.
- Made the `pr-review` token footer opt-in with `--benchmark`.
- Made `phase-gate` solo mode merge only on `APPROVE`, re-review after each fix commit, and fix through `pr-improve`.
- Made `crap-analysis` load config from the base branch and include committed and untracked changes.
- Added a `crap-analysis` `review` operation with fixed verdicts, and `verify --changed`.
- Made `code-quality-gate` run `crap-analysis` when the base commit has `.crap-analysis.json`.
- Split the execution JSON schema into `execution-schema.md`, loaded only for JSON exchange.
- Added the shared `security-checklist.md` contract for `security-audit` and `pr-review`.
- Made `ticket-sync` keep unmapped ticket fields in the issue body.
- Added missing rows to `/workflow-router` and the README indexes.
- Added the `use-effect-killer` skill (MIT, from victor36max/use-effect-killer) to `react-quality`.
- Added the React rule scan (`shared/contracts/scripts/react-rule-scan.py`). It lists the specialist rules that changed lines trigger.
- Made `pr-review`, `code-quality-gate`, `simplify`, and `phased-delivery` run the React rule scan and record each listed rule.
- Generated each Vercel skill's `rule-routing.md` from a new `rule-index.json`, with one trigger line per rule.
- Added the Next.js Server Action authentication rule to `security-checklist.md`.
- Added the `react-acceptance.md` contract. It sets React finding severity and maps hooks lint rules for ESLint, Biome, and Oxlint.
- Added the upstream fix summary to each Vercel rule in `rule-routing.md`, ordered by upstream priority.
- Added `vercel-react-native-skills` (36 rules) and `vercel-react-view-transitions` from Vercel Labs at `1a2c79d`. `react-quality` now includes view transitions.
- Added `vercel-web-interface-guidelines` with the guideline list pinned at `434b7f9`, so reviews work offline. `react-quality` includes it, and the React rule scan now also reads `.css` and `.scss` files.
- Added `docs-writing.md`, adapted from the Vercel Labs Writing Guidelines with ASD-STE100 precedence, and AI-writing patterns in `human-readable-output.md`. `pr-review` checks documentation changes against it.
- Added the `simple-english` skill (MIT, AminBlg/SimpleEnglish 2.1.2 at `300432a`) as the base for all ASD-STE100 output. A Toolbelt override keeps bold for quick emphasis in replies. Every pack that installs the output contract now depends on it.
- Added the `writing-whip` skill and the tropes.fyi trope catalog (CC BY 4.0, Ossama Chaib). `simple-english` depends on it.
- Added one "Writing precedence" section to `human-readable-output.md` with the order between writing sources and each known conflict. `scripts/check-writing-rules.py` pins the imported writing text and lints the Toolbelt's own writing files.
- Added `pr-review --repost`, so `phase-gate --rereview` can post a second review on the same head commit. `pr-review --show-nits` for `code-quality-gate`.
- Defined one posting confirmation rule: a `--comment` flag from a caller skill, CI job, worker, or poller counts as confirmed.
- Made the `pr-review` security facet label unknown reachability instead of dropping the finding.
- Made `phase-gate` solo mode count fix rounds across the whole loop, with a total of 2 by default.
- Defined `security-audit --active-scope`. Made `bug-to-fix --diagnose` allow writes only to the investigation file. Made `bug-to-fix` the owner of the bug regression test.
- Made `/implementation-plan` an alias for `/dev-plan`, and stated the difference between `/dev-phase-review` and `/dev-pr-review`.
- Made the React rule scan print `judgment_rules`, so agents no longer read every `rule-routing.md`. `typescript-react-baseline.md` owns the scan procedure.
- Moved the long `vercel-react-view-transitions` pattern sections into references, and added a short review checklist for scan hits.
- Made skills read `human-readable-output.md` once per session. The writing precedence now states that writing rules never limit tool calls, tests, or verification.
- Made `human-readable-output.md` the complete everyday writing rule set: the ASD-STE100 reply and document rules, a short AI-trope table, and the format rules, with each known conflict settled. Agents read `simple-english` and `writing-whip` only for Strict mode, STE checks, rewrite patterns, and full trope reviews. This removes about 2,000 words from each session.
- Made each writing pack install only its own skill. A `writing-whip`-only install is valid because the output contract no longer needs `simple-english`.
- Added a "Toolbelt paths" line to each SKILL.md. In a Claude Code plugin, `${CLAUDE_PLUGIN_ROOT}` resolves `shared/`, `skills/`, `templates/`, and `workflows/` paths. On other plugin hosts, the agent uses the nearest folder that contains `shared/contracts/`. The `.atb/` installer removes the line, and `check-skill-shape.sh` requires it.
- Removed duplicate skill lists from `README.md`, `commands/README.md`, and the wiki. Thinned the `crap-analysis`, `role-review`, and `auto-agent-plan` commands.

## v1.1.9 - 2026-11-08

### Changed

- Replaced workflow stage cards with a numbered vertical timeline.
- Moved small step numbers to the far left on a connecting line.
- Placed each skill output and example prompt beside its stage description.
- Showed handoff links only for branches and exits that the timeline does not already show.

## v1.1.8 - 2026-11-08

### Changed

- Moved workflow step numbers to the left of each stage card's category marker.
- Gave the skill-detail close button a neutral border, centered symbol, and one focus ring.
- Gave example-prompt Copy buttons a visible amber border.

## v1.1.7 - 2026-11-06

### Changed

- Reduced workflow number circles to 32 pixels and their text to 16 pixels, with proportional white borders.

## v1.1.6 - 2026-11-06

### Changed

- Changed workflow number badges to circles with centered numbers and thicker white borders.

## v1.1.5 - 2026-11-06

### Changed

- Enlarged workflow step numbers and badges, with stronger text and border contrast.
- Removed leading zeros from workflow step numbers.

## v1.1.4 - 2026-11-06

### Changed

- Rebuilt workflow guides as numbered stage cards with named category markers and visible skill outputs.
- Added a first-skill action, clearer possible handoffs, and expandable example prompts.
- Used wider responsive stage layouts and retained the approved neutral dark palette.
- Added browser coverage for workflow entry, handoff navigation, prompt expansion, and accessible stage lists.

## v1.1.3 - 2026-11-06

### Changed

- Darkened task cards to charcoal gray and used soft black for the navigation header and hero.
- Changed the dark-theme library background, raised surfaces, and borders to neutral grays.

### Fixed

- Restored the `/workflow-router` table header so that the new routing rows render.
- Aligned the deep PR review coverage step with the orchestrator-owned acceptance-criteria table.
- Added the product learning workflow to the selected research synthesis and outcome review installs.
- Updated the installation guide to 33 skills.

## v1.1.2 - 2026-11-06

### Changed

- Raised dark-theme task cards onto a lighter neutral gray surface with clearer borders and a distinct hover state.
- Kept light-theme task surfaces white and retained the existing category markers and action colors.

## v1.1.1 - 2026-11-06

### Changed

- Grouped task shortcuts into exploration/planning and improvement/verification rows.
- Replaced broad category-colored surfaces with neutral cards and explicit category labels.
- Reserved amber for actions, selection, and branding. Technical improvement now uses green category markers.
- Balanced workflow choices into three desktop columns and reduced repeated card emphasis.
- Recorded a Mobbin reference comparison and checked both themes at desktop and mobile sizes.

## v1.1.0 - 2026-11-06

### Added

- Added research synthesis, product outcome review, technical debt discovery, and system design skills. The standard plugin now contains 33 skills.
- Added five compatibility commands, including `/plan-review`, with templates and installer support.
- Added shared evidence and product measurement rules, plus product learning, technical health, design-security, and retrospective workflow guides.
- Added behavioral evaluation fixtures for research, outcomes, design, planning, and debt discovery.

### Changed

- Added plan-readiness review, decision capture, requirement coverage, integration checks, and evidence freshness to existing delivery workflows.
- Connected system design, threat requirements, control status, and implementation verification.
- Updated the portal with six workflow guides, new task shortcuts, and the four new skills.

### Fixed

- Corrected technical assessment discovery text to describe one supplied item.
- Required supplied acceptance criteria at every PR review depth.
- Preserved intended assertions during regression falsification and required meaningful behavioral failure evidence.
- Replaced universal release thresholds with project baselines, observation limits, and agreed response criteria.
- Distinguished local static source analysis from active security testing and source uploads.

## v1.0.1 - 2026-11-06

### Fixed

- Fixed catalog validation in fresh checkouts. Local Cursor rules and ignored maintainer research directories are optional.
- Added checks for absent and present optional paths. Required repository files must still exist.

## v1.0.0 - 2026-11-06

### Added

- Added GitHub Pages publication after stable version increases on `main`. Package and browser checks must pass before publication.
- Replaced the portal's AT initials with the command buckle brand icon. Added SVG and 16, 32, and 48-pixel PNG favicons.
- Added native skills plugins for Cursor, Claude Code, and Codex, with 29 shared skills and a separate optional Auto Agent package.
- Added an offline portal with search, category guidance, task shortcuts, expected results, workflows, and host setup instructions.
- Added desktop and mobile browser checks, automated accessibility scans, and deterministic catalog and portal builds.
- Added repository contribution guidance with evidence checkpoints and checks for changed conventions.

### Changed

- Replaced the `dev-lite-workflow` skill with `phased-delivery`. Each supplied ticket maps to one phase and one pull request.
- Expanded `shape-up` to compare product requests with current behavior before shaping implementation work.
- Updated review, testing, security, and handoff guidance. Added shared output rules and refreshed upstream provenance records.
- Applied the selected portal design with a charcoal header, slate surfaces, distinct category icons, highlighted results, and amber actions.

### Breaking changes

- Removed the duplicate project lifecycle pack. Target repositories own their delivery forms, approval gates, and controlled records.
- Retired the `ai-feature-delivery` pack selector and `--rules full` mode. Both return migration guidance before writing files.
- Native plugins expose skills by default. Commands, rules, hooks, and unattended Auto Agent skills require their applicable optional installation paths.

### Upgrade notes

- Read the migration guide before updating an existing project. Installed legacy files are not removed automatically.
- Use `phased-delivery` for new delivery work. The `dev-lite-workflow` installer selector remains a compatibility alias.
- Preview project installation changes with `--dry-run`. Preserve project-owned command adapters and instruction files.
- All six plugin manifests and the Claude marketplace entries use version `1.0.0`.

## v0.2.0 - 2026-07-07

New CRAP-analysis pack, a `/pr-review-init` config generator, and Claude Code
`CLAUDE.md` pointer support in the installer.

### Added

- Added the `crap-analysis` pack: a skill plus `/do-crap-analysis`,
  `/crap-config`, and `/crap-refactor` commands for wizard-driven config,
  deterministic complexity/coverage scoring, review, and opt-in refactors,
  with a config template and reference docs.
- Added the `/pr-review-init` command to the `pr-review` pack: drafts a
  `.pr-review.md` repo config from repository evidence instead of starting
  from a blank template.
- Added a `CLAUDE.md` pointer block to `claude`-harness installs so Claude Code
  picks up the installed toolbelt the same way `AGENTS.md` serves other
  harnesses.

### Changed

- Tuned `pr-review` auto-tier selection and `phase-gate` mode guidance for
  phase-sized PRs, and added an output footer that nudges toward
  `/pr-review-init` when a repo has no review config.
- Updated README, wiki (Installation, Code-Review, new Utilities page), and
  tutorial docs to cover the new pack, command, and install behavior.

### Upgrade / deploy notes

- No migrations or runtime services are required.
- Rerun `./install.sh --harness <cursor|claude|codex|all> <pack ...|all>
  <target-folder>` in target projects to pick up the new pack and the
  `CLAUDE.md` pointer block.

### Rollback

- Revert the release commit and retag from the prior known-good commit if the
  changelog or release metadata is wrong.
- For installed target projects, rerun the installer from `v0.1.0` with
  `--force` if release files were already copied out.

## v0.1.0 - 2026-07-02

First public release of `agent-toolbelt`: reusable commands, skills, workflows,
templates, and installer packs for AI-assisted software delivery.

### Added

- Added the unified `install.sh` entry point with explicit harness selection for
  Cursor, Claude Code, Codex-style skills, or all harnesses.
- Added installable packs for feature delivery, bug diagnosis, PR review,
  review triggers, test coverage, simplification, release readiness, handoff,
  worktree isolation, ticket sync, and backlog assessment.
- Added hidden `.atb/` shared artifact layout so installed templates, workflows,
  examples, skills, and shared contracts avoid top-level project clutter.
- Added Cursor rule modes, `AGENTS.md` workflow pointers, polyrepo `--sweep`
  installs, and private Cursor plugin build support.
- Added user-facing docs for installation, workflows, code review utilities,
  tutorial usage, command mapping, release versioning, and installer safety.

### Changed

- Reworked earlier per-pack installers into the current single installer model.
- Clarified README entry points and wiki navigation around install paths, packs,
  and when to use each workflow.
- Namespaced shared contracts under `.atb/` for installed projects.

### Fixed

- Hardened installer behavior around harness gating, pack reachability, AGENTS.md
  regeneration, and doc/update guardrails.
- Improved skill metadata and packaging consistency so hosts can discover
  installed skills more predictably.

### Security

- Added project safety guidance to keep private notes, credentials, customer
  data, cloned repositories, and scratch files out of the public toolbelt repo.

### Upgrade / deploy notes

- No migrations or runtime services are required.
- Install by running `./install.sh --harness <cursor|claude|codex|all> <pack ...|all> <target-folder>`.
- Use `./install.sh --list` to confirm available packs before installing.

### Rollback

- Revert the release commit and retag from the prior known-good commit if the
  changelog or release metadata is wrong.
- For installed target projects, rerun the installer from the prior known-good
  repository revision with `--force` if release files were already copied out.
