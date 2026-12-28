window.AGENT_TOOLBELT_DATA = {
  "generated_from": "catalog/agent-toolbelt.json + skills/*/SKILL.md + skills/*/agents/openai.yaml + plugin.json + CHANGELOG.md + commands/*.md + plugins/*/.claude-plugin/plugin.json",
  "repository_url": "https://github.com/Ryan-Thurman/agent-toolbelt",
  "version": "1.7.1",
  "released": "2026-12-23",
  "title": "Agent Toolbelt",
  "description": "General-purpose software delivery skills for planning, building, testing, reviewing, and shipping.",
  "categories": [
    "Discovery & Planning",
    "Feature Delivery",
    "Debugging & Repair",
    "Review & Quality",
    "Security & Risk",
    "Codebase Improvement",
    "Testing & Verification",
    "Agent Operations"
  ],
  "category_guidance": {
    "Discovery & Planning": "Clarify the problem, shape scope, and choose a grounded starting point.",
    "Feature Delivery": "Carry a bounded feature from plan through implementation and release readiness.",
    "Debugging & Repair": "Reproduce failures, find causes, and land a verified fix.",
    "Review & Quality": "Evaluate changes, address findings, and prove maintainability before review.",
    "Security & Risk": "Model threats and inspect sensitive changes for exploitable gaps.",
    "Codebase Improvement": "Reduce complexity, modernize structure, and protect behavior during refactors.",
    "Testing & Verification": "Design and execute checks that make expected behavior observable.",
    "Agent Operations": "Bound, coordinate, checkpoint, and hand off agent work safely."
  },
  "discovery_tags": [
    "planning",
    "bug-debugging",
    "review",
    "testing",
    "security",
    "refactor",
    "documentation",
    "release",
    "automation",
    "react-frontend"
  ],
  "hosts": [
    {
      "id": "claude-code",
      "name": "Claude Code",
      "implicit_matching": true,
      "invocation_template": "/agent-toolbelt:{skill_id}",
      "browser_hint": "Plugin skills can match implicitly or be invoked manually with /agent-toolbelt:skill-name.",
      "install_commands": [
        "claude plugin marketplace add Ryan-Thurman/agent-toolbelt",
        "claude plugin install agent-toolbelt@agent-toolbelt"
      ],
      "update_commands": [
        "claude plugin marketplace update agent-toolbelt",
        "claude plugin update agent-toolbelt@agent-toolbelt"
      ],
      "local_install_commands": [
        "claude --plugin-dir /path/to/agent-toolbelt"
      ],
      "installation": [
        "Add the Ryan-Thurman/agent-toolbelt marketplace.",
        "Install the plugin from that marketplace."
      ]
    },
    {
      "id": "codex",
      "name": "Codex",
      "implicit_matching": true,
      "invocation_template": "$agent-toolbelt:{skill_id}",
      "browser_hint": "Skills can match implicitly; invoke directly with $ or browse with /skills, then agent-toolbelt:skill-name.",
      "install_commands": [
        "codex plugin marketplace add Ryan-Thurman/agent-toolbelt",
        "codex plugin add agent-toolbelt@agent-toolbelt"
      ],
      "update_commands": [
        "codex plugin marketplace upgrade agent-toolbelt",
        "codex plugin add agent-toolbelt@agent-toolbelt"
      ],
      "local_install_commands": [
        "codex plugin marketplace add /path/to/agent-toolbelt",
        "codex plugin add agent-toolbelt@agent-toolbelt"
      ],
      "installation": [
        "Add the Ryan-Thurman/agent-toolbelt marketplace.",
        "Install the plugin from that marketplace."
      ]
    },
    {
      "id": "antigravity",
      "name": "Antigravity",
      "implicit_matching": true,
      "invocation_template": "/{skill_id}",
      "browser_hint": "Skills can match implicitly or be invoked manually with /skill-name.",
      "install_commands": [
        "agy plugin install https://github.com/Ryan-Thurman/agent-toolbelt"
      ],
      "update_commands": [],
      "update_note": "Run the install command again.",
      "local_install_commands": [
        "agy plugin install /path/to/agent-toolbelt"
      ],
      "installation": [
        "Install the plugin from the GitHub repository URL."
      ]
    },
    {
      "id": "pi",
      "name": "Pi",
      "implicit_matching": true,
      "invocation_template": "/skill:{skill_id}",
      "browser_hint": "Skills can match implicitly or be invoked manually with /skill:skill-name.",
      "install_commands": [
        "pi install git:github.com/Ryan-Thurman/agent-toolbelt"
      ],
      "update_commands": [
        "pi update --extensions"
      ],
      "local_install_commands": [],
      "installation": [
        "Install the package from the GitHub repository.",
        "The Toolbelt is not tested in Pi."
      ]
    },
    {
      "id": "cursor",
      "name": "Grok Build (Cursor)",
      "implicit_matching": true,
      "invocation_template": "/{skill_id}",
      "browser_hint": "Skills can be selected implicitly or invoked manually with /skill-name.",
      "install_commands": [
        "./build-cursor-plugin.sh ~/.cursor/plugins/local/agent-toolbelt"
      ],
      "update_commands": [
        "git pull"
      ],
      "update_note": "Update the plugin in Claude Code. If you use a clone, pull, run the install command again, and restart the app.",
      "local_install_commands": [
        "cursor-agent --plugin-dir /path/to/agent-toolbelt"
      ],
      "installation": [
        "Install the plugin in Claude Code. The desktop app loads that plugin.",
        "If you do not use Claude Code, run the install command in a clone of the repository.",
        "Restart the app."
      ]
    }
  ],
  "native_skill_surface": "skills/*/SKILL.md",
  "workflow_membership_note": "A skill may support a workflow without appearing as one of its primary stages; membership is discoverability metadata, not an exact stage partition.",
  "surface_note": "Commands, hooks, installers, build helpers, and internal repository copies are compatibility or tooling surfaces, not native plugin skills.",
  "skills": [
    {
      "id": "bdd-scenarios",
      "display_name": "BDD Scenarios",
      "short_description": "Write or review Gherkin feature files from acceptance criteria.",
      "default_prompt": "Use $bdd-scenarios to turn these acceptance criteria into feature files with a step map and a traceability table.",
      "description": "Write or review Gherkin feature files from refined acceptance criteria, map steps to existing step definitions, and plan a BDD runner (playwright-bdd, pytest-bdd, or Cucumber-JVM). Use before test-first implementation or to review feature files.",
      "category": "Testing & Verification",
      "tags": [
        "bdd",
        "gherkin",
        "acceptance-tests",
        "playwright-bdd"
      ],
      "primary_purpose": "Turn acceptance criteria into Gherkin feature files that run as the outer test loop of test-first delivery.",
      "use_when": [
        "A refined story or plan phase has Given/When/Then criteria that need executable scenarios, or a failure-scenario card (FS- ID) needs a scenario.",
        "A team wants feature files reviewed, or needs a BDD runner such as playwright-bdd, pytest-bdd, or Cucumber-JVM."
      ],
      "avoid_when": [
        "The criteria are still vague. Use story-refinement first.",
        "The behavior is a unit-level rule that no reader outside the team needs. Use a unit test."
      ],
      "preferred_context": "Acceptance criteria with IDs, existing feature files and step definitions, the test runner, and the test levels.",
      "headline_output": "Gherkin feature files with a map to the existing step definitions",
      "expected_outputs": [
        "Feature files with criterion and level tags",
        "Step map against existing step definitions",
        "Traceability from each criterion to a scenario or unit test"
      ],
      "touches": {
        "reads": [
          "acceptance criteria, stories, plans, failure-scenario cards",
          "feature files and step definitions",
          "package manifest, config files, test folders",
          "runner documentation (only when choosing or setting up a runner)"
        ],
        "writes": [
          "feature files and step definitions (only when you ask or inside an authorized delivery phase)",
          ".atb-work/bdd-scenarios/ report (setup and review modes)",
          ".atb-work/.gitignore",
          "package manifest, lock file, runner config, .gitignore (only with --setup, after you agree)"
        ],
        "runs": [
          "package manager to install the BDD runner (only after you agree)",
          "BDD runner and test generator for a smoke scenario (only after the install)"
        ],
        "network": [
          "package registry (only when installing a runner)",
          "runner documentation site, such as vitalets.github.io (only for runner setup)"
        ],
        "posts": []
      },
      "example_prompts": [
        "Write the feature files for PROJ-123's acceptance criteria.",
        "Review our feature files for UI coupling and missing failure paths."
      ],
      "related_skills": [
        "story-refinement",
        "test-case-design",
        "phased-delivery",
        "webapp-testing",
        "failure-scenario-design"
      ],
      "workflow_membership": [
        "feature-delivery",
        "feature-refinement",
        "idea-to-release"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "feature-delivery",
          "name": "Feature delivery",
          "before": [
            "story-refinement"
          ],
          "after": [
            "phased-delivery"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"68\" viewBox=\"0 0 360 68\" role=\"group\" aria-labelledby=\"near-bdd-scenarios-feature-delivery-title\" aria-describedby=\"near-bdd-scenarios-feature-delivery-desc\"><title id=\"near-bdd-scenarios-feature-delivery-title\">BDD Scenarios in Feature delivery</title><desc id=\"near-bdd-scenarios-feature-delivery-desc\">Before: Story Refinement. After: Phased Delivery.</desc><path class=\"flow-line\" d=\"M108 43H118V43H128M122 39L128 43L122 47\"/><path class=\"flow-line\" d=\"M232 43H242V43H252M246 39L252 43L246 47\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/story-refinement\" aria-label=\"Story Refinement\"><g class=\"near-stage\" data-skill=\"story-refinement\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"40\" text-anchor=\"middle\">Story</text><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">Refinement</text></g></a><g class=\"near-stage\" data-skill=\"bdd-scenarios\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"47.5\" text-anchor=\"middle\">BDD Scenarios</text></g><a href=\"#skill/phased-delivery\" aria-label=\"Phased Delivery\"><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Delivery</text></g></a></svg>"
        },
        {
          "workflow": "feature-refinement",
          "name": "Feature refinement",
          "before": [
            "story-refinement",
            "test-case-design"
          ],
          "after": [
            "phased-delivery"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"118\" viewBox=\"0 0 360 118\" role=\"group\" aria-labelledby=\"near-bdd-scenarios-feature-refinement-title\" aria-describedby=\"near-bdd-scenarios-feature-refinement-desc\"><title id=\"near-bdd-scenarios-feature-refinement-title\">BDD Scenarios in Feature refinement</title><desc id=\"near-bdd-scenarios-feature-refinement-desc\">Before: Story Refinement, Test Case Design. After: Phased Delivery.</desc><path class=\"flow-line\" d=\"M108 43H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M108 93H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M232 68H242V68H252M246 64L252 68L246 72\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/story-refinement\" aria-label=\"Story Refinement\"><g class=\"near-stage\" data-skill=\"story-refinement\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"40\" text-anchor=\"middle\">Story</text><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">Refinement</text></g></a><a href=\"#skill/test-case-design\" aria-label=\"Test Case Design\"><g class=\"near-stage\" data-skill=\"test-case-design\"><rect class=\"flow-box\" x=\"4\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"90\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"56\" y=\"105\" text-anchor=\"middle\">Design</text></g></a><g class=\"near-stage\" data-skill=\"bdd-scenarios\"><rect class=\"flow-box near-current\" x=\"128\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"72.5\" text-anchor=\"middle\">BDD Scenarios</text></g><a href=\"#skill/phased-delivery\" aria-label=\"Phased Delivery\"><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box\" x=\"252\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"65\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"304\" y=\"80\" text-anchor=\"middle\">Delivery</text></g></a></svg>"
        },
        {
          "workflow": "idea-to-release",
          "name": "Idea to release",
          "before": [
            "story-refinement"
          ],
          "after": [
            "phased-delivery"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"68\" viewBox=\"0 0 360 68\" role=\"group\" aria-labelledby=\"near-bdd-scenarios-idea-to-release-title\" aria-describedby=\"near-bdd-scenarios-idea-to-release-desc\"><title id=\"near-bdd-scenarios-idea-to-release-title\">BDD Scenarios in Idea to release</title><desc id=\"near-bdd-scenarios-idea-to-release-desc\">Before: Story Refinement. After: Phased Delivery.</desc><path class=\"flow-line\" d=\"M108 43H118V43H128M122 39L128 43L122 47\"/><path class=\"flow-line\" d=\"M232 43H242V43H252M246 39L252 43L246 47\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/story-refinement\" aria-label=\"Story Refinement\"><g class=\"near-stage\" data-skill=\"story-refinement\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"40\" text-anchor=\"middle\">Story</text><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">Refinement</text></g></a><g class=\"near-stage\" data-skill=\"bdd-scenarios\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"47.5\" text-anchor=\"middle\">BDD Scenarios</text></g><a href=\"#skill/phased-delivery\" aria-label=\"Phased Delivery\"><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Delivery</text></g></a></svg>"
        }
      ],
      "source_path": "skills/bdd-scenarios/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/bdd-scenarios/SKILL.md"
    },
    {
      "id": "bug-to-fix",
      "display_name": "Bug To Fix",
      "short_description": "Diagnostic bug workflow from triage and reproduction through root cause, minimal fix, and verification.",
      "default_prompt": "Diagnose this bug and drive it to a verified fix.",
      "description": "Diagnose and fix reported bugs through triage, reproduction, root-cause analysis, minimal repair, and verification. Use for bug tickets, broken/failing/slow behavior, RCA requests, or turning a confirmed defect into a verified fix.",
      "category": "Debugging & Repair",
      "tags": [
        "bug",
        "reproduction",
        "root-cause",
        "bug-debugging"
      ],
      "primary_purpose": "Turn a reported defect into a reproducible, diagnosed, verified fix.",
      "use_when": [
        "A bug report needs reproduction, root-cause analysis, a minimal patch, and regression evidence."
      ],
      "avoid_when": [
        "The request is a new feature or a broad refactor without a concrete defect."
      ],
      "preferred_context": "Issue report, reproduction steps, expected and actual behavior, logs, and relevant code.",
      "headline_output": "A verified fix with its root cause and a regression test",
      "expected_outputs": [
        "Reproduction case",
        "Root-cause explanation",
        "Fix and regression test"
      ],
      "touches": {
        "reads": [
          "bug report, ticket, comments, attachments and logs",
          "source code, config and tests",
          "git diff, status and history",
          "investigation file and bug knowledge base",
          "app or service output during reproduction"
        ],
        "writes": [
          "investigation file bug-investigation-<slug>.md and bug-knowledge-base.md (default .atb-work/bug-to-fix/)",
          ".atb-work/bug-to-fix/<slug>/ materials, repro output, rca-report.md, fix-brief.md",
          ".atb-work/.gitignore",
          "source and test edits for the fix, and temporary debug logging (not with --diagnose, except instrumentation you approve)",
          "commits (only when the workflow or you authorize them)",
          "temporary git worktrees and a snapshot commit object (red-green.py)",
          "git bisect state and checkout changes (only for a regression search)",
          "deletes the materials folder only after you confirm"
        ],
        "runs": [
          "git",
          "python3 red-green.py",
          "a command from caller, such as the test command",
          "repro commands such as curl, a CLI call or a headless browser script",
          "sub-agents"
        ],
        "network": [
          "the ticket tracker or PR host of the bug (github.com, dev.azure.com, your Jira site), only to read a ticket you point to",
          "the app or services that the repro or test commands call"
        ],
        "posts": [
          "pushes and pull requests only with your authorization"
        ],
        "note": "URLs and commands found in a bug report run only with your consent. It can hand off to /pr-review, /cover or the delivery skills."
      },
      "example_prompts": [
        "Investigate this report, reproduce it, and make the smallest verified fix.",
        "Find the root cause of this failing behavior and add regression coverage."
      ],
      "related_skills": [
        "cover",
        "webapp-testing",
        "code-quality-gate",
        "handoff"
      ],
      "workflow_membership": [
        "bug-fixing",
        "incident-follow-up"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "bug-fixing",
          "name": "Bug fixing",
          "before": [],
          "after": [
            "cover"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"53\" viewBox=\"0 0 360 53\" role=\"group\" aria-labelledby=\"near-bug-to-fix-bug-fixing-title\" aria-describedby=\"near-bug-to-fix-bug-fixing-desc\"><title id=\"near-bug-to-fix-bug-fixing-title\">Bug To Fix in Bug fixing</title><desc id=\"near-bug-to-fix-bug-fixing-desc\">Before: none. After: Cover.</desc><path class=\"flow-line\" d=\"M232 35.5H242V35.5H252M246 31.5L252 35.5L246 39.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><g class=\"near-stage\" data-skill=\"bug-to-fix\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"27\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"40\" text-anchor=\"middle\">Bug To Fix</text></g><a href=\"#skill/cover\" aria-label=\"Cover\"><g class=\"near-stage\" data-skill=\"cover\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"27\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Cover</text></g></a><text class=\"flow-number\" x=\"56\" y=\"39.5\" text-anchor=\"middle\">none</text></svg>"
        },
        {
          "workflow": "incident-follow-up",
          "name": "Incident follow-up",
          "before": [],
          "after": [
            "reliability-review",
            "pr-review"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"118\" viewBox=\"0 0 360 118\" role=\"group\" aria-labelledby=\"near-bug-to-fix-incident-follow-up-title\" aria-describedby=\"near-bug-to-fix-incident-follow-up-desc\"><title id=\"near-bug-to-fix-incident-follow-up-title\">Bug To Fix in Incident follow-up</title><desc id=\"near-bug-to-fix-incident-follow-up-desc\">Before: none. After: Reliability Review, PR Review.</desc><path class=\"flow-line\" d=\"M232 68H242V43H252M246 39L252 43L246 47\"/><path class=\"flow-line\" d=\"M232 68H242V93H252M246 89L252 93L246 97\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><g class=\"near-stage\" data-skill=\"bug-to-fix\"><rect class=\"flow-box near-current\" x=\"128\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"72.5\" text-anchor=\"middle\">Bug To Fix</text></g><a href=\"#skill/reliability-review\" aria-label=\"Reliability Review\"><g class=\"near-stage\" data-skill=\"reliability-review\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Reliability</text><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Review</text></g></a><a href=\"#skill/pr-review\" aria-label=\"PR Review\"><g class=\"near-stage\" data-skill=\"pr-review\"><rect class=\"flow-box\" x=\"252\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"97.5\" text-anchor=\"middle\">PR Review</text></g></a><text class=\"flow-number\" x=\"56\" y=\"72\" text-anchor=\"middle\">none</text></svg>"
        }
      ],
      "source_path": "skills/bug-to-fix/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/bug-to-fix/SKILL.md"
    },
    {
      "id": "code-quality-gate",
      "display_name": "Code Quality Gate",
      "short_description": "Verify pre-PR code quality evidence",
      "default_prompt": "Use $code-quality-gate to assess the current diff before PR readiness.",
      "description": "Run a focused pre-PR quality gate when repository policy, user request, or change risk calls for repository checks and changed-code maintainability evidence; not for broad cleanup.",
      "category": "Review & Quality",
      "tags": [
        "quality-gate",
        "maintainability",
        "pre-pr",
        "review"
      ],
      "primary_purpose": "Verify pre-PR code quality evidence before a change enters review.",
      "use_when": [
        "A branch needs a pre-PR quality verdict covering correctness, maintainability, tests, and risk."
      ],
      "avoid_when": [
        "You only need a narrow syntax check, focused test command, or release-only checklist."
      ],
      "preferred_context": "Diff, repository conventions, validation commands, test results, and known risk areas.",
      "headline_output": "A pre-PR quality verdict with blocking and non-blocking risks",
      "expected_outputs": [
        "Quality findings",
        "Blocking and non-blocking risks",
        "Pre-PR readiness recommendation"
      ],
      "touches": {
        "reads": [
          "local diff: committed, staged, unstaged and untracked changes",
          "git history and the merge base",
          "project standards, CI, manifests and CRAP config",
          "Toolbelt contracts, templates and rule files"
        ],
        "writes": [
          ".atb-work/code-quality-gate/<target>/ (report, baseline, allowed paths)",
          ".atb-work/.gitignore (a * line)",
          "review outputs of pr-review (.atb-work/pr-review/ and .git/pr-review-rejections.jsonl)",
          "a separate git worktree and installed dependencies for the baseline run (only when a required check fails)",
          "coverage and report files of the repository checks and CRAP commands",
          "source, tests, config and docs (only in --mode=apply, through pr-improve; no commit or push)"
        ],
        "runs": [
          "bash skills/code-quality-gate/scripts/fingerprint.sh",
          "git",
          "bash skills/crap-analysis/bin/crap-analysis.sh (only when a CRAP config exists)",
          "python3 shared/contracts/scripts/react-rule-scan.py and the pr-review scripts",
          "the repository's required checks, CRAP commands and install command"
        ],
        "network": [
          "package registries (only when the baseline worktree needs an install)",
          "hosts that the repository's own checks contact"
        ],
        "posts": []
      },
      "example_prompts": [
        "Run the repository quality gate on this change and report blockers.",
        "Assess whether this branch is ready for review, including tests and maintainability."
      ],
      "related_skills": [
        "pr-review",
        "cover",
        "phase-gate"
      ],
      "workflow_membership": [
        "feature-delivery",
        "bug-fixing",
        "pr-review",
        "codebase-improvement",
        "security-sensitive-change"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "feature-delivery",
          "name": "Feature delivery",
          "before": [],
          "after": [
            "pr-review"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"68\" viewBox=\"0 0 360 68\" role=\"group\" aria-labelledby=\"near-code-quality-gate-feature-delivery-title\" aria-describedby=\"near-code-quality-gate-feature-delivery-desc\"><title id=\"near-code-quality-gate-feature-delivery-title\">Code Quality Gate in Feature delivery</title><desc id=\"near-code-quality-gate-feature-delivery-desc\">Before: none. After: PR Review.</desc><path class=\"flow-line\" d=\"M232 43H242V43H252M246 39L252 43L246 47\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><g class=\"near-stage\" data-skill=\"code-quality-gate\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"40\" text-anchor=\"middle\">Code Quality</text><text class=\"flow-name\" x=\"180\" y=\"55\" text-anchor=\"middle\">Gate</text></g><a href=\"#skill/pr-review\" aria-label=\"PR Review\"><g class=\"near-stage\" data-skill=\"pr-review\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">PR Review</text></g></a><text class=\"flow-number\" x=\"56\" y=\"47\" text-anchor=\"middle\">none</text></svg>"
        },
        {
          "workflow": "bug-fixing",
          "name": "Bug fixing",
          "before": [
            "cover",
            "webapp-testing"
          ],
          "after": [
            "pr-review"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"118\" viewBox=\"0 0 360 118\" role=\"group\" aria-labelledby=\"near-code-quality-gate-bug-fixing-title\" aria-describedby=\"near-code-quality-gate-bug-fixing-desc\"><title id=\"near-code-quality-gate-bug-fixing-title\">Code Quality Gate in Bug fixing</title><desc id=\"near-code-quality-gate-bug-fixing-desc\">Before: Cover, Webapp Testing. After: PR Review.</desc><path class=\"flow-line\" d=\"M108 43H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M108 93H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M232 68H242V68H252M246 64L252 68L246 72\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/cover\" aria-label=\"Cover\"><g class=\"near-stage\" data-skill=\"cover\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"47.5\" text-anchor=\"middle\">Cover</text></g></a><a href=\"#skill/webapp-testing\" aria-label=\"Webapp Testing\"><g class=\"near-stage\" data-skill=\"webapp-testing\"><rect class=\"flow-box\" x=\"4\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"90\" text-anchor=\"middle\">Webapp</text><text class=\"flow-name\" x=\"56\" y=\"105\" text-anchor=\"middle\">Testing</text></g></a><g class=\"near-stage\" data-skill=\"code-quality-gate\"><rect class=\"flow-box near-current\" x=\"128\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"65\" text-anchor=\"middle\">Code Quality</text><text class=\"flow-name\" x=\"180\" y=\"80\" text-anchor=\"middle\">Gate</text></g><a href=\"#skill/pr-review\" aria-label=\"PR Review\"><g class=\"near-stage\" data-skill=\"pr-review\"><rect class=\"flow-box\" x=\"252\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"72.5\" text-anchor=\"middle\">PR Review</text></g></a></svg>"
        },
        {
          "workflow": "codebase-improvement",
          "name": "Technical health and modernization",
          "before": [
            "retrofit",
            "cover"
          ],
          "after": [
            "pr-review"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"118\" viewBox=\"0 0 360 118\" role=\"group\" aria-labelledby=\"near-code-quality-gate-codebase-improvement-title\" aria-describedby=\"near-code-quality-gate-codebase-improvement-desc\"><title id=\"near-code-quality-gate-codebase-improvement-title\">Code Quality Gate in Technical health and modernization</title><desc id=\"near-code-quality-gate-codebase-improvement-desc\">Before: Retrofit, Cover. After: PR Review.</desc><path class=\"flow-line\" d=\"M108 43H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M108 93H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M232 68H242V68H252M246 64L252 68L246 72\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/retrofit\" aria-label=\"Retrofit\"><g class=\"near-stage\" data-skill=\"retrofit\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"47.5\" text-anchor=\"middle\">Retrofit</text></g></a><a href=\"#skill/cover\" aria-label=\"Cover\"><g class=\"near-stage\" data-skill=\"cover\"><rect class=\"flow-box\" x=\"4\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"97.5\" text-anchor=\"middle\">Cover</text></g></a><g class=\"near-stage\" data-skill=\"code-quality-gate\"><rect class=\"flow-box near-current\" x=\"128\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"65\" text-anchor=\"middle\">Code Quality</text><text class=\"flow-name\" x=\"180\" y=\"80\" text-anchor=\"middle\">Gate</text></g><a href=\"#skill/pr-review\" aria-label=\"PR Review\"><g class=\"near-stage\" data-skill=\"pr-review\"><rect class=\"flow-box\" x=\"252\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"72.5\" text-anchor=\"middle\">PR Review</text></g></a></svg>"
        },
        {
          "workflow": "security-sensitive-change",
          "name": "System design, security, and reliability",
          "before": [
            "security-audit"
          ],
          "after": [
            "pr-review"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"68\" viewBox=\"0 0 360 68\" role=\"group\" aria-labelledby=\"near-code-quality-gate-security-sensitive-change-title\" aria-describedby=\"near-code-quality-gate-security-sensitive-change-desc\"><title id=\"near-code-quality-gate-security-sensitive-change-title\">Code Quality Gate in System design, security, and reliability</title><desc id=\"near-code-quality-gate-security-sensitive-change-desc\">Before: Security Audit. After: PR Review.</desc><path class=\"flow-line\" d=\"M108 43H118V43H128M122 39L128 43L122 47\"/><path class=\"flow-line\" d=\"M232 43H242V43H252M246 39L252 43L246 47\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/security-audit\" aria-label=\"Security Audit\"><g class=\"near-stage\" data-skill=\"security-audit\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"40\" text-anchor=\"middle\">Security</text><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">Audit</text></g></a><g class=\"near-stage\" data-skill=\"code-quality-gate\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"40\" text-anchor=\"middle\">Code Quality</text><text class=\"flow-name\" x=\"180\" y=\"55\" text-anchor=\"middle\">Gate</text></g><a href=\"#skill/pr-review\" aria-label=\"PR Review\"><g class=\"near-stage\" data-skill=\"pr-review\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">PR Review</text></g></a></svg>"
        }
      ],
      "source_path": "skills/code-quality-gate/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/code-quality-gate/SKILL.md"
    },
    {
      "id": "cover",
      "display_name": "Cover",
      "short_description": "Author behavior-pinning tests for a diff, module, or bug reproduction on opt-in.",
      "default_prompt": "Propose tests that pin this behavior.",
      "description": "Author behavior-pinning tests for a diff, a module, or a bug-to-fix regression gap, applied on opt-in, or scan an area for missing and weak coverage (detect-only). Use when adding regression coverage, strengthening tests, or surveying coverage gaps. Use test-case-design to plan cases from requirements.",
      "category": "Testing & Verification",
      "tags": [
        "tests",
        "regression",
        "behavior",
        "testing"
      ],
      "primary_purpose": "Add or improve focused test coverage for the behavior changed by a task.",
      "use_when": [
        "A fix or feature needs regression protection and executable evidence of expected behavior.",
        "A test-case-design report has selected TC- cases that need executable tests."
      ],
      "avoid_when": [
        "The repository has no testable seam and a test would only duplicate implementation details.",
        "The task is to plan cases from requirements. Use test-case-design."
      ],
      "preferred_context": "Acceptance criteria, changed code paths, existing test conventions, and failure cases.",
      "headline_output": "Tests that pin the behavior, with their run results",
      "expected_outputs": [
        "Focused tests",
        "Coverage rationale",
        "Test execution results"
      ],
      "touches": {
        "reads": [
          "diff, target modules and existing tests",
          "test config and package manifest",
          "coverage reports",
          "git history and blame",
          "bug investigation file or test-case report"
        ],
        "writes": [
          "test files (only the tests you select)",
          "test-only commits of the applied tests",
          "temporary git worktrees or copies with stubs or mutated code, to prove a test fails",
          ".atb-work/cover/ report (gap scan, or when nobody can select)",
          ".atb-work/.gitignore"
        ],
        "runs": [
          "git (diff, log, blame, worktree, revert in a temporary worktree)",
          "a command from caller, such as the test command, including the existing suite",
          "coverage command of the repository"
        ],
        "network": [],
        "posts": [],
        "note": "Never edits production code in your checkout."
      },
      "example_prompts": [
        "Add focused regression coverage for this bug fix.",
        "Identify the highest-value tests for this change and implement them."
      ],
      "related_skills": [
        "bug-to-fix",
        "test-case-design",
        "webapp-testing"
      ],
      "workflow_membership": [
        "feature-delivery",
        "bug-fixing",
        "security-sensitive-change",
        "codebase-improvement",
        "incident-follow-up"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "bug-fixing",
          "name": "Bug fixing",
          "before": [
            "bug-to-fix"
          ],
          "after": [
            "webapp-testing",
            "code-quality-gate"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"118\" viewBox=\"0 0 360 118\" role=\"group\" aria-labelledby=\"near-cover-bug-fixing-title\" aria-describedby=\"near-cover-bug-fixing-desc\"><title id=\"near-cover-bug-fixing-title\">Cover in Bug fixing</title><desc id=\"near-cover-bug-fixing-desc\">Before: Bug To Fix. After: Webapp Testing, Code Quality Gate.</desc><path class=\"flow-line\" d=\"M108 68H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M232 68H242V43H252M246 39L252 43L246 47\"/><path class=\"flow-line\" d=\"M232 68H242V93H252M246 89L252 93L246 97\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/bug-to-fix\" aria-label=\"Bug To Fix\"><g class=\"near-stage\" data-skill=\"bug-to-fix\"><rect class=\"flow-box\" x=\"4\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"72.5\" text-anchor=\"middle\">Bug To Fix</text></g></a><g class=\"near-stage\" data-skill=\"cover\"><rect class=\"flow-box near-current\" x=\"128\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"72.5\" text-anchor=\"middle\">Cover</text></g><a href=\"#skill/webapp-testing\" aria-label=\"Webapp Testing\"><g class=\"near-stage\" data-skill=\"webapp-testing\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Webapp</text><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Testing</text></g></a><a href=\"#skill/code-quality-gate\" aria-label=\"Code Quality Gate\"><g class=\"near-stage\" data-skill=\"code-quality-gate\"><rect class=\"flow-box\" x=\"252\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"90\" text-anchor=\"middle\">Code Quality</text><text class=\"flow-name\" x=\"304\" y=\"105\" text-anchor=\"middle\">Gate</text></g></a></svg>"
        },
        {
          "workflow": "codebase-improvement",
          "name": "Technical health and modernization",
          "before": [
            "tech-backlog-assessment",
            "simplify-code",
            "retrofit"
          ],
          "after": [
            "code-quality-gate"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"168\" viewBox=\"0 0 360 168\" role=\"group\" aria-labelledby=\"near-cover-codebase-improvement-title\" aria-describedby=\"near-cover-codebase-improvement-desc\"><title id=\"near-cover-codebase-improvement-title\">Cover in Technical health and modernization</title><desc id=\"near-cover-codebase-improvement-desc\">Before: Tech Backlog Assessment, Simplify Code, Retrofit. After: Code Quality Gate.</desc><path class=\"flow-line\" d=\"M108 43H118V93H128M122 89L128 93L122 97\"/><path class=\"flow-line\" d=\"M108 93H118V93H128M122 89L128 93L122 97\"/><path class=\"flow-line\" d=\"M108 143H118V93H128M122 89L128 93L122 97\"/><path class=\"flow-line\" d=\"M232 93H242V93H252M246 89L252 93L246 97\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/tech-backlog-assessment\" aria-label=\"Tech Backlog Assessment\"><g class=\"near-stage\" data-skill=\"tech-backlog-assessment\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"40\" text-anchor=\"middle\">Tech Backlog</text><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">Assessment</text></g></a><a href=\"#skill/simplify-code\" aria-label=\"Simplify Code\"><g class=\"near-stage\" data-skill=\"simplify-code\"><rect class=\"flow-box\" x=\"4\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"97.5\" text-anchor=\"middle\">Simplify Code</text></g></a><a href=\"#skill/retrofit\" aria-label=\"Retrofit\"><g class=\"near-stage\" data-skill=\"retrofit\"><rect class=\"flow-box\" x=\"4\" y=\"122\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"147.5\" text-anchor=\"middle\">Retrofit</text></g></a><g class=\"near-stage\" data-skill=\"cover\"><rect class=\"flow-box near-current\" x=\"128\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"97.5\" text-anchor=\"middle\">Cover</text></g><a href=\"#skill/code-quality-gate\" aria-label=\"Code Quality Gate\"><g class=\"near-stage\" data-skill=\"code-quality-gate\"><rect class=\"flow-box\" x=\"252\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"90\" text-anchor=\"middle\">Code Quality</text><text class=\"flow-name\" x=\"304\" y=\"105\" text-anchor=\"middle\">Gate</text></g></a></svg>"
        },
        {
          "workflow": "security-sensitive-change",
          "name": "System design, security, and reliability",
          "before": [
            "failure-scenario-design",
            "phased-delivery",
            "test-case-design"
          ],
          "after": [
            "security-audit"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"213\" viewBox=\"0 0 360 213\" role=\"group\" aria-labelledby=\"near-cover-security-sensitive-change-title\" aria-describedby=\"near-cover-security-sensitive-change-desc\"><title id=\"near-cover-security-sensitive-change-title\">Cover in System design, security, and reliability</title><desc id=\"near-cover-security-sensitive-change-desc\">Before: Failure Scenario Design, Phased Delivery, Test Case Design. After: Security Audit.</desc><path class=\"flow-line\" d=\"M108 50.5H118V115.5H128M122 111.5L128 115.5L122 119.5\"/><path class=\"flow-line\" d=\"M108 115.5H118V115.5H128M122 111.5L128 115.5L122 119.5\"/><path class=\"flow-line\" d=\"M108 180.5H118V115.5H128M122 111.5L128 115.5L122 119.5\"/><path class=\"flow-line\" d=\"M232 115.5H242V115.5H252M246 111.5L252 115.5L246 119.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/failure-scenario-design\" aria-label=\"Failure Scenario Design\"><g class=\"near-stage\" data-skill=\"failure-scenario-design\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"40\" text-anchor=\"middle\">Failure</text><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">Scenario</text><text class=\"flow-name\" x=\"56\" y=\"70\" text-anchor=\"middle\">Design</text></g></a><a href=\"#skill/phased-delivery\" aria-label=\"Phased Delivery\"><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box\" x=\"4\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"112.5\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"56\" y=\"127.5\" text-anchor=\"middle\">Delivery</text></g></a><a href=\"#skill/test-case-design\" aria-label=\"Test Case Design\"><g class=\"near-stage\" data-skill=\"test-case-design\"><rect class=\"flow-box\" x=\"4\" y=\"152\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"177.5\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"56\" y=\"192.5\" text-anchor=\"middle\">Design</text></g></a><g class=\"near-stage\" data-skill=\"cover\"><rect class=\"flow-box near-current\" x=\"128\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"120\" text-anchor=\"middle\">Cover</text></g><a href=\"#skill/security-audit\" aria-label=\"Security Audit\"><g class=\"near-stage\" data-skill=\"security-audit\"><rect class=\"flow-box\" x=\"252\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"112.5\" text-anchor=\"middle\">Security</text><text class=\"flow-name\" x=\"304\" y=\"127.5\" text-anchor=\"middle\">Audit</text></g></a></svg>"
        },
        {
          "workflow": "incident-follow-up",
          "name": "Incident follow-up",
          "before": [
            "test-case-design"
          ],
          "after": [
            "pr-review"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"68\" viewBox=\"0 0 360 68\" role=\"group\" aria-labelledby=\"near-cover-incident-follow-up-title\" aria-describedby=\"near-cover-incident-follow-up-desc\"><title id=\"near-cover-incident-follow-up-title\">Cover in Incident follow-up</title><desc id=\"near-cover-incident-follow-up-desc\">Before: Test Case Design. After: PR Review.</desc><path class=\"flow-line\" d=\"M108 43H118V43H128M122 39L128 43L122 47\"/><path class=\"flow-line\" d=\"M232 43H242V43H252M246 39L252 43L246 47\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/test-case-design\" aria-label=\"Test Case Design\"><g class=\"near-stage\" data-skill=\"test-case-design\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"40\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">Design</text></g></a><g class=\"near-stage\" data-skill=\"cover\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"47.5\" text-anchor=\"middle\">Cover</text></g><a href=\"#skill/pr-review\" aria-label=\"PR Review\"><g class=\"near-stage\" data-skill=\"pr-review\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">PR Review</text></g></a></svg>"
        }
      ],
      "source_path": "skills/cover/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/cover/SKILL.md"
    },
    {
      "id": "crap-analysis",
      "display_name": "CRAP Analysis",
      "short_description": "Configure and run CRAP analysis via repo commands — deterministic review and opt-in refactor.",
      "default_prompt": "Run CRAP analysis on my branch changes.",
      "description": "Run CRAP analysis via repo-configured commands — wizard setup, single-run orchestration, deterministic report review, and opt-in refactor. Use for /do-crap-analysis, /crap-config, or /crap-refactor.",
      "category": "Codebase Improvement",
      "tags": [
        "complexity",
        "coverage",
        "risk",
        "refactor"
      ],
      "primary_purpose": "Identify code with combined complexity and weak coverage so improvement effort is prioritized.",
      "use_when": [
        "A codebase needs evidence-based prioritization of risky, complex, or under-tested areas."
      ],
      "avoid_when": [
        "A single failing behavior needs diagnosis rather than structural risk analysis."
      ],
      "preferred_context": "Complexity measurements, coverage reports, hotspots, and repository constraints.",
      "headline_output": "A ranked list of complex code with weak test coverage",
      "expected_outputs": [
        "Prioritized hotspots",
        "Risk explanation",
        "Improvement candidates"
      ],
      "touches": {
        "reads": [
          ".crap-analysis.json from the base branch (or --config file)",
          "git diff, status and history",
          "coverage and CRAP report JSON and refactor brief",
          "source and test files (refactor)"
        ],
        "writes": [
          ".crap-analysis.json (only /crap-config, after your confirmation)",
          "another file such as package.json scripts (only after you confirm)",
          ".atb-work/crap-analysis/ and its .gitignore",
          "report, refactor brief and coverage files that the configured commands write",
          "source and test edits (only /crap-refactor, after you confirm)",
          "temporary files in the system temp folder"
        ],
        "runs": [
          "bash crap-analysis.sh",
          "git",
          "python3",
          "a command from caller, such as the configured coverage, analysis and verify commands",
          "only named in a script, not started: open"
        ],
        "network": [
          "whatever the repository's configured commands contact"
        ],
        "posts": [],
        "note": "The configured commands run verbatim through eval."
      },
      "example_prompts": [
        "Run CRAP analysis on my branch changes and list the hotspots above the threshold.",
        "Prioritize refactoring targets using complexity and test evidence."
      ],
      "related_skills": [
        "simplify-code",
        "retrofit",
        "code-quality-gate"
      ],
      "workflow_membership": [
        "codebase-improvement"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "codebase-improvement",
          "name": "Technical health and modernization",
          "before": [],
          "after": [
            "simplify-code",
            "retrofit"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"88\" viewBox=\"0 0 360 88\" role=\"group\" aria-labelledby=\"near-crap-analysis-codebase-improvement-title\" aria-describedby=\"near-crap-analysis-codebase-improvement-desc\"><title id=\"near-crap-analysis-codebase-improvement-title\">CRAP Analysis in Technical health and modernization</title><desc id=\"near-crap-analysis-codebase-improvement-desc\">Before: none. After: Simplify Code, Retrofit.</desc><path class=\"flow-line\" d=\"M232 53H242V35.5H252M246 31.5L252 35.5L246 39.5\"/><path class=\"flow-line\" d=\"M232 53H242V70.5H252M246 66.5L252 70.5L246 74.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><g class=\"near-stage\" data-skill=\"crap-analysis\"><rect class=\"flow-box near-current\" x=\"128\" y=\"39.5\" width=\"104\" height=\"27\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"57.5\" text-anchor=\"middle\">CRAP Analysis</text></g><a href=\"#skill/simplify-code\" aria-label=\"Simplify Code\"><g class=\"near-stage\" data-skill=\"simplify-code\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"27\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Simplify Code</text></g></a><a href=\"#skill/retrofit\" aria-label=\"Retrofit\"><g class=\"near-stage\" data-skill=\"retrofit\"><rect class=\"flow-box\" x=\"252\" y=\"57\" width=\"104\" height=\"27\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"75\" text-anchor=\"middle\">Retrofit</text></g></a><text class=\"flow-number\" x=\"56\" y=\"57\" text-anchor=\"middle\">none</text></svg>"
        }
      ],
      "source_path": "skills/crap-analysis/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/crap-analysis/SKILL.md"
    },
    {
      "id": "failure-scenario-design",
      "display_name": "Failure Scenario Design",
      "short_description": "Plan failure scenarios and staging chaos experiments as testable cards.",
      "default_prompt": "Use $failure-scenario-design to turn these reliability risks into scenario cards with Given/When/Then forms, test-first cases, and staging experiment plans.",
      "description": "Turn reliability risks into failure-scenario cards with a hypothesis, steady state, fault, blast radius, abort conditions, Given/When/Then form, and test-first case. Plans chaos experiments and game days for staging. Plan output only. Use after reliability-review marks risks as testable.",
      "category": "Testing & Verification",
      "tags": [
        "chaos-engineering",
        "failure-scenarios",
        "game-day",
        "resilience"
      ],
      "primary_purpose": "Turn reliability risks into failure-scenario cards that become BDD scenarios, test-first cases, and staging chaos experiment plans.",
      "use_when": [
        "A reliability review marks risks as testable.",
        "A team needs a chaos experiment or game day plan for staging."
      ],
      "avoid_when": [
        "The request is to run fault injection now. This skill only writes plans.",
        "The target is production without written approval."
      ],
      "preferred_context": "Reliability review or failure modes, journeys and their SLIs, telemetry, and the staging environment.",
      "headline_output": "Failure-scenario cards and staging experiment plans with abort conditions",
      "expected_outputs": [
        "Scenario cards with hypothesis, steady state, fault, and verification level",
        "Given/When/Then forms and test-first cases",
        "Staging experiment plans with abort and no-go conditions"
      ],
      "touches": {
        "reads": [
          "reliability-review report or the journey and dependency you give",
          "project SLOs, reliability checklist and Toolbelt references and templates"
        ],
        "writes": [
          ".atb-work/failure-scenario-design/<scope>.md or a path you name (not at Light level)",
          ".atb-work/.gitignore (a * line)"
        ],
        "runs": [],
        "network": [
          "official documentation sites of fault tools (only when a plan names tool settings)"
        ],
        "posts": [],
        "note": "The agent runs what the instructions name. Plans only: it never runs fault injection, load or restore tools."
      },
      "example_prompts": [
        "Write failure scenarios for the payment dependency in this reliability review.",
        "Plan a staging game day for zone loss."
      ],
      "related_skills": [
        "reliability-review",
        "bdd-scenarios",
        "test-case-design",
        "cover",
        "phased-delivery"
      ],
      "workflow_membership": [
        "security-sensitive-change",
        "production-readiness",
        "incident-follow-up"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "security-sensitive-change",
          "name": "System design, security, and reliability",
          "before": [
            "reliability-review"
          ],
          "after": [
            "phased-delivery",
            "test-case-design",
            "cover"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"213\" viewBox=\"0 0 360 213\" role=\"group\" aria-labelledby=\"near-failure-scenario-design-security-sensitive-change-title\" aria-describedby=\"near-failure-scenario-design-security-sensitive-change-desc\"><title id=\"near-failure-scenario-design-security-sensitive-change-title\">Failure Scenario Design in System design, security, and reliability</title><desc id=\"near-failure-scenario-design-security-sensitive-change-desc\">Before: Reliability Review. After: Phased Delivery, Test Case Design, Cover.</desc><path class=\"flow-line\" d=\"M108 115.5H118V115.5H128M122 111.5L128 115.5L122 119.5\"/><path class=\"flow-line\" d=\"M232 115.5H242V50.5H252M246 46.5L252 50.5L246 54.5\"/><path class=\"flow-line\" d=\"M232 115.5H242V115.5H252M246 111.5L252 115.5L246 119.5\"/><path class=\"flow-line\" d=\"M232 115.5H242V180.5H252M246 176.5L252 180.5L246 184.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/reliability-review\" aria-label=\"Reliability Review\"><g class=\"near-stage\" data-skill=\"reliability-review\"><rect class=\"flow-box\" x=\"4\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"112.5\" text-anchor=\"middle\">Reliability</text><text class=\"flow-name\" x=\"56\" y=\"127.5\" text-anchor=\"middle\">Review</text></g></a><g class=\"near-stage\" data-skill=\"failure-scenario-design\"><rect class=\"flow-box near-current\" x=\"128\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"105\" text-anchor=\"middle\">Failure</text><text class=\"flow-name\" x=\"180\" y=\"120\" text-anchor=\"middle\">Scenario</text><text class=\"flow-name\" x=\"180\" y=\"135\" text-anchor=\"middle\">Design</text></g><a href=\"#skill/phased-delivery\" aria-label=\"Phased Delivery\"><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"304\" y=\"62.5\" text-anchor=\"middle\">Delivery</text></g></a><a href=\"#skill/test-case-design\" aria-label=\"Test Case Design\"><g class=\"near-stage\" data-skill=\"test-case-design\"><rect class=\"flow-box\" x=\"252\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"112.5\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"304\" y=\"127.5\" text-anchor=\"middle\">Design</text></g></a><a href=\"#skill/cover\" aria-label=\"Cover\"><g class=\"near-stage\" data-skill=\"cover\"><rect class=\"flow-box\" x=\"252\" y=\"152\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"185\" text-anchor=\"middle\">Cover</text></g></a></svg>"
        },
        {
          "workflow": "production-readiness",
          "name": "Production readiness",
          "before": [
            "reliability-review"
          ],
          "after": [
            "reliability-review",
            "ship-it"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"148\" viewBox=\"0 0 360 148\" role=\"group\" aria-labelledby=\"near-failure-scenario-design-production-readiness-title\" aria-describedby=\"near-failure-scenario-design-production-readiness-desc\"><title id=\"near-failure-scenario-design-production-readiness-title\">Failure Scenario Design in Production readiness</title><desc id=\"near-failure-scenario-design-production-readiness-desc\">Before: Reliability Review. After: Reliability Review, Ship It.</desc><path class=\"flow-line\" d=\"M108 83H118V83H128M122 79L128 83L122 87\"/><path class=\"flow-line\" d=\"M232 83H242V50.5H252M246 46.5L252 50.5L246 54.5\"/><path class=\"flow-line\" d=\"M232 83H242V115.5H252M246 111.5L252 115.5L246 119.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/reliability-review\" aria-label=\"Reliability Review\"><g class=\"near-stage\" data-skill=\"reliability-review\"><rect class=\"flow-box\" x=\"4\" y=\"54.5\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"80\" text-anchor=\"middle\">Reliability</text><text class=\"flow-name\" x=\"56\" y=\"95\" text-anchor=\"middle\">Review</text></g></a><g class=\"near-stage\" data-skill=\"failure-scenario-design\"><rect class=\"flow-box near-current\" x=\"128\" y=\"54.5\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"72.5\" text-anchor=\"middle\">Failure</text><text class=\"flow-name\" x=\"180\" y=\"87.5\" text-anchor=\"middle\">Scenario</text><text class=\"flow-name\" x=\"180\" y=\"102.5\" text-anchor=\"middle\">Design</text></g><a href=\"#skill/reliability-review\" aria-label=\"Reliability Review\"><g class=\"near-stage\" data-skill=\"reliability-review\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">Reliability</text><text class=\"flow-name\" x=\"304\" y=\"62.5\" text-anchor=\"middle\">Review</text></g></a><a href=\"#skill/ship-it\" aria-label=\"Ship It\"><g class=\"near-stage\" data-skill=\"ship-it\"><rect class=\"flow-box\" x=\"252\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"120\" text-anchor=\"middle\">Ship It</text></g></a></svg>"
        },
        {
          "workflow": "incident-follow-up",
          "name": "Incident follow-up",
          "before": [
            "reliability-review"
          ],
          "after": [
            "test-case-design",
            "bdd-scenarios"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"148\" viewBox=\"0 0 360 148\" role=\"group\" aria-labelledby=\"near-failure-scenario-design-incident-follow-up-title\" aria-describedby=\"near-failure-scenario-design-incident-follow-up-desc\"><title id=\"near-failure-scenario-design-incident-follow-up-title\">Failure Scenario Design in Incident follow-up</title><desc id=\"near-failure-scenario-design-incident-follow-up-desc\">Before: Reliability Review. After: Test Case Design, BDD Scenarios.</desc><path class=\"flow-line\" d=\"M108 83H118V83H128M122 79L128 83L122 87\"/><path class=\"flow-line\" d=\"M232 83H242V50.5H252M246 46.5L252 50.5L246 54.5\"/><path class=\"flow-line\" d=\"M232 83H242V115.5H252M246 111.5L252 115.5L246 119.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/reliability-review\" aria-label=\"Reliability Review\"><g class=\"near-stage\" data-skill=\"reliability-review\"><rect class=\"flow-box\" x=\"4\" y=\"54.5\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"80\" text-anchor=\"middle\">Reliability</text><text class=\"flow-name\" x=\"56\" y=\"95\" text-anchor=\"middle\">Review</text></g></a><g class=\"near-stage\" data-skill=\"failure-scenario-design\"><rect class=\"flow-box near-current\" x=\"128\" y=\"54.5\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"72.5\" text-anchor=\"middle\">Failure</text><text class=\"flow-name\" x=\"180\" y=\"87.5\" text-anchor=\"middle\">Scenario</text><text class=\"flow-name\" x=\"180\" y=\"102.5\" text-anchor=\"middle\">Design</text></g><a href=\"#skill/test-case-design\" aria-label=\"Test Case Design\"><g class=\"near-stage\" data-skill=\"test-case-design\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"304\" y=\"62.5\" text-anchor=\"middle\">Design</text></g></a><a href=\"#skill/bdd-scenarios\" aria-label=\"BDD Scenarios\"><g class=\"near-stage\" data-skill=\"bdd-scenarios\"><rect class=\"flow-box\" x=\"252\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"120\" text-anchor=\"middle\">BDD Scenarios</text></g></a></svg>"
        }
      ],
      "source_path": "skills/failure-scenario-design/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/failure-scenario-design/SKILL.md"
    },
    {
      "id": "handoff",
      "display_name": "Handoff",
      "short_description": "Write a compact, resumable handoff for another session, agent, or person.",
      "default_prompt": "Write a resumable handoff for this work.",
      "description": "Write a resumable handoff so a fresh agent or person can continue the work without context loss. Use proactively before a context reset or compaction, when pausing a long task, or when transferring work between sessions, agents, or people — in any workflow.",
      "category": "Agent Operations",
      "tags": [
        "handoff",
        "resumability",
        "context",
        "documentation"
      ],
      "primary_purpose": "Produce a concise, evidence-backed handoff that lets another agent resume work safely.",
      "use_when": [
        "Work may pause, transfer ownership, or cross an agent/session boundary."
      ],
      "avoid_when": [
        "The task is complete and needs only a user-facing summary."
      ],
      "preferred_context": "Plan, current state, changed files, decisions, checks, blockers, and next action.",
      "headline_output": "A handoff file that lets the next session resume the work",
      "expected_outputs": [
        "Durable progress record",
        "Evidence links",
        "Explicit resume instructions"
      ],
      "touches": {
        "reads": [
          "session state",
          "plan, investigation or other durable state file",
          "branch, working tree and commit state",
          "recorded check results"
        ],
        "writes": [
          "a handoff file in the OS temporary folder, or the phase handoff path",
          "the fixed handoff file of the repository, ~/.agent-handoffs/<slug>.md",
          "project knowledge notes for lessons (only when authorized)"
        ],
        "runs": [
          "git (branch and working tree state)",
          "python3 handoff_path.py"
        ],
        "network": [],
        "posts": []
      },
      "example_prompts": [
        "Write a resumable handoff for the current implementation state.",
        "Capture decisions, checks, risks, and the exact next step for another agent."
      ],
      "related_skills": [
        "phase-context-workflow",
        "worktree"
      ],
      "workflow_membership": [],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/handoff/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/handoff/SKILL.md"
    },
    {
      "id": "phase-context-workflow",
      "display_name": "Phase Context Workflow",
      "short_description": "Durable phase context for resumable long-running coding-agent work.",
      "default_prompt": "Set up durable phase context for this work.",
      "description": "Keep phase files, context packets, and phase handoffs so long coding-agent work survives /clear or /compact. Use when the user asks for phase files or a context packet, or when `.acc/phases/` already exists.",
      "category": "Agent Operations",
      "tags": [
        "phases",
        "context",
        "resumability",
        "documentation"
      ],
      "primary_purpose": "Maintain durable context and boundaries across a multi-phase implementation.",
      "use_when": [
        "A task spans phases, agents, or context windows and must retain state without redoing work."
      ],
      "avoid_when": [
        "The change is small enough to complete in one uninterrupted session."
      ],
      "preferred_context": "Approved plan, phase state, acceptance criteria, evidence, and deferred scope.",
      "headline_output": "Phase files that keep the state of long work across sessions",
      "expected_outputs": [
        "Phase state",
        "Activity log",
        "Resume and reconciliation instructions"
      ],
      "touches": {
        "reads": [
          "plan, ticket or PRD linked by the phase",
          "phase files, handoffs and context packet",
          "git status and diff"
        ],
        "writes": [
          "phase-NN.md, phase-NN-handoff.md and context-packet.md under .acc/phases/<room>/ (or docs/agent-command-center/phases/)",
          "commits of phase files (only when the project tracks them)"
        ],
        "runs": [
          "git"
        ],
        "network": [],
        "posts": []
      },
      "example_prompts": [
        "Set up durable phase context for this multi-step implementation.",
        "Reconcile the plan, progress, evidence, and next task before continuing."
      ],
      "related_skills": [
        "handoff",
        "phase-gate",
        "phased-delivery"
      ],
      "workflow_membership": [],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/phase-context-workflow/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/phase-context-workflow/SKILL.md"
    },
    {
      "id": "phase-gate",
      "display_name": "Phase Gate",
      "short_description": "Synchronous PR-review gate at a phased-build boundary with isolated review and routing.",
      "default_prompt": "Run a phase gate review for this phase PR.",
      "description": "Run a synchronous PR-review gate at a phased-build boundary. Use when each phase PR needs an isolated subagent review, posted findings, and either team handoff or solo fix-and-merge routing. It runs pr-review. Use pr-review directly for a single review.",
      "category": "Review & Quality",
      "tags": [
        "phase",
        "review",
        "gates"
      ],
      "primary_purpose": "Review whether a delivery phase met its evidence and acceptance criteria before proceeding.",
      "use_when": [
        "Each phase PR needs an isolated subagent review before the next phase starts."
      ],
      "avoid_when": [
        "There is no phase boundary or the work has no defined acceptance evidence.",
        "A single PR needs one review. Use pr-review."
      ],
      "preferred_context": "Phase plan, completed work, checks, acceptance criteria, risks, and deferred items.",
      "headline_output": "A gate decision for the phase PR, with posted findings",
      "expected_outputs": [
        "Gate decision",
        "Evidence summary",
        "Corrections or next-phase conditions"
      ],
      "touches": {
        "reads": [
          "phase PR, its diff, checks and comments",
          "acceptance criteria and plan section (file, URL or tracker)",
          "git history and working tree state",
          "project instructions, package scripts and build files",
          "session evidence packet"
        ],
        "writes": [
          ".atb-work/phase-gate/<slug>/ and .atb-work/evidence/ (check log, evidence packet)",
          ".atb-work/.gitignore (a * line)",
          "Git tree objects from the evidence recorder",
          "review outputs of pr-review (.atb-work/pr-review/ and .git/pr-review-rejections.jsonl)",
          "source and test edits, commits on the phase branch and the pr-improve ledger (only with --merge)"
        ],
        "runs": [
          "python3 skills/phase-gate/scripts/merge-check.py (only with --merge)",
          "python3 shared/contracts/scripts/evidence-packet.py",
          "git",
          "gh (GitHub)",
          "az (Azure Repos)",
          "a command from caller, such as the test, lint or type check command",
          "pr-review in a fresh subagent and pr-improve for fixes",
          "only a word in merge-check.py, not started: open"
        ],
        "network": [
          "github.com (GitHub PRs)",
          "dev.azure.com or visualstudio.com (Azure Repos PRs)",
          "the site of an --intent URL or tracker item"
        ],
        "posts": [
          "PR review summary and inline comments (on by default; not with --no-post)",
          "push of fix commits to the phase branch (only with --merge)",
          "merge of the phase PR, and branch deletion when no open PR depends on it (only with --merge)"
        ]
      },
      "example_prompts": [
        "Review this phase against its acceptance criteria and decide whether it can close.",
        "Run a phase gate and list required corrections before continuing."
      ],
      "related_skills": [
        "pr-review",
        "pr-improve",
        "phased-delivery",
        "phase-context-workflow"
      ],
      "workflow_membership": [
        "pr-review"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "pr-review",
          "name": "Pull request review",
          "before": [
            "pr-improve"
          ],
          "after": [
            "pr-review-reply"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"68\" viewBox=\"0 0 360 68\" role=\"group\" aria-labelledby=\"near-phase-gate-pr-review-title\" aria-describedby=\"near-phase-gate-pr-review-desc\"><title id=\"near-phase-gate-pr-review-title\">Phase Gate in Pull request review</title><desc id=\"near-phase-gate-pr-review-desc\">Before: PR Improve. After: PR Review Reply.</desc><path class=\"flow-line\" d=\"M108 43H118V43H128M122 39L128 43L122 47\"/><path class=\"flow-line\" d=\"M232 43H242V43H252M246 39L252 43L246 47\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/pr-improve\" aria-label=\"PR Improve\"><g class=\"near-stage\" data-skill=\"pr-improve\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"47.5\" text-anchor=\"middle\">PR Improve</text></g></a><g class=\"near-stage\" data-skill=\"phase-gate\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"47.5\" text-anchor=\"middle\">Phase Gate</text></g><a href=\"#skill/pr-review-reply\" aria-label=\"PR Review Reply\"><g class=\"near-stage\" data-skill=\"pr-review-reply\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">PR Review</text><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Reply</text></g></a></svg>"
        }
      ],
      "source_path": "skills/phase-gate/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/phase-gate/SKILL.md"
    },
    {
      "id": "phased-delivery",
      "display_name": "Phased Delivery",
      "short_description": "Deliver requirements or tickets as one PR per phase.",
      "default_prompt": "Use $phased-delivery to plan and deliver this requirement as reviewable PRs.",
      "description": "Plan, review, or deliver requirements as test-first phases with one PR each. Use with a clear raw requirement (use shape-up if vague), an existing plan, or approved tickets. Checks a phase PR against its ticket's acceptance criteria (use pr-review for code findings).",
      "category": "Feature Delivery",
      "tags": [
        "feature",
        "planning",
        "phases",
        "tickets",
        "testing",
        "tdd",
        "review"
      ],
      "primary_purpose": "Deliver approved requirements or tickets through test-first implementation in reviewable phases, one PR per phase.",
      "use_when": [
        "A requirement, plan, or approved project ticket set needs implementation through human-reviewed PRs.",
        "An existing implementation plan needs a report-only readiness check before execution."
      ],
      "avoid_when": [
        "The request is only to define requirements, or an unattended runner owns execution and merge.",
        "The requirement is vague. Use shape-up first.",
        "The task is a code review of a phase PR. Use pr-review."
      ],
      "preferred_context": "Source requirement or approved tickets, acceptance criteria, dependencies, repository state, and PR branch strategy.",
      "headline_output": "One tested, reviewable PR for each phase or ticket",
      "expected_outputs": [
        "Phase-to-PR map",
        "Implementation and verification evidence",
        "One reviewable PR per phase or ticket",
        "Plan readiness and requirement coverage",
        "Red/green test evidence and unit-test coverage gaps"
      ],
      "touches": {
        "reads": [
          "requirements, briefs, approved tickets, plans",
          "repository code, tests and config",
          "diffs, git history, PR metadata",
          "package registry and docs (only for the reuse check)"
        ],
        "writes": [
          "plan or execution record",
          "source and test files, feature files, step definitions",
          "branches and commits",
          ".atb-work/phased-delivery/ scratch and ledger (removed for that plan when finished)",
          ".atb-work/evidence/ check log and packet",
          ".atb-work/.gitignore and .atb-work/phased-delivery/.gitignore",
          "report files and screenshots under .atb-work/"
        ],
        "runs": [
          "git",
          "gh or az (PR work)",
          "a command from caller, such as the test command, coverage and repository checks",
          "python3 (react-rule-scan.py, evidence-packet.py)",
          "code-quality-gate, bdd-scenarios and webapp-testing steps when they apply",
          "subagents (independent review, or delegation when you ask)"
        ],
        "network": [
          "github.com (only for GitHub PRs or tickets)",
          "dev.azure.com (only for Azure Repos)",
          "your Jira site (only when tickets live there)",
          "package registries and public source hosting (only for the reuse check or an approved dependency)"
        ],
        "posts": [
          "branch pushes (when delivery is authorized)",
          "one PR per phase, and retargets of stacked PRs (when authorized)",
          "screenshots attached to a PR (only with an upload you allowed)",
          "merge, publish or deploy (only when you explicitly authorize it)"
        ]
      },
      "example_prompts": [
        "Use Phased Delivery to implement these approved tickets as stacked PRs, one ticket per PR.",
        "Plan and deliver this requirement in reviewable phases.",
        "Implement this feature test-first and cover its important unit-test branches.",
        "Review this plan for missing requirements and disconnected components."
      ],
      "related_skills": [
        "product-discovery",
        "shape-up",
        "phase-gate",
        "handoff",
        "bdd-scenarios"
      ],
      "workflow_membership": [
        "feature-delivery",
        "product-learning",
        "security-sensitive-change",
        "feature-refinement",
        "idea-to-release"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "product-learning",
          "name": "Product decisions and learning",
          "before": [
            "shape-up"
          ],
          "after": [
            "ship-it",
            "product-outcome-review"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"148\" viewBox=\"0 0 360 148\" role=\"group\" aria-labelledby=\"near-phased-delivery-product-learning-title\" aria-describedby=\"near-phased-delivery-product-learning-desc\"><title id=\"near-phased-delivery-product-learning-title\">Phased Delivery in Product decisions and learning</title><desc id=\"near-phased-delivery-product-learning-desc\">Before: Shape Up. After: Ship It, Product Outcome Review.</desc><path class=\"flow-line\" d=\"M108 83H118V83H128M122 79L128 83L122 87\"/><path class=\"flow-line\" d=\"M232 83H242V50.5H252M246 46.5L252 50.5L246 54.5\"/><path class=\"flow-line\" d=\"M232 83H242V115.5H252M246 111.5L252 115.5L246 119.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/shape-up\" aria-label=\"Shape Up\"><g class=\"near-stage\" data-skill=\"shape-up\"><rect class=\"flow-box\" x=\"4\" y=\"54.5\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"87.5\" text-anchor=\"middle\">Shape Up</text></g></a><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box near-current\" x=\"128\" y=\"54.5\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"80\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"180\" y=\"95\" text-anchor=\"middle\">Delivery</text></g><a href=\"#skill/ship-it\" aria-label=\"Ship It\"><g class=\"near-stage\" data-skill=\"ship-it\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Ship It</text></g></a><a href=\"#skill/product-outcome-review\" aria-label=\"Product Outcome Review\"><g class=\"near-stage\" data-skill=\"product-outcome-review\"><rect class=\"flow-box\" x=\"252\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"105\" text-anchor=\"middle\">Product</text><text class=\"flow-name\" x=\"304\" y=\"120\" text-anchor=\"middle\">Outcome</text><text class=\"flow-name\" x=\"304\" y=\"135\" text-anchor=\"middle\">Review</text></g></a></svg>"
        },
        {
          "workflow": "feature-delivery",
          "name": "Feature delivery",
          "before": [
            "shape-up",
            "story-refinement",
            "bdd-scenarios"
          ],
          "after": [
            "pr-review"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"168\" viewBox=\"0 0 360 168\" role=\"group\" aria-labelledby=\"near-phased-delivery-feature-delivery-title\" aria-describedby=\"near-phased-delivery-feature-delivery-desc\"><title id=\"near-phased-delivery-feature-delivery-title\">Phased Delivery in Feature delivery</title><desc id=\"near-phased-delivery-feature-delivery-desc\">Before: Shape Up, Story Refinement, BDD Scenarios. After: PR Review.</desc><path class=\"flow-line\" d=\"M108 43H118V93H128M122 89L128 93L122 97\"/><path class=\"flow-line\" d=\"M108 93H118V93H128M122 89L128 93L122 97\"/><path class=\"flow-line\" d=\"M108 143H118V93H128M122 89L128 93L122 97\"/><path class=\"flow-line\" d=\"M232 93H242V93H252M246 89L252 93L246 97\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/shape-up\" aria-label=\"Shape Up\"><g class=\"near-stage\" data-skill=\"shape-up\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"47.5\" text-anchor=\"middle\">Shape Up</text></g></a><a href=\"#skill/story-refinement\" aria-label=\"Story Refinement\"><g class=\"near-stage\" data-skill=\"story-refinement\"><rect class=\"flow-box\" x=\"4\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"90\" text-anchor=\"middle\">Story</text><text class=\"flow-name\" x=\"56\" y=\"105\" text-anchor=\"middle\">Refinement</text></g></a><a href=\"#skill/bdd-scenarios\" aria-label=\"BDD Scenarios\"><g class=\"near-stage\" data-skill=\"bdd-scenarios\"><rect class=\"flow-box\" x=\"4\" y=\"122\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"147.5\" text-anchor=\"middle\">BDD Scenarios</text></g></a><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box near-current\" x=\"128\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"90\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"180\" y=\"105\" text-anchor=\"middle\">Delivery</text></g><a href=\"#skill/pr-review\" aria-label=\"PR Review\"><g class=\"near-stage\" data-skill=\"pr-review\"><rect class=\"flow-box\" x=\"252\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"97.5\" text-anchor=\"middle\">PR Review</text></g></a></svg>"
        },
        {
          "workflow": "feature-refinement",
          "name": "Feature refinement",
          "before": [
            "story-refinement",
            "test-case-design",
            "bdd-scenarios",
            "ticket-sync"
          ],
          "after": [
            "code-quality-gate"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"218\" viewBox=\"0 0 360 218\" role=\"group\" aria-labelledby=\"near-phased-delivery-feature-refinement-title\" aria-describedby=\"near-phased-delivery-feature-refinement-desc\"><title id=\"near-phased-delivery-feature-refinement-title\">Phased Delivery in Feature refinement</title><desc id=\"near-phased-delivery-feature-refinement-desc\">Before: Story Refinement, Test Case Design, BDD Scenarios, Ticket Sync. After: Code Quality Gate.</desc><path class=\"flow-line\" d=\"M108 43H118V118H128M122 114L128 118L122 122\"/><path class=\"flow-line\" d=\"M108 93H118V118H128M122 114L128 118L122 122\"/><path class=\"flow-line\" d=\"M108 143H118V118H128M122 114L128 118L122 122\"/><path class=\"flow-line\" d=\"M108 193H118V118H128M122 114L128 118L122 122\"/><path class=\"flow-line\" d=\"M232 118H242V118H252M246 114L252 118L246 122\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/story-refinement\" aria-label=\"Story Refinement\"><g class=\"near-stage\" data-skill=\"story-refinement\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"40\" text-anchor=\"middle\">Story</text><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">Refinement</text></g></a><a href=\"#skill/test-case-design\" aria-label=\"Test Case Design\"><g class=\"near-stage\" data-skill=\"test-case-design\"><rect class=\"flow-box\" x=\"4\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"90\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"56\" y=\"105\" text-anchor=\"middle\">Design</text></g></a><a href=\"#skill/bdd-scenarios\" aria-label=\"BDD Scenarios\"><g class=\"near-stage\" data-skill=\"bdd-scenarios\"><rect class=\"flow-box\" x=\"4\" y=\"122\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"147.5\" text-anchor=\"middle\">BDD Scenarios</text></g></a><a href=\"#skill/ticket-sync\" aria-label=\"Ticket Sync\"><g class=\"near-stage\" data-skill=\"ticket-sync\"><rect class=\"flow-box\" x=\"4\" y=\"172\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"197.5\" text-anchor=\"middle\">Ticket Sync</text></g></a><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box near-current\" x=\"128\" y=\"97\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"115\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"180\" y=\"130\" text-anchor=\"middle\">Delivery</text></g><a href=\"#skill/code-quality-gate\" aria-label=\"Code Quality Gate\"><g class=\"near-stage\" data-skill=\"code-quality-gate\"><rect class=\"flow-box\" x=\"252\" y=\"97\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"115\" text-anchor=\"middle\">Code Quality</text><text class=\"flow-name\" x=\"304\" y=\"130\" text-anchor=\"middle\">Gate</text></g></a></svg>"
        },
        {
          "workflow": "security-sensitive-change",
          "name": "System design, security, and reliability",
          "before": [
            "reliability-review",
            "failure-scenario-design"
          ],
          "after": [
            "test-case-design",
            "cover",
            "security-audit"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"213\" viewBox=\"0 0 360 213\" role=\"group\" aria-labelledby=\"near-phased-delivery-security-sensitive-change-title\" aria-describedby=\"near-phased-delivery-security-sensitive-change-desc\"><title id=\"near-phased-delivery-security-sensitive-change-title\">Phased Delivery in System design, security, and reliability</title><desc id=\"near-phased-delivery-security-sensitive-change-desc\">Before: Reliability Review, Failure Scenario Design. After: Test Case Design, Cover, Security Audit.</desc><path class=\"flow-line\" d=\"M108 83H118V115.5H128M122 111.5L128 115.5L122 119.5\"/><path class=\"flow-line\" d=\"M108 148H118V115.5H128M122 111.5L128 115.5L122 119.5\"/><path class=\"flow-line\" d=\"M232 115.5H242V50.5H252M246 46.5L252 50.5L246 54.5\"/><path class=\"flow-line\" d=\"M232 115.5H242V115.5H252M246 111.5L252 115.5L246 119.5\"/><path class=\"flow-line\" d=\"M232 115.5H242V180.5H252M246 176.5L252 180.5L246 184.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/reliability-review\" aria-label=\"Reliability Review\"><g class=\"near-stage\" data-skill=\"reliability-review\"><rect class=\"flow-box\" x=\"4\" y=\"54.5\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"80\" text-anchor=\"middle\">Reliability</text><text class=\"flow-name\" x=\"56\" y=\"95\" text-anchor=\"middle\">Review</text></g></a><a href=\"#skill/failure-scenario-design\" aria-label=\"Failure Scenario Design\"><g class=\"near-stage\" data-skill=\"failure-scenario-design\"><rect class=\"flow-box\" x=\"4\" y=\"119.5\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"137.5\" text-anchor=\"middle\">Failure</text><text class=\"flow-name\" x=\"56\" y=\"152.5\" text-anchor=\"middle\">Scenario</text><text class=\"flow-name\" x=\"56\" y=\"167.5\" text-anchor=\"middle\">Design</text></g></a><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box near-current\" x=\"128\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"112.5\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"180\" y=\"127.5\" text-anchor=\"middle\">Delivery</text></g><a href=\"#skill/test-case-design\" aria-label=\"Test Case Design\"><g class=\"near-stage\" data-skill=\"test-case-design\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"304\" y=\"62.5\" text-anchor=\"middle\">Design</text></g></a><a href=\"#skill/cover\" aria-label=\"Cover\"><g class=\"near-stage\" data-skill=\"cover\"><rect class=\"flow-box\" x=\"252\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"120\" text-anchor=\"middle\">Cover</text></g></a><a href=\"#skill/security-audit\" aria-label=\"Security Audit\"><g class=\"near-stage\" data-skill=\"security-audit\"><rect class=\"flow-box\" x=\"252\" y=\"152\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"177.5\" text-anchor=\"middle\">Security</text><text class=\"flow-name\" x=\"304\" y=\"192.5\" text-anchor=\"middle\">Audit</text></g></a></svg>"
        },
        {
          "workflow": "idea-to-release",
          "name": "Idea to release",
          "before": [
            "story-refinement",
            "bdd-scenarios"
          ],
          "after": [
            "pr-review"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"118\" viewBox=\"0 0 360 118\" role=\"group\" aria-labelledby=\"near-phased-delivery-idea-to-release-title\" aria-describedby=\"near-phased-delivery-idea-to-release-desc\"><title id=\"near-phased-delivery-idea-to-release-title\">Phased Delivery in Idea to release</title><desc id=\"near-phased-delivery-idea-to-release-desc\">Before: Story Refinement, BDD Scenarios. After: PR Review.</desc><path class=\"flow-line\" d=\"M108 43H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M108 93H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M232 68H242V68H252M246 64L252 68L246 72\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/story-refinement\" aria-label=\"Story Refinement\"><g class=\"near-stage\" data-skill=\"story-refinement\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"40\" text-anchor=\"middle\">Story</text><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">Refinement</text></g></a><a href=\"#skill/bdd-scenarios\" aria-label=\"BDD Scenarios\"><g class=\"near-stage\" data-skill=\"bdd-scenarios\"><rect class=\"flow-box\" x=\"4\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"97.5\" text-anchor=\"middle\">BDD Scenarios</text></g></a><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box near-current\" x=\"128\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"65\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"180\" y=\"80\" text-anchor=\"middle\">Delivery</text></g><a href=\"#skill/pr-review\" aria-label=\"PR Review\"><g class=\"near-stage\" data-skill=\"pr-review\"><rect class=\"flow-box\" x=\"252\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"72.5\" text-anchor=\"middle\">PR Review</text></g></a></svg>"
        }
      ],
      "source_path": "skills/phased-delivery/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/phased-delivery/SKILL.md"
    },
    {
      "id": "pr-improve",
      "display_name": "PR Improve",
      "short_description": "Improve a PR in bounded verified rounds.",
      "default_prompt": "Use $pr-improve to address accepted PR findings within scope.",
      "description": "Iteratively fix an agreed PR review ledger within a frozen scope and verify each round. Use to improve a PR after findings exist; not for one-time review or broad cleanup. Use pr-review-reply to answer reviewer threads.",
      "category": "Review & Quality",
      "tags": [
        "pr",
        "fix",
        "rereview",
        "review"
      ],
      "primary_purpose": "Apply review-driven improvements and verify that a pull request is stronger after feedback.",
      "use_when": [
        "A pull request has actionable findings that need implementation and re-checking."
      ],
      "avoid_when": [
        "No review findings exist or the task is a fresh implementation.",
        "The task is to answer reviewer threads. Use pr-review-reply."
      ],
      "preferred_context": "Pull request diff, review findings, repository checks, and unresolved threads.",
      "headline_output": "Review findings fixed in the PR and checked again",
      "expected_outputs": [
        "Implemented review fixes",
        "Updated tests or docs",
        "Rereview evidence"
      ],
      "touches": {
        "reads": [
          "review findings: pr-review report, reply blocks or human review threads",
          "PR metadata, diff, git history and source",
          "project rules and .pr-review.md"
        ],
        "writes": [
          ".atb-work/pr-improve/<target>/ baseline, initial diff and ledger",
          ".atb-work/pr-improve/.gitignore",
          ".atb-work/pr-review/ files and .git/pr-review-rejections.jsonl (from the re-reviews)",
          "source and test edits inside the frozen scope",
          "commits (only when you or the calling workflow authorize them)"
        ],
        "runs": [
          "git",
          "a command from caller, such as the test command",
          "pr-review each round, with sub-agents",
          "python3 tier-signals.py and react-rule-scan.py (in the re-review)",
          "gh or az (PR targets)"
        ],
        "network": [
          "github.com or dev.azure.com (only for a PR target or its review threads)",
          "the git remote (git fetch, and push if authorized)"
        ],
        "posts": [
          "pushes to the PR branch (only when you or the calling workflow authorize them)"
        ],
        "note": "The re-review does not pass --comment."
      },
      "example_prompts": [
        "Apply the actionable review findings on this pull request and rerun checks.",
        "Improve this PR from the review comments, preserving intent and documenting tradeoffs."
      ],
      "related_skills": [
        "pr-review",
        "pr-review-reply",
        "code-quality-gate"
      ],
      "workflow_membership": [
        "pr-review"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "pr-review",
          "name": "Pull request review",
          "before": [
            "pr-review"
          ],
          "after": [
            "phase-gate"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"53\" viewBox=\"0 0 360 53\" role=\"group\" aria-labelledby=\"near-pr-improve-pr-review-title\" aria-describedby=\"near-pr-improve-pr-review-desc\"><title id=\"near-pr-improve-pr-review-title\">PR Improve in Pull request review</title><desc id=\"near-pr-improve-pr-review-desc\">Before: PR Review. After: Phase Gate.</desc><path class=\"flow-line\" d=\"M108 35.5H118V35.5H128M122 31.5L128 35.5L122 39.5\"/><path class=\"flow-line\" d=\"M232 35.5H242V35.5H252M246 31.5L252 35.5L246 39.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/pr-review\" aria-label=\"PR Review\"><g class=\"near-stage\" data-skill=\"pr-review\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"27\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"40\" text-anchor=\"middle\">PR Review</text></g></a><g class=\"near-stage\" data-skill=\"pr-improve\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"27\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"40\" text-anchor=\"middle\">PR Improve</text></g><a href=\"#skill/phase-gate\" aria-label=\"Phase Gate\"><g class=\"near-stage\" data-skill=\"phase-gate\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"27\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Phase Gate</text></g></a></svg>"
        }
      ],
      "source_path": "skills/pr-improve/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/pr-improve/SKILL.md"
    },
    {
      "id": "pr-review",
      "display_name": "PR Review",
      "short_description": "Tiered code review for PRs, branches, or local diffs with evidence-backed findings.",
      "default_prompt": "Review this PR, branch, or local diff.",
      "description": "Review a PR, branch, or local diff with a tiered, multi-agent code-review process (light/standard/deep). Use before merge or when auditing changed code for bugs, security, performance, reliability, tests, maintainability, and standards compliance.",
      "category": "Review & Quality",
      "tags": [
        "pr",
        "code-review",
        "risk",
        "review"
      ],
      "primary_purpose": "Review a change for correctness, regressions, maintainability, and delivery risk.",
      "use_when": [
        "A pull request or diff needs an independent, evidence-backed review.",
        "A local diff needs review before a PR exists. Use /review-diff, which reports findings only and never posts.",
        "A change needs a /pr-ready-check readiness verdict before a PR opens, or a /role-review from one role (product, engineering, design, QA, security, or release)."
      ],
      "avoid_when": [
        "The request is only to implement a known change and no review is needed yet."
      ],
      "preferred_context": "Diff, base branch, issue or acceptance criteria, tests, and repository conventions.",
      "headline_output": "Findings ranked by severity, with evidence and a verdict",
      "expected_outputs": [
        "Prioritized findings",
        "Evidence and severity",
        "Approval or correction recommendation"
      ],
      "touches": {
        "reads": [
          "diff of a PR, branch or local changes, and changed and neighbor files",
          "git history (log, blame, show)",
          "project standards, .pr-review.md and risk areas from the base branch",
          "PR title, body, comments, review threads, linked issues and work items",
          "intent files or URLs and a session evidence packet",
          "rejection memory"
        ],
        "writes": [
          ".atb-work/pr-review/<slug>/ (intent copies, frozen diff, findings) and .atb-work/pr-review/<slug>.md",
          ".atb-work/.gitignore (a * line)",
          ".git/pr-review-rejections.jsonl",
          "remote-tracking refs (git fetch)",
          ".pr-review.md (only through /pr-review-init without --print)",
          ".atb-work/ready-gate/evidence.tsv (only for a readiness check with the ready gate installed)",
          "a benchmark ledger file (only for a benchmark run)",
          "source edits (only when you ask to apply review fixes)"
        ],
        "runs": [
          "git",
          "gh (GitHub)",
          "az (Azure Repos)",
          "python3 scripts: tier-signals.py, check-lines.py, fingerprint.py, review-verdict.py, react-rule-scan.py",
          "jq and shasum or sha256sum (when needed)",
          "required tests, lint and build commands, and ready-evidence.sh (only for a readiness check)"
        ],
        "network": [
          "github.com (PR targets and GitHub issue intent)",
          "dev.azure.com or visualstudio.com (Azure Repos)",
          "the git remote (git fetch for branch and Azure targets)",
          "the site of an --intent URL"
        ],
        "posts": [
          "PR review summary and inline comments (only with --comment)",
          "Azure Repos vote (only when you ask)"
        ],
        "note": "/review-diff never posts and reads no PR."
      },
      "example_prompts": [
        "Review this PR for correctness, regressions, and maintainability.",
        "Perform a risk-focused code review of this diff and report actionable findings first."
      ],
      "related_skills": [
        "pr-improve",
        "pr-review-reply",
        "code-quality-gate",
        "security-audit",
        "risk-area-mapping"
      ],
      "workflow_membership": [
        "feature-delivery",
        "pr-review",
        "codebase-improvement",
        "security-sensitive-change",
        "risk-based-testing",
        "idea-to-release"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "feature-delivery",
          "name": "Feature delivery",
          "before": [
            "phased-delivery",
            "code-quality-gate"
          ],
          "after": [
            "ship-it"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"118\" viewBox=\"0 0 360 118\" role=\"group\" aria-labelledby=\"near-pr-review-feature-delivery-title\" aria-describedby=\"near-pr-review-feature-delivery-desc\"><title id=\"near-pr-review-feature-delivery-title\">PR Review in Feature delivery</title><desc id=\"near-pr-review-feature-delivery-desc\">Before: Phased Delivery, Code Quality Gate. After: Ship It.</desc><path class=\"flow-line\" d=\"M108 43H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M108 93H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M232 68H242V68H252M246 64L252 68L246 72\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/phased-delivery\" aria-label=\"Phased Delivery\"><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"40\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">Delivery</text></g></a><a href=\"#skill/code-quality-gate\" aria-label=\"Code Quality Gate\"><g class=\"near-stage\" data-skill=\"code-quality-gate\"><rect class=\"flow-box\" x=\"4\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"90\" text-anchor=\"middle\">Code Quality</text><text class=\"flow-name\" x=\"56\" y=\"105\" text-anchor=\"middle\">Gate</text></g></a><g class=\"near-stage\" data-skill=\"pr-review\"><rect class=\"flow-box near-current\" x=\"128\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"72.5\" text-anchor=\"middle\">PR Review</text></g><a href=\"#skill/ship-it\" aria-label=\"Ship It\"><g class=\"near-stage\" data-skill=\"ship-it\"><rect class=\"flow-box\" x=\"252\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"72.5\" text-anchor=\"middle\">Ship It</text></g></a></svg>"
        },
        {
          "workflow": "risk-based-testing",
          "name": "Risk-based testing",
          "before": [
            "risk-area-mapping",
            "test-case-design"
          ],
          "after": [
            "pr-improve",
            "pr-review-reply"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"118\" viewBox=\"0 0 360 118\" role=\"group\" aria-labelledby=\"near-pr-review-risk-based-testing-title\" aria-describedby=\"near-pr-review-risk-based-testing-desc\"><title id=\"near-pr-review-risk-based-testing-title\">PR Review in Risk-based testing</title><desc id=\"near-pr-review-risk-based-testing-desc\">Before: Risk Area Mapping, Test Case Design. After: PR Improve, PR Review Reply.</desc><path class=\"flow-line\" d=\"M108 43H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M108 93H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M232 68H242V43H252M246 39L252 43L246 47\"/><path class=\"flow-line\" d=\"M232 68H242V93H252M246 89L252 93L246 97\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/risk-area-mapping\" aria-label=\"Risk Area Mapping\"><g class=\"near-stage\" data-skill=\"risk-area-mapping\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"40\" text-anchor=\"middle\">Risk Area</text><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">Mapping</text></g></a><a href=\"#skill/test-case-design\" aria-label=\"Test Case Design\"><g class=\"near-stage\" data-skill=\"test-case-design\"><rect class=\"flow-box\" x=\"4\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"90\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"56\" y=\"105\" text-anchor=\"middle\">Design</text></g></a><g class=\"near-stage\" data-skill=\"pr-review\"><rect class=\"flow-box near-current\" x=\"128\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"72.5\" text-anchor=\"middle\">PR Review</text></g><a href=\"#skill/pr-improve\" aria-label=\"PR Improve\"><g class=\"near-stage\" data-skill=\"pr-improve\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">PR Improve</text></g></a><a href=\"#skill/pr-review-reply\" aria-label=\"PR Review Reply\"><g class=\"near-stage\" data-skill=\"pr-review-reply\"><rect class=\"flow-box\" x=\"252\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"90\" text-anchor=\"middle\">PR Review</text><text class=\"flow-name\" x=\"304\" y=\"105\" text-anchor=\"middle\">Reply</text></g></a></svg>"
        },
        {
          "workflow": "bug-fixing",
          "name": "Bug fixing",
          "before": [
            "code-quality-gate"
          ],
          "after": [
            "ship-it"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"68\" viewBox=\"0 0 360 68\" role=\"group\" aria-labelledby=\"near-pr-review-bug-fixing-title\" aria-describedby=\"near-pr-review-bug-fixing-desc\"><title id=\"near-pr-review-bug-fixing-title\">PR Review in Bug fixing</title><desc id=\"near-pr-review-bug-fixing-desc\">Before: Code Quality Gate. After: Ship It.</desc><path class=\"flow-line\" d=\"M108 43H118V43H128M122 39L128 43L122 47\"/><path class=\"flow-line\" d=\"M232 43H242V43H252M246 39L252 43L246 47\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/code-quality-gate\" aria-label=\"Code Quality Gate\"><g class=\"near-stage\" data-skill=\"code-quality-gate\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"40\" text-anchor=\"middle\">Code Quality</text><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">Gate</text></g></a><g class=\"near-stage\" data-skill=\"pr-review\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"47.5\" text-anchor=\"middle\">PR Review</text></g><a href=\"#skill/ship-it\" aria-label=\"Ship It\"><g class=\"near-stage\" data-skill=\"ship-it\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">Ship It</text></g></a></svg>"
        },
        {
          "workflow": "pr-review",
          "name": "Pull request review",
          "before": [],
          "after": [
            "pr-improve",
            "pr-review-reply"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"118\" viewBox=\"0 0 360 118\" role=\"group\" aria-labelledby=\"near-pr-review-pr-review-title\" aria-describedby=\"near-pr-review-pr-review-desc\"><title id=\"near-pr-review-pr-review-title\">PR Review in Pull request review</title><desc id=\"near-pr-review-pr-review-desc\">Before: none. After: PR Improve, PR Review Reply.</desc><path class=\"flow-line\" d=\"M232 68H242V43H252M246 39L252 43L246 47\"/><path class=\"flow-line\" d=\"M232 68H242V93H252M246 89L252 93L246 97\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><g class=\"near-stage\" data-skill=\"pr-review\"><rect class=\"flow-box near-current\" x=\"128\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"72.5\" text-anchor=\"middle\">PR Review</text></g><a href=\"#skill/pr-improve\" aria-label=\"PR Improve\"><g class=\"near-stage\" data-skill=\"pr-improve\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">PR Improve</text></g></a><a href=\"#skill/pr-review-reply\" aria-label=\"PR Review Reply\"><g class=\"near-stage\" data-skill=\"pr-review-reply\"><rect class=\"flow-box\" x=\"252\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"90\" text-anchor=\"middle\">PR Review</text><text class=\"flow-name\" x=\"304\" y=\"105\" text-anchor=\"middle\">Reply</text></g></a><text class=\"flow-number\" x=\"56\" y=\"72\" text-anchor=\"middle\">none</text></svg>"
        },
        {
          "workflow": "security-sensitive-change",
          "name": "System design, security, and reliability",
          "before": [
            "code-quality-gate"
          ],
          "after": [
            "ship-it"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"68\" viewBox=\"0 0 360 68\" role=\"group\" aria-labelledby=\"near-pr-review-security-sensitive-change-title\" aria-describedby=\"near-pr-review-security-sensitive-change-desc\"><title id=\"near-pr-review-security-sensitive-change-title\">PR Review in System design, security, and reliability</title><desc id=\"near-pr-review-security-sensitive-change-desc\">Before: Code Quality Gate. After: Ship It.</desc><path class=\"flow-line\" d=\"M108 43H118V43H128M122 39L128 43L122 47\"/><path class=\"flow-line\" d=\"M232 43H242V43H252M246 39L252 43L246 47\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/code-quality-gate\" aria-label=\"Code Quality Gate\"><g class=\"near-stage\" data-skill=\"code-quality-gate\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"40\" text-anchor=\"middle\">Code Quality</text><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">Gate</text></g></a><g class=\"near-stage\" data-skill=\"pr-review\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"47.5\" text-anchor=\"middle\">PR Review</text></g><a href=\"#skill/ship-it\" aria-label=\"Ship It\"><g class=\"near-stage\" data-skill=\"ship-it\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">Ship It</text></g></a></svg>"
        },
        {
          "workflow": "idea-to-release",
          "name": "Idea to release",
          "before": [
            "phased-delivery"
          ],
          "after": [
            "ship-it"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"68\" viewBox=\"0 0 360 68\" role=\"group\" aria-labelledby=\"near-pr-review-idea-to-release-title\" aria-describedby=\"near-pr-review-idea-to-release-desc\"><title id=\"near-pr-review-idea-to-release-title\">PR Review in Idea to release</title><desc id=\"near-pr-review-idea-to-release-desc\">Before: Phased Delivery. After: Ship It.</desc><path class=\"flow-line\" d=\"M108 43H118V43H128M122 39L128 43L122 47\"/><path class=\"flow-line\" d=\"M232 43H242V43H252M246 39L252 43L246 47\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/phased-delivery\" aria-label=\"Phased Delivery\"><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"40\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">Delivery</text></g></a><g class=\"near-stage\" data-skill=\"pr-review\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"47.5\" text-anchor=\"middle\">PR Review</text></g><a href=\"#skill/ship-it\" aria-label=\"Ship It\"><g class=\"near-stage\" data-skill=\"ship-it\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">Ship It</text></g></a></svg>"
        }
      ],
      "source_path": "skills/pr-review/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/pr-review/SKILL.md"
    },
    {
      "id": "pr-review-reply",
      "display_name": "PR Review Reply",
      "short_description": "Triage PR review threads, triage each thread against code changed since the review, and draft per-thread replies.",
      "default_prompt": "Handle these PR review comments.",
      "description": "Handle the PR-review round-trip: read reviewer threads, triage each one against code changed since the review, and draft per-thread replies. Use to reply to a human reviewer's threads or close a /pr-review loop. Use pr-improve to fix accepted findings in code.",
      "category": "Review & Quality",
      "tags": [
        "review-comments",
        "threads",
        "pr",
        "review"
      ],
      "primary_purpose": "Respond to pull request review threads with concise evidence and clear disposition.",
      "use_when": [
        "Review comments need replies that explain fixes, decisions, or justified non-changes."
      ],
      "avoid_when": [
        "The pull request has not been reviewed or needs implementation rather than communication.",
        "The task is to fix accepted findings in code. Use pr-improve."
      ],
      "preferred_context": "Review thread, changed code, check results, and project conventions.",
      "headline_output": "A reply for each review thread, with evidence",
      "expected_outputs": [
        "Thread responses",
        "Evidence references",
        "Explicit unresolved decisions"
      ],
      "touches": {
        "reads": [
          "PR review threads, reviews and comments",
          "PR metadata",
          "diff and git log since the reviewed commit",
          "code, or comments you paste when there is no host"
        ],
        "writes": [
          "source files (only when you ask for follow-up changes)",
          "temporary request body files for posting",
          "fetched git refs"
        ],
        "runs": [
          "git",
          "gh",
          "az"
        ],
        "network": [
          "github.com (GitHub PRs)",
          "dev.azure.com (Azure Repos PRs)"
        ],
        "posts": [
          "replies on review threads and PR comments (only with --post, after confirmation)",
          "thread status changed to resolved (only when you explicitly ask)"
        ]
      },
      "example_prompts": [
        "Draft evidence-backed replies to the open review threads.",
        "Respond to these PR comments and distinguish fixes from justified non-changes."
      ],
      "related_skills": [
        "pr-review",
        "pr-improve",
        "handoff"
      ],
      "workflow_membership": [
        "pr-review"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "pr-review",
          "name": "Pull request review",
          "before": [
            "pr-review",
            "phase-gate"
          ],
          "after": [
            "handoff"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"118\" viewBox=\"0 0 360 118\" role=\"group\" aria-labelledby=\"near-pr-review-reply-pr-review-title\" aria-describedby=\"near-pr-review-reply-pr-review-desc\"><title id=\"near-pr-review-reply-pr-review-title\">PR Review Reply in Pull request review</title><desc id=\"near-pr-review-reply-pr-review-desc\">Before: PR Review, Phase Gate. After: Handoff.</desc><path class=\"flow-line\" d=\"M108 43H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M108 93H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M232 68H242V68H252M246 64L252 68L246 72\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/pr-review\" aria-label=\"PR Review\"><g class=\"near-stage\" data-skill=\"pr-review\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"47.5\" text-anchor=\"middle\">PR Review</text></g></a><a href=\"#skill/phase-gate\" aria-label=\"Phase Gate\"><g class=\"near-stage\" data-skill=\"phase-gate\"><rect class=\"flow-box\" x=\"4\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"97.5\" text-anchor=\"middle\">Phase Gate</text></g></a><g class=\"near-stage\" data-skill=\"pr-review-reply\"><rect class=\"flow-box near-current\" x=\"128\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"65\" text-anchor=\"middle\">PR Review</text><text class=\"flow-name\" x=\"180\" y=\"80\" text-anchor=\"middle\">Reply</text></g><a href=\"#skill/handoff\" aria-label=\"Handoff\"><g class=\"near-stage\" data-skill=\"handoff\"><rect class=\"flow-box\" x=\"252\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"72.5\" text-anchor=\"middle\">Handoff</text></g></a></svg>"
        }
      ],
      "source_path": "skills/pr-review-reply/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/pr-review-reply/SKILL.md"
    },
    {
      "id": "product-discovery",
      "display_name": "Product Discovery",
      "short_description": "Assess evidence before shaping a product idea.",
      "default_prompt": "Use $product-discovery to assess this opportunity before shaping.",
      "description": "Frame a product opportunity with evidence, assumptions, risks, experiments, and success thresholds before shape-up. Use when deciding what to build, not when a brief is already approved.",
      "category": "Discovery & Planning",
      "tags": [
        "opportunity",
        "evidence",
        "experiments",
        "planning"
      ],
      "primary_purpose": "Turn an opportunity or problem into evidence-backed scope and a useful next decision.",
      "use_when": [
        "The desired outcome, user problem, or evidence is unclear before implementation."
      ],
      "avoid_when": [
        "Acceptance criteria and implementation scope are already settled."
      ],
      "preferred_context": "User problem, stakeholders, evidence, constraints, alternatives, and decision horizon.",
      "headline_output": "An opportunity brief with evidence, assumptions, and risks",
      "expected_outputs": [
        "Problem framing",
        "Evidence and assumptions",
        "Decision-ready opportunity brief"
      ],
      "touches": {
        "reads": [
          "supplied research, product data and support reports",
          "files you name"
        ],
        "writes": [
          ".atb-work/product-discovery/<slug>.md or the path you name (only for a durable artifact)",
          ".atb-work/.gitignore",
          "a product measurement plan file (when useful)"
        ],
        "runs": [],
        "network": [
          "your ticket tracker (only if the next action needs tickets)"
        ],
        "posts": [
          "external tickets (only when the requested next action needs them)"
        ],
        "note": "The agent runs what the instructions name. It does not scan the repository."
      },
      "example_prompts": [
        "Explore this product problem and produce a decision-ready brief.",
        "Identify assumptions, evidence gaps, and the smallest useful experiment for this idea."
      ],
      "related_skills": [
        "shape-up",
        "ticket-discovery",
        "phased-delivery",
        "user-research-synthesis",
        "product-outcome-review"
      ],
      "workflow_membership": [
        "feature-delivery",
        "product-learning",
        "idea-to-release"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "product-learning",
          "name": "Product decisions and learning",
          "before": [
            "user-research-synthesis",
            "product-outcome-review"
          ],
          "after": [
            "shape-up",
            "product-outcome-review"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"148\" viewBox=\"0 0 360 148\" role=\"group\" aria-labelledby=\"near-product-discovery-product-learning-title\" aria-describedby=\"near-product-discovery-product-learning-desc\"><title id=\"near-product-discovery-product-learning-title\">Product Discovery in Product decisions and learning</title><desc id=\"near-product-discovery-product-learning-desc\">Before: User Research Synthesis, Product Outcome Review. After: Shape Up, Product Outcome Review.</desc><path class=\"flow-line\" d=\"M108 50.5H118V83H128M122 79L128 83L122 87\"/><path class=\"flow-line\" d=\"M108 115.5H118V83H128M122 79L128 83L122 87\"/><path class=\"flow-line\" d=\"M232 83H242V50.5H252M246 46.5L252 50.5L246 54.5\"/><path class=\"flow-line\" d=\"M232 83H242V115.5H252M246 111.5L252 115.5L246 119.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/user-research-synthesis\" aria-label=\"User Research Synthesis\"><g class=\"near-stage\" data-skill=\"user-research-synthesis\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"47.5\" text-anchor=\"middle\">User Research</text><text class=\"flow-name\" x=\"56\" y=\"62.5\" text-anchor=\"middle\">Synthesis</text></g></a><a href=\"#skill/product-outcome-review\" aria-label=\"Product Outcome Review\"><g class=\"near-stage\" data-skill=\"product-outcome-review\"><rect class=\"flow-box\" x=\"4\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"105\" text-anchor=\"middle\">Product</text><text class=\"flow-name\" x=\"56\" y=\"120\" text-anchor=\"middle\">Outcome</text><text class=\"flow-name\" x=\"56\" y=\"135\" text-anchor=\"middle\">Review</text></g></a><g class=\"near-stage\" data-skill=\"product-discovery\"><rect class=\"flow-box near-current\" x=\"128\" y=\"54.5\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"80\" text-anchor=\"middle\">Product</text><text class=\"flow-name\" x=\"180\" y=\"95\" text-anchor=\"middle\">Discovery</text></g><a href=\"#skill/shape-up\" aria-label=\"Shape Up\"><g class=\"near-stage\" data-skill=\"shape-up\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Shape Up</text></g></a><a href=\"#skill/product-outcome-review\" aria-label=\"Product Outcome Review\"><g class=\"near-stage\" data-skill=\"product-outcome-review\"><rect class=\"flow-box\" x=\"252\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"105\" text-anchor=\"middle\">Product</text><text class=\"flow-name\" x=\"304\" y=\"120\" text-anchor=\"middle\">Outcome</text><text class=\"flow-name\" x=\"304\" y=\"135\" text-anchor=\"middle\">Review</text></g></a></svg>"
        },
        {
          "workflow": "feature-delivery",
          "name": "Feature delivery",
          "before": [],
          "after": [
            "shape-up"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"68\" viewBox=\"0 0 360 68\" role=\"group\" aria-labelledby=\"near-product-discovery-feature-delivery-title\" aria-describedby=\"near-product-discovery-feature-delivery-desc\"><title id=\"near-product-discovery-feature-delivery-title\">Product Discovery in Feature delivery</title><desc id=\"near-product-discovery-feature-delivery-desc\">Before: none. After: Shape Up.</desc><path class=\"flow-line\" d=\"M232 43H242V43H252M246 39L252 43L246 47\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><g class=\"near-stage\" data-skill=\"product-discovery\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"40\" text-anchor=\"middle\">Product</text><text class=\"flow-name\" x=\"180\" y=\"55\" text-anchor=\"middle\">Discovery</text></g><a href=\"#skill/shape-up\" aria-label=\"Shape Up\"><g class=\"near-stage\" data-skill=\"shape-up\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">Shape Up</text></g></a><text class=\"flow-number\" x=\"56\" y=\"47\" text-anchor=\"middle\">none</text></svg>"
        },
        {
          "workflow": "idea-to-release",
          "name": "Idea to release",
          "before": [],
          "after": [
            "shape-up"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"68\" viewBox=\"0 0 360 68\" role=\"group\" aria-labelledby=\"near-product-discovery-idea-to-release-title\" aria-describedby=\"near-product-discovery-idea-to-release-desc\"><title id=\"near-product-discovery-idea-to-release-title\">Product Discovery in Idea to release</title><desc id=\"near-product-discovery-idea-to-release-desc\">Before: none. After: Shape Up.</desc><path class=\"flow-line\" d=\"M232 43H242V43H252M246 39L252 43L246 47\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><g class=\"near-stage\" data-skill=\"product-discovery\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"40\" text-anchor=\"middle\">Product</text><text class=\"flow-name\" x=\"180\" y=\"55\" text-anchor=\"middle\">Discovery</text></g><a href=\"#skill/shape-up\" aria-label=\"Shape Up\"><g class=\"near-stage\" data-skill=\"shape-up\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">Shape Up</text></g></a><text class=\"flow-number\" x=\"56\" y=\"47\" text-anchor=\"middle\">none</text></svg>"
        }
      ],
      "source_path": "skills/product-discovery/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/product-discovery/SKILL.md"
    },
    {
      "id": "product-outcome-review",
      "display_name": "Product Outcome Review",
      "short_description": "Assess customer outcomes after an experiment or release.",
      "default_prompt": "Use $product-outcome-review to assess this result against the original hypothesis.",
      "description": "Review whether an experiment or released change improved its original customer problem. Compare hypotheses, baselines, populations, guardrails, and uncertainty; use ship-it for immediate release health.",
      "category": "Discovery & Planning",
      "tags": [
        "product",
        "metrics",
        "evidence",
        "verification"
      ],
      "primary_purpose": "Assess whether an experiment or release improved the original customer problem.",
      "use_when": [
        "Results need comparison with the original hypothesis, baseline, population, and guardrails."
      ],
      "avoid_when": [
        "An immediate release failure requires operational recovery or bug diagnosis."
      ],
      "preferred_context": "Original hypothesis, event definitions, baseline, results, exposure dates, populations, and data limits.",
      "headline_output": "A decision to continue, revise, stop, or collect more evidence",
      "expected_outputs": [
        "Outcome comparison",
        "Uncertainty and counterevidence",
        "Continue, revise, stop, or gather-evidence decision"
      ],
      "touches": {
        "reads": [
          "the original hypothesis, supplied measurements and permitted research",
          "Toolbelt evidence and measurement references and templates"
        ],
        "writes": [
          ".atb-work/product-outcome-review/<scope>.md or a path you name, with calculation inputs and output (only for a durable record)",
          ".atb-work/.gitignore (a * line) (only for a durable record)"
        ],
        "runs": [
          "python3 (statistics calculations, with a checked library or the standard library)"
        ],
        "network": [
          "connected research sources (only when you permit them)"
        ],
        "posts": []
      },
      "example_prompts": [
        "Did this experiment improve the original customer problem?",
        "Review activation results after the signup population changed."
      ],
      "related_skills": [
        "product-discovery",
        "user-research-synthesis",
        "ship-it"
      ],
      "workflow_membership": [
        "product-learning",
        "idea-to-release"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill, metadata, template, command, and compatibility installer are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "product-learning",
          "name": "Product decisions and learning",
          "before": [
            "product-discovery",
            "phased-delivery",
            "ship-it"
          ],
          "after": [
            "product-discovery"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"213\" viewBox=\"0 0 360 213\" role=\"group\" aria-labelledby=\"near-product-outcome-review-product-learning-title\" aria-describedby=\"near-product-outcome-review-product-learning-desc\"><title id=\"near-product-outcome-review-product-learning-title\">Product Outcome Review in Product decisions and learning</title><desc id=\"near-product-outcome-review-product-learning-desc\">Before: Product Discovery, Phased Delivery, Ship It. After: Product Discovery.</desc><path class=\"flow-line\" d=\"M108 50.5H118V115.5H128M122 111.5L128 115.5L122 119.5\"/><path class=\"flow-line\" d=\"M108 115.5H118V115.5H128M122 111.5L128 115.5L122 119.5\"/><path class=\"flow-line\" d=\"M108 180.5H118V115.5H128M122 111.5L128 115.5L122 119.5\"/><path class=\"flow-line\" d=\"M232 115.5H242V115.5H252M246 111.5L252 115.5L246 119.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/product-discovery\" aria-label=\"Product Discovery\"><g class=\"near-stage\" data-skill=\"product-discovery\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"47.5\" text-anchor=\"middle\">Product</text><text class=\"flow-name\" x=\"56\" y=\"62.5\" text-anchor=\"middle\">Discovery</text></g></a><a href=\"#skill/phased-delivery\" aria-label=\"Phased Delivery\"><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box\" x=\"4\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"112.5\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"56\" y=\"127.5\" text-anchor=\"middle\">Delivery</text></g></a><a href=\"#skill/ship-it\" aria-label=\"Ship It\"><g class=\"near-stage\" data-skill=\"ship-it\"><rect class=\"flow-box\" x=\"4\" y=\"152\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"185\" text-anchor=\"middle\">Ship It</text></g></a><g class=\"near-stage\" data-skill=\"product-outcome-review\"><rect class=\"flow-box near-current\" x=\"128\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"105\" text-anchor=\"middle\">Product</text><text class=\"flow-name\" x=\"180\" y=\"120\" text-anchor=\"middle\">Outcome</text><text class=\"flow-name\" x=\"180\" y=\"135\" text-anchor=\"middle\">Review</text></g><a href=\"#skill/product-discovery\" aria-label=\"Product Discovery\"><g class=\"near-stage\" data-skill=\"product-discovery\"><rect class=\"flow-box\" x=\"252\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"112.5\" text-anchor=\"middle\">Product</text><text class=\"flow-name\" x=\"304\" y=\"127.5\" text-anchor=\"middle\">Discovery</text></g></a></svg>"
        },
        {
          "workflow": "idea-to-release",
          "name": "Idea to release",
          "before": [
            "ship-it"
          ],
          "after": [],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"83\" viewBox=\"0 0 360 83\" role=\"group\" aria-labelledby=\"near-product-outcome-review-idea-to-release-title\" aria-describedby=\"near-product-outcome-review-idea-to-release-desc\"><title id=\"near-product-outcome-review-idea-to-release-title\">Product Outcome Review in Idea to release</title><desc id=\"near-product-outcome-review-idea-to-release-desc\">Before: Ship It. After: none.</desc><path class=\"flow-line\" d=\"M108 50.5H118V50.5H128M122 46.5L128 50.5L122 54.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/ship-it\" aria-label=\"Ship It\"><g class=\"near-stage\" data-skill=\"ship-it\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">Ship It</text></g></a><g class=\"near-stage\" data-skill=\"product-outcome-review\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"40\" text-anchor=\"middle\">Product</text><text class=\"flow-name\" x=\"180\" y=\"55\" text-anchor=\"middle\">Outcome</text><text class=\"flow-name\" x=\"180\" y=\"70\" text-anchor=\"middle\">Review</text></g><text class=\"flow-number\" x=\"304\" y=\"54.5\" text-anchor=\"middle\">none</text></svg>"
        }
      ],
      "source_path": "skills/product-outcome-review/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/product-outcome-review/SKILL.md"
    },
    {
      "id": "reliability-review",
      "display_name": "Reliability Review",
      "short_description": "Find failure modes and testable reliability requirements before a design is built.",
      "default_prompt": "Use $reliability-review to review this design for failure modes, SLOs, dependencies, recovery, and observability, and produce the reliability requirements.",
      "description": "Review a design or feature plan for failure modes, SLOs, dependencies, recovery, capacity, and observability before it is built, or run a production readiness review. Produces testable reliability requirements. Analysis only. Use failure-scenario-design to turn its requirements into test scenarios.",
      "category": "Security & Risk",
      "tags": [
        "sre",
        "reliability",
        "slo",
        "failure-modes"
      ],
      "primary_purpose": "Find failure modes and recovery gaps in a design before it is built, and turn them into testable reliability requirements.",
      "use_when": [
        "A design or change adds or changes a service, dependency, data store, queue, job, topology, or reliability target.",
        "A built service needs a production readiness review against its reliability requirements."
      ],
      "avoid_when": [
        "The change has no remote call, data store, job, or deployment change. Use the story tier of the reliability checklist instead.",
        "The task is to write test scenarios from existing reliability requirements. Use failure-scenario-design."
      ],
      "preferred_context": "Design document and revision, user journeys, dependencies and their owners, targets, telemetry, and deployment topology.",
      "headline_output": "Testable reliability requirements from a failure-mode register",
      "expected_outputs": [
        "Dependency inventory and failure-mode register",
        "SLO and observability gaps with owners",
        "Reliability requirements with verification levels"
      ],
      "touches": {
        "reads": [
          "design documents, stories, plans",
          "code and config",
          "SLOs, alerts, runbooks, dashboards, capacity and restore evidence you supply"
        ],
        "writes": [
          ".atb-work/reliability-review/ report",
          ".atb-work/.gitignore"
        ],
        "runs": [
          "a read-only probe, such as a health request to a local copy (only when you agree)"
        ],
        "network": [
          "official platform documentation sites (to verify a setting or limit)",
          "a copy of the service on your machine (read-only probe, only when you agree)"
        ],
        "posts": [],
        "note": "Analysis only."
      },
      "example_prompts": [
        "Run a reliability review on this design before we build it.",
        "Is this service ready for production? Check it against its reliability requirements."
      ],
      "related_skills": [
        "system-design",
        "threat-model",
        "failure-scenario-design",
        "ship-it"
      ],
      "workflow_membership": [
        "security-sensitive-change",
        "production-readiness",
        "incident-follow-up"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "security-sensitive-change",
          "name": "System design, security, and reliability",
          "before": [
            "system-design"
          ],
          "after": [
            "failure-scenario-design",
            "phased-delivery"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"148\" viewBox=\"0 0 360 148\" role=\"group\" aria-labelledby=\"near-reliability-review-security-sensitive-change-title\" aria-describedby=\"near-reliability-review-security-sensitive-change-desc\"><title id=\"near-reliability-review-security-sensitive-change-title\">Reliability Review in System design, security, and reliability</title><desc id=\"near-reliability-review-security-sensitive-change-desc\">Before: System Design. After: Failure Scenario Design, Phased Delivery.</desc><path class=\"flow-line\" d=\"M108 83H118V83H128M122 79L128 83L122 87\"/><path class=\"flow-line\" d=\"M232 83H242V50.5H252M246 46.5L252 50.5L246 54.5\"/><path class=\"flow-line\" d=\"M232 83H242V115.5H252M246 111.5L252 115.5L246 119.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/system-design\" aria-label=\"System Design\"><g class=\"near-stage\" data-skill=\"system-design\"><rect class=\"flow-box\" x=\"4\" y=\"54.5\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"87.5\" text-anchor=\"middle\">System Design</text></g></a><g class=\"near-stage\" data-skill=\"reliability-review\"><rect class=\"flow-box near-current\" x=\"128\" y=\"54.5\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"80\" text-anchor=\"middle\">Reliability</text><text class=\"flow-name\" x=\"180\" y=\"95\" text-anchor=\"middle\">Review</text></g><a href=\"#skill/failure-scenario-design\" aria-label=\"Failure Scenario Design\"><g class=\"near-stage\" data-skill=\"failure-scenario-design\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Failure</text><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Scenario</text><text class=\"flow-name\" x=\"304\" y=\"70\" text-anchor=\"middle\">Design</text></g></a><a href=\"#skill/phased-delivery\" aria-label=\"Phased Delivery\"><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box\" x=\"252\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"112.5\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"304\" y=\"127.5\" text-anchor=\"middle\">Delivery</text></g></a></svg>"
        },
        {
          "workflow": "production-readiness",
          "name": "Production readiness",
          "before": [
            "failure-scenario-design"
          ],
          "after": [
            "failure-scenario-design",
            "ship-it"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"148\" viewBox=\"0 0 360 148\" role=\"group\" aria-labelledby=\"near-reliability-review-production-readiness-title\" aria-describedby=\"near-reliability-review-production-readiness-desc\"><title id=\"near-reliability-review-production-readiness-title\">Reliability Review in Production readiness</title><desc id=\"near-reliability-review-production-readiness-desc\">Before: Failure Scenario Design. After: Failure Scenario Design, Ship It.</desc><path class=\"flow-line\" d=\"M108 83H118V83H128M122 79L128 83L122 87\"/><path class=\"flow-line\" d=\"M232 83H242V50.5H252M246 46.5L252 50.5L246 54.5\"/><path class=\"flow-line\" d=\"M232 83H242V115.5H252M246 111.5L252 115.5L246 119.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/failure-scenario-design\" aria-label=\"Failure Scenario Design\"><g class=\"near-stage\" data-skill=\"failure-scenario-design\"><rect class=\"flow-box\" x=\"4\" y=\"54.5\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"72.5\" text-anchor=\"middle\">Failure</text><text class=\"flow-name\" x=\"56\" y=\"87.5\" text-anchor=\"middle\">Scenario</text><text class=\"flow-name\" x=\"56\" y=\"102.5\" text-anchor=\"middle\">Design</text></g></a><g class=\"near-stage\" data-skill=\"reliability-review\"><rect class=\"flow-box near-current\" x=\"128\" y=\"54.5\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"80\" text-anchor=\"middle\">Reliability</text><text class=\"flow-name\" x=\"180\" y=\"95\" text-anchor=\"middle\">Review</text></g><a href=\"#skill/failure-scenario-design\" aria-label=\"Failure Scenario Design\"><g class=\"near-stage\" data-skill=\"failure-scenario-design\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Failure</text><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Scenario</text><text class=\"flow-name\" x=\"304\" y=\"70\" text-anchor=\"middle\">Design</text></g></a><a href=\"#skill/ship-it\" aria-label=\"Ship It\"><g class=\"near-stage\" data-skill=\"ship-it\"><rect class=\"flow-box\" x=\"252\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"120\" text-anchor=\"middle\">Ship It</text></g></a></svg>"
        },
        {
          "workflow": "incident-follow-up",
          "name": "Incident follow-up",
          "before": [
            "bug-to-fix"
          ],
          "after": [
            "failure-scenario-design"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"83\" viewBox=\"0 0 360 83\" role=\"group\" aria-labelledby=\"near-reliability-review-incident-follow-up-title\" aria-describedby=\"near-reliability-review-incident-follow-up-desc\"><title id=\"near-reliability-review-incident-follow-up-title\">Reliability Review in Incident follow-up</title><desc id=\"near-reliability-review-incident-follow-up-desc\">Before: Bug To Fix. After: Failure Scenario Design.</desc><path class=\"flow-line\" d=\"M108 50.5H118V50.5H128M122 46.5L128 50.5L122 54.5\"/><path class=\"flow-line\" d=\"M232 50.5H242V50.5H252M246 46.5L252 50.5L246 54.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/bug-to-fix\" aria-label=\"Bug To Fix\"><g class=\"near-stage\" data-skill=\"bug-to-fix\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">Bug To Fix</text></g></a><g class=\"near-stage\" data-skill=\"reliability-review\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"47.5\" text-anchor=\"middle\">Reliability</text><text class=\"flow-name\" x=\"180\" y=\"62.5\" text-anchor=\"middle\">Review</text></g><a href=\"#skill/failure-scenario-design\" aria-label=\"Failure Scenario Design\"><g class=\"near-stage\" data-skill=\"failure-scenario-design\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Failure</text><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Scenario</text><text class=\"flow-name\" x=\"304\" y=\"70\" text-anchor=\"middle\">Design</text></g></a></svg>"
        }
      ],
      "source_path": "skills/reliability-review/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/reliability-review/SKILL.md"
    },
    {
      "id": "risk-area-mapping",
      "display_name": "Risk Area Mapping",
      "short_description": "Draft the high-impact paths of a repo or a folder of repos for review.",
      "default_prompt": "Use $risk-area-mapping to draft the risk areas of these repositories from code, history, ownership, and the workspace map, into one review file.",
      "description": "Draft a repository's risk areas, the paths where a defect has high impact, from code, history, ownership, and an optional workspace map. Sweeps a folder of repos into one review file and applies only approved entries. Use before risk-based test planning or review.",
      "category": "Testing & Verification",
      "tags": [
        "risk-based-testing",
        "qa",
        "review",
        "workspace"
      ],
      "primary_purpose": "Draft the paths where a defect has high impact, for one repository or a folder of repositories, so that test planning and review put effort there.",
      "use_when": [
        "A team wants risk-based test planning or review and has no declared risk areas.",
        "A workspace map changed, or an incident showed a new high-impact path."
      ],
      "avoid_when": [
        "The repository already has a reviewed risk-area list and nothing changed."
      ],
      "preferred_context": "Schemas and models, access control code, exports and pipelines, CODEOWNERS, revert and hotfix history, and a workspace map with blast radius and integration edges.",
      "headline_output": "A reviewed list of the paths where a defect has high impact",
      "expected_outputs": [
        "Risk-area review file with evidence for each entry",
        "Dropped candidates with reasons",
        "Approved risk-area lists in each repository"
      ],
      "touches": {
        "reads": [
          "source, config, docs, CODEOWNERS and git history of one repo or each repo in a folder",
          "workspace map (--atlas)",
          "existing .pr-review.md or AGENTS.md risk lists, and other skills' output if present"
        ],
        "writes": [
          "risk-areas-review.md at the repo root or in the swept folder",
          "## Risk areas in .pr-review.md or AGENTS.md of each approved repo (only --apply; replacing a section needs your confirmation)"
        ],
        "runs": [
          "git (log, ls-files)",
          "find",
          "sub-agents for a sweep"
        ],
        "network": [],
        "posts": [],
        "note": "Does not commit. Does not read .env, key or credential files."
      },
      "example_prompts": [
        "Draft the risk areas for this repository.",
        "Sweep the repos in this folder for risk areas and use the workspace map as evidence."
      ],
      "related_skills": [
        "test-case-design",
        "pr-review",
        "threat-model",
        "reliability-review"
      ],
      "workflow_membership": [
        "risk-based-testing"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill, agent metadata, template, command, and installer are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "risk-based-testing",
          "name": "Risk-based testing",
          "before": [],
          "after": [
            "test-case-design",
            "pr-review"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"118\" viewBox=\"0 0 360 118\" role=\"group\" aria-labelledby=\"near-risk-area-mapping-risk-based-testing-title\" aria-describedby=\"near-risk-area-mapping-risk-based-testing-desc\"><title id=\"near-risk-area-mapping-risk-based-testing-title\">Risk Area Mapping in Risk-based testing</title><desc id=\"near-risk-area-mapping-risk-based-testing-desc\">Before: none. After: Test Case Design, PR Review.</desc><path class=\"flow-line\" d=\"M232 68H242V43H252M246 39L252 43L246 47\"/><path class=\"flow-line\" d=\"M232 68H242V93H252M246 89L252 93L246 97\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><g class=\"near-stage\" data-skill=\"risk-area-mapping\"><rect class=\"flow-box near-current\" x=\"128\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"65\" text-anchor=\"middle\">Risk Area</text><text class=\"flow-name\" x=\"180\" y=\"80\" text-anchor=\"middle\">Mapping</text></g><a href=\"#skill/test-case-design\" aria-label=\"Test Case Design\"><g class=\"near-stage\" data-skill=\"test-case-design\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Design</text></g></a><a href=\"#skill/pr-review\" aria-label=\"PR Review\"><g class=\"near-stage\" data-skill=\"pr-review\"><rect class=\"flow-box\" x=\"252\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"97.5\" text-anchor=\"middle\">PR Review</text></g></a><text class=\"flow-number\" x=\"56\" y=\"72\" text-anchor=\"middle\">none</text></svg>"
        }
      ],
      "source_path": "skills/risk-area-mapping/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/risk-area-mapping/SKILL.md"
    },
    {
      "id": "retrofit",
      "display_name": "Retrofit",
      "short_description": "Apply one defined mechanical change across every required site in a codebase.",
      "default_prompt": "Retrofit this change across the codebase.",
      "description": "Apply one defined change across every required site, such as a library swap, API rename, framework upgrade, or pattern replacement. Use for codebase-wide mechanical changes. Not for deciding the change or database migrations.",
      "category": "Codebase Improvement",
      "tags": [
        "migration",
        "upgrade",
        "mechanical-change",
        "refactor"
      ],
      "primary_purpose": "Plan and execute a safe, repeatable retrofit across an existing codebase.",
      "use_when": [
        "An existing repository needs a dependency, convention, API, or structural migration."
      ],
      "avoid_when": [
        "The task is a new feature with no existing surface to migrate."
      ],
      "preferred_context": "Inventory, compatibility constraints, migration stages, automated transforms, and rollback plan.",
      "headline_output": "One migration applied at each required site, with evidence",
      "expected_outputs": [
        "Migration plan",
        "Incremental changes",
        "Compatibility and verification evidence"
      ],
      "touches": {
        "reads": [
          "the whole codebase: source, manifests, lockfiles, build and CI config, docs, assets"
        ],
        "writes": [
          "plan file (when you ask for a durable plan, and in apply mode)",
          "source, config, docs, manifest and lockfile edits, including removal of old code (only when you ask to apply)",
          "codemod scripts",
          "git worktrees and their branches (only for parallel work)"
        ],
        "runs": [
          "search and AST tools such as grep, rg, ts-morph or jscodeshift",
          "git (worktrees)",
          "codemods, compile, type check, tests and build",
          "the package manager (library swaps)"
        ],
        "network": [
          "package registry (only when the change adds or upgrades a package)"
        ],
        "posts": [],
        "note": "Fan out mode can start many subagents."
      },
      "example_prompts": [
        "Plan a safe retrofit of this repository to the new API.",
        "Inventory the migration surface, apply the change incrementally, and verify compatibility."
      ],
      "related_skills": [
        "simplify-code",
        "cover",
        "code-quality-gate"
      ],
      "workflow_membership": [
        "codebase-improvement"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "codebase-improvement",
          "name": "Technical health and modernization",
          "before": [
            "tech-backlog-assessment",
            "crap-analysis",
            "simplify-code"
          ],
          "after": [
            "cover",
            "code-quality-gate"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"168\" viewBox=\"0 0 360 168\" role=\"group\" aria-labelledby=\"near-retrofit-codebase-improvement-title\" aria-describedby=\"near-retrofit-codebase-improvement-desc\"><title id=\"near-retrofit-codebase-improvement-title\">Retrofit in Technical health and modernization</title><desc id=\"near-retrofit-codebase-improvement-desc\">Before: Tech Backlog Assessment, CRAP Analysis, Simplify Code. After: Cover, Code Quality Gate.</desc><path class=\"flow-line\" d=\"M108 43H118V93H128M122 89L128 93L122 97\"/><path class=\"flow-line\" d=\"M108 93H118V93H128M122 89L128 93L122 97\"/><path class=\"flow-line\" d=\"M108 143H118V93H128M122 89L128 93L122 97\"/><path class=\"flow-line\" d=\"M232 93H242V68H252M246 64L252 68L246 72\"/><path class=\"flow-line\" d=\"M232 93H242V118H252M246 114L252 118L246 122\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/tech-backlog-assessment\" aria-label=\"Tech Backlog Assessment\"><g class=\"near-stage\" data-skill=\"tech-backlog-assessment\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"40\" text-anchor=\"middle\">Tech Backlog</text><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">Assessment</text></g></a><a href=\"#skill/crap-analysis\" aria-label=\"CRAP Analysis\"><g class=\"near-stage\" data-skill=\"crap-analysis\"><rect class=\"flow-box\" x=\"4\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"97.5\" text-anchor=\"middle\">CRAP Analysis</text></g></a><a href=\"#skill/simplify-code\" aria-label=\"Simplify Code\"><g class=\"near-stage\" data-skill=\"simplify-code\"><rect class=\"flow-box\" x=\"4\" y=\"122\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"147.5\" text-anchor=\"middle\">Simplify Code</text></g></a><g class=\"near-stage\" data-skill=\"retrofit\"><rect class=\"flow-box near-current\" x=\"128\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"97.5\" text-anchor=\"middle\">Retrofit</text></g><a href=\"#skill/cover\" aria-label=\"Cover\"><g class=\"near-stage\" data-skill=\"cover\"><rect class=\"flow-box\" x=\"252\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"72.5\" text-anchor=\"middle\">Cover</text></g></a><a href=\"#skill/code-quality-gate\" aria-label=\"Code Quality Gate\"><g class=\"near-stage\" data-skill=\"code-quality-gate\"><rect class=\"flow-box\" x=\"252\" y=\"97\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"115\" text-anchor=\"middle\">Code Quality</text><text class=\"flow-name\" x=\"304\" y=\"130\" text-anchor=\"middle\">Gate</text></g></a></svg>"
        }
      ],
      "source_path": "skills/retrofit/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/retrofit/SKILL.md"
    },
    {
      "id": "review-on-open",
      "display_name": "Review On Open",
      "short_description": "Trigger PR review automation when a PR opens or updates.",
      "default_prompt": "Set up review-on-open automation for this repository.",
      "description": "Trigger /pr-review when a PR opens or updates. Use for GitHub Actions or host-agnostic poller review automation, PRs opened by other agents, or a review bot. Drives pr-review with idempotent posting.",
      "category": "Review & Quality",
      "tags": [
        "automation",
        "pr",
        "trigger",
        "review"
      ],
      "primary_purpose": "Define or operate a review trigger that evaluates changes when a work item opens.",
      "use_when": [
        "A repository wants consistent automated or agent-assisted review at pull request creation."
      ],
      "avoid_when": [
        "The request is a one-off manual code review without automation needs."
      ],
      "preferred_context": "Repository event, diff scope, permissions, review policy, and reporting destination.",
      "headline_output": "A trigger that reviews each PR when it opens or updates",
      "expected_outputs": [
        "Trigger behavior",
        "Review scope and policy",
        "Failure and reporting handling"
      ],
      "touches": {
        "reads": [
          "open PR lists, diffs, descriptions, linked issues, review markers",
          "repository instructions and .pr-review.md from the base branch",
          "seen ledger and rejection memory in .git/"
        ],
        "writes": [
          ".git/pr-review-seen.jsonl",
          ".git/pr-review-rejections.jsonl",
          ".atb-work/pr-review/ reports and review materials",
          ".atb-work/.gitignore",
          "temporary diff, findings and payload files",
          "fetched git refs",
          ".github/workflows/agent-pr-review.yml (only when you wire the CI path)"
        ],
        "runs": [
          "git",
          "gh",
          "az",
          "jq",
          "date",
          "python3 (tier-signals.py, check-lines.py, react-rule-scan.py; review-verdict.py in CI)",
          "one pr-review subagent per PR",
          "/loop or /schedule to repeat the poll (only when you set it up)",
          "npm and claude -p (in the CI job)"
        ],
        "network": [
          "github.com",
          "dev.azure.com",
          "api.anthropic.com (CI job)",
          "npm registry (CI job)"
        ],
        "posts": [
          "PR reviews with inline comments and a summary (unattended runs post without a prompt; interactive runs ask before the first post)",
          "CI check result on the PR (event path)",
          "a scheduled cloud routine (only when you set it up)",
          "an Azure vote (only when you ask)"
        ]
      },
      "example_prompts": [
        "Design the review-on-open behavior for this repository.",
        "Check the existing open-PR review automation for safe scope and clear reporting."
      ],
      "related_skills": [
        "review-queue",
        "pr-review",
        "phase-context-workflow"
      ],
      "workflow_membership": [
        "pr-review"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/review-on-open/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/review-on-open/SKILL.md"
    },
    {
      "id": "review-queue",
      "display_name": "Review Queue",
      "short_description": "Queue local PR-review jobs with SQLite for producer and worker agents.",
      "default_prompt": "Set up or operate the local review queue.",
      "description": "Queue PR-review jobs locally with SQLite. Use when PR-opening agents need review workers without webhooks, CI, or API keys. Producers enqueue PRs; workers claim jobs and run /pr-review --comment.",
      "category": "Review & Quality",
      "tags": [
        "queue",
        "sqlite",
        "pr",
        "review",
        "automation"
      ],
      "primary_purpose": "Organize review work into a durable queue with explicit state and ownership.",
      "use_when": [
        "Many changes need review tracking beyond a single interactive session."
      ],
      "avoid_when": [
        "There is only one small diff and no queue or persistence is needed."
      ],
      "preferred_context": "Review candidates, priority, ownership, state transitions, and persistence constraints.",
      "headline_output": "A local queue of PR reviews that workers claim and complete",
      "expected_outputs": [
        "Queue model",
        "Prioritized review list",
        "State and retry behavior"
      ],
      "touches": {
        "reads": [
          "the queue database",
          "git head SHA and repo path",
          "PR diff, comments, review markers and project rules (worker)"
        ],
        "writes": [
          "local SQLite queue ~/.review-queue/queue.db or REVIEW_QUEUE_DB / --db (not changed by a --report-only trial, apart from creating it)",
          ".atb-work/pr-review/ files and .git/pr-review-rejections.jsonl in each reviewed repo (worker)"
        ],
        "runs": [
          "bash review-queue.sh",
          "sqlite3",
          "git",
          "pr-review in sub-agents (with python3 scripts such as tier-signals.py)",
          "gh or az (worker)"
        ],
        "network": [
          "github.com or dev.azure.com (to resolve a PR and in the worker)",
          "the git remote (git fetch in the review)"
        ],
        "posts": [
          "PR review comments and summaries (worker, /pr-review --comment; not with --report-only or for a branch target)"
        ],
        "note": "A producer only writes a queue row. /loop repeats the worker."
      },
      "example_prompts": [
        "Design a durable review queue for these pull requests.",
        "Inspect the review queue state and identify the next safe review jobs."
      ],
      "related_skills": [
        "review-on-open",
        "pr-review",
        "phase-context-workflow"
      ],
      "workflow_membership": [
        "pr-review"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/review-queue/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/review-queue/SKILL.md"
    },
    {
      "id": "security-audit",
      "display_name": "Security Audit",
      "short_description": "Audit code and configuration security risks.",
      "default_prompt": "Use $security-audit to review this target's security risks.",
      "description": "Perform a read-only security audit of implemented code, configuration, dependencies, and secret exposure. Use threat-model for a design before it is built. Active testing requires explicit written authorization. Use pr-review for the security facet of one diff.",
      "category": "Security & Risk",
      "tags": [
        "security",
        "audit",
        "read-only"
      ],
      "primary_purpose": "Find and prioritize security weaknesses using a bounded, evidence-backed audit.",
      "use_when": [
        "A repository, change, or configuration needs a security-focused inspection."
      ],
      "avoid_when": [
        "The task is general quality review with no security-sensitive surface.",
        "The design is not built yet. Use threat-model.",
        "The task is the security facet of one diff. Use pr-review.",
        "The target is an outside package that is not installed yet. Use vet-package."
      ],
      "preferred_context": "Trust boundaries, sensitive data, dependencies, configuration, findings policy, and safe test scope.",
      "headline_output": "Security findings with severity, evidence, and remediation",
      "expected_outputs": [
        "Security findings",
        "Severity and evidence",
        "Remediation recommendations"
      ],
      "touches": {
        "reads": [
          "repository code, config, dependency manifests, lockfiles and CI definitions",
          "git history (commit ids and file names for secret search)",
          "MCP and tool approval config files",
          "supplied logs, architecture, design and threat reports"
        ],
        "writes": [
          ".atb-work/security-audit/<scope>/ (request, supplied artifacts, command output) and .atb-work/security-audit/<scope>.md",
          ".atb-work/.gitignore (a * line)"
        ],
        "runs": [
          "git log and git grep",
          "local static analyzers and offline lockfile audit commands",
          "authorized active tests (only with written authorization and a confirmation)"
        ],
        "network": [
          "external advisory sources (only with network authority)",
          "the named target systems (only for authorized active testing)"
        ],
        "posts": [],
        "note": "Repository files stay unchanged."
      },
      "example_prompts": [
        "Run a bounded security audit of this change and prioritize findings.",
        "Inspect this repository for exploitable configuration and dependency risks."
      ],
      "related_skills": [
        "threat-model",
        "pr-review",
        "cover"
      ],
      "workflow_membership": [
        "security-sensitive-change"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "security-sensitive-change",
          "name": "System design, security, and reliability",
          "before": [
            "threat-model",
            "phased-delivery",
            "cover"
          ],
          "after": [
            "code-quality-gate"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"168\" viewBox=\"0 0 360 168\" role=\"group\" aria-labelledby=\"near-security-audit-security-sensitive-change-title\" aria-describedby=\"near-security-audit-security-sensitive-change-desc\"><title id=\"near-security-audit-security-sensitive-change-title\">Security Audit in System design, security, and reliability</title><desc id=\"near-security-audit-security-sensitive-change-desc\">Before: Threat Model, Phased Delivery, Cover. After: Code Quality Gate.</desc><path class=\"flow-line\" d=\"M108 43H118V93H128M122 89L128 93L122 97\"/><path class=\"flow-line\" d=\"M108 93H118V93H128M122 89L128 93L122 97\"/><path class=\"flow-line\" d=\"M108 143H118V93H128M122 89L128 93L122 97\"/><path class=\"flow-line\" d=\"M232 93H242V93H252M246 89L252 93L246 97\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/threat-model\" aria-label=\"Threat Model\"><g class=\"near-stage\" data-skill=\"threat-model\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"47.5\" text-anchor=\"middle\">Threat Model</text></g></a><a href=\"#skill/phased-delivery\" aria-label=\"Phased Delivery\"><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box\" x=\"4\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"90\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"56\" y=\"105\" text-anchor=\"middle\">Delivery</text></g></a><a href=\"#skill/cover\" aria-label=\"Cover\"><g class=\"near-stage\" data-skill=\"cover\"><rect class=\"flow-box\" x=\"4\" y=\"122\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"147.5\" text-anchor=\"middle\">Cover</text></g></a><g class=\"near-stage\" data-skill=\"security-audit\"><rect class=\"flow-box near-current\" x=\"128\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"90\" text-anchor=\"middle\">Security</text><text class=\"flow-name\" x=\"180\" y=\"105\" text-anchor=\"middle\">Audit</text></g><a href=\"#skill/code-quality-gate\" aria-label=\"Code Quality Gate\"><g class=\"near-stage\" data-skill=\"code-quality-gate\"><rect class=\"flow-box\" x=\"252\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"90\" text-anchor=\"middle\">Code Quality</text><text class=\"flow-name\" x=\"304\" y=\"105\" text-anchor=\"middle\">Gate</text></g></a></svg>"
        }
      ],
      "source_path": "skills/security-audit/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/security-audit/SKILL.md"
    },
    {
      "id": "shape-up",
      "display_name": "Shape Up",
      "short_description": "Compare a product ask with current behavior, or shape an approved brief.",
      "default_prompt": "Use $shape-up to review this ask against the current system or shape it into an approved brief, as requested.",
      "description": "Compare a product ask with current system behavior, shape a vague request into an approved brief, or slice an approved brief into tickets before planning. Use product-discovery to decide whether to build. Route defects to bug-to-fix.",
      "category": "Discovery & Planning",
      "tags": [
        "brief",
        "scope",
        "shaping",
        "gap-review"
      ],
      "primary_purpose": "Compare a product ask with current system behavior or shape an idea into an approved brief.",
      "use_when": [
        "A product ask needs an evidence-backed current-state and gap review.",
        "A feature needs scope, constraints, and solution shaping before delivery."
      ],
      "avoid_when": [
        "The request is already fully specified and needs delivery rather than discovery, or is a straightforward defect fix."
      ],
      "preferred_context": "Product ask, repository behavior, tests and documentation, constraints, risks, and open decisions.",
      "headline_output": "A shaped brief with scope limits and open questions",
      "expected_outputs": [
        "Evidence-backed current-state gap report or approved shaped brief",
        "Scope boundary and unanswered questions"
      ],
      "touches": {
        "reads": [
          "product ask, tickets, briefs",
          "repository code, docs, tests and config"
        ],
        "writes": [
          ".atb-work/shape-up/ gap review, brief, requirement map and tickets, or paths you name",
          ".atb-work/.gitignore"
        ],
        "runs": [],
        "network": [],
        "posts": [],
        "note": "The agent runs what the instructions name. It may use safe runtime checks in a gap review. Edits no code."
      },
      "example_prompts": [
        "Review this requirement against the current system and tell me what gaps and questions we are missing.",
        "Shape this idea into a bounded delivery brief."
      ],
      "related_skills": [
        "product-discovery",
        "phased-delivery",
        "ticket-discovery",
        "story-refinement"
      ],
      "workflow_membership": [
        "feature-delivery",
        "product-learning",
        "feature-refinement",
        "idea-to-release"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "product-learning",
          "name": "Product decisions and learning",
          "before": [
            "product-discovery"
          ],
          "after": [
            "phased-delivery"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"68\" viewBox=\"0 0 360 68\" role=\"group\" aria-labelledby=\"near-shape-up-product-learning-title\" aria-describedby=\"near-shape-up-product-learning-desc\"><title id=\"near-shape-up-product-learning-title\">Shape Up in Product decisions and learning</title><desc id=\"near-shape-up-product-learning-desc\">Before: Product Discovery. After: Phased Delivery.</desc><path class=\"flow-line\" d=\"M108 43H118V43H128M122 39L128 43L122 47\"/><path class=\"flow-line\" d=\"M232 43H242V43H252M246 39L252 43L246 47\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/product-discovery\" aria-label=\"Product Discovery\"><g class=\"near-stage\" data-skill=\"product-discovery\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"40\" text-anchor=\"middle\">Product</text><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">Discovery</text></g></a><g class=\"near-stage\" data-skill=\"shape-up\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"47.5\" text-anchor=\"middle\">Shape Up</text></g><a href=\"#skill/phased-delivery\" aria-label=\"Phased Delivery\"><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Delivery</text></g></a></svg>"
        },
        {
          "workflow": "feature-delivery",
          "name": "Feature delivery",
          "before": [
            "product-discovery"
          ],
          "after": [
            "story-refinement",
            "phased-delivery"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"118\" viewBox=\"0 0 360 118\" role=\"group\" aria-labelledby=\"near-shape-up-feature-delivery-title\" aria-describedby=\"near-shape-up-feature-delivery-desc\"><title id=\"near-shape-up-feature-delivery-title\">Shape Up in Feature delivery</title><desc id=\"near-shape-up-feature-delivery-desc\">Before: Product Discovery. After: Story Refinement, Phased Delivery.</desc><path class=\"flow-line\" d=\"M108 68H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M232 68H242V43H252M246 39L252 43L246 47\"/><path class=\"flow-line\" d=\"M232 68H242V93H252M246 89L252 93L246 97\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/product-discovery\" aria-label=\"Product Discovery\"><g class=\"near-stage\" data-skill=\"product-discovery\"><rect class=\"flow-box\" x=\"4\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"65\" text-anchor=\"middle\">Product</text><text class=\"flow-name\" x=\"56\" y=\"80\" text-anchor=\"middle\">Discovery</text></g></a><g class=\"near-stage\" data-skill=\"shape-up\"><rect class=\"flow-box near-current\" x=\"128\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"72.5\" text-anchor=\"middle\">Shape Up</text></g><a href=\"#skill/story-refinement\" aria-label=\"Story Refinement\"><g class=\"near-stage\" data-skill=\"story-refinement\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Story</text><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Refinement</text></g></a><a href=\"#skill/phased-delivery\" aria-label=\"Phased Delivery\"><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box\" x=\"252\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"90\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"304\" y=\"105\" text-anchor=\"middle\">Delivery</text></g></a></svg>"
        },
        {
          "workflow": "feature-refinement",
          "name": "Feature refinement",
          "before": [],
          "after": [
            "story-refinement"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"68\" viewBox=\"0 0 360 68\" role=\"group\" aria-labelledby=\"near-shape-up-feature-refinement-title\" aria-describedby=\"near-shape-up-feature-refinement-desc\"><title id=\"near-shape-up-feature-refinement-title\">Shape Up in Feature refinement</title><desc id=\"near-shape-up-feature-refinement-desc\">Before: none. After: Story Refinement.</desc><path class=\"flow-line\" d=\"M232 43H242V43H252M246 39L252 43L246 47\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><g class=\"near-stage\" data-skill=\"shape-up\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"47.5\" text-anchor=\"middle\">Shape Up</text></g><a href=\"#skill/story-refinement\" aria-label=\"Story Refinement\"><g class=\"near-stage\" data-skill=\"story-refinement\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Story</text><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Refinement</text></g></a><text class=\"flow-number\" x=\"56\" y=\"47\" text-anchor=\"middle\">none</text></svg>"
        },
        {
          "workflow": "idea-to-release",
          "name": "Idea to release",
          "before": [
            "product-discovery"
          ],
          "after": [
            "system-design",
            "story-refinement"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"118\" viewBox=\"0 0 360 118\" role=\"group\" aria-labelledby=\"near-shape-up-idea-to-release-title\" aria-describedby=\"near-shape-up-idea-to-release-desc\"><title id=\"near-shape-up-idea-to-release-title\">Shape Up in Idea to release</title><desc id=\"near-shape-up-idea-to-release-desc\">Before: Product Discovery. After: System Design, Story Refinement.</desc><path class=\"flow-line\" d=\"M108 68H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M232 68H242V43H252M246 39L252 43L246 47\"/><path class=\"flow-line\" d=\"M232 68H242V93H252M246 89L252 93L246 97\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/product-discovery\" aria-label=\"Product Discovery\"><g class=\"near-stage\" data-skill=\"product-discovery\"><rect class=\"flow-box\" x=\"4\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"65\" text-anchor=\"middle\">Product</text><text class=\"flow-name\" x=\"56\" y=\"80\" text-anchor=\"middle\">Discovery</text></g></a><g class=\"near-stage\" data-skill=\"shape-up\"><rect class=\"flow-box near-current\" x=\"128\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"72.5\" text-anchor=\"middle\">Shape Up</text></g><a href=\"#skill/system-design\" aria-label=\"System Design\"><g class=\"near-stage\" data-skill=\"system-design\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">System Design</text></g></a><a href=\"#skill/story-refinement\" aria-label=\"Story Refinement\"><g class=\"near-stage\" data-skill=\"story-refinement\"><rect class=\"flow-box\" x=\"252\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"90\" text-anchor=\"middle\">Story</text><text class=\"flow-name\" x=\"304\" y=\"105\" text-anchor=\"middle\">Refinement</text></g></a></svg>"
        }
      ],
      "source_path": "skills/shape-up/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/shape-up/SKILL.md"
    },
    {
      "id": "ship-it",
      "display_name": "Ship It",
      "short_description": "Prepare release readiness, rollback, release notes, and rollout monitoring for a change.",
      "default_prompt": "Prepare this change for release.",
      "description": "Prepare a change for release with readiness checks, rollback, release notes, and rollout monitoring. Use after PR merge or approval, or for the first launch of a service that has no earlier release. Follow the project's release policy and deployment owner.",
      "category": "Feature Delivery",
      "tags": [
        "release",
        "rollback",
        "rollout"
      ],
      "primary_purpose": "Prepare and execute a controlled release with verification, rollout, and rollback awareness.",
      "use_when": [
        "A tested change needs release readiness, deployment sequencing, or post-release checks."
      ],
      "avoid_when": [
        "The code is still being shaped or has not passed its required validation."
      ],
      "preferred_context": "Release artifact, environment, deployment procedure, monitoring, rollback, and ownership.",
      "headline_output": "A release checklist with rollout, rollback, and post-release checks",
      "expected_outputs": [
        "Release checklist",
        "Rollout and rollback plan",
        "Post-release verification"
      ],
      "touches": {
        "reads": [
          "merged commits, PRs and tags",
          "CI/CD and deploy config",
          "release policy, docs and readiness evidence"
        ],
        "writes": [
          "release artifacts, changelog and docs (only when you explicitly ask)",
          "git tags and release records (only after confirmation)"
        ],
        "runs": [
          "git",
          "gh or az to read PRs",
          "deploy, tag, push and rollout commands (only when you own the deploy and confirm each one)"
        ],
        "network": [
          "github.com or dev.azure.com (PRs)",
          "the git remote and the deploy target (only for confirmed actions)"
        ],
        "posts": [
          "tags, pushes, deploys and rollout changes (only after your explicit confirmation; never on NO-GO)"
        ]
      },
      "example_prompts": [
        "Prepare this change for a safe release and include rollback checks.",
        "Create the rollout, monitoring, and post-release verification plan for this feature."
      ],
      "related_skills": [
        "code-quality-gate",
        "cover",
        "handoff",
        "reliability-review"
      ],
      "workflow_membership": [
        "feature-delivery",
        "product-learning",
        "production-readiness",
        "idea-to-release"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "product-learning",
          "name": "Product decisions and learning",
          "before": [
            "phased-delivery"
          ],
          "after": [
            "product-outcome-review"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"83\" viewBox=\"0 0 360 83\" role=\"group\" aria-labelledby=\"near-ship-it-product-learning-title\" aria-describedby=\"near-ship-it-product-learning-desc\"><title id=\"near-ship-it-product-learning-title\">Ship It in Product decisions and learning</title><desc id=\"near-ship-it-product-learning-desc\">Before: Phased Delivery. After: Product Outcome Review.</desc><path class=\"flow-line\" d=\"M108 50.5H118V50.5H128M122 46.5L128 50.5L122 54.5\"/><path class=\"flow-line\" d=\"M232 50.5H242V50.5H252M246 46.5L252 50.5L246 54.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/phased-delivery\" aria-label=\"Phased Delivery\"><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"47.5\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"56\" y=\"62.5\" text-anchor=\"middle\">Delivery</text></g></a><g class=\"near-stage\" data-skill=\"ship-it\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"55\" text-anchor=\"middle\">Ship It</text></g><a href=\"#skill/product-outcome-review\" aria-label=\"Product Outcome Review\"><g class=\"near-stage\" data-skill=\"product-outcome-review\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Product</text><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Outcome</text><text class=\"flow-name\" x=\"304\" y=\"70\" text-anchor=\"middle\">Review</text></g></a></svg>"
        },
        {
          "workflow": "feature-delivery",
          "name": "Feature delivery",
          "before": [
            "pr-review"
          ],
          "after": [
            "handoff"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"53\" viewBox=\"0 0 360 53\" role=\"group\" aria-labelledby=\"near-ship-it-feature-delivery-title\" aria-describedby=\"near-ship-it-feature-delivery-desc\"><title id=\"near-ship-it-feature-delivery-title\">Ship It in Feature delivery</title><desc id=\"near-ship-it-feature-delivery-desc\">Before: PR Review. After: Handoff.</desc><path class=\"flow-line\" d=\"M108 35.5H118V35.5H128M122 31.5L128 35.5L122 39.5\"/><path class=\"flow-line\" d=\"M232 35.5H242V35.5H252M246 31.5L252 35.5L246 39.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/pr-review\" aria-label=\"PR Review\"><g class=\"near-stage\" data-skill=\"pr-review\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"27\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"40\" text-anchor=\"middle\">PR Review</text></g></a><g class=\"near-stage\" data-skill=\"ship-it\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"27\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"40\" text-anchor=\"middle\">Ship It</text></g><a href=\"#skill/handoff\" aria-label=\"Handoff\"><g class=\"near-stage\" data-skill=\"handoff\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"27\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Handoff</text></g></a></svg>"
        },
        {
          "workflow": "production-readiness",
          "name": "Production readiness",
          "before": [
            "reliability-review",
            "failure-scenario-design"
          ],
          "after": [
            "product-outcome-review",
            "handoff"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"148\" viewBox=\"0 0 360 148\" role=\"group\" aria-labelledby=\"near-ship-it-production-readiness-title\" aria-describedby=\"near-ship-it-production-readiness-desc\"><title id=\"near-ship-it-production-readiness-title\">Ship It in Production readiness</title><desc id=\"near-ship-it-production-readiness-desc\">Before: Reliability Review, Failure Scenario Design. After: Product Outcome Review, Handoff.</desc><path class=\"flow-line\" d=\"M108 50.5H118V83H128M122 79L128 83L122 87\"/><path class=\"flow-line\" d=\"M108 115.5H118V83H128M122 79L128 83L122 87\"/><path class=\"flow-line\" d=\"M232 83H242V50.5H252M246 46.5L252 50.5L246 54.5\"/><path class=\"flow-line\" d=\"M232 83H242V115.5H252M246 111.5L252 115.5L246 119.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/reliability-review\" aria-label=\"Reliability Review\"><g class=\"near-stage\" data-skill=\"reliability-review\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"47.5\" text-anchor=\"middle\">Reliability</text><text class=\"flow-name\" x=\"56\" y=\"62.5\" text-anchor=\"middle\">Review</text></g></a><a href=\"#skill/failure-scenario-design\" aria-label=\"Failure Scenario Design\"><g class=\"near-stage\" data-skill=\"failure-scenario-design\"><rect class=\"flow-box\" x=\"4\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"105\" text-anchor=\"middle\">Failure</text><text class=\"flow-name\" x=\"56\" y=\"120\" text-anchor=\"middle\">Scenario</text><text class=\"flow-name\" x=\"56\" y=\"135\" text-anchor=\"middle\">Design</text></g></a><g class=\"near-stage\" data-skill=\"ship-it\"><rect class=\"flow-box near-current\" x=\"128\" y=\"54.5\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"87.5\" text-anchor=\"middle\">Ship It</text></g><a href=\"#skill/product-outcome-review\" aria-label=\"Product Outcome Review\"><g class=\"near-stage\" data-skill=\"product-outcome-review\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Product</text><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Outcome</text><text class=\"flow-name\" x=\"304\" y=\"70\" text-anchor=\"middle\">Review</text></g></a><a href=\"#skill/handoff\" aria-label=\"Handoff\"><g class=\"near-stage\" data-skill=\"handoff\"><rect class=\"flow-box\" x=\"252\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"120\" text-anchor=\"middle\">Handoff</text></g></a></svg>"
        },
        {
          "workflow": "idea-to-release",
          "name": "Idea to release",
          "before": [
            "pr-review"
          ],
          "after": [
            "product-outcome-review"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"83\" viewBox=\"0 0 360 83\" role=\"group\" aria-labelledby=\"near-ship-it-idea-to-release-title\" aria-describedby=\"near-ship-it-idea-to-release-desc\"><title id=\"near-ship-it-idea-to-release-title\">Ship It in Idea to release</title><desc id=\"near-ship-it-idea-to-release-desc\">Before: PR Review. After: Product Outcome Review.</desc><path class=\"flow-line\" d=\"M108 50.5H118V50.5H128M122 46.5L128 50.5L122 54.5\"/><path class=\"flow-line\" d=\"M232 50.5H242V50.5H252M246 46.5L252 50.5L246 54.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/pr-review\" aria-label=\"PR Review\"><g class=\"near-stage\" data-skill=\"pr-review\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">PR Review</text></g></a><g class=\"near-stage\" data-skill=\"ship-it\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"55\" text-anchor=\"middle\">Ship It</text></g><a href=\"#skill/product-outcome-review\" aria-label=\"Product Outcome Review\"><g class=\"near-stage\" data-skill=\"product-outcome-review\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Product</text><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Outcome</text><text class=\"flow-name\" x=\"304\" y=\"70\" text-anchor=\"middle\">Review</text></g></a></svg>"
        }
      ],
      "source_path": "skills/ship-it/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/ship-it/SKILL.md"
    },
    {
      "id": "simple-english",
      "display_name": "Simple English",
      "short_description": "Plain English with ASD-STE100 discipline and trope review.",
      "default_prompt": "Use $simple-english to rewrite this document in plain English.",
      "description": "Check or rewrite text against ASD-STE100, or review it for AI writing tropes. Use only for an STE or compliance request, a trope review of long text or client copy, or an error message, runbook, incident report, release note, commit message, or UI copy.",
      "category": "Agent Operations",
      "tags": [
        "writing",
        "documentation",
        "ste",
        "plain-english",
        "communication",
        "ai-tropes"
      ],
      "primary_purpose": "Check or rewrite text against ASD-STE100 in Strict mode or rule by rule, and review long text for AI writing tropes. The everyday writing rules live in human-readable-output.md.",
      "use_when": [
        "The user asks for STE, ASD-STE100 compliance, or a plain-English rewrite.",
        "An agent writes an error message, runbook, incident report, or release notes and needs the matching pattern.",
        "Long text or client-facing copy needs a trope review, or a pattern is not in the short list in human-readable-output.md."
      ],
      "avoid_when": [
        "The text is marketing or brand copy that needs persuasion."
      ],
      "preferred_context": "The draft text, its reader, and whether the user asks for Strict ASD-STE100 compliance.",
      "headline_output": "Text in plain English, or a report of the rules that it breaks",
      "expected_outputs": [
        "Plain-English rewrite",
        "Rule-numbered check report in check mode",
        "Text without AI writing tropes"
      ],
      "touches": {
        "reads": [
          "the text or documents you give",
          "Toolbelt writing rules and references"
        ],
        "writes": [
          "the documents you ask it to write or rewrite (check mode only replies in chat)"
        ],
        "runs": [],
        "network": [],
        "posts": [],
        "note": "The agent runs what the instructions name."
      },
      "example_prompts": [
        "Rewrite this README with simple-english.",
        "Check this runbook against ASD-STE100.",
        "Check this draft for AI writing tropes."
      ],
      "related_skills": [
        "pr-review",
        "handoff",
        "ship-it"
      ],
      "workflow_membership": [],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/simple-english/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/simple-english/SKILL.md"
    },
    {
      "id": "simplify-code",
      "display_name": "Simplify Code",
      "short_description": "Behavior-preserving cleanup proposals and opt-in application after feature work or before PR.",
      "default_prompt": "Find safe simplifications for this code or diff.",
      "description": "Apply behavior-preserving cleanup on opt-in: delete dead code, inline thin wrappers, reuse helpers, and fix small inefficiencies. Use after feature work, before PR, when asked to simplify code, or to scan an area for structural smells (detect-only). For verdicts use pr-review.",
      "category": "Codebase Improvement",
      "tags": [
        "cleanup",
        "dead-code",
        "refactor"
      ],
      "primary_purpose": "Reduce unnecessary complexity while preserving observable behavior.",
      "use_when": [
        "A code path is overcomplicated, duplicated, stale, or difficult to maintain."
      ],
      "avoid_when": [
        "The primary need is a new behavior or an unbounded redesign."
      ],
      "preferred_context": "Target code, behavior contract, tests, dependency graph, and a narrow cleanup boundary.",
      "headline_output": "Simpler code with proof that its behavior did not change",
      "expected_outputs": [
        "Simplified implementation",
        "Behavior-preservation evidence",
        "Removed complexity"
      ],
      "touches": {
        "reads": [
          "diff, named files or areas",
          "git history and blame",
          "linter config and package manifest",
          "a PR (only when it is the scope)"
        ],
        "writes": [
          ".atb-work/simplify-code/ report",
          ".atb-work/.gitignore",
          "source edits (only the cleanups you select)",
          "temporary mutation of a source file, then restored, with a backup in the OS temporary folder",
          "commits of the cleanup (when you want them)"
        ],
        "runs": [
          "git",
          "gh (only when the scope is a PR)",
          "python3 (report-path.py, leads.py, mutation-check.py, react-rule-scan.py)",
          "a command from caller, such as the test command",
          "configured linter, and a codemod for very large cleanups",
          "only named in a script, not started: node"
        ],
        "network": [
          "github.com (only when the scope is a GitHub PR)"
        ],
        "posts": [
          "a separate PR for the cleanup (only when you ask)"
        ]
      },
      "example_prompts": [
        "Simplify this module without changing its public behavior.",
        "Find safe dead-code and duplication reductions in this area and verify them."
      ],
      "related_skills": [
        "crap-analysis",
        "retrofit",
        "code-quality-gate"
      ],
      "workflow_membership": [
        "codebase-improvement"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "codebase-improvement",
          "name": "Technical health and modernization",
          "before": [
            "tech-backlog-assessment",
            "crap-analysis"
          ],
          "after": [
            "retrofit",
            "cover"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"118\" viewBox=\"0 0 360 118\" role=\"group\" aria-labelledby=\"near-simplify-code-codebase-improvement-title\" aria-describedby=\"near-simplify-code-codebase-improvement-desc\"><title id=\"near-simplify-code-codebase-improvement-title\">Simplify Code in Technical health and modernization</title><desc id=\"near-simplify-code-codebase-improvement-desc\">Before: Tech Backlog Assessment, CRAP Analysis. After: Retrofit, Cover.</desc><path class=\"flow-line\" d=\"M108 43H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M108 93H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M232 68H242V43H252M246 39L252 43L246 47\"/><path class=\"flow-line\" d=\"M232 68H242V93H252M246 89L252 93L246 97\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/tech-backlog-assessment\" aria-label=\"Tech Backlog Assessment\"><g class=\"near-stage\" data-skill=\"tech-backlog-assessment\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"40\" text-anchor=\"middle\">Tech Backlog</text><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">Assessment</text></g></a><a href=\"#skill/crap-analysis\" aria-label=\"CRAP Analysis\"><g class=\"near-stage\" data-skill=\"crap-analysis\"><rect class=\"flow-box\" x=\"4\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"97.5\" text-anchor=\"middle\">CRAP Analysis</text></g></a><g class=\"near-stage\" data-skill=\"simplify-code\"><rect class=\"flow-box near-current\" x=\"128\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"72.5\" text-anchor=\"middle\">Simplify Code</text></g><a href=\"#skill/retrofit\" aria-label=\"Retrofit\"><g class=\"near-stage\" data-skill=\"retrofit\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">Retrofit</text></g></a><a href=\"#skill/cover\" aria-label=\"Cover\"><g class=\"near-stage\" data-skill=\"cover\"><rect class=\"flow-box\" x=\"252\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"97.5\" text-anchor=\"middle\">Cover</text></g></a></svg>"
        }
      ],
      "source_path": "skills/simplify-code/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/simplify-code/SKILL.md"
    },
    {
      "id": "story-refinement",
      "display_name": "Story Refinement",
      "short_description": "Refine a ticket into a ready-to-build spec with criteria and questions.",
      "default_prompt": "Use $story-refinement to scan this ticket for ambiguity, draft Given/When/Then criteria, and prepare the owner questions and readiness verdict.",
      "description": "Refine a ticket, story, or approved brief into a ready-to-build spec. Find ambiguity, resolve facts from the repository, batch owner questions with defaults, write Given/When/Then criteria with negative paths, and give a readiness verdict. Use shape-up for a vague idea.",
      "category": "Discovery & Planning",
      "tags": [
        "refinement",
        "acceptance-criteria",
        "definition-of-ready",
        "bdd"
      ],
      "primary_purpose": "Refine a ticket or story into a ready-to-build spec with Given/When/Then criteria, owner questions, and a readiness verdict.",
      "use_when": [
        "A ticket, story, or approved brief is almost ready but has open questions, vague criteria, or missing failure paths.",
        "A team wants to prepare questions before a refinement meeting or check whether a story is ready."
      ],
      "avoid_when": [
        "The request is a vague idea or spans several subsystems. Use shape-up.",
        "The item is a defect. Use bug-to-fix."
      ],
      "preferred_context": "Ticket or story text, linked sources, repository behavior, existing tests, and the people who own open decisions.",
      "headline_output": "A ready-to-build spec with Given/When/Then criteria",
      "expected_outputs": [
        "Refined spec with Given/When/Then criteria and negative paths",
        "Decision log and open-questions register",
        "Question packet for each owner",
        "Readiness verdict"
      ],
      "touches": {
        "reads": [
          "ticket or story, its comments and linked sources",
          "repository code, docs and history",
          "project Definition of Ready"
        ],
        "writes": [
          ".atb-work/story-refinement/<item>/ source materials, spec, readiness findings and question packets (outputs go to the folder you name, if any)",
          ".atb-work/.gitignore"
        ],
        "runs": [
          "git (check-ignore, show)",
          "shasum",
          "sub-agents"
        ],
        "network": [
          "your ticket tracker (GitHub, Azure Boards or Jira) and linked pages, to read"
        ],
        "posts": [],
        "note": "Edits no code and publishes nothing. ticket-sync publishes separately."
      },
      "example_prompts": [
        "Refine PROJ-123 before tomorrow's refinement meeting.",
        "Is this story ready to build? Check it with product, QA, and SRE lenses."
      ],
      "related_skills": [
        "shape-up",
        "test-case-design",
        "phased-delivery",
        "ticket-sync",
        "bdd-scenarios"
      ],
      "workflow_membership": [
        "feature-delivery",
        "feature-refinement",
        "idea-to-release"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "feature-delivery",
          "name": "Feature delivery",
          "before": [
            "shape-up"
          ],
          "after": [
            "bdd-scenarios",
            "phased-delivery"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"118\" viewBox=\"0 0 360 118\" role=\"group\" aria-labelledby=\"near-story-refinement-feature-delivery-title\" aria-describedby=\"near-story-refinement-feature-delivery-desc\"><title id=\"near-story-refinement-feature-delivery-title\">Story Refinement in Feature delivery</title><desc id=\"near-story-refinement-feature-delivery-desc\">Before: Shape Up. After: BDD Scenarios, Phased Delivery.</desc><path class=\"flow-line\" d=\"M108 68H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M232 68H242V43H252M246 39L252 43L246 47\"/><path class=\"flow-line\" d=\"M232 68H242V93H252M246 89L252 93L246 97\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/shape-up\" aria-label=\"Shape Up\"><g class=\"near-stage\" data-skill=\"shape-up\"><rect class=\"flow-box\" x=\"4\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"72.5\" text-anchor=\"middle\">Shape Up</text></g></a><g class=\"near-stage\" data-skill=\"story-refinement\"><rect class=\"flow-box near-current\" x=\"128\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"65\" text-anchor=\"middle\">Story</text><text class=\"flow-name\" x=\"180\" y=\"80\" text-anchor=\"middle\">Refinement</text></g><a href=\"#skill/bdd-scenarios\" aria-label=\"BDD Scenarios\"><g class=\"near-stage\" data-skill=\"bdd-scenarios\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">BDD Scenarios</text></g></a><a href=\"#skill/phased-delivery\" aria-label=\"Phased Delivery\"><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box\" x=\"252\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"90\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"304\" y=\"105\" text-anchor=\"middle\">Delivery</text></g></a></svg>"
        },
        {
          "workflow": "feature-refinement",
          "name": "Feature refinement",
          "before": [
            "shape-up"
          ],
          "after": [
            "bdd-scenarios",
            "test-case-design",
            "ticket-sync",
            "phased-delivery"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"218\" viewBox=\"0 0 360 218\" role=\"group\" aria-labelledby=\"near-story-refinement-feature-refinement-title\" aria-describedby=\"near-story-refinement-feature-refinement-desc\"><title id=\"near-story-refinement-feature-refinement-title\">Story Refinement in Feature refinement</title><desc id=\"near-story-refinement-feature-refinement-desc\">Before: Shape Up. After: BDD Scenarios, Test Case Design, Ticket Sync, Phased Delivery.</desc><path class=\"flow-line\" d=\"M108 118H118V118H128M122 114L128 118L122 122\"/><path class=\"flow-line\" d=\"M232 118H242V43H252M246 39L252 43L246 47\"/><path class=\"flow-line\" d=\"M232 118H242V93H252M246 89L252 93L246 97\"/><path class=\"flow-line\" d=\"M232 118H242V143H252M246 139L252 143L246 147\"/><path class=\"flow-line\" d=\"M232 118H242V193H252M246 189L252 193L246 197\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/shape-up\" aria-label=\"Shape Up\"><g class=\"near-stage\" data-skill=\"shape-up\"><rect class=\"flow-box\" x=\"4\" y=\"97\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"122.5\" text-anchor=\"middle\">Shape Up</text></g></a><g class=\"near-stage\" data-skill=\"story-refinement\"><rect class=\"flow-box near-current\" x=\"128\" y=\"97\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"115\" text-anchor=\"middle\">Story</text><text class=\"flow-name\" x=\"180\" y=\"130\" text-anchor=\"middle\">Refinement</text></g><a href=\"#skill/bdd-scenarios\" aria-label=\"BDD Scenarios\"><g class=\"near-stage\" data-skill=\"bdd-scenarios\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">BDD Scenarios</text></g></a><a href=\"#skill/test-case-design\" aria-label=\"Test Case Design\"><g class=\"near-stage\" data-skill=\"test-case-design\"><rect class=\"flow-box\" x=\"252\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"90\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"304\" y=\"105\" text-anchor=\"middle\">Design</text></g></a><a href=\"#skill/ticket-sync\" aria-label=\"Ticket Sync\"><g class=\"near-stage\" data-skill=\"ticket-sync\"><rect class=\"flow-box\" x=\"252\" y=\"122\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"147.5\" text-anchor=\"middle\">Ticket Sync</text></g></a><a href=\"#skill/phased-delivery\" aria-label=\"Phased Delivery\"><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box\" x=\"252\" y=\"172\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"190\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"304\" y=\"205\" text-anchor=\"middle\">Delivery</text></g></a></svg>"
        },
        {
          "workflow": "idea-to-release",
          "name": "Idea to release",
          "before": [
            "shape-up",
            "test-case-design"
          ],
          "after": [
            "bdd-scenarios",
            "phased-delivery"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"118\" viewBox=\"0 0 360 118\" role=\"group\" aria-labelledby=\"near-story-refinement-idea-to-release-title\" aria-describedby=\"near-story-refinement-idea-to-release-desc\"><title id=\"near-story-refinement-idea-to-release-title\">Story Refinement in Idea to release</title><desc id=\"near-story-refinement-idea-to-release-desc\">Before: Shape Up, Test Case Design. After: BDD Scenarios, Phased Delivery.</desc><path class=\"flow-line\" d=\"M108 43H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M108 93H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M232 68H242V43H252M246 39L252 43L246 47\"/><path class=\"flow-line\" d=\"M232 68H242V93H252M246 89L252 93L246 97\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/shape-up\" aria-label=\"Shape Up\"><g class=\"near-stage\" data-skill=\"shape-up\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"47.5\" text-anchor=\"middle\">Shape Up</text></g></a><a href=\"#skill/test-case-design\" aria-label=\"Test Case Design\"><g class=\"near-stage\" data-skill=\"test-case-design\"><rect class=\"flow-box\" x=\"4\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"90\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"56\" y=\"105\" text-anchor=\"middle\">Design</text></g></a><g class=\"near-stage\" data-skill=\"story-refinement\"><rect class=\"flow-box near-current\" x=\"128\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"65\" text-anchor=\"middle\">Story</text><text class=\"flow-name\" x=\"180\" y=\"80\" text-anchor=\"middle\">Refinement</text></g><a href=\"#skill/bdd-scenarios\" aria-label=\"BDD Scenarios\"><g class=\"near-stage\" data-skill=\"bdd-scenarios\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">BDD Scenarios</text></g></a><a href=\"#skill/phased-delivery\" aria-label=\"Phased Delivery\"><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box\" x=\"252\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"90\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"304\" y=\"105\" text-anchor=\"middle\">Delivery</text></g></a></svg>"
        }
      ],
      "source_path": "skills/story-refinement/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/story-refinement/SKILL.md"
    },
    {
      "id": "style-guide-init",
      "display_name": "Repository Contribution Guide",
      "short_description": "Extract repo conventions and maintain contribution guidance.",
      "default_prompt": "Use $style-guide-init to derive or refresh this repository's contribution guide from current evidence.",
      "description": "Extract and maintain repository contribution guidance from code, tooling, tests, CI, and documented policy. Use to create or refresh contribution/style guides, explain how to contribute, assess convention drift, or set up one quality command for local use and CI; not for routine code review.",
      "category": "Discovery & Planning",
      "tags": [
        "style",
        "conventions",
        "repository",
        "documentation"
      ],
      "primary_purpose": "Derive and maintain contribution guidance from repository policy, tooling, CI, and observed code/test conventions.",
      "use_when": [
        "A repository needs contribution or style guidance created, checked for drift, or refreshed against current evidence.",
        "A new team needs one quality command that local use, CI, and release all run, without fixing existing findings."
      ],
      "avoid_when": [
        "Existing conventions are clear and the task only needs a local implementation."
      ],
      "preferred_context": "Applicable policies, representative source/tests, task definitions, CI, existing doc owners, and any prior evidence checkpoint.",
      "headline_output": "A contribution or style guide based on repository evidence",
      "expected_outputs": [
        "Contribution or style guide",
        "Classified evidence and unresolved conflicts",
        "Scoped drift report and evidence checkpoint",
        "Canonical quality command with CI and release wiring, and a list of checks pending adoption"
      ],
      "touches": {
        "reads": [
          "code, tests, tooling config, CI, PR templates, docs and ownership files",
          "git revision, working tree state and history",
          "review threads, reverts and saved review reports"
        ],
        "writes": [
          "contribution or style guide, agent file or README pointer, and check proposals (with --write or an authorized refresh)",
          "checkpoint file such as docs/conventions-state.json (when a guide is persisted)",
          "check config, package scripts, quality command, CI and release steps (only with --rails; it can revert its own changes)"
        ],
        "runs": [
          "python3 skills/style-guide-init/scripts/conventions_state.py",
          "git",
          "repository checks and the quality command (with --rails, or to verify guide commands)"
        ],
        "network": [
          "the PR host, such as github.com or dev.azure.com (only for authorized remote metadata)"
        ],
        "posts": [],
        "note": "--print and --check change no files."
      },
      "example_prompts": [
        "Create a contribution guide from the actual code, tests, tooling and CI, flagging stale written guidance.",
        "Check what changed since this guide was reviewed and refresh only the affected conventions.",
        "Set up the quality rails for this repository with style-guide-init --rails."
      ],
      "related_skills": [
        "code-quality-gate",
        "simplify-code",
        "phased-delivery"
      ],
      "workflow_membership": [
        "codebase-improvement"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/style-guide-init/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/style-guide-init/SKILL.md"
    },
    {
      "id": "system-design",
      "display_name": "System Design",
      "short_description": "Discuss architecture, compare options, and document decisions.",
      "default_prompt": "Use $system-design to work through this architecture question and produce the design documents, decisions, and diagrams needed.",
      "description": "Work through system design questions, compare options, and create or review architecture documents, diagrams, and decision records. Also map implemented architecture; use phased-delivery for implementation planning.",
      "category": "Discovery & Planning",
      "tags": [
        "architecture",
        "documentation",
        "adr",
        "diagrams",
        "security",
        "planning",
        "evidence"
      ],
      "primary_purpose": "Work through architecture questions and produce evidence-backed designs, diagrams, decision records, or current repository maps.",
      "use_when": [
        "A team member needs help exploring a system design question or comparing architecture approaches.",
        "Architecture decisions need documented interfaces, data flows, failure behavior, and security requirements.",
        "A design document, architecture diagram, or decision record needs authoring, review, or maintenance.",
        "Current repository maps, dependency edges, or entry-point flows need source-backed maintenance."
      ],
      "avoid_when": [
        "A small bounded edit needs no architecture decision, or implementation planning is already sufficient."
      ],
      "preferred_context": "Requirements, current system evidence, constraints, architecture sources, and project-owned document format.",
      "headline_output": "A system design document with diagrams and decision records",
      "expected_outputs": [
        "Scoped architecture answers and viable options",
        "System design document and appropriate architecture views",
        "Architecture decision records (ADRs) with lifecycle links",
        "Linked threat review for concrete design proposals",
        "Current repository map with source revisions and coverage limits, when requested",
        "Readiness findings, open decisions, owners, and verification gaps"
      ],
      "touches": {
        "reads": [
          "requirements, decision records, design documents, diagrams",
          "repository code, infrastructure config and git history",
          "product documentation on the web (to verify version limits)"
        ],
        "writes": [
          "design documents, diagrams, decision records, repository maps and glossary",
          ".atb-work/system-design/ record",
          ".atb-work/threat-model/ and .atb-work/reliability-review/ reports (from the linked reviews)",
          ".atb-work/.gitignore"
        ],
        "runs": [
          "python3 (open_decisions.py, svg_check.py)",
          "git",
          "sha256sum or shasum",
          "an available diagram renderer",
          "threat-model and reliability-review steps",
          "subagents (deep level)",
          "only named in a script, not started: open, node"
        ],
        "network": [
          "vendor documentation sites (only to verify product limits)"
        ],
        "posts": [
          "published documents (only when the project authorizes it)"
        ]
      },
      "example_prompts": [
        "Help our team work through this system design question and compare viable approaches.",
        "Design this service and review its attack paths.",
        "Create an architecture document with diagrams, decision records, and explicit open questions.",
        "Document why we chose this architecture and what would make us reconsider it.",
        "Review this architecture for unanswered decisions, failure behavior, and security requirements.",
        "Update the repository map after this entry point moved."
      ],
      "related_skills": [
        "threat-model",
        "security-audit",
        "phased-delivery",
        "test-case-design",
        "reliability-review"
      ],
      "workflow_membership": [
        "security-sensitive-change",
        "feature-delivery",
        "idea-to-release"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill, metadata, template, command, and compatibility installer are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "security-sensitive-change",
          "name": "System design, security, and reliability",
          "before": [],
          "after": [
            "threat-model",
            "reliability-review"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"118\" viewBox=\"0 0 360 118\" role=\"group\" aria-labelledby=\"near-system-design-security-sensitive-change-title\" aria-describedby=\"near-system-design-security-sensitive-change-desc\"><title id=\"near-system-design-security-sensitive-change-title\">System Design in System design, security, and reliability</title><desc id=\"near-system-design-security-sensitive-change-desc\">Before: none. After: Threat Model, Reliability Review.</desc><path class=\"flow-line\" d=\"M232 68H242V43H252M246 39L252 43L246 47\"/><path class=\"flow-line\" d=\"M232 68H242V93H252M246 89L252 93L246 97\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><g class=\"near-stage\" data-skill=\"system-design\"><rect class=\"flow-box near-current\" x=\"128\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"72.5\" text-anchor=\"middle\">System Design</text></g><a href=\"#skill/threat-model\" aria-label=\"Threat Model\"><g class=\"near-stage\" data-skill=\"threat-model\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">Threat Model</text></g></a><a href=\"#skill/reliability-review\" aria-label=\"Reliability Review\"><g class=\"near-stage\" data-skill=\"reliability-review\"><rect class=\"flow-box\" x=\"252\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"90\" text-anchor=\"middle\">Reliability</text><text class=\"flow-name\" x=\"304\" y=\"105\" text-anchor=\"middle\">Review</text></g></a><text class=\"flow-number\" x=\"56\" y=\"72\" text-anchor=\"middle\">none</text></svg>"
        },
        {
          "workflow": "idea-to-release",
          "name": "Idea to release",
          "before": [
            "shape-up"
          ],
          "after": [
            "test-case-design"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"68\" viewBox=\"0 0 360 68\" role=\"group\" aria-labelledby=\"near-system-design-idea-to-release-title\" aria-describedby=\"near-system-design-idea-to-release-desc\"><title id=\"near-system-design-idea-to-release-title\">System Design in Idea to release</title><desc id=\"near-system-design-idea-to-release-desc\">Before: Shape Up. After: Test Case Design.</desc><path class=\"flow-line\" d=\"M108 43H118V43H128M122 39L128 43L122 47\"/><path class=\"flow-line\" d=\"M232 43H242V43H252M246 39L252 43L246 47\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/shape-up\" aria-label=\"Shape Up\"><g class=\"near-stage\" data-skill=\"shape-up\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"47.5\" text-anchor=\"middle\">Shape Up</text></g></a><g class=\"near-stage\" data-skill=\"system-design\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"47.5\" text-anchor=\"middle\">System Design</text></g><a href=\"#skill/test-case-design\" aria-label=\"Test Case Design\"><g class=\"near-stage\" data-skill=\"test-case-design\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Design</text></g></a></svg>"
        }
      ],
      "source_path": "skills/system-design/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/system-design/SKILL.md"
    },
    {
      "id": "tech-backlog-assessment",
      "display_name": "Tech Backlog Assessment",
      "short_description": "Assess one technical investment before implementation.",
      "default_prompt": "Use $tech-backlog-assessment to assess this item and compare its alternatives.",
      "description": "Decide whether and how to do one technical backlog item: do/defer/reject/spike, options such as packages or upgrades, risks, test strategy, and next workflow. Use ticket-discovery when the item names a precedent; use tech-debt-discovery to find candidates.",
      "category": "Discovery & Planning",
      "tags": [
        "backlog",
        "decision",
        "spike",
        "planning"
      ],
      "primary_purpose": "Assess one supplied technical item and recommend Do, Defer, Reject, or Spike.",
      "use_when": [
        "A supplied maintenance item, library choice, migration, or test investment needs an evidence-backed decision."
      ],
      "avoid_when": [
        "The task is repository-wide debt discovery or an already authorized mechanical transformation."
      ],
      "preferred_context": "Supplied item, repository evidence, alternatives, compatibility, risks, tests, and constraints.",
      "headline_output": "A decision memo: do, defer, reject, or spike",
      "expected_outputs": [
        "Decision memo",
        "Options and confidence",
        "Test strategy and next workflow"
      ],
      "touches": {
        "reads": [
          "the backlog item",
          "code, tests, dependencies, CI and deploy config",
          "package metadata, CVE, license and migration notes from web sources"
        ],
        "writes": [
          ".atb-work/tech-backlog-assessment/<slug>.md or the path you name",
          ".atb-work/.gitignore",
          "source edits (only after you accept and ask to implement)",
          "an isolated copy changed by migration tools (only when authorized)"
        ],
        "runs": [
          "repository searches",
          "migration tools (only when authorized, in an isolated copy)"
        ],
        "network": [
          "package registries, advisory databases and official docs (when they affect the recommendation)"
        ],
        "posts": [],
        "note": "Report only by default."
      },
      "example_prompts": [
        "Should we replace this library or keep the current implementation?",
        "Assess this upgrade using official version changes and actual API usage."
      ],
      "related_skills": [
        "tech-debt-discovery",
        "retrofit",
        "ticket-discovery"
      ],
      "workflow_membership": [
        "codebase-improvement"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "codebase-improvement",
          "name": "Technical health and modernization",
          "before": [
            "tech-debt-discovery"
          ],
          "after": [
            "simplify-code",
            "retrofit",
            "cover",
            "phased-delivery",
            "ticket-discovery"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"343\" viewBox=\"0 0 360 343\" role=\"group\" aria-labelledby=\"near-tech-backlog-assessment-codebase-improvement-title\" aria-describedby=\"near-tech-backlog-assessment-codebase-improvement-desc\"><title id=\"near-tech-backlog-assessment-codebase-improvement-title\">Tech Backlog Assessment in Technical health and modernization</title><desc id=\"near-tech-backlog-assessment-codebase-improvement-desc\">Before: Technical Debt Discovery. After: Simplify Code, Retrofit, Cover, Phased Delivery, Ticket Discovery.</desc><path class=\"flow-line\" d=\"M108 180.5H118V180.5H128M122 176.5L128 180.5L122 184.5\"/><path class=\"flow-line\" d=\"M232 180.5H242V50.5H252M246 46.5L252 50.5L246 54.5\"/><path class=\"flow-line\" d=\"M232 180.5H242V115.5H252M246 111.5L252 115.5L246 119.5\"/><path class=\"flow-line\" d=\"M232 180.5H242V180.5H252M246 176.5L252 180.5L246 184.5\"/><path class=\"flow-line\" d=\"M232 180.5H242V245.5H252M246 241.5L252 245.5L246 249.5\"/><path class=\"flow-line\" d=\"M232 180.5H242V310.5H252M246 306.5L252 310.5L246 314.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/tech-debt-discovery\" aria-label=\"Technical Debt Discovery\"><g class=\"near-stage\" data-skill=\"tech-debt-discovery\"><rect class=\"flow-box\" x=\"4\" y=\"152\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"170\" text-anchor=\"middle\">Technical</text><text class=\"flow-name\" x=\"56\" y=\"185\" text-anchor=\"middle\">Debt</text><text class=\"flow-name\" x=\"56\" y=\"200\" text-anchor=\"middle\">Discovery</text></g></a><g class=\"near-stage\" data-skill=\"tech-backlog-assessment\"><rect class=\"flow-box near-current\" x=\"128\" y=\"152\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"177.5\" text-anchor=\"middle\">Tech Backlog</text><text class=\"flow-name\" x=\"180\" y=\"192.5\" text-anchor=\"middle\">Assessment</text></g><a href=\"#skill/simplify-code\" aria-label=\"Simplify Code\"><g class=\"near-stage\" data-skill=\"simplify-code\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Simplify Code</text></g></a><a href=\"#skill/retrofit\" aria-label=\"Retrofit\"><g class=\"near-stage\" data-skill=\"retrofit\"><rect class=\"flow-box\" x=\"252\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"120\" text-anchor=\"middle\">Retrofit</text></g></a><a href=\"#skill/cover\" aria-label=\"Cover\"><g class=\"near-stage\" data-skill=\"cover\"><rect class=\"flow-box\" x=\"252\" y=\"152\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"185\" text-anchor=\"middle\">Cover</text></g></a><a href=\"#skill/phased-delivery\" aria-label=\"Phased Delivery\"><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box\" x=\"252\" y=\"217\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"242.5\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"304\" y=\"257.5\" text-anchor=\"middle\">Delivery</text></g></a><a href=\"#skill/ticket-discovery\" aria-label=\"Ticket Discovery\"><g class=\"near-stage\" data-skill=\"ticket-discovery\"><rect class=\"flow-box\" x=\"252\" y=\"282\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"307.5\" text-anchor=\"middle\">Ticket</text><text class=\"flow-name\" x=\"304\" y=\"322.5\" text-anchor=\"middle\">Discovery</text></g></a></svg>"
        }
      ],
      "source_path": "skills/tech-backlog-assessment/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/tech-backlog-assessment/SKILL.md"
    },
    {
      "id": "tech-debt-discovery",
      "display_name": "Technical Debt Discovery",
      "short_description": "Find evidence-backed maintenance work across a repository.",
      "default_prompt": "Use $tech-debt-discovery to find and prioritize maintenance work in this repository.",
      "description": "Find and prioritize technical debt across a repository using code, history, tests, dependencies, and operational evidence. Use for maintenance discovery; use tech-backlog-assessment to decide one supplied item.",
      "category": "Codebase Improvement",
      "tags": [
        "technical-debt",
        "modernization",
        "planning",
        "evidence"
      ],
      "primary_purpose": "Discover and prioritize technical debt using repository and operational evidence.",
      "use_when": [
        "The repository needs a bounded maintenance backlog with consequences and priority reasons."
      ],
      "avoid_when": [
        "One supplied item already needs an options decision. Use tech-backlog-assessment."
      ],
      "preferred_context": "Repository revision, scoped paths, history period, tests, dependencies, operations, and existing debt records.",
      "headline_output": "A debt register with priorities and reasons",
      "expected_outputs": [
        "Debt register",
        "Priority and confidence reasons",
        "Selected assessment candidates and coverage limits"
      ],
      "touches": {
        "reads": [
          "code, tests, dependencies, build, deployment and operations files, docs",
          "git history, existing debt records and operational data"
        ],
        "writes": [
          ".atb-work/tech-debt-discovery/<scope>.md, an existing register or a path you name (only when a durable output is requested)",
          ".atb-work/.gitignore (a * line)"
        ],
        "runs": [
          "git",
          "existing configured analysis tools (within your authority)"
        ],
        "network": [
          "primary web sources for dependency support and advisories (only when they affect a decision)"
        ],
        "posts": [],
        "note": "No code edits and no tickets."
      },
      "example_prompts": [
        "Find the highest-value maintenance work in this repository.",
        "Review code organization and dependencies for demonstrated maintenance costs."
      ],
      "related_skills": [
        "tech-backlog-assessment",
        "simplify-code",
        "crap-analysis",
        "retrofit"
      ],
      "workflow_membership": [
        "codebase-improvement"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill, metadata, template, command, and compatibility installer are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "codebase-improvement",
          "name": "Technical health and modernization",
          "before": [],
          "after": [
            "tech-backlog-assessment"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"83\" viewBox=\"0 0 360 83\" role=\"group\" aria-labelledby=\"near-tech-debt-discovery-codebase-improvement-title\" aria-describedby=\"near-tech-debt-discovery-codebase-improvement-desc\"><title id=\"near-tech-debt-discovery-codebase-improvement-title\">Technical Debt Discovery in Technical health and modernization</title><desc id=\"near-tech-debt-discovery-codebase-improvement-desc\">Before: none. After: Tech Backlog Assessment.</desc><path class=\"flow-line\" d=\"M232 50.5H242V50.5H252M246 46.5L252 50.5L246 54.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><g class=\"near-stage\" data-skill=\"tech-debt-discovery\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"40\" text-anchor=\"middle\">Technical</text><text class=\"flow-name\" x=\"180\" y=\"55\" text-anchor=\"middle\">Debt</text><text class=\"flow-name\" x=\"180\" y=\"70\" text-anchor=\"middle\">Discovery</text></g><a href=\"#skill/tech-backlog-assessment\" aria-label=\"Tech Backlog Assessment\"><g class=\"near-stage\" data-skill=\"tech-backlog-assessment\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">Tech Backlog</text><text class=\"flow-name\" x=\"304\" y=\"62.5\" text-anchor=\"middle\">Assessment</text></g></a><text class=\"flow-number\" x=\"56\" y=\"54.5\" text-anchor=\"middle\">none</text></svg>"
        }
      ],
      "source_path": "skills/tech-debt-discovery/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/tech-debt-discovery/SKILL.md"
    },
    {
      "id": "test-case-design",
      "display_name": "Test Case Design",
      "short_description": "Design prioritized, traceable QA test cases.",
      "default_prompt": "Use $test-case-design to design cases for this requirement.",
      "description": "Turn requirements, risks, or a code change into prioritized, executable QA test cases without writing tests. Use before test implementation, QA handoff, case planning, or to plan focused tests for a pull request. Use cover to write tests or find coverage gaps in code.",
      "category": "Testing & Verification",
      "tags": [
        "qa",
        "test-design",
        "requirements",
        "testing"
      ],
      "primary_purpose": "Design high-value test cases from behavior, requirements, risks, and edge conditions.",
      "use_when": [
        "A feature or fix needs a deliberate test strategy before tests are implemented.",
        "A pull request needs a focused test plan for the modules, callers, and risk areas it touches."
      ],
      "avoid_when": [
        "The needed regression test is obvious and can be added directly.",
        "The task is to write tests or find coverage gaps in code. Use cover."
      ],
      "preferred_context": "Requirements, acceptance criteria, a pull request diff, declared risk areas, state transitions, failure modes, and test harness.",
      "headline_output": "A test matrix with boundary and negative cases",
      "expected_outputs": [
        "Test matrix",
        "Boundary and negative cases",
        "Traceability to behavior"
      ],
      "touches": {
        "reads": [
          "requirements, risks, failure-scenario cards",
          "diff, branch or PR, commit messages and linked ticket",
          "code, callers, existing tests, risk-area list"
        ],
        "writes": [
          ".atb-work/test-case-design/ report, or a folder you name",
          ".atb-work/.gitignore"
        ],
        "runs": [
          "git",
          "gh pr diff (GitHub PRs)",
          "a command from caller, such as the test command (existing tests, when it can)"
        ],
        "network": [
          "github.com (only for GitHub PRs or issues)",
          "dev.azure.com (only for Azure Repos PRs)",
          "your Jira site (only for a linked ticket there)"
        ],
        "posts": [],
        "note": "Writes no tests and no production code."
      },
      "example_prompts": [
        "Design the test cases for this feature, including edge and failure paths.",
        "Turn these acceptance criteria into a prioritized executable test matrix.",
        "Plan focused tests for this pull request, with the risk areas it touches first."
      ],
      "related_skills": [
        "cover",
        "webapp-testing",
        "story-refinement",
        "bdd-scenarios",
        "failure-scenario-design",
        "risk-area-mapping"
      ],
      "workflow_membership": [
        "feature-delivery",
        "security-sensitive-change",
        "feature-refinement",
        "risk-based-testing",
        "incident-follow-up",
        "idea-to-release"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "feature-refinement",
          "name": "Feature refinement",
          "before": [
            "story-refinement"
          ],
          "after": [
            "bdd-scenarios",
            "phased-delivery"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"118\" viewBox=\"0 0 360 118\" role=\"group\" aria-labelledby=\"near-test-case-design-feature-refinement-title\" aria-describedby=\"near-test-case-design-feature-refinement-desc\"><title id=\"near-test-case-design-feature-refinement-title\">Test Case Design in Feature refinement</title><desc id=\"near-test-case-design-feature-refinement-desc\">Before: Story Refinement. After: BDD Scenarios, Phased Delivery.</desc><path class=\"flow-line\" d=\"M108 68H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M232 68H242V43H252M246 39L252 43L246 47\"/><path class=\"flow-line\" d=\"M232 68H242V93H252M246 89L252 93L246 97\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/story-refinement\" aria-label=\"Story Refinement\"><g class=\"near-stage\" data-skill=\"story-refinement\"><rect class=\"flow-box\" x=\"4\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"65\" text-anchor=\"middle\">Story</text><text class=\"flow-name\" x=\"56\" y=\"80\" text-anchor=\"middle\">Refinement</text></g></a><g class=\"near-stage\" data-skill=\"test-case-design\"><rect class=\"flow-box near-current\" x=\"128\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"65\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"180\" y=\"80\" text-anchor=\"middle\">Design</text></g><a href=\"#skill/bdd-scenarios\" aria-label=\"BDD Scenarios\"><g class=\"near-stage\" data-skill=\"bdd-scenarios\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">BDD Scenarios</text></g></a><a href=\"#skill/phased-delivery\" aria-label=\"Phased Delivery\"><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box\" x=\"252\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"90\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"304\" y=\"105\" text-anchor=\"middle\">Delivery</text></g></a></svg>"
        },
        {
          "workflow": "risk-based-testing",
          "name": "Risk-based testing",
          "before": [
            "risk-area-mapping"
          ],
          "after": [
            "pr-review",
            "cover",
            "webapp-testing"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"168\" viewBox=\"0 0 360 168\" role=\"group\" aria-labelledby=\"near-test-case-design-risk-based-testing-title\" aria-describedby=\"near-test-case-design-risk-based-testing-desc\"><title id=\"near-test-case-design-risk-based-testing-title\">Test Case Design in Risk-based testing</title><desc id=\"near-test-case-design-risk-based-testing-desc\">Before: Risk Area Mapping. After: PR Review, Cover, Webapp Testing.</desc><path class=\"flow-line\" d=\"M108 93H118V93H128M122 89L128 93L122 97\"/><path class=\"flow-line\" d=\"M232 93H242V43H252M246 39L252 43L246 47\"/><path class=\"flow-line\" d=\"M232 93H242V93H252M246 89L252 93L246 97\"/><path class=\"flow-line\" d=\"M232 93H242V143H252M246 139L252 143L246 147\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/risk-area-mapping\" aria-label=\"Risk Area Mapping\"><g class=\"near-stage\" data-skill=\"risk-area-mapping\"><rect class=\"flow-box\" x=\"4\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"90\" text-anchor=\"middle\">Risk Area</text><text class=\"flow-name\" x=\"56\" y=\"105\" text-anchor=\"middle\">Mapping</text></g></a><g class=\"near-stage\" data-skill=\"test-case-design\"><rect class=\"flow-box near-current\" x=\"128\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"90\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"180\" y=\"105\" text-anchor=\"middle\">Design</text></g><a href=\"#skill/pr-review\" aria-label=\"PR Review\"><g class=\"near-stage\" data-skill=\"pr-review\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"47.5\" text-anchor=\"middle\">PR Review</text></g></a><a href=\"#skill/cover\" aria-label=\"Cover\"><g class=\"near-stage\" data-skill=\"cover\"><rect class=\"flow-box\" x=\"252\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"97.5\" text-anchor=\"middle\">Cover</text></g></a><a href=\"#skill/webapp-testing\" aria-label=\"Webapp Testing\"><g class=\"near-stage\" data-skill=\"webapp-testing\"><rect class=\"flow-box\" x=\"252\" y=\"122\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"140\" text-anchor=\"middle\">Webapp</text><text class=\"flow-name\" x=\"304\" y=\"155\" text-anchor=\"middle\">Testing</text></g></a></svg>"
        },
        {
          "workflow": "security-sensitive-change",
          "name": "System design, security, and reliability",
          "before": [
            "threat-model",
            "failure-scenario-design",
            "phased-delivery"
          ],
          "after": [
            "cover"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"213\" viewBox=\"0 0 360 213\" role=\"group\" aria-labelledby=\"near-test-case-design-security-sensitive-change-title\" aria-describedby=\"near-test-case-design-security-sensitive-change-desc\"><title id=\"near-test-case-design-security-sensitive-change-title\">Test Case Design in System design, security, and reliability</title><desc id=\"near-test-case-design-security-sensitive-change-desc\">Before: Threat Model, Failure Scenario Design, Phased Delivery. After: Cover.</desc><path class=\"flow-line\" d=\"M108 50.5H118V115.5H128M122 111.5L128 115.5L122 119.5\"/><path class=\"flow-line\" d=\"M108 115.5H118V115.5H128M122 111.5L128 115.5L122 119.5\"/><path class=\"flow-line\" d=\"M108 180.5H118V115.5H128M122 111.5L128 115.5L122 119.5\"/><path class=\"flow-line\" d=\"M232 115.5H242V115.5H252M246 111.5L252 115.5L246 119.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/threat-model\" aria-label=\"Threat Model\"><g class=\"near-stage\" data-skill=\"threat-model\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">Threat Model</text></g></a><a href=\"#skill/failure-scenario-design\" aria-label=\"Failure Scenario Design\"><g class=\"near-stage\" data-skill=\"failure-scenario-design\"><rect class=\"flow-box\" x=\"4\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"105\" text-anchor=\"middle\">Failure</text><text class=\"flow-name\" x=\"56\" y=\"120\" text-anchor=\"middle\">Scenario</text><text class=\"flow-name\" x=\"56\" y=\"135\" text-anchor=\"middle\">Design</text></g></a><a href=\"#skill/phased-delivery\" aria-label=\"Phased Delivery\"><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box\" x=\"4\" y=\"152\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"177.5\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"56\" y=\"192.5\" text-anchor=\"middle\">Delivery</text></g></a><g class=\"near-stage\" data-skill=\"test-case-design\"><rect class=\"flow-box near-current\" x=\"128\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"112.5\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"180\" y=\"127.5\" text-anchor=\"middle\">Design</text></g><a href=\"#skill/cover\" aria-label=\"Cover\"><g class=\"near-stage\" data-skill=\"cover\"><rect class=\"flow-box\" x=\"252\" y=\"87\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"120\" text-anchor=\"middle\">Cover</text></g></a></svg>"
        },
        {
          "workflow": "incident-follow-up",
          "name": "Incident follow-up",
          "before": [
            "failure-scenario-design"
          ],
          "after": [
            "cover"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"83\" viewBox=\"0 0 360 83\" role=\"group\" aria-labelledby=\"near-test-case-design-incident-follow-up-title\" aria-describedby=\"near-test-case-design-incident-follow-up-desc\"><title id=\"near-test-case-design-incident-follow-up-title\">Test Case Design in Incident follow-up</title><desc id=\"near-test-case-design-incident-follow-up-desc\">Before: Failure Scenario Design. After: Cover.</desc><path class=\"flow-line\" d=\"M108 50.5H118V50.5H128M122 46.5L128 50.5L122 54.5\"/><path class=\"flow-line\" d=\"M232 50.5H242V50.5H252M246 46.5L252 50.5L246 54.5\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/failure-scenario-design\" aria-label=\"Failure Scenario Design\"><g class=\"near-stage\" data-skill=\"failure-scenario-design\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"40\" text-anchor=\"middle\">Failure</text><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">Scenario</text><text class=\"flow-name\" x=\"56\" y=\"70\" text-anchor=\"middle\">Design</text></g></a><g class=\"near-stage\" data-skill=\"test-case-design\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"47.5\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"180\" y=\"62.5\" text-anchor=\"middle\">Design</text></g><a href=\"#skill/cover\" aria-label=\"Cover\"><g class=\"near-stage\" data-skill=\"cover\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"57\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Cover</text></g></a></svg>"
        },
        {
          "workflow": "idea-to-release",
          "name": "Idea to release",
          "before": [
            "system-design"
          ],
          "after": [
            "story-refinement"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"68\" viewBox=\"0 0 360 68\" role=\"group\" aria-labelledby=\"near-test-case-design-idea-to-release-title\" aria-describedby=\"near-test-case-design-idea-to-release-desc\"><title id=\"near-test-case-design-idea-to-release-title\">Test Case Design in Idea to release</title><desc id=\"near-test-case-design-idea-to-release-desc\">Before: System Design. After: Story Refinement.</desc><path class=\"flow-line\" d=\"M108 43H118V43H128M122 39L128 43L122 47\"/><path class=\"flow-line\" d=\"M232 43H242V43H252M246 39L252 43L246 47\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/system-design\" aria-label=\"System Design\"><g class=\"near-stage\" data-skill=\"system-design\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"47.5\" text-anchor=\"middle\">System Design</text></g></a><g class=\"near-stage\" data-skill=\"test-case-design\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"40\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"180\" y=\"55\" text-anchor=\"middle\">Design</text></g><a href=\"#skill/story-refinement\" aria-label=\"Story Refinement\"><g class=\"near-stage\" data-skill=\"story-refinement\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Story</text><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Refinement</text></g></a></svg>"
        }
      ],
      "source_path": "skills/test-case-design/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/test-case-design/SKILL.md"
    },
    {
      "id": "threat-model",
      "display_name": "Threat Model",
      "short_description": "Map design threats and security controls.",
      "default_prompt": "Use $threat-model to analyze this design before implementation.",
      "description": "Model assets, trust boundaries, attacker paths, mitigations, and verification before building a security-sensitive change. Use for design-time security analysis, not active testing. Use security-audit for implemented code.",
      "category": "Security & Risk",
      "tags": [
        "threat-model",
        "trust-boundary",
        "mitigations",
        "security"
      ],
      "primary_purpose": "Identify threats, trust boundaries, and mitigations for a security-sensitive design before it is built.",
      "use_when": [
        "A change handles credentials, personal data, privileged actions, network boundaries, or untrusted input."
      ],
      "avoid_when": [
        "The change has no meaningful security boundary or sensitive data flow, or the code is already built (use security-audit)."
      ],
      "preferred_context": "Architecture, assets, actors, data flows, trust boundaries, abuse cases, and mitigations.",
      "headline_output": "A threat model with ranked abuse cases and mitigations",
      "expected_outputs": [
        "Threat model",
        "Prioritized abuse cases",
        "Mitigation and verification plan"
      ],
      "touches": {
        "reads": [
          "the design, refined story or system description",
          "code and config that show existing controls"
        ],
        "writes": [
          ".atb-work/threat-model/<slug>.md or the path you name",
          ".atb-work/.gitignore"
        ],
        "runs": [],
        "network": [],
        "posts": [],
        "note": "The agent runs what the instructions name. Analysis only, no active testing."
      },
      "example_prompts": [
        "Threat-model this feature, focusing on trust boundaries and abuse cases.",
        "Map sensitive data flows and propose mitigations before implementation."
      ],
      "related_skills": [
        "security-audit",
        "pr-review",
        "test-case-design",
        "system-design",
        "reliability-review"
      ],
      "workflow_membership": [
        "security-sensitive-change"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "security-sensitive-change",
          "name": "System design, security, and reliability",
          "before": [
            "system-design"
          ],
          "after": [
            "test-case-design",
            "security-audit"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"118\" viewBox=\"0 0 360 118\" role=\"group\" aria-labelledby=\"near-threat-model-security-sensitive-change-title\" aria-describedby=\"near-threat-model-security-sensitive-change-desc\"><title id=\"near-threat-model-security-sensitive-change-title\">Threat Model in System design, security, and reliability</title><desc id=\"near-threat-model-security-sensitive-change-desc\">Before: System Design. After: Test Case Design, Security Audit.</desc><path class=\"flow-line\" d=\"M108 68H118V68H128M122 64L128 68L122 72\"/><path class=\"flow-line\" d=\"M232 68H242V43H252M246 39L252 43L246 47\"/><path class=\"flow-line\" d=\"M232 68H242V93H252M246 89L252 93L246 97\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/system-design\" aria-label=\"System Design\"><g class=\"near-stage\" data-skill=\"system-design\"><rect class=\"flow-box\" x=\"4\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"72.5\" text-anchor=\"middle\">System Design</text></g></a><g class=\"near-stage\" data-skill=\"threat-model\"><rect class=\"flow-box near-current\" x=\"128\" y=\"47\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"72.5\" text-anchor=\"middle\">Threat Model</text></g><a href=\"#skill/test-case-design\" aria-label=\"Test Case Design\"><g class=\"near-stage\" data-skill=\"test-case-design\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Design</text></g></a><a href=\"#skill/security-audit\" aria-label=\"Security Audit\"><g class=\"near-stage\" data-skill=\"security-audit\"><rect class=\"flow-box\" x=\"252\" y=\"72\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"90\" text-anchor=\"middle\">Security</text><text class=\"flow-name\" x=\"304\" y=\"105\" text-anchor=\"middle\">Audit</text></g></a></svg>"
        }
      ],
      "source_path": "skills/threat-model/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/threat-model/SKILL.md"
    },
    {
      "id": "ticket-discovery",
      "display_name": "Ticket Discovery",
      "short_description": "Investigate a narrow precedent-based implementation ticket and produce a handoff without editing code.",
      "default_prompt": "Investigate this implementation ticket.",
      "description": "Investigate a narrow implementation ticket that references an existing precedent. Compare source and target areas, and produce a gap analysis, test plan, and handoff without editing code. Use tech-backlog-assessment when the work itself is in question.",
      "category": "Discovery & Planning",
      "tags": [
        "ticket",
        "precedent",
        "gap-analysis",
        "planning"
      ],
      "primary_purpose": "Investigate a narrow ticket that names an existing precedent, and produce a gap analysis, test plan, and handoff.",
      "use_when": [
        "A probably valid ticket asks to copy or adapt a pattern that already exists in another area."
      ],
      "avoid_when": [
        "The issue already contains sufficient context, or the question is whether to do the work at all (use tech-backlog-assessment)."
      ],
      "preferred_context": "Ticket, repository history, related issues, code ownership, and current behavior.",
      "headline_output": "A clarified ticket with its precedent, gaps, and open questions",
      "expected_outputs": [
        "Clarified ticket",
        "Related precedent",
        "Open questions and acceptance gaps"
      ],
      "touches": {
        "reads": [
          "the ticket with its comments and linked documents",
          "source and target code, tests, fixtures and CI hooks",
          "open issues about the precedent"
        ],
        "writes": [
          ".atb-work/ticket-discovery/<scope>/ (ticket copy, probe runs) and .atb-work/ticket-discovery/<scope>.md",
          ".atb-work/.gitignore (a * line)",
          "throwaway probe files outside tracked files (only when needed)",
          "code edits (only after you review the brief and ask to continue)"
        ],
        "runs": [
          "git",
          "the host CLI such as gh or az (when the ticket is on a tracker)",
          "throwaway probe commands (only when needed)"
        ],
        "network": [
          "the ticket host: github.com, dev.azure.com or a Jira site (only for a tracker ticket or issue search)",
          "sites of linked documents"
        ],
        "posts": []
      },
      "example_prompts": [
        "Investigate this ticket and identify precedent, scope gaps, and next questions.",
        "Clarify this issue using repository history and related work."
      ],
      "related_skills": [
        "product-discovery",
        "shape-up",
        "tech-backlog-assessment"
      ],
      "workflow_membership": [
        "feature-delivery"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/ticket-discovery/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/ticket-discovery/SKILL.md"
    },
    {
      "id": "ticket-sync",
      "display_name": "Ticket Sync",
      "short_description": "Publish sliced ticket files to GitHub Issues, Jira, or Azure Boards with confirmation gates.",
      "default_prompt": "Sync these ticket files to the tracker.",
      "description": "Publish approved ticket files to the repository's tracker: GitHub Issues, Jira, or Azure Boards. Use after shape-up slicing or a project-owned ticket workflow. Preview changes, preserve tracker keys, and write a manifest when offline.",
      "category": "Feature Delivery",
      "tags": [
        "ticket",
        "tracking",
        "synchronization",
        "automation"
      ],
      "primary_purpose": "Synchronize delivery status and evidence between implementation work and a tracking system.",
      "use_when": [
        "A project needs ticket state, links, or progress evidence kept aligned with repository work."
      ],
      "avoid_when": [
        "No external tracker is in scope or the source of truth is already local."
      ],
      "preferred_context": "Ticket identifiers, repository state, tracker policy, credentials boundary, and update rules.",
      "headline_output": "Tracker tickets that match the approved ticket files",
      "expected_outputs": [
        "Sync plan or updates",
        "Traceability links",
        "Conflict and ownership notes"
      ],
      "touches": {
        "reads": [
          "ticket files",
          ".tickets.md or .claude/tickets.md from the base branch",
          "git remote",
          "existing tracker issues"
        ],
        "writes": [
          "Tracker: lines in ticket files (after a confirmed apply)",
          "a publish-ready manifest file (offline mode)"
        ],
        "runs": [
          "git",
          "gh",
          "jira (or acli or REST calls)",
          "az"
        ],
        "network": [
          "github.com (GitHub Issues)",
          "your Jira site (Jira)",
          "dev.azure.com (Azure Boards)"
        ],
        "posts": [
          "new and updated tickets, labels and dependency links (only after you confirm the preview)"
        ]
      },
      "example_prompts": [
        "Plan the safe synchronization between this change and its delivery ticket.",
        "Reconcile repository progress with the tracker and report conflicts."
      ],
      "related_skills": [
        "ticket-discovery",
        "handoff",
        "phased-delivery"
      ],
      "workflow_membership": [
        "feature-refinement"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "feature-refinement",
          "name": "Feature refinement",
          "before": [
            "story-refinement"
          ],
          "after": [
            "phased-delivery"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"68\" viewBox=\"0 0 360 68\" role=\"group\" aria-labelledby=\"near-ticket-sync-feature-refinement-title\" aria-describedby=\"near-ticket-sync-feature-refinement-desc\"><title id=\"near-ticket-sync-feature-refinement-title\">Ticket Sync in Feature refinement</title><desc id=\"near-ticket-sync-feature-refinement-desc\">Before: Story Refinement. After: Phased Delivery.</desc><path class=\"flow-line\" d=\"M108 43H118V43H128M122 39L128 43L122 47\"/><path class=\"flow-line\" d=\"M232 43H242V43H252M246 39L252 43L246 47\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/story-refinement\" aria-label=\"Story Refinement\"><g class=\"near-stage\" data-skill=\"story-refinement\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"40\" text-anchor=\"middle\">Story</text><text class=\"flow-name\" x=\"56\" y=\"55\" text-anchor=\"middle\">Refinement</text></g></a><g class=\"near-stage\" data-skill=\"ticket-sync\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"47.5\" text-anchor=\"middle\">Ticket Sync</text></g><a href=\"#skill/phased-delivery\" aria-label=\"Phased Delivery\"><g class=\"near-stage\" data-skill=\"phased-delivery\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Delivery</text></g></a></svg>"
        }
      ],
      "source_path": "skills/ticket-sync/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/ticket-sync/SKILL.md"
    },
    {
      "id": "use-effect-killer",
      "display_name": "useEffect Killer",
      "short_description": "Audit React effects against You Might Not Need an Effect.",
      "default_prompt": "Use $use-effect-killer to audit the useEffect calls in this change and propose idiomatic fixes.",
      "description": "Audit React useEffect calls against 13 anti-patterns from \"You Might Not Need an Effect\" and propose idiomatic fixes. Use when you audit, review, write, or clean up effects, or when the React rule scan lists this skill.",
      "category": "Codebase Improvement",
      "tags": [
        "react",
        "hooks",
        "useEffect",
        "react-frontend",
        "refactor"
      ],
      "primary_purpose": "Audit React useEffect calls against 13 anti-patterns and propose idiomatic fixes.",
      "use_when": [
        "A change adds or edits React effects, or a component uses effects to derive state, handle events, or sync props."
      ],
      "avoid_when": [
        "The code is not React, or the effect synchronizes with a real external system and has cleanup."
      ],
      "preferred_context": "Effect bodies, dependency arrays, owning components, React version, React Compiler setting, and data-fetching library.",
      "headline_output": "A verdict and a fix for each React effect in scope",
      "expected_outputs": [
        "Classification of every effect in scope",
        "Anti-pattern findings with concrete fixes",
        "List of legitimate effects"
      ],
      "touches": {
        "reads": [
          "React source files or changed lines since the default branch",
          "React version, compiler, framework and lint config"
        ],
        "writes": [
          ".atb-work/use-effect-killer/<slug>.md (report runs)",
          ".atb-work/.gitignore",
          "source edits (only when you ask for fixes or a calling workflow applies them)"
        ],
        "runs": [
          "python3 react-rule-scan.py",
          "git",
          "a command from caller, such as the focused tests (after a fix)"
        ],
        "network": [],
        "posts": []
      },
      "example_prompts": [
        "Audit the useEffect calls in src/components.",
        "Check the effects in my branch changes and fix the anti-patterns."
      ],
      "related_skills": [
        "vercel-react-best-practices",
        "vercel-composition-patterns",
        "simplify-code",
        "pr-review"
      ],
      "workflow_membership": [
        "codebase-improvement"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/use-effect-killer/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/use-effect-killer/SKILL.md"
    },
    {
      "id": "user-research-synthesis",
      "display_name": "User Research Synthesis",
      "short_description": "Connect customer themes to evidence and limits.",
      "default_prompt": "Use $user-research-synthesis to analyze this research and preserve counterexamples.",
      "description": "Synthesize interviews, surveys, usability notes, and customer feedback into evidence-linked themes and counterexamples. Use to understand supplied research before product decisions; use product-discovery to choose an opportunity.",
      "category": "Discovery & Planning",
      "tags": [
        "product",
        "research",
        "evidence",
        "planning"
      ],
      "primary_purpose": "Connect customer research to themes, counterexamples, and bounded product implications.",
      "use_when": [
        "Interviews, surveys, usability notes, or feedback need synthesis before a product decision."
      ],
      "avoid_when": [
        "The opportunity is already understood and only implementation planning remains."
      ],
      "preferred_context": "Research question, source IDs, dates, participant sample, and permitted evidence.",
      "headline_output": "Evidence-linked themes with counterexamples and sample limits",
      "expected_outputs": [
        "Evidence-linked themes",
        "Counterexamples and sample limits",
        "Open research questions"
      ],
      "touches": {
        "reads": [
          "supplied interviews, surveys, notes and feedback, or permitted connected sources"
        ],
        "writes": [
          ".atb-work/user-research-synthesis/<scope>.md or the project's research record (only for a durable report)",
          ".atb-work/.gitignore (a * line)"
        ],
        "runs": [],
        "network": [
          "connected research sources (only when you permit them)"
        ],
        "posts": [],
        "note": "The agent runs what the instructions name."
      },
      "example_prompts": [
        "Synthesize these interviews and preserve conflicting accounts.",
        "Find themes in this feedback without inventing population prevalence."
      ],
      "related_skills": [
        "product-discovery",
        "product-outcome-review",
        "shape-up"
      ],
      "workflow_membership": [
        "product-learning"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill, metadata, template, command, and compatibility installer are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "product-learning",
          "name": "Product decisions and learning",
          "before": [],
          "after": [
            "product-discovery"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"68\" viewBox=\"0 0 360 68\" role=\"group\" aria-labelledby=\"near-user-research-synthesis-product-learning-title\" aria-describedby=\"near-user-research-synthesis-product-learning-desc\"><title id=\"near-user-research-synthesis-product-learning-title\">User Research Synthesis in Product decisions and learning</title><desc id=\"near-user-research-synthesis-product-learning-desc\">Before: none. After: Product Discovery.</desc><path class=\"flow-line\" d=\"M232 43H242V43H252M246 39L252 43L246 47\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><g class=\"near-stage\" data-skill=\"user-research-synthesis\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"40\" text-anchor=\"middle\">User Research</text><text class=\"flow-name\" x=\"180\" y=\"55\" text-anchor=\"middle\">Synthesis</text></g><a href=\"#skill/product-discovery\" aria-label=\"Product Discovery\"><g class=\"near-stage\" data-skill=\"product-discovery\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Product</text><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Discovery</text></g></a><text class=\"flow-number\" x=\"56\" y=\"47\" text-anchor=\"middle\">none</text></svg>"
        }
      ],
      "source_path": "skills/user-research-synthesis/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/user-research-synthesis/SKILL.md"
    },
    {
      "id": "vercel-composition-patterns",
      "display_name": "Vercel Composition Patterns",
      "short_description": "React composition patterns for maintainable component APIs.",
      "default_prompt": "Use $vercel-composition-patterns to review or design this React component API.",
      "description": "Apply React composition patterns when designing or reviewing component APIs, compound components, context, or boolean-prop-heavy components; verify React-version-specific rules before use.",
      "category": "Codebase Improvement",
      "tags": [
        "react",
        "composition",
        "api-design",
        "react-frontend",
        "refactor"
      ],
      "primary_purpose": "Apply maintainable component composition patterns to React and frontend code.",
      "use_when": [
        "A React component API has conditionals, duplication, or composition problems."
      ],
      "avoid_when": [
        "The repository is not using the relevant frontend patterns or the issue is unrelated to component design."
      ],
      "preferred_context": "Component tree, public API, state ownership, rendering behavior, and existing design conventions.",
      "headline_output": "A composition recommendation with a focused refactor",
      "expected_outputs": [
        "Composition recommendation",
        "Focused refactor",
        "Behavior-preservation checks"
      ],
      "touches": {
        "reads": [
          "components, React version, diff",
          "bundled rule files"
        ],
        "writes": [
          "component source edits (when the task asks for changes)",
          ".atb-work/vercel-react-best-practices/ report (scan-and-report runs)",
          ".atb-work/.gitignore"
        ],
        "runs": [
          "python3 (react-rule-scan.py)",
          "git (through the scan)"
        ],
        "network": [],
        "posts": []
      },
      "example_prompts": [
        "Improve this React component API using composition patterns.",
        "Refactor this component to remove prop-driven branching while preserving behavior."
      ],
      "related_skills": [
        "vercel-react-best-practices",
        "use-effect-killer",
        "simplify-code",
        "code-quality-gate"
      ],
      "workflow_membership": [
        "codebase-improvement"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/vercel-composition-patterns/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/vercel-composition-patterns/SKILL.md"
    },
    {
      "id": "vercel-react-best-practices",
      "display_name": "Vercel React Best Practices",
      "short_description": "Conditional React and Next.js performance guidance.",
      "default_prompt": "Use $vercel-react-best-practices to review this React or Next.js change for evidence-backed performance issues.",
      "description": "Review or improve React and Next.js performance when components, data fetching, bundles, rendering, or server/client boundaries change; verify framework and React versions first.",
      "category": "Codebase Improvement",
      "tags": [
        "react",
        "nextjs",
        "performance",
        "react-frontend"
      ],
      "primary_purpose": "Review React or Next.js implementation choices for performance and maintainability.",
      "use_when": [
        "A React or Next.js change needs targeted performance, rendering, data-fetching, or bundle guidance."
      ],
      "avoid_when": [
        "The codebase is not React/Next.js or the review concern is unrelated to frontend performance."
      ],
      "preferred_context": "Component and route structure, data flow, bundle behavior, rendering boundaries, and measurements.",
      "headline_output": "Ranked React and Next.js performance findings with fixes",
      "expected_outputs": [
        "Prioritized frontend findings",
        "Implementation recommendations",
        "Validation approach"
      ],
      "touches": {
        "reads": [
          "React and Next.js source and diff",
          "package versions, build and runtime config",
          "rule files"
        ],
        "writes": [
          "source edits (when asked to improve code)",
          ".atb-work/vercel-react-best-practices/<slug>.md and .atb-work/.gitignore (scan-and-report runs)"
        ],
        "runs": [
          "python3 react-rule-scan.py",
          "git",
          "npx svgo (only if the SVG precision rule is applied)"
        ],
        "network": [
          "npm registry (only if npx downloads svgo)"
        ],
        "posts": []
      },
      "example_prompts": [
        "Review this Next.js change against practical performance best practices.",
        "Identify the highest-impact React rendering and data-fetching improvements here."
      ],
      "related_skills": [
        "vercel-composition-patterns",
        "use-effect-killer",
        "webapp-testing",
        "code-quality-gate",
        "vercel-react-native-skills",
        "vercel-react-view-transitions"
      ],
      "workflow_membership": [
        "codebase-improvement"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/vercel-react-best-practices/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/vercel-react-best-practices/SKILL.md"
    },
    {
      "id": "vercel-react-native-skills",
      "display_name": "Vercel React Native Skills",
      "short_description": "React Native and Expo performance and UI rules.",
      "default_prompt": "Use $vercel-react-native-skills to review this React Native change for list, animation, and UI issues.",
      "description": "Review or improve React Native and Expo code when lists, animations, navigation, images, native UI, or monorepo native dependencies change; verify the React Native, Expo, and library versions first.",
      "category": "Codebase Improvement",
      "tags": [
        "react-native",
        "expo",
        "mobile",
        "performance",
        "react"
      ],
      "primary_purpose": "Apply React Native and Expo performance and native UI rules to mobile changes.",
      "use_when": [
        "A React Native or Expo change touches lists, animations, navigation, images, or native UI."
      ],
      "avoid_when": [
        "The repository is a web-only React app."
      ],
      "preferred_context": "React Native, Expo, and library versions, list and animation code, navigation setup, and the React Compiler setting.",
      "headline_output": "React Native and Expo findings with focused fixes",
      "expected_outputs": [
        "Applied or not-applicable record for each listed rule",
        "Evidence-backed findings",
        "Focused fixes"
      ],
      "touches": {
        "reads": [
          "React Native and Expo code, package versions and compiler setting",
          "git diff (through the rule scan)",
          "bundled rule files and project instructions"
        ],
        "writes": [
          "source edits (only when you ask it to improve code)",
          "a scan report under .atb-work/ with .atb-work/.gitignore (a * line) (only for a scan-and-report run)"
        ],
        "runs": [
          "python3 shared/contracts/scripts/react-rule-scan.py",
          "git"
        ],
        "network": [],
        "posts": []
      },
      "example_prompts": [
        "Review this React Native screen for list and animation performance.",
        "Check my Expo branch changes against the React Native rules."
      ],
      "related_skills": [
        "vercel-react-best-practices",
        "use-effect-killer",
        "pr-review",
        "simplify-code"
      ],
      "workflow_membership": [
        "codebase-improvement"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/vercel-react-native-skills/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/vercel-react-native-skills/SKILL.md"
    },
    {
      "id": "vercel-react-view-transitions",
      "display_name": "Vercel React View Transitions",
      "short_description": "Native-feeling React View Transition animations.",
      "default_prompt": "Use $vercel-react-view-transitions to add view transitions to this React route change.",
      "description": "Add or review React View Transition animations (`<ViewTransition>`, `addTransitionType`, view transition CSS) for route changes, shared elements, list reorder, enter and exit, and Suspense reveals, including Next.js. Verify React 19.3 or Next.js App Router first.",
      "category": "Codebase Improvement",
      "tags": [
        "react",
        "animation",
        "view-transitions",
        "nextjs",
        "react-frontend"
      ],
      "primary_purpose": "Add or review React View Transition animations with correct placement, triggers, and reduced motion.",
      "use_when": [
        "A change adds route, shared-element, list, enter and exit, or Suspense animations with React View Transitions."
      ],
      "avoid_when": [
        "The React version does not support ViewTransition, or the repository uses a different animation library for this surface."
      ],
      "preferred_context": "React or Next.js version, routing setup, the components that change, and the global stylesheet.",
      "headline_output": "React view transitions with reduced-motion CSS",
      "expected_outputs": [
        "View transition implementation",
        "Reduced-motion CSS",
        "Review findings for placement and triggers"
      ],
      "touches": {
        "reads": [
          "app routes, components, stylesheets, diff",
          "installed React and Next.js versions and docs in node_modules",
          "react.dev and nextjs.org documentation"
        ],
        "writes": [
          "component and CSS edits (when you ask to add transitions)",
          "package manifest and lock file (only if React must be upgraded)",
          ".atb-work/vercel-react-best-practices/ report (scan-and-report runs)",
          ".atb-work/.gitignore"
        ],
        "runs": [
          "npm ls",
          "grep",
          "python3 (react-rule-scan.py, when a React scan applies)",
          "git",
          "the project build and app, to verify transitions"
        ],
        "network": [
          "react.dev and nextjs.org (documentation)",
          "package registry (only if a dependency is upgraded)"
        ],
        "posts": []
      },
      "example_prompts": [
        "Add a shared element transition from the list to the detail page.",
        "Review the view transitions in this change."
      ],
      "related_skills": [
        "vercel-react-best-practices",
        "vercel-composition-patterns",
        "webapp-testing"
      ],
      "workflow_membership": [
        "codebase-improvement"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/vercel-react-view-transitions/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/vercel-react-view-transitions/SKILL.md"
    },
    {
      "id": "vercel-web-interface-guidelines",
      "display_name": "Vercel Web Interface Guidelines",
      "short_description": "Review UI code against the Web Interface Guidelines.",
      "default_prompt": "Use $vercel-web-interface-guidelines to review the UI files in this change, or the app when no file changed.",
      "description": "Review web UI code against the Vercel Web Interface Guidelines for accessibility, focus, forms, animation, typography, layout, theming, and interaction. Use when you review or build UI, or when the React rule scan lists this skill.",
      "category": "Codebase Improvement",
      "tags": [
        "accessibility",
        "ui",
        "forms",
        "animation",
        "react-frontend"
      ],
      "primary_purpose": "Review web UI code against the Vercel Web Interface Guidelines with a pinned offline rule list.",
      "use_when": [
        "A change adds or edits UI components, styles, forms, or interactions."
      ],
      "avoid_when": [
        "The change has no user interface, or the repository has a stricter design or accessibility policy for the same rules."
      ],
      "preferred_context": "Changed components and styles, the design system, copy style, and accessibility policy.",
      "headline_output": "UI rule findings by file and line, with severity",
      "expected_outputs": [
        "file:line findings grouped by file",
        "Severity from the React acceptance contract",
        "Pass list for clean files"
      ],
      "touches": {
        "reads": [
          "UI components, styles, layout and HTML files",
          "changed files since the default branch",
          "design system, copy and accessibility policy"
        ],
        "writes": [
          "UI source edits (only when you are building or ask for fixes)"
        ],
        "runs": [
          "git",
          "python3 react-rule-scan.py"
        ],
        "network": [],
        "posts": [],
        "note": "A review replies in chat. Browser checks are handed to webapp-testing."
      },
      "example_prompts": [
        "Review the UI files in my branch against the web interface guidelines.",
        "Check src/components/forms for accessibility and form issues."
      ],
      "related_skills": [
        "webapp-testing",
        "vercel-react-best-practices",
        "vercel-react-view-transitions",
        "pr-review"
      ],
      "workflow_membership": [
        "codebase-improvement"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/vercel-web-interface-guidelines/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/vercel-web-interface-guidelines/SKILL.md"
    },
    {
      "id": "vet-package",
      "display_name": "Vet package",
      "short_description": "Check an outside skill, plugin, or package before you install it.",
      "default_prompt": "Check this package before I install it, and give a verdict with evidence.",
      "description": "Check an outside skill, plugin, or package and give APPROVE, CAUTION, or REJECT with evidence. Use before you install or update one. Not for your own code (use security-audit).",
      "category": "Security & Risk",
      "tags": [
        "security",
        "supply-chain",
        "install-check",
        "read-only"
      ],
      "primary_purpose": "Check an outside skill, plugin, or package before it is installed: hooks, MCP commands, executable files, a static scan, a limited source review, and a verdict of APPROVE, CAUTION, or REJECT.",
      "use_when": [
        "The user wants to install or update a skill, plugin, or package from outside."
      ],
      "avoid_when": [
        "The code is your own repository. Use security-audit."
      ],
      "preferred_context": "The exact commit, folder, or zip to install, and SkillSpector on PATH.",
      "headline_output": "A verdict of APPROVE, CAUTION, or REJECT before you install",
      "expected_outputs": [
        "A report with hooks, MCP commands, executable files, and a not-scanned list",
        "A verdict with reasons and the files to look at"
      ],
      "touches": {
        "reads": [
          "the outside package: a repository commit, folder or zip",
          "scan.json and the package copy"
        ],
        "writes": [
          ".atb-work/vet-package/<slug>/ (scan.json, review.json, report.md, scanner output)",
          ".atb-work/.gitignore (a * line)",
          "a temporary folder with the package copy, deleted after the answer unless you keep it",
          "SkillSpector install (only if you agree)"
        ],
        "runs": [
          "python3 skills/vet-package/scripts/vet_package.py",
          "git",
          "ssh (only for an ssh repository, through git)",
          "skillspector",
          "a command from caller: git or the scanner that --scanner names",
          "a vet-package-reader subagent with read and search tools",
          "only named in a script, not started: docker, node, npx"
        ],
        "network": [
          "the host of the repository URL you give (https or ssh)",
          "api.osv.dev (scanner sends dependency names; --osv-db gives a local list)",
          "addresses that the package names (scanner --transitive, set automatically)",
          "package registry (only to install SkillSpector)"
        ],
        "posts": [],
        "note": "It never runs package code."
      },
      "example_prompts": [
        "Check this plugin repository before I install it.",
        "Is it safe to add the skill in this zip file?"
      ],
      "related_skills": [
        "security-audit",
        "threat-model"
      ],
      "workflow_membership": [],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/vet-package/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/vet-package/SKILL.md"
    },
    {
      "id": "webapp-testing",
      "display_name": "Webapp Testing",
      "short_description": "Verify browser and web application behavior with Playwright checks, screenshots, traces, and QA evidence.",
      "default_prompt": "Test this web application behavior in the browser.",
      "description": "Verify browser and web application behavior for user-facing changes. Use when planning or running Playwright/browser checks, smoke-testing a local app, debugging UI failures, capturing screenshots/traces, or producing QA evidence for feature delivery or PR review.",
      "category": "Testing & Verification",
      "tags": [
        "browser",
        "playwright",
        "qa",
        "testing",
        "react-frontend"
      ],
      "primary_purpose": "Exercise a web application through realistic browser flows and report observable failures.",
      "use_when": [
        "A web UI change needs end-to-end verification across navigation, interaction, state, or responsive behavior."
      ],
      "avoid_when": [
        "The change is purely backend or a unit test provides sufficient evidence."
      ],
      "preferred_context": "Running app, test account or fixture, target flows, browser tooling, and expected states.",
      "headline_output": "A browser test report with screenshots and logs",
      "expected_outputs": [
        "Browser test or reproduction",
        "Screenshots/logs where useful",
        "Failure and verification report"
      ],
      "touches": {
        "reads": [
          "acceptance criteria, bug report, app code and test config",
          "README, scripts and .gitignore",
          "page DOM, console, network requests and server logs"
        ],
        "writes": [
          ".atb-work/webapp-testing/ scripts, installed packages, screenshots, traces and videos",
          ".atb-work/.gitignore",
          "setup output such as generated code",
          "a temporary break of an API answer or expected value, then restored",
          "test or app changes (only when the task asks)",
          "test data in the app under test"
        ],
        "runs": [
          "dev server and setup commands",
          "Playwright, Cypress or project tests",
          "npx playwright",
          "browser install",
          "lsof",
          "kill of a stale dev server by process ID",
          "a browser MCP tool"
        ],
        "network": [
          "localhost app",
          "staging app",
          "other environments (only when you authorize it)",
          "package and browser download hosts (when something is missing)"
        ],
        "posts": [
          "actions with test accounts in staging or an authorized environment; destructive ones need approval"
        ]
      },
      "example_prompts": [
        "Test this web flow end to end and report any observable failures.",
        "Exercise the changed UI in a browser across the critical user paths."
      ],
      "related_skills": [
        "cover",
        "test-case-design",
        "bug-to-fix"
      ],
      "workflow_membership": [
        "feature-delivery",
        "bug-fixing"
      ],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [
        {
          "workflow": "bug-fixing",
          "name": "Bug fixing",
          "before": [
            "cover"
          ],
          "after": [
            "code-quality-gate"
          ],
          "svg": "<svg class=\"flow-strip near-strip\" width=\"360\" height=\"68\" viewBox=\"0 0 360 68\" role=\"group\" aria-labelledby=\"near-webapp-testing-bug-fixing-title\" aria-describedby=\"near-webapp-testing-bug-fixing-desc\"><title id=\"near-webapp-testing-bug-fixing-title\">Webapp Testing in Bug fixing</title><desc id=\"near-webapp-testing-bug-fixing-desc\">Before: Cover. After: Code Quality Gate.</desc><path class=\"flow-line\" d=\"M108 43H118V43H128M122 39L128 43L122 47\"/><path class=\"flow-line\" d=\"M232 43H242V43H252M246 39L252 43L246 47\"/><text class=\"flow-number\" x=\"56\" y=\"15\" text-anchor=\"middle\">Before</text><text class=\"flow-number\" x=\"180\" y=\"15\" text-anchor=\"middle\">This skill</text><text class=\"flow-number\" x=\"304\" y=\"15\" text-anchor=\"middle\">After</text><a href=\"#skill/cover\" aria-label=\"Cover\"><g class=\"near-stage\" data-skill=\"cover\"><rect class=\"flow-box\" x=\"4\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"56\" y=\"47.5\" text-anchor=\"middle\">Cover</text></g></a><g class=\"near-stage\" data-skill=\"webapp-testing\"><rect class=\"flow-box near-current\" x=\"128\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"180\" y=\"40\" text-anchor=\"middle\">Webapp</text><text class=\"flow-name\" x=\"180\" y=\"55\" text-anchor=\"middle\">Testing</text></g><a href=\"#skill/code-quality-gate\" aria-label=\"Code Quality Gate\"><g class=\"near-stage\" data-skill=\"code-quality-gate\"><rect class=\"flow-box\" x=\"252\" y=\"22\" width=\"104\" height=\"42\" rx=\"5\"/><text class=\"flow-name\" x=\"304\" y=\"40\" text-anchor=\"middle\">Code Quality</text><text class=\"flow-name\" x=\"304\" y=\"55\" text-anchor=\"middle\">Gate</text></g></a></svg>"
        }
      ],
      "source_path": "skills/webapp-testing/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/webapp-testing/SKILL.md"
    },
    {
      "id": "worktree",
      "display_name": "Worktree",
      "short_description": "Create, list, and remove isolated git worktrees for multi-agent shared repository work.",
      "default_prompt": "Create or manage an isolated worktree for this task.",
      "description": "Create, list, and remove isolated git worktrees for multi-agent shared repo directories. Use when several sessions need separate branches, or when a task wants an isolated checkout without disturbing the main tree.",
      "category": "Agent Operations",
      "tags": [
        "git",
        "isolation",
        "multi-agent",
        "automation"
      ],
      "primary_purpose": "Create and manage isolated Git worktrees for parallel or safely bounded work.",
      "use_when": [
        "Work needs repository isolation, parallel agents, or a disposable implementation directory."
      ],
      "avoid_when": [
        "The task is a tiny local edit and additional worktree state would add risk."
      ],
      "preferred_context": "Repository status, branch policy, worktree path, ownership, and cleanup expectations.",
      "headline_output": "An isolated worktree on its own branch",
      "expected_outputs": [
        "Isolated worktree",
        "Branch and ownership record",
        "Safe cleanup or handoff instructions"
      ],
      "touches": {
        "reads": [
          "git worktree list, branches and status",
          "sibling repos under the parent folder"
        ],
        "writes": [
          "worktree folders under <parent>/.worktrees/",
          "new git branches",
          "removes worktrees and branches (--force discards changes, only with your approval)",
          "edits and commits made inside the worktree while doing the task"
        ],
        "runs": [
          "bash worktree.sh",
          "git"
        ],
        "network": [
          "the git remote (only when work is pushed)"
        ],
        "posts": [
          "pushes from the worktree (only as part of the task)"
        ]
      },
      "example_prompts": [
        "Set up an isolated worktree for this implementation and record its ownership.",
        "Inspect active worktrees and prepare a safe workspace for the next agent."
      ],
      "related_skills": [
        "handoff",
        "phase-context-workflow"
      ],
      "workflow_membership": [],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/worktree/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/worktree/SKILL.md"
    },
    {
      "id": "papercuts",
      "display_name": "Papercuts",
      "short_description": "Report the codebase friction that slowed the work, as a ranked fix table.",
      "default_prompt": "Report the papercuts from this work.",
      "description": "Report codebase friction that slowed a session or feature, such as stale docs, misleading names, duplicate config, or failing commands, as ranked fixes for a shared team log. Suggest it after work that friction slowed.",
      "category": "Agent Operations",
      "tags": [
        "retrospective",
        "friction",
        "documentation",
        "developer-experience"
      ],
      "primary_purpose": "Report the codebase friction that slowed a session or a feature as a ranked table of fixes for a shared team log.",
      "use_when": [
        "A task or a feature is complete and stale docs, misleading names, duplicates, or failing commands cost time.",
        "A team collects recurring friction in a shared log to decide which fixes to make first."
      ],
      "avoid_when": [
        "The work had no friction from the repository.",
        "The question is about the delivery process after a release. Use the delivery retrospective workflow."
      ],
      "preferred_context": "The session, and for a feature the phase plan, handoffs, PR review threads, CI runs, and branch commits.",
      "headline_output": "A ranked table of codebase friction with a fix for each row",
      "expected_outputs": [
        "Ranked papercut table with a fix file for each row",
        "Saved report for a shared log",
        "Repeat marks against earlier entries when posted"
      ],
      "touches": {
        "reads": [
          "this session",
          "phase files, handoffs and bug files",
          "git commits, PR review threads and CI runs (--feature)",
          "repository files and the post target's existing entries"
        ],
        "writes": [
          ".atb-work/papercuts/<date>-<scope>.md",
          ".atb-work/.gitignore (a * line)",
          "the team Markdown log (only with --post <file>; no commit or push)",
          "ticket files (only to track a fix as work)"
        ],
        "runs": [
          "git",
          "gh (GitHub PR data or posting)",
          "az (Azure data or posting)"
        ],
        "network": [
          "github.com (only for a GitHub PR or issue)",
          "dev.azure.com (only for Azure PR or work item)",
          "the Jira or tracker site (only if the feature ticket is there)"
        ],
        "posts": [
          "GitHub issue comment or Azure Boards discussion comment (only with --post, after a preview unless already confirmed)"
        ]
      },
      "example_prompts": [
        "What in this repo slowed you down? Run papercuts.",
        "Report the papercuts for feature/export-csv and post them to our papercuts issue."
      ],
      "related_skills": [
        "handoff",
        "style-guide-init",
        "ticket-sync"
      ],
      "workflow_membership": [],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/papercuts/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/papercuts/SKILL.md"
    },
    {
      "id": "plan-simplify",
      "display_name": "Plan Simplify",
      "short_description": "Cut or defer plan parts that serve no requirement, failure, or constraint.",
      "default_prompt": "Simplify this plan: link each part to a ground and defer the rest with a trigger.",
      "description": "Simplify a plan, design, or workflow so that each moving part serves a requirement, an observed failure, or a constraint. Cut or defer the rest with a trigger. Use before you build. Not for code cleanup (use simplify-code) or plan coverage review (use /plan-review).",
      "category": "Discovery & Planning",
      "tags": [
        "planning",
        "review"
      ],
      "primary_purpose": "Simplify a plan or design so that each moving part serves a requirement, an observed failure, or a constraint, and defer the rest with a trigger.",
      "use_when": [
        "A plan or design is drafted and may hold services, queues, phases, or abstractions that no requirement needs.",
        "A plan is about to be approved and the team wants the smallest design that meets the current requirements."
      ],
      "avoid_when": [
        "The target is code. Use simplify-code.",
        "The question is whether the plan covers its requirements. Use the plan-review command of phased-delivery."
      ],
      "preferred_context": "The plan or design, and the source requirements, acceptance criteria, and records of observed failures.",
      "headline_output": "A smaller plan where each part serves a requirement",
      "expected_outputs": [
        "Revised plan",
        "Table that links each part to a ground and a result",
        "Deferred parts with a measurable trigger"
      ],
      "touches": {
        "reads": [
          "the plan and its source requirements",
          "observed failure records"
        ],
        "writes": [
          "the plan file (only when you ask)"
        ],
        "runs": [],
        "network": [],
        "posts": [],
        "note": "The agent runs what the instructions name."
      },
      "example_prompts": [
        "Simplify this plan: what in it has no requirement behind it?",
        "Run plan-simplify on the design in docs/export-plan.md."
      ],
      "related_skills": [
        "phased-delivery",
        "simplify-code",
        "system-design"
      ],
      "workflow_membership": [],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/plan-simplify/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/plan-simplify/SKILL.md"
    },
    {
      "id": "doc-drift",
      "display_name": "Doc Drift",
      "short_description": "Report where docs no longer match the code they name. Detect-only.",
      "default_prompt": "Check these docs against the code and report what no longer matches.",
      "description": "Find where docs no longer match the code they name, such as renamed symbols, moved paths, removed commands and flags, and changed behavior. Report only. Use after a refactor or before a release. Not for style review (use style-guide-init) or code fixes.",
      "category": "Review & Quality",
      "tags": [
        "documentation",
        "review"
      ],
      "primary_purpose": "Find where docs no longer match the code they name, such as renamed symbols, moved paths, removed commands and flags, and changed behavior. Report only.",
      "use_when": [
        "A refactor, rename, or release may have left README, design, runbook, or AGENTS.md text out of date.",
        "A design document must be checked against what the code now does."
      ],
      "avoid_when": [
        "The task is to fix the docs or the code. Report first, then fix as a separate step.",
        "The question is about contribution style or conventions. Use style-guide-init."
      ],
      "preferred_context": "The docs to check and the repository they describe.",
      "headline_output": "A table of doc claims that no longer match the code",
      "expected_outputs": [
        "Drift table with a claim, code evidence, kind, and suggested fix for each row",
        "Saved report under .atb-work/doc-drift/",
        "Names set aside as not drift"
      ],
      "touches": {
        "reads": [
          "the named Markdown docs",
          "repository files, code and git history",
          "AGENTS.md and CLAUDE.md"
        ],
        "writes": [
          ".atb-work/doc-drift/<date>-<slug>.md report",
          ".atb-work/doc-drift/refs.json",
          ".atb-work/.gitignore"
        ],
        "runs": [
          "python3 doc_claims.py",
          "git",
          "a command from caller, such as the reference report command named in AGENTS.md or CLAUDE.md",
          "only named in a script, not started: node, npm"
        ],
        "network": [
          "whatever the project's reference report command contacts"
        ],
        "posts": [],
        "note": "Edits no doc or code file."
      },
      "example_prompts": [
        "Check docs/ against the code and report what no longer matches.",
        "Run doc-drift on README.md and docs/architecture.md before the release."
      ],
      "related_skills": [
        "papercuts",
        "style-guide-init",
        "simplify-code"
      ],
      "workflow_membership": [],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/doc-drift/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/doc-drift/SKILL.md"
    },
    {
      "id": "experiment-loop",
      "display_name": "Experiment Loop",
      "short_description": "Tune one metric by trial on a dedicated branch. Keep gains, revert the rest.",
      "default_prompt": "Run a bounded experiment loop to improve this metric on a new experiment branch.",
      "description": "Run a bounded experiment loop that tunes one metric on its own branch. Each round changes, measures with a fixed command, and keeps or reverts the change, with a log. Use for speed, size, or score tuning. Not for bug fixes or refactors.",
      "category": "Codebase Improvement",
      "tags": [
        "automation",
        "refactor"
      ],
      "primary_purpose": "Tune one metric by trial on a dedicated experiment branch. Each round changes the code, measures with a fixed command, keeps or reverts the change, and logs the result.",
      "use_when": [
        "A number such as test time, bundle size, latency, or a benchmark score must improve, and a command measures it.",
        "The user wants many small trials with a record of what worked and what did not."
      ],
      "avoid_when": [
        "The work is a bug fix or a behavior-preserving cleanup. Use bug-to-fix or simplify-code.",
        "No command measures the target, or the working tree has uncommitted changes."
      ],
      "preferred_context": "The metric command, the files that may change, the constraints, a stop condition, and a clean working tree.",
      "headline_output": "An experiment branch with the best value and a log of each round",
      "expected_outputs": [
        "Experiment branch with one commit for each kept change",
        "Log of every round with status, metric, and confidence",
        "Result table with baseline, best value, and change in percent"
      ],
      "touches": {
        "reads": [
          "goal, plan, files in scope and metric output",
          "git state and history"
        ],
        "writes": [
          "an experiment/<goal> branch and sometimes a git worktree",
          "source edits in scope and commits of kept changes",
          "discards changes on the experiment branch with git reset --hard and deletes untracked files with git clean -fd (revert)",
          ".atb-work/experiments/<slug>/ (plan.md, ideas.md, log.jsonl)",
          ".atb-work/.gitignore (a * line)",
          "a metric script (only when none exists, with your approval)"
        ],
        "runs": [
          "python3 skills/experiment-loop/scripts/experiment_loop.py",
          "git",
          "a command from caller, such as the metric command and the checks command"
        ],
        "network": [
          "github.com, only a source link in a script comment",
          "hosts that your metric or check commands contact"
        ],
        "posts": [
          "push or PR (only when you ask after the loop ends)"
        ]
      },
      "example_prompts": [
        "Run an experiment loop to cut the test suite time. The metric command is `npm test`, and the target is the test runtime.",
        "Tune the bundle size on an experiment branch. Stop after 15 experiments."
      ],
      "related_skills": [
        "worktree",
        "simplify-code",
        "crap-analysis"
      ],
      "workflow_membership": [],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/experiment-loop/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/experiment-loop/SKILL.md"
    },
    {
      "id": "ui-design-direction",
      "display_name": "UI Design Direction",
      "short_description": "Set the design direction for a UI change and check states, polish, and accessibility.",
      "default_prompt": "Use $ui-design-direction to set the design direction for this UI change and check it before I finish.",
      "description": "Set the design direction for a UI change before you build it, then check states, polish, design-system fit, and accessibility. Use when a screen, component, or dashboard must look intentional. Not for fixed-rule code review (use vercel-web-interface-guidelines) or browser test runs (use webapp-testing).",
      "category": "Feature Delivery",
      "tags": [
        "ui",
        "accessibility",
        "review",
        "react-frontend"
      ],
      "primary_purpose": "Set the design direction for a UI change before it is built, then check the result for states, polish, design-system fit, and accessibility.",
      "use_when": [
        "A screen, component, or dashboard must look intentional and work in every state.",
        "A UI feels flat, generic, or off, or a styling change needs a design-system audit."
      ],
      "avoid_when": [
        "The task is a review of UI code against a fixed rule list. Use vercel-web-interface-guidelines.",
        "The task is to run browser flows and record test evidence. Use webapp-testing."
      ],
      "preferred_context": "The surface to change, the design tokens and shared components, target viewports, and a running app for the rendered checks.",
      "headline_output": "A design contract with a result for each UI state",
      "expected_outputs": [
        "Design contract with evidence for each important choice",
        "State table with a result for loading, empty, error, partial, success, and permission",
        "Failures with file and property, and a list of untested checks"
      ],
      "touches": {
        "reads": [
          "design tokens, shared components, styles",
          "the rendered UI, screenshots",
          "local references"
        ],
        "writes": [
          "UI source edits (only when you ask for implementation or fixes)",
          "screenshots or traces in the workspace"
        ],
        "runs": [
          "the app and a browser or browser tests for rendered checks (review or implementation requests)"
        ],
        "network": [
          "localhost app",
          "an outside research service (only with your consent)"
        ],
        "posts": []
      },
      "example_prompts": [
        "Set the design direction for the new billing dashboard before I build it.",
        "Check this settings page for missing states, polish problems, and accessibility gaps."
      ],
      "related_skills": [
        "vercel-web-interface-guidelines",
        "webapp-testing",
        "vercel-react-view-transitions"
      ],
      "workflow_membership": [],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/ui-design-direction/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/ui-design-direction/SKILL.md"
    },
    {
      "id": "click-path-audit",
      "display_name": "Click Path Audit",
      "short_description": "Trace UI handlers through their state changes to find buttons that do nothing.",
      "default_prompt": "Use $click-path-audit to trace the handlers in this page and find buttons whose final state does not match their label.",
      "description": "Trace each button and form handler through its state changes to find handlers that undo each other or leave a wrong state. Use when a button does nothing but the code looks right. Not for API bugs (use bug-to-fix) or browser test runs (use webapp-testing).",
      "category": "Debugging & Repair",
      "tags": [
        "bug-debugging",
        "react-frontend",
        "review"
      ],
      "primary_purpose": "Trace each UI handler through its state changes to find buttons whose final state does not match their label.",
      "use_when": [
        "A button does nothing or leaves the UI in a wrong state, and the code looks correct.",
        "A shared store action changed and its callers need a check."
      ],
      "avoid_when": [
        "The defect is an API or data bug. Use bug-to-fix.",
        "The task is to run browser flows and record test evidence. Use webapp-testing."
      ],
      "preferred_context": "The page or component folder, the store or context files that the handlers use, and the user's description of the broken touchpoint.",
      "headline_output": "A verdict for each button, with the state change that breaks it",
      "expected_outputs": [
        "Store map with the dangerous resets",
        "Trace and verdict for each touchpoint",
        "Findings with file and line, pattern, expected and actual state, and a fix"
      ],
      "touches": {
        "reads": [
          "UI handlers, stores, effects and the code that reads the written fields"
        ],
        "writes": [
          "source fixes and tests (only when you ask)"
        ],
        "runs": [],
        "network": [],
        "posts": [],
        "note": "The agent runs what the instructions name. Reads code only by default and replies in chat."
      },
      "example_prompts": [
        "The new email button does nothing. Trace its handler and find out why.",
        "I changed the store actions. Audit all callers for handlers that undo each other."
      ],
      "related_skills": [
        "bug-to-fix",
        "webapp-testing",
        "use-effect-killer"
      ],
      "workflow_membership": [],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/click-path-audit/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/click-path-audit/SKILL.md"
    },
    {
      "id": "code-tour",
      "display_name": "Code Tour",
      "short_description": "Write a CodeTour walkthrough with verified file and line anchors.",
      "default_prompt": "Use $code-tour to write an onboarding tour of this repository for a new engineer.",
      "description": "Write a CodeTour walkthrough (.tour file) with verified file and line anchors for one reader. Use when the user asks for a code tour, an onboarding walkthrough, or a PR tour. Not for chat answers, handoffs (use handoff), or architecture documents (use system-design).",
      "category": "Discovery & Planning",
      "tags": [
        "documentation",
        "onboarding",
        "review"
      ],
      "primary_purpose": "Write a CodeTour walkthrough with verified file and line anchors for one reader, such as a new engineer, a PR reviewer, or an incident investigator.",
      "use_when": [
        "A new engineer, a reviewer, or an investigator needs a guided path through real code that opens in the editor.",
        "The user asks for a code tour, an onboarding walkthrough, or a PR tour."
      ],
      "avoid_when": [
        "The user needs a one-time explanation in chat. Answer directly.",
        "The task is a resumable work record. Use handoff.",
        "The task is an architecture document or diagram. Use system-design."
      ],
      "preferred_context": "The repository, the reader and the goal, and for a PR tour the PR branch and the changed files.",
      "headline_output": "A guided .tour file with checked file and line anchors",
      "expected_outputs": [
        "A .tours/<persona>-<focus>.tour file in the CodeTour format",
        "Validation result for each path, line, and ref",
        "List of checks that did not run"
      ],
      "touches": {
        "reads": [
          "README, entry points, folder structure and config",
          "changed files for a PR tour",
          "files at the tour ref"
        ],
        "writes": [
          ".tours/<persona>-<focus>.tour"
        ],
        "runs": [],
        "network": [
          "the PR host, such as github.com or dev.azure.com (only if a PR tour needs PR data)"
        ],
        "posts": [],
        "note": "The agent runs what the instructions name. Source code stays unchanged."
      },
      "example_prompts": [
        "Write an onboarding tour of this repository for a new engineer.",
        "Make a tour of this PR that starts with the changed files."
      ],
      "related_skills": [
        "handoff",
        "system-design",
        "retrofit"
      ],
      "workflow_membership": [],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/code-tour/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/code-tour/SKILL.md"
    },
    {
      "id": "loop-design-check",
      "display_name": "Loop Design Check",
      "short_description": "Decide if a task needs an agent loop, then design or review the loop.",
      "default_prompt": "Use $loop-design-check to decide if this task needs an agent loop and to check the design before I build it.",
      "description": "Decide whether a task needs an autonomous agent loop, then design the loop or review one. Checks the goal, the judge, the stop rules, and the human gate. Use before you build a loop. Not for one-off tasks or metric tuning (use experiment-loop).",
      "category": "Codebase Improvement",
      "tags": [
        "automation",
        "planning"
      ],
      "primary_purpose": "Decide if a task needs an autonomous agent loop. Then set a machine-checkable goal, an independent judge, stop rules, and a human gate, or review an existing loop.",
      "use_when": [
        "A repeating task is a candidate for an agent loop that runs without a person.",
        "An existing loop spins, games its check, or might finish a wrong answer."
      ],
      "avoid_when": [
        "The task is a one-off. Do it directly.",
        "The loop tunes one metric on a branch. Use experiment-loop."
      ],
      "preferred_context": "The task, how often it repeats, how the result is checked, the tools the agent has, and the loop design if one exists.",
      "headline_output": "A loop design with a goal, a judge, stop rules, and a human gate",
      "expected_outputs": [
        "Gate result for the four conditions",
        "Goal with a done check, boundaries, a retry cap, and an escalation",
        "List of failure checks and red lines that the design hits"
      ],
      "touches": {
        "reads": [
          "the task description or an existing loop",
          "repository tests, checks and docs"
        ],
        "writes": [
          "the loop design or goal file (only when you ask)"
        ],
        "runs": [],
        "network": [],
        "posts": [],
        "note": "The agent runs what the instructions name. Designs or reviews a loop and does not wire it."
      },
      "example_prompts": [
        "Do I need a nightly agent loop that fixes failing tests? Check the design first.",
        "Review this agent loop for ways it could spin or game its own check."
      ],
      "related_skills": [
        "experiment-loop",
        "phase-gate",
        "phased-delivery"
      ],
      "workflow_membership": [],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/loop-design-check/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/loop-design-check/SKILL.md"
    },
    {
      "id": "toolsmith",
      "display_name": "Toolsmith",
      "short_description": "Reuse saved scripts, save a script at its second use, and promote a tool to a rule.",
      "default_prompt": "Look in the tool library before you write this script, and record its use after it works.",
      "description": "Look in the tool library before you write an ad-hoc script. Record each use, save the script as a tool at its second use, and propose a rule when it meets the promotion rule. Use for repeated scripts. Not for one-off or skill-owned scripts.",
      "category": "Agent Operations",
      "tags": [
        "automation",
        "scripts",
        "reuse",
        "tool-library"
      ],
      "primary_purpose": "Reuse saved scripts from a tool library. The agent looks for a tool before it writes a script, records each use, saves the script as a tool at its second use, and proposes a rule line when the tool meets the promotion rule.",
      "use_when": [
        "The agent is about to write an ad-hoc script that parses, converts, filters, counts, or reports on data.",
        "A script gave a correct result for a task and can be needed again."
      ],
      "avoid_when": [
        "The script is for one bug, one file, or one migration.",
        "One skill owns the mechanical step. Move it into a script in that skill folder."
      ],
      "preferred_context": "The task name, the script and its inputs, the tool library command or folder, and the evidence that the output was correct.",
      "headline_output": "A saved tool that the next task can use again",
      "expected_outputs": [
        "A matching saved tool, or a new script recorded in the use log",
        "A saved tool with a manifest and tests from the real uses",
        "A proposed rule line when the tool meets the promotion rule"
      ],
      "touches": {
        "reads": [
          "project and personal tool libraries and their scripts",
          "use log",
          "AGENTS.md or memory that names a library command",
          "git origin remote of the project"
        ],
        "writes": [
          "use log ~/.local/state/toolsmith/uses.jsonl (or TOOLSMITH_LOG)",
          "tool folders with script, manifest and tests in .toolsmith/library/ or ~/.local/share/toolsmith/library",
          "temporary scripts outside the project",
          "a rule line in the project AGENTS.md or your global instructions (only after you approve)",
          "moves tool folders between scopes (only after you approve)",
          "commits of project tools with the task"
        ],
        "runs": [
          "python3 toolsmith.py",
          "git",
          "a tool library command named in your instructions",
          "saved tool scripts and new ad-hoc scripts",
          "a command from caller, such as the tool's tests"
        ],
        "network": [
          "whatever a saved tool or library command contacts"
        ],
        "posts": [
          "project tools in the task's commit and pull request"
        ]
      },
      "example_prompts": [
        "Before you write a parser for these logs, look in the tool library.",
        "This is the second time we needed the CSV dedupe script. Save it as a tool."
      ],
      "related_skills": [
        "papercuts",
        "handoff",
        "experiment-loop"
      ],
      "workflow_membership": [],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/toolsmith/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/toolsmith/SKILL.md"
    },
    {
      "id": "screenshot-to-code",
      "display_name": "Screenshot to Code",
      "short_description": "Find the code behind a screenshot from the words in it.",
      "default_prompt": "Use $screenshot-to-code to find the files that draw the screen in this picture.",
      "description": "Find the code behind a screenshot from the words in it, and answer with path:line matches and a confidence. Use when the user has a picture of a screen but no file name. Read-only. Not for defects (use bug-to-fix).",
      "category": "Discovery & Planning",
      "tags": [
        "ui",
        "repository",
        "read-only"
      ],
      "primary_purpose": "Find the code behind a screenshot from the words in it, and report path:line matches with a confidence.",
      "use_when": [
        "The user has a picture of a screen but no file name.",
        "A screen needs to be traced to its component or string file before other work."
      ],
      "avoid_when": [
        "The task is to fix a defect that the picture shows. Use bug-to-fix.",
        "The file is already known and the task is to explain it. Use code-tour."
      ],
      "preferred_context": "The screenshot and the repository that draws the screen.",
      "headline_output": "The path and line of the code behind a picture of a screen",
      "expected_outputs": [
        "path:line matches with the words, the way each was found, and a confidence",
        "Not found with the searched words and places"
      ],
      "touches": {
        "reads": [
          "the screenshot you give",
          "string and translation files, source, templates and routes"
        ],
        "writes": [],
        "runs": [],
        "network": [],
        "posts": [],
        "note": "The agent runs what the instructions name. Read only; it replies in chat."
      },
      "example_prompts": [
        "Which file draws the screen in this picture?",
        "Find the code behind the error message in this screenshot."
      ],
      "related_skills": [
        "bug-to-fix",
        "click-path-audit",
        "code-tour"
      ],
      "workflow_membership": [],
      "documentation_completeness": {
        "status": "complete",
        "notes": "Canonical skill and agent metadata are present."
      },
      "recommended_changes": [],
      "neighbors": [],
      "source_path": "skills/screenshot-to-code/SKILL.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/skills/screenshot-to-code/SKILL.md"
    }
  ],
  "choosers": [
    {
      "title": "Review a change",
      "skills": [
        "pr-review",
        "code-quality-gate",
        "phase-gate",
        "pr-improve",
        "pr-review-reply",
        "review-on-open",
        "review-queue",
        "doc-drift"
      ],
      "rows": [
        {
          "question": "You have a diff or a pull request and want findings",
          "skill": "pr-review"
        },
        {
          "question": "You want a quality verdict on a branch before you open the pull request",
          "skill": "code-quality-gate"
        },
        {
          "question": "Each phase PR needs a review before the next phase starts",
          "skill": "phase-gate"
        },
        {
          "question": "The review has findings and you want them fixed in the code",
          "skill": "pr-improve"
        },
        {
          "question": "Reviewers left comments that need replies",
          "skill": "pr-review-reply"
        },
        {
          "question": "You want a review of each pull request when it opens",
          "skill": "review-on-open"
        },
        {
          "question": "Many pull requests wait for review, and more than one session does the work",
          "skill": "review-queue"
        },
        {
          "question": "The code changed and the docs can be out of date",
          "skill": "doc-drift"
        }
      ]
    },
    {
      "title": "Test a change",
      "skills": [
        "test-case-design",
        "cover",
        "bdd-scenarios",
        "webapp-testing",
        "failure-scenario-design",
        "risk-area-mapping"
      ],
      "rows": [
        {
          "question": "You need to plan the cases before you write tests",
          "skill": "test-case-design"
        },
        {
          "question": "You need tests in code for a fix or a feature",
          "skill": "cover"
        },
        {
          "question": "You have Given/When/Then criteria and want them to run as scenarios",
          "skill": "bdd-scenarios"
        },
        {
          "question": "A web UI change needs a check in the browser",
          "skill": "webapp-testing"
        },
        {
          "question": "You need a chaos experiment or game day plan for staging",
          "skill": "failure-scenario-design"
        },
        {
          "question": "You do not know which paths have the highest risk",
          "skill": "risk-area-mapping"
        }
      ]
    },
    {
      "title": "Plan the work",
      "skills": [
        "product-discovery",
        "shape-up",
        "story-refinement",
        "ticket-discovery",
        "tech-backlog-assessment",
        "system-design",
        "plan-simplify",
        "phased-delivery"
      ],
      "rows": [
        {
          "question": "The user problem or the evidence is not clear",
          "skill": "product-discovery"
        },
        {
          "question": "A feature needs scope and limits before delivery",
          "skill": "shape-up"
        },
        {
          "question": "A ticket is almost ready but has open questions or vague criteria",
          "skill": "story-refinement"
        },
        {
          "question": "A ticket asks you to copy a pattern from another area",
          "skill": "ticket-discovery"
        },
        {
          "question": "You must decide whether to do a technical item at all",
          "skill": "tech-backlog-assessment"
        },
        {
          "question": "The work needs an architecture decision or a design document",
          "skill": "system-design"
        },
        {
          "question": "A drafted plan has more parts than its requirements need",
          "skill": "plan-simplify"
        },
        {
          "question": "The requirements are clear and you want phases with one PR each",
          "skill": "phased-delivery"
        }
      ]
    }
  ],
  "workflows": [
    {
      "id": "product-learning",
      "name": "Product decisions and learning",
      "purpose": "Connect research, opportunity decisions, experiments, and customer outcome evidence. Use only the stages needed for the decision.",
      "stages": [
        {
          "skill": "user-research-synthesis",
          "rationale": "Understand source evidence, counterexamples, and sample limits.",
          "example_invocation": "Synthesize this customer research.",
          "next_steps": [
            "product-discovery"
          ]
        },
        {
          "skill": "product-discovery",
          "rationale": "Choose an opportunity or experiment with measurement and decision conditions.",
          "example_invocation": "Compare these opportunities and define the next experiment.",
          "next_steps": [
            "shape-up",
            "product-outcome-review"
          ]
        },
        {
          "skill": "shape-up",
          "gate": "human",
          "rationale": "Clarify selected implementation scope when a brief is needed.",
          "example_invocation": "Shape this selected opportunity into a brief.",
          "next_steps": [
            "phased-delivery"
          ]
        },
        {
          "skill": "phased-delivery",
          "gate": "human",
          "rationale": "Deliver approved scope with acceptance evidence.",
          "example_invocation": "Deliver the approved brief in reviewable phases.",
          "next_steps": [
            "ship-it",
            "product-outcome-review"
          ]
        },
        {
          "skill": "ship-it",
          "gate": "human",
          "rationale": "Assess immediate release readiness and health when a release is involved.",
          "example_invocation": "Prepare this change for release using project thresholds.",
          "next_steps": [
            "product-outcome-review"
          ]
        },
        {
          "skill": "product-outcome-review",
          "rationale": "Determine whether the original customer problem improved.",
          "example_invocation": "Review this experiment against its hypothesis and baseline.",
          "next_steps": [
            "product-discovery"
          ]
        }
      ],
      "flow_svg": "<svg class=\"flow-strip\" width=\"832\" height=\"159\" viewBox=\"0 0 832 159\" role=\"img\" aria-labelledby=\"flow-product-learning-title\" aria-describedby=\"flow-product-learning-desc\"><title id=\"flow-product-learning-title\">Product decisions and learning flow</title><desc id=\"flow-product-learning-desc\">Stages in order: 1. User Research Synthesis; 2. Product Discovery; 3. Shape Up (you decide); 4. Phased Delivery (you decide); 5. Ship It (you decide); 6. Product Outcome Review. Branches: Product Discovery to Product Outcome Review; Phased Delivery to Product Outcome Review; Product Outcome Review to Product Discovery.</desc><path class=\"flow-line flow-main\" data-from=\"0\" data-to=\"1\" d=\"M124 59.5H148M142 55.5L148 59.5L142 63.5\"/><path class=\"flow-line flow-main\" data-from=\"1\" data-to=\"2\" d=\"M264 59.5H288M282 55.5L288 59.5L282 63.5\"/><path class=\"flow-line flow-branch\" data-from=\"1\" data-to=\"5\" d=\"M223 111V131H737V111M733 117L737 111L741 117\"/><path class=\"flow-line flow-main\" data-from=\"2\" data-to=\"3\" d=\"M404 59.5H428M422 55.5L428 59.5L422 63.5\"/><path class=\"flow-line flow-main\" data-from=\"3\" data-to=\"4\" d=\"M544 59.5H568M562 55.5L568 59.5L562 63.5\"/><path class=\"flow-line flow-branch\" data-from=\"3\" data-to=\"5\" d=\"M503 111V121H737V111M733 117L737 111L741 117\"/><path class=\"flow-line flow-main\" data-from=\"4\" data-to=\"5\" d=\"M684 59.5H708M702 55.5L708 59.5L702 63.5\"/><path class=\"flow-line flow-branch\" data-from=\"5\" data-to=\"1\" d=\"M783 111V141H177V111M173 117L177 111L181 117\"/><g class=\"flow-stage\" data-flow-stage=\"0\" data-skill=\"user-research-synthesis\"><rect class=\"flow-box\" x=\"8\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"66\" y=\"26\" text-anchor=\"middle\">1</text><text class=\"flow-name\" x=\"66\" y=\"41\" text-anchor=\"middle\">User Research</text><text class=\"flow-name\" x=\"66\" y=\"56\" text-anchor=\"middle\">Synthesis</text><text class=\"flow-shared\" x=\"66\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"1\" data-skill=\"product-discovery\"><rect class=\"flow-box\" x=\"148\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"206\" y=\"26\" text-anchor=\"middle\">2</text><text class=\"flow-name\" x=\"206\" y=\"41\" text-anchor=\"middle\">Product</text><text class=\"flow-name\" x=\"206\" y=\"56\" text-anchor=\"middle\">Discovery</text><text class=\"flow-shared\" x=\"206\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"2\" data-skill=\"shape-up\"><polygon class=\"flow-box flow-gate\" points=\"288,59.5 298,8 394,8 404,59.5 394,111 298,111\"/><text class=\"flow-number\" x=\"346\" y=\"26\" text-anchor=\"middle\">3</text><text class=\"flow-name\" x=\"346\" y=\"41\" text-anchor=\"middle\">Shape Up</text><text class=\"flow-decide\" x=\"346\" y=\"56\" text-anchor=\"middle\">you decide</text><text class=\"flow-shared\" x=\"346\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"3\" data-skill=\"phased-delivery\"><polygon class=\"flow-box flow-gate\" points=\"428,59.5 438,8 534,8 544,59.5 534,111 438,111\"/><text class=\"flow-number\" x=\"486\" y=\"26\" text-anchor=\"middle\">4</text><text class=\"flow-name\" x=\"486\" y=\"41\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"486\" y=\"56\" text-anchor=\"middle\">Delivery</text><text class=\"flow-decide\" x=\"486\" y=\"71\" text-anchor=\"middle\">you decide</text><text class=\"flow-shared\" x=\"486\" y=\"86\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"4\" data-skill=\"ship-it\"><polygon class=\"flow-box flow-gate\" points=\"568,59.5 578,8 674,8 684,59.5 674,111 578,111\"/><text class=\"flow-number\" x=\"626\" y=\"26\" text-anchor=\"middle\">5</text><text class=\"flow-name\" x=\"626\" y=\"41\" text-anchor=\"middle\">Ship It</text><text class=\"flow-decide\" x=\"626\" y=\"56\" text-anchor=\"middle\">you decide</text><text class=\"flow-shared\" x=\"626\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"5\" data-skill=\"product-outcome-review\"><rect class=\"flow-box\" x=\"708\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"766\" y=\"26\" text-anchor=\"middle\">6</text><text class=\"flow-name\" x=\"766\" y=\"41\" text-anchor=\"middle\">Product</text><text class=\"flow-name\" x=\"766\" y=\"56\" text-anchor=\"middle\">Outcome</text><text class=\"flow-name\" x=\"766\" y=\"71\" text-anchor=\"middle\">Review</text><text class=\"flow-shared\" x=\"766\" y=\"86\" text-anchor=\"middle\">in both</text></g></svg>"
    },
    {
      "id": "feature-delivery",
      "name": "Feature delivery",
      "purpose": "Move a bounded product or engineering idea from discovery through implementation, verification, review, and release readiness.",
      "stages": [
        {
          "skill": "product-discovery",
          "rationale": "Clarify the user problem and evidence before committing to a solution.",
          "example_invocation": "Explore this problem and produce a decision-ready brief.",
          "next_steps": [
            "shape-up"
          ]
        },
        {
          "skill": "shape-up",
          "gate": "human",
          "rationale": "Bound appetite, solution direction, rabbit holes, and explicit exclusions.",
          "example_invocation": "Shape this brief into a bounded implementation scope.",
          "next_steps": [
            "story-refinement",
            "phased-delivery"
          ]
        },
        {
          "skill": "story-refinement",
          "rationale": "Resolve open questions and write testable criteria with failure paths before planning.",
          "example_invocation": "Refine this story and tell me whether it is ready.",
          "next_steps": [
            "bdd-scenarios",
            "phased-delivery"
          ]
        },
        {
          "skill": "bdd-scenarios",
          "rationale": "Write the acceptance criteria as feature files that each phase turns from red to green.",
          "example_invocation": "Write the feature files for this refined story.",
          "next_steps": [
            "phased-delivery"
          ]
        },
        {
          "skill": "phased-delivery",
          "gate": "human",
          "rationale": "Implement approved behavior test-first in reviewable phases, one PR per phase or ticket.",
          "example_invocation": "Deliver these approved tickets with failing tests, minimal implementation, and passing tests.",
          "next_steps": [
            "pr-review"
          ]
        },
        {
          "skill": "code-quality-gate",
          "rationale": "Check implementation quality, risks, and readiness using repository evidence.",
          "example_invocation": "Run the quality gate on this feature branch.",
          "next_steps": [
            "pr-review"
          ]
        },
        {
          "skill": "pr-review",
          "rationale": "Perform an independent review before release work.",
          "example_invocation": "Review this feature diff for correctness and regressions.",
          "next_steps": [
            "ship-it"
          ]
        },
        {
          "skill": "ship-it",
          "gate": "human",
          "rationale": "Prepare rollout, monitoring, rollback, and post-release verification.",
          "example_invocation": "Prepare this change for a safe release.",
          "next_steps": [
            "handoff"
          ]
        }
      ],
      "flow_svg": "<svg class=\"flow-strip\" width=\"1112\" height=\"134\" viewBox=\"0 0 1112 134\" role=\"img\" aria-labelledby=\"flow-feature-delivery-title\" aria-describedby=\"flow-feature-delivery-desc\"><title id=\"flow-feature-delivery-title\">Feature delivery flow</title><desc id=\"flow-feature-delivery-desc\">Stages in order: 1. Product Discovery; 2. Shape Up (you decide); 3. Story Refinement; 4. BDD Scenarios; 5. Phased Delivery (you decide); 6. Code Quality Gate; 7. PR Review; 8. Ship It (you decide). Branches: Shape Up to Phased Delivery; Story Refinement to Phased Delivery; Phased Delivery to PR Review. Ship It can also lead to Handoff, outside this workflow.</desc><path class=\"flow-line flow-main\" data-from=\"0\" data-to=\"1\" d=\"M124 52H148M142 48L148 52L142 56\"/><path class=\"flow-line flow-main\" data-from=\"1\" data-to=\"2\" d=\"M264 52H288M282 48L288 52L282 56\"/><path class=\"flow-line flow-branch\" data-from=\"1\" data-to=\"4\" d=\"M223 96V116H597V96M593 102L597 96L601 102\"/><path class=\"flow-line flow-main\" data-from=\"2\" data-to=\"3\" d=\"M404 52H428M422 48L428 52L422 56\"/><path class=\"flow-line flow-branch\" data-from=\"2\" data-to=\"4\" d=\"M363 96V106H597V96M593 102L597 96L601 102\"/><path class=\"flow-line flow-main\" data-from=\"3\" data-to=\"4\" d=\"M544 52H568M562 48L568 52L562 56\"/><path class=\"flow-line flow-branch\" data-from=\"4\" data-to=\"6\" d=\"M643 96V106H877V96M873 102L877 96L881 102\"/><path class=\"flow-line flow-main\" data-from=\"5\" data-to=\"6\" d=\"M824 52H848M842 48L848 52L842 56\"/><path class=\"flow-line flow-main\" data-from=\"6\" data-to=\"7\" d=\"M964 52H988M982 48L988 52L982 56\"/><g class=\"flow-stage\" data-flow-stage=\"0\" data-skill=\"product-discovery\"><rect class=\"flow-box\" x=\"8\" y=\"8\" width=\"116\" height=\"88\" rx=\"6\"/><text class=\"flow-number\" x=\"66\" y=\"26\" text-anchor=\"middle\">1</text><text class=\"flow-name\" x=\"66\" y=\"41\" text-anchor=\"middle\">Product</text><text class=\"flow-name\" x=\"66\" y=\"56\" text-anchor=\"middle\">Discovery</text><text class=\"flow-shared\" x=\"66\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"1\" data-skill=\"shape-up\"><polygon class=\"flow-box flow-gate\" points=\"148,52 158,8 254,8 264,52 254,96 158,96\"/><text class=\"flow-number\" x=\"206\" y=\"26\" text-anchor=\"middle\">2</text><text class=\"flow-name\" x=\"206\" y=\"41\" text-anchor=\"middle\">Shape Up</text><text class=\"flow-decide\" x=\"206\" y=\"56\" text-anchor=\"middle\">you decide</text><text class=\"flow-shared\" x=\"206\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"2\" data-skill=\"story-refinement\"><rect class=\"flow-box\" x=\"288\" y=\"8\" width=\"116\" height=\"88\" rx=\"6\"/><text class=\"flow-number\" x=\"346\" y=\"26\" text-anchor=\"middle\">3</text><text class=\"flow-name\" x=\"346\" y=\"41\" text-anchor=\"middle\">Story</text><text class=\"flow-name\" x=\"346\" y=\"56\" text-anchor=\"middle\">Refinement</text><text class=\"flow-shared\" x=\"346\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"3\" data-skill=\"bdd-scenarios\"><rect class=\"flow-box\" x=\"428\" y=\"8\" width=\"116\" height=\"88\" rx=\"6\"/><text class=\"flow-number\" x=\"486\" y=\"26\" text-anchor=\"middle\">4</text><text class=\"flow-name\" x=\"486\" y=\"41\" text-anchor=\"middle\">BDD Scenarios</text><text class=\"flow-shared\" x=\"486\" y=\"56\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"4\" data-skill=\"phased-delivery\"><polygon class=\"flow-box flow-gate\" points=\"568,52 578,8 674,8 684,52 674,96 578,96\"/><text class=\"flow-number\" x=\"626\" y=\"26\" text-anchor=\"middle\">5</text><text class=\"flow-name\" x=\"626\" y=\"41\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"626\" y=\"56\" text-anchor=\"middle\">Delivery</text><text class=\"flow-decide\" x=\"626\" y=\"71\" text-anchor=\"middle\">you decide</text><text class=\"flow-shared\" x=\"626\" y=\"86\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"5\" data-skill=\"code-quality-gate\"><rect class=\"flow-box\" x=\"708\" y=\"8\" width=\"116\" height=\"88\" rx=\"6\"/><text class=\"flow-number\" x=\"766\" y=\"26\" text-anchor=\"middle\">6</text><text class=\"flow-name\" x=\"766\" y=\"41\" text-anchor=\"middle\">Code Quality</text><text class=\"flow-name\" x=\"766\" y=\"56\" text-anchor=\"middle\">Gate</text><text class=\"flow-shared\" x=\"766\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"6\" data-skill=\"pr-review\"><rect class=\"flow-box\" x=\"848\" y=\"8\" width=\"116\" height=\"88\" rx=\"6\"/><text class=\"flow-number\" x=\"906\" y=\"26\" text-anchor=\"middle\">7</text><text class=\"flow-name\" x=\"906\" y=\"41\" text-anchor=\"middle\">PR Review</text><text class=\"flow-shared\" x=\"906\" y=\"56\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"7\" data-skill=\"ship-it\"><polygon class=\"flow-box flow-gate\" points=\"988,52 998,8 1094,8 1104,52 1094,96 998,96\"/><text class=\"flow-number\" x=\"1046\" y=\"26\" text-anchor=\"middle\">8</text><text class=\"flow-name\" x=\"1046\" y=\"41\" text-anchor=\"middle\">Ship It</text><text class=\"flow-decide\" x=\"1046\" y=\"56\" text-anchor=\"middle\">you decide</text><text class=\"flow-shared\" x=\"1046\" y=\"71\" text-anchor=\"middle\">in both</text></g></svg>"
    },
    {
      "id": "feature-refinement",
      "name": "Feature refinement",
      "purpose": "Turn a ticket or brief into a ready-to-build spec with fewer refinement rounds. Use only the stages that the item needs.",
      "stages": [
        {
          "skill": "shape-up",
          "gate": "human",
          "rationale": "Shape a vague idea into an approved brief and slices before story refinement.",
          "example_invocation": "Shape this idea into a brief and tickets.",
          "next_steps": [
            "story-refinement"
          ]
        },
        {
          "skill": "story-refinement",
          "rationale": "Scan for ambiguity, batch owner questions with defaults, and write Given/When/Then criteria with failure paths.",
          "example_invocation": "Prepare PROJ-123 for refinement.",
          "next_steps": [
            "bdd-scenarios",
            "test-case-design",
            "ticket-sync",
            "phased-delivery"
          ]
        },
        {
          "skill": "test-case-design",
          "rationale": "Turn the criteria, negative families, and reliability answers into prioritized cases at the right test level.",
          "example_invocation": "Design the test cases for this refined story.",
          "next_steps": [
            "bdd-scenarios",
            "phased-delivery"
          ]
        },
        {
          "skill": "bdd-scenarios",
          "rationale": "Write the acceptance criteria as feature files that each phase turns from red to green.",
          "example_invocation": "Write the feature files for this refined story.",
          "next_steps": [
            "phased-delivery"
          ]
        },
        {
          "skill": "ticket-sync",
          "gate": "human",
          "rationale": "Publish the approved story changes to the tracker.",
          "example_invocation": "Sync the refined story to Jira.",
          "next_steps": [
            "phased-delivery"
          ]
        },
        {
          "skill": "phased-delivery",
          "gate": "human",
          "rationale": "Plan the ready story as test-first phases.",
          "example_invocation": "Plan this refined story.",
          "next_steps": [
            "code-quality-gate"
          ]
        }
      ],
      "flow_svg": "<svg class=\"flow-strip\" width=\"832\" height=\"154\" viewBox=\"0 0 832 154\" role=\"img\" aria-labelledby=\"flow-feature-refinement-title\" aria-describedby=\"flow-feature-refinement-desc\"><title id=\"flow-feature-refinement-title\">Feature refinement flow</title><desc id=\"flow-feature-refinement-desc\">Stages in order: 1. Shape Up (you decide); 2. Story Refinement; 3. Test Case Design; 4. BDD Scenarios; 5. Ticket Sync (you decide); 6. Phased Delivery (you decide). Branches: Story Refinement to BDD Scenarios; Story Refinement to Ticket Sync; Story Refinement to Phased Delivery; Test Case Design to Phased Delivery; BDD Scenarios to Phased Delivery. Phased Delivery can also lead to Code Quality Gate, outside this workflow.</desc><path class=\"flow-line flow-main\" data-from=\"0\" data-to=\"1\" d=\"M124 52H148M142 48L148 52L142 56\"/><path class=\"flow-line flow-branch\" data-from=\"1\" data-to=\"3\" d=\"M223 96V106H457V96M453 102L457 96L461 102\"/><path class=\"flow-line flow-main\" data-from=\"1\" data-to=\"2\" d=\"M264 52H288M282 48L288 52L282 56\"/><path class=\"flow-line flow-branch\" data-from=\"1\" data-to=\"4\" d=\"M223 96V116H597V96M593 102L597 96L601 102\"/><path class=\"flow-line flow-branch\" data-from=\"1\" data-to=\"5\" d=\"M223 96V136H737V96M733 102L737 96L741 102\"/><path class=\"flow-line flow-main\" data-from=\"2\" data-to=\"3\" d=\"M404 52H428M422 48L428 52L422 56\"/><path class=\"flow-line flow-branch\" data-from=\"2\" data-to=\"5\" d=\"M363 96V126H737V96M733 102L737 96L741 102\"/><path class=\"flow-line flow-branch\" data-from=\"3\" data-to=\"5\" d=\"M503 96V106H737V96M733 102L737 96L741 102\"/><path class=\"flow-line flow-main\" data-from=\"4\" data-to=\"5\" d=\"M684 52H708M702 48L708 52L702 56\"/><g class=\"flow-stage\" data-flow-stage=\"0\" data-skill=\"shape-up\"><polygon class=\"flow-box flow-gate\" points=\"8,52 18,8 114,8 124,52 114,96 18,96\"/><text class=\"flow-number\" x=\"66\" y=\"26\" text-anchor=\"middle\">1</text><text class=\"flow-name\" x=\"66\" y=\"41\" text-anchor=\"middle\">Shape Up</text><text class=\"flow-decide\" x=\"66\" y=\"56\" text-anchor=\"middle\">you decide</text><text class=\"flow-shared\" x=\"66\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"1\" data-skill=\"story-refinement\"><rect class=\"flow-box\" x=\"148\" y=\"8\" width=\"116\" height=\"88\" rx=\"6\"/><text class=\"flow-number\" x=\"206\" y=\"26\" text-anchor=\"middle\">2</text><text class=\"flow-name\" x=\"206\" y=\"41\" text-anchor=\"middle\">Story</text><text class=\"flow-name\" x=\"206\" y=\"56\" text-anchor=\"middle\">Refinement</text><text class=\"flow-shared\" x=\"206\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"2\" data-skill=\"test-case-design\"><rect class=\"flow-box\" x=\"288\" y=\"8\" width=\"116\" height=\"88\" rx=\"6\"/><text class=\"flow-number\" x=\"346\" y=\"26\" text-anchor=\"middle\">3</text><text class=\"flow-name\" x=\"346\" y=\"41\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"346\" y=\"56\" text-anchor=\"middle\">Design</text><text class=\"flow-shared\" x=\"346\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"3\" data-skill=\"bdd-scenarios\"><rect class=\"flow-box\" x=\"428\" y=\"8\" width=\"116\" height=\"88\" rx=\"6\"/><text class=\"flow-number\" x=\"486\" y=\"26\" text-anchor=\"middle\">4</text><text class=\"flow-name\" x=\"486\" y=\"41\" text-anchor=\"middle\">BDD Scenarios</text><text class=\"flow-shared\" x=\"486\" y=\"56\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"4\" data-skill=\"ticket-sync\"><polygon class=\"flow-box flow-gate\" points=\"568,52 578,8 674,8 684,52 674,96 578,96\"/><text class=\"flow-number\" x=\"626\" y=\"26\" text-anchor=\"middle\">5</text><text class=\"flow-name\" x=\"626\" y=\"41\" text-anchor=\"middle\">Ticket Sync</text><text class=\"flow-decide\" x=\"626\" y=\"56\" text-anchor=\"middle\">you decide</text><text class=\"flow-shared\" x=\"626\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"5\" data-skill=\"phased-delivery\"><polygon class=\"flow-box flow-gate\" points=\"708,52 718,8 814,8 824,52 814,96 718,96\"/><text class=\"flow-number\" x=\"766\" y=\"26\" text-anchor=\"middle\">6</text><text class=\"flow-name\" x=\"766\" y=\"41\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"766\" y=\"56\" text-anchor=\"middle\">Delivery</text><text class=\"flow-decide\" x=\"766\" y=\"71\" text-anchor=\"middle\">you decide</text><text class=\"flow-shared\" x=\"766\" y=\"86\" text-anchor=\"middle\">in both</text></g></svg>"
    },
    {
      "id": "risk-based-testing",
      "name": "Risk-based testing",
      "purpose": "Map the paths where a defect has high impact, then give each pull request a focused test plan and a deeper review on those paths.",
      "stages": [
        {
          "skill": "risk-area-mapping",
          "gate": "human",
          "rationale": "Draft risk areas from code, history, ownership, and the workspace map. A person approves each entry before it is applied.",
          "example_invocation": "Sweep the repos in this folder for risk areas with the workspace map.",
          "next_steps": [
            "test-case-design",
            "pr-review"
          ]
        },
        {
          "skill": "test-case-design",
          "rationale": "Plan focused cases for a pull request. Cases in a matched risk area get high impact.",
          "example_invocation": "Plan focused tests for PR 123.",
          "next_steps": [
            "cover",
            "webapp-testing",
            "pr-review"
          ]
        },
        {
          "skill": "pr-review",
          "rationale": "Review the pull request with the risk-area tier floor and a lower threshold on matched paths.",
          "example_invocation": "Review PR 123.",
          "next_steps": [
            "pr-improve",
            "pr-review-reply"
          ]
        }
      ],
      "flow_svg": "<svg class=\"flow-strip\" width=\"412\" height=\"124\" viewBox=\"0 0 412 124\" role=\"img\" aria-labelledby=\"flow-risk-based-testing-title\" aria-describedby=\"flow-risk-based-testing-desc\"><title id=\"flow-risk-based-testing-title\">Risk-based testing flow</title><desc id=\"flow-risk-based-testing-desc\">Stages in order: 1. Risk Area Mapping (you decide); 2. Test Case Design; 3. PR Review. Branches: Risk Area Mapping to PR Review. Test Case Design can also lead to Cover, outside this workflow. Test Case Design can also lead to Webapp Testing, outside this workflow. PR Review can also lead to PR Improve, outside this workflow. PR Review can also lead to PR Review Reply, outside this workflow.</desc><path class=\"flow-line flow-main\" data-from=\"0\" data-to=\"1\" d=\"M124 52H148M142 48L148 52L142 56\"/><path class=\"flow-line flow-branch\" data-from=\"0\" data-to=\"2\" d=\"M83 96V106H317V96M313 102L317 96L321 102\"/><path class=\"flow-line flow-main\" data-from=\"1\" data-to=\"2\" d=\"M264 52H288M282 48L288 52L282 56\"/><g class=\"flow-stage\" data-flow-stage=\"0\" data-skill=\"risk-area-mapping\"><polygon class=\"flow-box flow-gate\" points=\"8,52 18,8 114,8 124,52 114,96 18,96\"/><text class=\"flow-number\" x=\"66\" y=\"26\" text-anchor=\"middle\">1</text><text class=\"flow-name\" x=\"66\" y=\"41\" text-anchor=\"middle\">Risk Area</text><text class=\"flow-name\" x=\"66\" y=\"56\" text-anchor=\"middle\">Mapping</text><text class=\"flow-decide\" x=\"66\" y=\"71\" text-anchor=\"middle\">you decide</text><text class=\"flow-shared\" x=\"66\" y=\"86\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"1\" data-skill=\"test-case-design\"><rect class=\"flow-box\" x=\"148\" y=\"8\" width=\"116\" height=\"88\" rx=\"6\"/><text class=\"flow-number\" x=\"206\" y=\"26\" text-anchor=\"middle\">2</text><text class=\"flow-name\" x=\"206\" y=\"41\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"206\" y=\"56\" text-anchor=\"middle\">Design</text><text class=\"flow-shared\" x=\"206\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"2\" data-skill=\"pr-review\"><rect class=\"flow-box\" x=\"288\" y=\"8\" width=\"116\" height=\"88\" rx=\"6\"/><text class=\"flow-number\" x=\"346\" y=\"26\" text-anchor=\"middle\">3</text><text class=\"flow-name\" x=\"346\" y=\"41\" text-anchor=\"middle\">PR Review</text><text class=\"flow-shared\" x=\"346\" y=\"56\" text-anchor=\"middle\">in both</text></g></svg>"
    },
    {
      "id": "bug-fixing",
      "name": "Bug fixing",
      "purpose": "Move a concrete defect from reproduction through diagnosis, regression coverage, review, and release.",
      "stages": [
        {
          "skill": "bug-to-fix",
          "rationale": "Establish a reproducible failure and smallest defensible fix.",
          "example_invocation": "Reproduce this bug, find its root cause, and fix it.",
          "next_steps": [
            "cover"
          ]
        },
        {
          "skill": "cover",
          "gate": "human",
          "rationale": "Prevent recurrence with focused behavior-level coverage.",
          "example_invocation": "Add regression coverage for this failure.",
          "next_steps": [
            "webapp-testing",
            "code-quality-gate"
          ]
        },
        {
          "skill": "webapp-testing",
          "rationale": "Exercise user-visible flows when the defect crosses the browser boundary.",
          "example_invocation": "Verify the fixed browser flow end to end.",
          "next_steps": [
            "code-quality-gate"
          ]
        },
        {
          "skill": "code-quality-gate",
          "rationale": "Confirm the fix is scoped, maintainable, and sufficiently verified.",
          "example_invocation": "Run the quality gate for this bug fix.",
          "next_steps": [
            "pr-review"
          ]
        },
        {
          "skill": "pr-review",
          "rationale": "Check for regressions or unintended behavior before shipping.",
          "example_invocation": "Review the bug-fix diff and regression test.",
          "next_steps": [
            "ship-it"
          ]
        }
      ],
      "flow_svg": "<svg class=\"flow-strip\" width=\"692\" height=\"124\" viewBox=\"0 0 692 124\" role=\"img\" aria-labelledby=\"flow-bug-fixing-title\" aria-describedby=\"flow-bug-fixing-desc\"><title id=\"flow-bug-fixing-title\">Bug fixing flow</title><desc id=\"flow-bug-fixing-desc\">Stages in order: 1. Bug To Fix; 2. Cover (you decide); 3. Webapp Testing; 4. Code Quality Gate; 5. PR Review. Branches: Cover to Code Quality Gate. PR Review can also lead to Ship It, outside this workflow.</desc><path class=\"flow-line flow-main\" data-from=\"0\" data-to=\"1\" d=\"M124 52H148M142 48L148 52L142 56\"/><path class=\"flow-line flow-main\" data-from=\"1\" data-to=\"2\" d=\"M264 52H288M282 48L288 52L282 56\"/><path class=\"flow-line flow-branch\" data-from=\"1\" data-to=\"3\" d=\"M223 96V106H457V96M453 102L457 96L461 102\"/><path class=\"flow-line flow-main\" data-from=\"2\" data-to=\"3\" d=\"M404 52H428M422 48L428 52L422 56\"/><path class=\"flow-line flow-main\" data-from=\"3\" data-to=\"4\" d=\"M544 52H568M562 48L568 52L562 56\"/><g class=\"flow-stage\" data-flow-stage=\"0\" data-skill=\"bug-to-fix\"><rect class=\"flow-box\" x=\"8\" y=\"8\" width=\"116\" height=\"88\" rx=\"6\"/><text class=\"flow-number\" x=\"66\" y=\"26\" text-anchor=\"middle\">1</text><text class=\"flow-name\" x=\"66\" y=\"41\" text-anchor=\"middle\">Bug To Fix</text><text class=\"flow-shared\" x=\"66\" y=\"56\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"1\" data-skill=\"cover\"><polygon class=\"flow-box flow-gate\" points=\"148,52 158,8 254,8 264,52 254,96 158,96\"/><text class=\"flow-number\" x=\"206\" y=\"26\" text-anchor=\"middle\">2</text><text class=\"flow-name\" x=\"206\" y=\"41\" text-anchor=\"middle\">Cover</text><text class=\"flow-decide\" x=\"206\" y=\"56\" text-anchor=\"middle\">you decide</text><text class=\"flow-shared\" x=\"206\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"2\" data-skill=\"webapp-testing\"><rect class=\"flow-box\" x=\"288\" y=\"8\" width=\"116\" height=\"88\" rx=\"6\"/><text class=\"flow-number\" x=\"346\" y=\"26\" text-anchor=\"middle\">3</text><text class=\"flow-name\" x=\"346\" y=\"41\" text-anchor=\"middle\">Webapp</text><text class=\"flow-name\" x=\"346\" y=\"56\" text-anchor=\"middle\">Testing</text><text class=\"flow-shared\" x=\"346\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"3\" data-skill=\"code-quality-gate\"><rect class=\"flow-box\" x=\"428\" y=\"8\" width=\"116\" height=\"88\" rx=\"6\"/><text class=\"flow-number\" x=\"486\" y=\"26\" text-anchor=\"middle\">4</text><text class=\"flow-name\" x=\"486\" y=\"41\" text-anchor=\"middle\">Code Quality</text><text class=\"flow-name\" x=\"486\" y=\"56\" text-anchor=\"middle\">Gate</text><text class=\"flow-shared\" x=\"486\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"4\" data-skill=\"pr-review\"><rect class=\"flow-box\" x=\"568\" y=\"8\" width=\"116\" height=\"88\" rx=\"6\"/><text class=\"flow-number\" x=\"626\" y=\"26\" text-anchor=\"middle\">5</text><text class=\"flow-name\" x=\"626\" y=\"41\" text-anchor=\"middle\">PR Review</text><text class=\"flow-shared\" x=\"626\" y=\"56\" text-anchor=\"middle\">in both</text></g></svg>"
    },
    {
      "id": "pr-review",
      "name": "Pull request review",
      "purpose": "Review, improve, and close feedback on a pull request with explicit evidence and communication.",
      "stages": [
        {
          "skill": "pr-review",
          "rationale": "Find correctness, regression, maintainability, and risk issues independently.",
          "example_invocation": "Review this PR and prioritize actionable findings.",
          "next_steps": [
            "pr-improve",
            "pr-review-reply"
          ]
        },
        {
          "skill": "pr-improve",
          "gate": "human",
          "rationale": "Implement accepted findings and verify the changes.",
          "example_invocation": "Apply the actionable findings and rerun checks.",
          "next_steps": [
            "phase-gate"
          ]
        },
        {
          "skill": "phase-gate",
          "gate": "human",
          "rationale": "Confirm review corrections and evidence are complete before closeout.",
          "example_invocation": "Run the review phase gate.",
          "next_steps": [
            "pr-review-reply"
          ]
        },
        {
          "skill": "pr-review-reply",
          "rationale": "Reply to each thread with evidence or a clear disposition.",
          "example_invocation": "Draft replies for all open review threads.",
          "next_steps": [
            "handoff"
          ]
        }
      ],
      "flow_svg": "<svg class=\"flow-strip\" width=\"552\" height=\"124\" viewBox=\"0 0 552 124\" role=\"img\" aria-labelledby=\"flow-pr-review-title\" aria-describedby=\"flow-pr-review-desc\"><title id=\"flow-pr-review-title\">Pull request review flow</title><desc id=\"flow-pr-review-desc\">Stages in order: 1. PR Review; 2. PR Improve (you decide); 3. Phase Gate (you decide); 4. PR Review Reply. Branches: PR Review to PR Review Reply. PR Review Reply can also lead to Handoff, outside this workflow.</desc><path class=\"flow-line flow-main\" data-from=\"0\" data-to=\"1\" d=\"M124 52H148M142 48L148 52L142 56\"/><path class=\"flow-line flow-branch\" data-from=\"0\" data-to=\"3\" d=\"M83 96V106H457V96M453 102L457 96L461 102\"/><path class=\"flow-line flow-main\" data-from=\"1\" data-to=\"2\" d=\"M264 52H288M282 48L288 52L282 56\"/><path class=\"flow-line flow-main\" data-from=\"2\" data-to=\"3\" d=\"M404 52H428M422 48L428 52L422 56\"/><g class=\"flow-stage\" data-flow-stage=\"0\" data-skill=\"pr-review\"><rect class=\"flow-box\" x=\"8\" y=\"8\" width=\"116\" height=\"88\" rx=\"6\"/><text class=\"flow-number\" x=\"66\" y=\"26\" text-anchor=\"middle\">1</text><text class=\"flow-name\" x=\"66\" y=\"41\" text-anchor=\"middle\">PR Review</text><text class=\"flow-shared\" x=\"66\" y=\"56\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"1\" data-skill=\"pr-improve\"><polygon class=\"flow-box flow-gate\" points=\"148,52 158,8 254,8 264,52 254,96 158,96\"/><text class=\"flow-number\" x=\"206\" y=\"26\" text-anchor=\"middle\">2</text><text class=\"flow-name\" x=\"206\" y=\"41\" text-anchor=\"middle\">PR Improve</text><text class=\"flow-decide\" x=\"206\" y=\"56\" text-anchor=\"middle\">you decide</text><text class=\"flow-shared\" x=\"206\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"2\" data-skill=\"phase-gate\"><polygon class=\"flow-box flow-gate\" points=\"288,52 298,8 394,8 404,52 394,96 298,96\"/><text class=\"flow-number\" x=\"346\" y=\"26\" text-anchor=\"middle\">3</text><text class=\"flow-name\" x=\"346\" y=\"41\" text-anchor=\"middle\">Phase Gate</text><text class=\"flow-decide\" x=\"346\" y=\"56\" text-anchor=\"middle\">you decide</text><text class=\"flow-shared\" x=\"346\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"3\" data-skill=\"pr-review-reply\"><rect class=\"flow-box\" x=\"428\" y=\"8\" width=\"116\" height=\"88\" rx=\"6\"/><text class=\"flow-number\" x=\"486\" y=\"26\" text-anchor=\"middle\">4</text><text class=\"flow-name\" x=\"486\" y=\"41\" text-anchor=\"middle\">PR Review</text><text class=\"flow-name\" x=\"486\" y=\"56\" text-anchor=\"middle\">Reply</text><text class=\"flow-shared\" x=\"486\" y=\"71\" text-anchor=\"middle\">in both</text></g></svg>"
    },
    {
      "id": "codebase-improvement",
      "name": "Technical health and modernization",
      "purpose": "Discover maintenance costs, assess selected items, and verify authorized improvements against their baseline.",
      "stages": [
        {
          "skill": "tech-debt-discovery",
          "rationale": "Find demonstrated maintenance costs and report scoped evidence.",
          "example_invocation": "Find and prioritize debt in this repository.",
          "next_steps": [
            "tech-backlog-assessment"
          ]
        },
        {
          "skill": "tech-backlog-assessment",
          "rationale": "Decide whether a selected item warrants implementation or further evidence.",
          "example_invocation": "Assess this selected debt item and its alternatives.",
          "next_steps": [
            "simplify-code",
            "retrofit",
            "phased-delivery",
            "ticket-discovery",
            "cover"
          ]
        },
        {
          "skill": "crap-analysis",
          "rationale": "Use complexity and coverage signals to choose high-value targets.",
          "example_invocation": "Find the riskiest complexity and coverage hotspots.",
          "next_steps": [
            "simplify-code",
            "retrofit"
          ]
        },
        {
          "skill": "simplify-code",
          "rationale": "Remove unnecessary complexity within a narrow behavior boundary.",
          "example_invocation": "Simplify this module without changing behavior.",
          "next_steps": [
            "retrofit",
            "cover"
          ]
        },
        {
          "skill": "retrofit",
          "rationale": "Handle migrations and compatibility changes incrementally.",
          "example_invocation": "Plan and execute this repository retrofit safely.",
          "next_steps": [
            "cover",
            "code-quality-gate"
          ]
        },
        {
          "skill": "cover",
          "gate": "human",
          "rationale": "Protect behavior while structural changes land.",
          "example_invocation": "Add coverage for the refactored behavior.",
          "next_steps": [
            "code-quality-gate"
          ]
        },
        {
          "skill": "code-quality-gate",
          "rationale": "Confirm the improvement reduced risk without introducing regressions.",
          "example_invocation": "Run the quality gate on this refactor.",
          "next_steps": [
            "pr-review"
          ]
        }
      ],
      "flow_svg": "<svg class=\"flow-strip\" width=\"972\" height=\"169\" viewBox=\"0 0 972 169\" role=\"img\" aria-labelledby=\"flow-codebase-improvement-title\" aria-describedby=\"flow-codebase-improvement-desc\"><title id=\"flow-codebase-improvement-title\">Technical health and modernization flow</title><desc id=\"flow-codebase-improvement-desc\">Stages in order: 1. Technical Debt Discovery; 2. Tech Backlog Assessment; 3. CRAP Analysis; 4. Simplify Code; 5. Retrofit; 6. Cover (you decide); 7. Code Quality Gate. Branches: Tech Backlog Assessment to Simplify Code; Tech Backlog Assessment to Retrofit; Tech Backlog Assessment to Cover; CRAP Analysis to Retrofit; Simplify Code to Cover; Retrofit to Code Quality Gate. Tech Backlog Assessment can also lead to Phased Delivery, outside this workflow. Tech Backlog Assessment can also lead to Ticket Discovery, outside this workflow. Code Quality Gate can also lead to PR Review, outside this workflow.</desc><path class=\"flow-line flow-main\" data-from=\"0\" data-to=\"1\" d=\"M124 59.5H148M142 55.5L148 59.5L142 63.5\"/><path class=\"flow-line flow-branch\" data-from=\"1\" data-to=\"3\" d=\"M223 111V121H457V111M453 117L457 111L461 117\"/><path class=\"flow-line flow-branch\" data-from=\"1\" data-to=\"4\" d=\"M223 111V141H597V111M593 117L597 111L601 117\"/><path class=\"flow-line flow-branch\" data-from=\"1\" data-to=\"5\" d=\"M223 111V151H737V111M733 117L737 111L741 117\"/><path class=\"flow-line flow-main\" data-from=\"2\" data-to=\"3\" d=\"M404 59.5H428M422 55.5L428 59.5L422 63.5\"/><path class=\"flow-line flow-branch\" data-from=\"2\" data-to=\"4\" d=\"M363 111V131H597V111M593 117L597 111L601 117\"/><path class=\"flow-line flow-main\" data-from=\"3\" data-to=\"4\" d=\"M544 59.5H568M562 55.5L568 59.5L562 63.5\"/><path class=\"flow-line flow-branch\" data-from=\"3\" data-to=\"5\" d=\"M503 111V121H737V111M733 117L737 111L741 117\"/><path class=\"flow-line flow-main\" data-from=\"4\" data-to=\"5\" d=\"M684 59.5H708M702 55.5L708 59.5L702 63.5\"/><path class=\"flow-line flow-branch\" data-from=\"4\" data-to=\"6\" d=\"M643 111V131H877V111M873 117L877 111L881 117\"/><path class=\"flow-line flow-main\" data-from=\"5\" data-to=\"6\" d=\"M824 59.5H848M842 55.5L848 59.5L842 63.5\"/><g class=\"flow-stage\" data-flow-stage=\"0\" data-skill=\"tech-debt-discovery\"><rect class=\"flow-box\" x=\"8\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"66\" y=\"26\" text-anchor=\"middle\">1</text><text class=\"flow-name\" x=\"66\" y=\"41\" text-anchor=\"middle\">Technical</text><text class=\"flow-name\" x=\"66\" y=\"56\" text-anchor=\"middle\">Debt</text><text class=\"flow-name\" x=\"66\" y=\"71\" text-anchor=\"middle\">Discovery</text><text class=\"flow-shared\" x=\"66\" y=\"86\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"1\" data-skill=\"tech-backlog-assessment\"><rect class=\"flow-box\" x=\"148\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"206\" y=\"26\" text-anchor=\"middle\">2</text><text class=\"flow-name\" x=\"206\" y=\"41\" text-anchor=\"middle\">Tech Backlog</text><text class=\"flow-name\" x=\"206\" y=\"56\" text-anchor=\"middle\">Assessment</text><text class=\"flow-shared\" x=\"206\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"2\" data-skill=\"crap-analysis\"><rect class=\"flow-box\" x=\"288\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"346\" y=\"26\" text-anchor=\"middle\">3</text><text class=\"flow-name\" x=\"346\" y=\"41\" text-anchor=\"middle\">CRAP Analysis</text><text class=\"flow-shared\" x=\"346\" y=\"56\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"3\" data-skill=\"simplify-code\"><rect class=\"flow-box\" x=\"428\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"486\" y=\"26\" text-anchor=\"middle\">4</text><text class=\"flow-name\" x=\"486\" y=\"41\" text-anchor=\"middle\">Simplify Code</text><text class=\"flow-shared\" x=\"486\" y=\"56\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"4\" data-skill=\"retrofit\"><rect class=\"flow-box\" x=\"568\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"626\" y=\"26\" text-anchor=\"middle\">5</text><text class=\"flow-name\" x=\"626\" y=\"41\" text-anchor=\"middle\">Retrofit</text><text class=\"flow-shared\" x=\"626\" y=\"56\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"5\" data-skill=\"cover\"><polygon class=\"flow-box flow-gate\" points=\"708,59.5 718,8 814,8 824,59.5 814,111 718,111\"/><text class=\"flow-number\" x=\"766\" y=\"26\" text-anchor=\"middle\">6</text><text class=\"flow-name\" x=\"766\" y=\"41\" text-anchor=\"middle\">Cover</text><text class=\"flow-decide\" x=\"766\" y=\"56\" text-anchor=\"middle\">you decide</text><text class=\"flow-shared\" x=\"766\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"6\" data-skill=\"code-quality-gate\"><rect class=\"flow-box\" x=\"848\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"906\" y=\"26\" text-anchor=\"middle\">7</text><text class=\"flow-name\" x=\"906\" y=\"41\" text-anchor=\"middle\">Code Quality</text><text class=\"flow-name\" x=\"906\" y=\"56\" text-anchor=\"middle\">Gate</text><text class=\"flow-shared\" x=\"906\" y=\"71\" text-anchor=\"middle\">in both</text></g></svg>"
    },
    {
      "id": "security-sensitive-change",
      "name": "System design, security, and reliability",
      "purpose": "Document architecture, review attack paths and failure modes, and connect security and reliability requirements to implementation evidence.",
      "stages": [
        {
          "skill": "system-design",
          "rationale": "Create the design record and linked threat review before implementation.",
          "example_invocation": "Document this system and its attack paths.",
          "next_steps": [
            "threat-model",
            "reliability-review"
          ]
        },
        {
          "skill": "threat-model",
          "rationale": "Identify assets, trust boundaries, abuse cases, and mitigations before coding.",
          "example_invocation": "Threat-model this feature and its data flows.",
          "next_steps": [
            "test-case-design",
            "security-audit"
          ]
        },
        {
          "skill": "reliability-review",
          "rationale": "Find failure modes, SLO and observability gaps, and recovery needs, and write testable reliability requirements.",
          "example_invocation": "Run a reliability review on this design.",
          "next_steps": [
            "failure-scenario-design",
            "phased-delivery"
          ]
        },
        {
          "skill": "failure-scenario-design",
          "rationale": "Turn testable reliability risks into scenario cards, Given/When/Then forms, and staging experiment plans.",
          "example_invocation": "Write failure scenarios for these reliability risks.",
          "next_steps": [
            "phased-delivery",
            "test-case-design",
            "cover"
          ]
        },
        {
          "skill": "phased-delivery",
          "gate": "human",
          "rationale": "Plan accepted requirements and preserve threat-to-verification links.",
          "example_invocation": "Plan the accepted design and security requirements.",
          "next_steps": [
            "test-case-design",
            "cover",
            "security-audit"
          ]
        },
        {
          "skill": "test-case-design",
          "rationale": "Turn threats and requirements into negative, boundary, and regression cases.",
          "example_invocation": "Design security-focused test cases for this change.",
          "next_steps": [
            "cover"
          ]
        },
        {
          "skill": "cover",
          "gate": "human",
          "rationale": "Make critical protections executable and regression-resistant.",
          "example_invocation": "Implement tests for the security invariants.",
          "next_steps": [
            "security-audit"
          ]
        },
        {
          "skill": "security-audit",
          "rationale": "Inspect the resulting implementation and configuration for exploitable gaps.",
          "example_invocation": "Audit this security-sensitive diff and prioritize findings.",
          "next_steps": [
            "code-quality-gate"
          ]
        },
        {
          "skill": "code-quality-gate",
          "rationale": "Check evidence, maintainability, and release readiness across the risk boundary.",
          "example_invocation": "Run the quality gate with security risks in scope.",
          "next_steps": [
            "pr-review"
          ]
        },
        {
          "skill": "pr-review",
          "rationale": "Provide independent final review of correctness and residual risk.",
          "example_invocation": "Review this security-sensitive PR for residual risk.",
          "next_steps": [
            "ship-it"
          ]
        }
      ],
      "flow_svg": "<svg class=\"flow-strip\" width=\"1392\" height=\"189\" viewBox=\"0 0 1392 189\" role=\"img\" aria-labelledby=\"flow-security-sensitive-change-title\" aria-describedby=\"flow-security-sensitive-change-desc\"><title id=\"flow-security-sensitive-change-title\">System design, security, and reliability flow</title><desc id=\"flow-security-sensitive-change-desc\">Stages in order: 1. System Design; 2. Threat Model; 3. Reliability Review; 4. Failure Scenario Design; 5. Phased Delivery (you decide); 6. Test Case Design; 7. Cover (you decide); 8. Security Audit; 9. Code Quality Gate; 10. PR Review. Branches: System Design to Reliability Review; Threat Model to Test Case Design; Threat Model to Security Audit; Reliability Review to Phased Delivery; Failure Scenario Design to Test Case Design; Failure Scenario Design to Cover; Phased Delivery to Cover; Phased Delivery to Security Audit. PR Review can also lead to Ship It, outside this workflow.</desc><path class=\"flow-line flow-main\" data-from=\"0\" data-to=\"1\" d=\"M124 59.5H148M142 55.5L148 59.5L142 63.5\"/><path class=\"flow-line flow-branch\" data-from=\"0\" data-to=\"2\" d=\"M83 111V121H317V111M313 117L317 111L321 117\"/><path class=\"flow-line flow-branch\" data-from=\"1\" data-to=\"5\" d=\"M223 111V161H737V111M733 117L737 111L741 117\"/><path class=\"flow-line flow-branch\" data-from=\"1\" data-to=\"7\" d=\"M223 111V171H1017V111M1013 117L1017 111L1021 117\"/><path class=\"flow-line flow-main\" data-from=\"2\" data-to=\"3\" d=\"M404 59.5H428M422 55.5L428 59.5L422 63.5\"/><path class=\"flow-line flow-branch\" data-from=\"2\" data-to=\"4\" d=\"M363 111V121H597V111M593 117L597 111L601 117\"/><path class=\"flow-line flow-main\" data-from=\"3\" data-to=\"4\" d=\"M544 59.5H568M562 55.5L568 59.5L562 63.5\"/><path class=\"flow-line flow-branch\" data-from=\"3\" data-to=\"5\" d=\"M503 111V131H737V111M733 117L737 111L741 117\"/><path class=\"flow-line flow-branch\" data-from=\"3\" data-to=\"6\" d=\"M503 111V141H877V111M873 117L877 111L881 117\"/><path class=\"flow-line flow-main\" data-from=\"4\" data-to=\"5\" d=\"M684 59.5H708M702 55.5L708 59.5L702 63.5\"/><path class=\"flow-line flow-branch\" data-from=\"4\" data-to=\"6\" d=\"M643 111V121H877V111M873 117L877 111L881 117\"/><path class=\"flow-line flow-branch\" data-from=\"4\" data-to=\"7\" d=\"M643 111V151H1017V111M1013 117L1017 111L1021 117\"/><path class=\"flow-line flow-main\" data-from=\"5\" data-to=\"6\" d=\"M824 59.5H848M842 55.5L848 59.5L842 63.5\"/><path class=\"flow-line flow-main\" data-from=\"6\" data-to=\"7\" d=\"M964 59.5H988M982 55.5L988 59.5L982 63.5\"/><path class=\"flow-line flow-main\" data-from=\"7\" data-to=\"8\" d=\"M1104 59.5H1128M1122 55.5L1128 59.5L1122 63.5\"/><path class=\"flow-line flow-main\" data-from=\"8\" data-to=\"9\" d=\"M1244 59.5H1268M1262 55.5L1268 59.5L1262 63.5\"/><g class=\"flow-stage\" data-flow-stage=\"0\" data-skill=\"system-design\"><rect class=\"flow-box\" x=\"8\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"66\" y=\"26\" text-anchor=\"middle\">1</text><text class=\"flow-name\" x=\"66\" y=\"41\" text-anchor=\"middle\">System Design</text><text class=\"flow-shared\" x=\"66\" y=\"56\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"1\" data-skill=\"threat-model\"><rect class=\"flow-box\" x=\"148\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"206\" y=\"26\" text-anchor=\"middle\">2</text><text class=\"flow-name\" x=\"206\" y=\"41\" text-anchor=\"middle\">Threat Model</text><text class=\"flow-shared\" x=\"206\" y=\"56\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"2\" data-skill=\"reliability-review\"><rect class=\"flow-box\" x=\"288\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"346\" y=\"26\" text-anchor=\"middle\">3</text><text class=\"flow-name\" x=\"346\" y=\"41\" text-anchor=\"middle\">Reliability</text><text class=\"flow-name\" x=\"346\" y=\"56\" text-anchor=\"middle\">Review</text><text class=\"flow-shared\" x=\"346\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"3\" data-skill=\"failure-scenario-design\"><rect class=\"flow-box\" x=\"428\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"486\" y=\"26\" text-anchor=\"middle\">4</text><text class=\"flow-name\" x=\"486\" y=\"41\" text-anchor=\"middle\">Failure</text><text class=\"flow-name\" x=\"486\" y=\"56\" text-anchor=\"middle\">Scenario</text><text class=\"flow-name\" x=\"486\" y=\"71\" text-anchor=\"middle\">Design</text><text class=\"flow-shared\" x=\"486\" y=\"86\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"4\" data-skill=\"phased-delivery\"><polygon class=\"flow-box flow-gate\" points=\"568,59.5 578,8 674,8 684,59.5 674,111 578,111\"/><text class=\"flow-number\" x=\"626\" y=\"26\" text-anchor=\"middle\">5</text><text class=\"flow-name\" x=\"626\" y=\"41\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"626\" y=\"56\" text-anchor=\"middle\">Delivery</text><text class=\"flow-decide\" x=\"626\" y=\"71\" text-anchor=\"middle\">you decide</text><text class=\"flow-shared\" x=\"626\" y=\"86\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"5\" data-skill=\"test-case-design\"><rect class=\"flow-box\" x=\"708\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"766\" y=\"26\" text-anchor=\"middle\">6</text><text class=\"flow-name\" x=\"766\" y=\"41\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"766\" y=\"56\" text-anchor=\"middle\">Design</text><text class=\"flow-shared\" x=\"766\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"6\" data-skill=\"cover\"><polygon class=\"flow-box flow-gate\" points=\"848,59.5 858,8 954,8 964,59.5 954,111 858,111\"/><text class=\"flow-number\" x=\"906\" y=\"26\" text-anchor=\"middle\">7</text><text class=\"flow-name\" x=\"906\" y=\"41\" text-anchor=\"middle\">Cover</text><text class=\"flow-decide\" x=\"906\" y=\"56\" text-anchor=\"middle\">you decide</text><text class=\"flow-shared\" x=\"906\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"7\" data-skill=\"security-audit\"><rect class=\"flow-box\" x=\"988\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"1046\" y=\"26\" text-anchor=\"middle\">8</text><text class=\"flow-name\" x=\"1046\" y=\"41\" text-anchor=\"middle\">Security</text><text class=\"flow-name\" x=\"1046\" y=\"56\" text-anchor=\"middle\">Audit</text><text class=\"flow-shared\" x=\"1046\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"8\" data-skill=\"code-quality-gate\"><rect class=\"flow-box\" x=\"1128\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"1186\" y=\"26\" text-anchor=\"middle\">9</text><text class=\"flow-name\" x=\"1186\" y=\"41\" text-anchor=\"middle\">Code Quality</text><text class=\"flow-name\" x=\"1186\" y=\"56\" text-anchor=\"middle\">Gate</text><text class=\"flow-shared\" x=\"1186\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"9\" data-skill=\"pr-review\"><rect class=\"flow-box\" x=\"1268\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"1326\" y=\"26\" text-anchor=\"middle\">10</text><text class=\"flow-name\" x=\"1326\" y=\"41\" text-anchor=\"middle\">PR Review</text><text class=\"flow-shared\" x=\"1326\" y=\"56\" text-anchor=\"middle\">in both</text></g></svg>"
    },
    {
      "id": "production-readiness",
      "name": "Production readiness",
      "purpose": "Check a built service against its reliability requirements with evidence, plan the staging experiments that the evidence still needs, and release with rollback triggers.",
      "stages": [
        {
          "skill": "reliability-review",
          "rationale": "Run readiness mode. Mark each reliability requirement Verified, Failed, or Not verified from the SLO, alerts, runbooks, capacity, and restore evidence.",
          "example_invocation": "Is this service ready for production? Check it against its reliability requirements.",
          "next_steps": [
            "failure-scenario-design",
            "ship-it"
          ]
        },
        {
          "skill": "failure-scenario-design",
          "rationale": "Plan staging experiments and game days for the requirements that need platform evidence. Each plan has abort conditions, rollback, and no-go checks. The team that owns the chaos tooling runs it.",
          "example_invocation": "Plan staging experiments for the requirements that are not verified.",
          "next_steps": [
            "reliability-review",
            "ship-it"
          ]
        },
        {
          "skill": "ship-it",
          "gate": "human",
          "rationale": "Check release readiness, including the reliability section, and set SLO burn-rate rollback triggers for the rollout.",
          "example_invocation": "Prepare this release and set the rollback triggers.",
          "next_steps": [
            "product-outcome-review",
            "handoff"
          ]
        }
      ],
      "flow_svg": "<svg class=\"flow-strip\" width=\"412\" height=\"149\" viewBox=\"0 0 412 149\" role=\"img\" aria-labelledby=\"flow-production-readiness-title\" aria-describedby=\"flow-production-readiness-desc\"><title id=\"flow-production-readiness-title\">Production readiness flow</title><desc id=\"flow-production-readiness-desc\">Stages in order: 1. Reliability Review; 2. Failure Scenario Design; 3. Ship It (you decide). Branches: Reliability Review to Ship It; Failure Scenario Design to Reliability Review. Ship It can also lead to Product Outcome Review, outside this workflow. Ship It can also lead to Handoff, outside this workflow.</desc><path class=\"flow-line flow-main\" data-from=\"0\" data-to=\"1\" d=\"M124 59.5H148M142 55.5L148 59.5L142 63.5\"/><path class=\"flow-line flow-branch\" data-from=\"0\" data-to=\"2\" d=\"M83 111V131H317V111M313 117L317 111L321 117\"/><path class=\"flow-line flow-branch\" data-from=\"1\" data-to=\"0\" d=\"M223 111V121H37V111M33 117L37 111L41 117\"/><path class=\"flow-line flow-main\" data-from=\"1\" data-to=\"2\" d=\"M264 59.5H288M282 55.5L288 59.5L282 63.5\"/><g class=\"flow-stage\" data-flow-stage=\"0\" data-skill=\"reliability-review\"><rect class=\"flow-box\" x=\"8\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"66\" y=\"26\" text-anchor=\"middle\">1</text><text class=\"flow-name\" x=\"66\" y=\"41\" text-anchor=\"middle\">Reliability</text><text class=\"flow-name\" x=\"66\" y=\"56\" text-anchor=\"middle\">Review</text><text class=\"flow-shared\" x=\"66\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"1\" data-skill=\"failure-scenario-design\"><rect class=\"flow-box\" x=\"148\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"206\" y=\"26\" text-anchor=\"middle\">2</text><text class=\"flow-name\" x=\"206\" y=\"41\" text-anchor=\"middle\">Failure</text><text class=\"flow-name\" x=\"206\" y=\"56\" text-anchor=\"middle\">Scenario</text><text class=\"flow-name\" x=\"206\" y=\"71\" text-anchor=\"middle\">Design</text><text class=\"flow-shared\" x=\"206\" y=\"86\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"2\" data-skill=\"ship-it\"><polygon class=\"flow-box flow-gate\" points=\"288,59.5 298,8 394,8 404,59.5 394,111 298,111\"/><text class=\"flow-number\" x=\"346\" y=\"26\" text-anchor=\"middle\">3</text><text class=\"flow-name\" x=\"346\" y=\"41\" text-anchor=\"middle\">Ship It</text><text class=\"flow-decide\" x=\"346\" y=\"56\" text-anchor=\"middle\">you decide</text><text class=\"flow-shared\" x=\"346\" y=\"71\" text-anchor=\"middle\">in both</text></g></svg>"
    },
    {
      "id": "incident-follow-up",
      "name": "Incident follow-up",
      "purpose": "After an incident is mitigated, fix the root cause with a regression test, record the failure mode, and add the tests that prove the system now detects and recovers from it.",
      "stages": [
        {
          "skill": "bug-to-fix",
          "rationale": "Reproduce the defect behind the incident, find the root cause, and fix it after a failing regression test. Mitigate a live incident before this stage.",
          "example_invocation": "Find the root cause of last night's checkout outage and fix it.",
          "next_steps": [
            "reliability-review",
            "pr-review"
          ]
        },
        {
          "skill": "reliability-review",
          "rationale": "Add the failure mode to the register. Record the missing detection, recovery, or SLO coverage as testable requirements.",
          "example_invocation": "Update the reliability review with this incident's failure mode.",
          "next_steps": [
            "failure-scenario-design"
          ]
        },
        {
          "skill": "failure-scenario-design",
          "rationale": "Turn the failure mode into scenario cards at the lowest level that proves the fix and the recovery.",
          "example_invocation": "Write failure scenarios for the incident's failure mode.",
          "next_steps": [
            "test-case-design",
            "bdd-scenarios"
          ]
        },
        {
          "skill": "test-case-design",
          "rationale": "Plan regression and failure cases for the fix and the code next to it.",
          "example_invocation": "Plan test cases for the incident fix in PR 123.",
          "next_steps": [
            "cover"
          ]
        },
        {
          "skill": "cover",
          "gate": "human",
          "rationale": "Pin the fixed behavior and the neighboring paths.",
          "example_invocation": "Write the planned tests for the incident fix.",
          "next_steps": [
            "pr-review"
          ]
        }
      ],
      "flow_svg": "<svg class=\"flow-strip\" width=\"692\" height=\"119\" viewBox=\"0 0 692 119\" role=\"img\" aria-labelledby=\"flow-incident-follow-up-title\" aria-describedby=\"flow-incident-follow-up-desc\"><title id=\"flow-incident-follow-up-title\">Incident follow-up flow</title><desc id=\"flow-incident-follow-up-desc\">Stages in order: 1. Bug To Fix; 2. Reliability Review; 3. Failure Scenario Design; 4. Test Case Design; 5. Cover (you decide). Bug To Fix can also lead to PR Review, outside this workflow. Failure Scenario Design can also lead to BDD Scenarios, outside this workflow. Cover can also lead to PR Review, outside this workflow.</desc><path class=\"flow-line flow-main\" data-from=\"0\" data-to=\"1\" d=\"M124 59.5H148M142 55.5L148 59.5L142 63.5\"/><path class=\"flow-line flow-main\" data-from=\"1\" data-to=\"2\" d=\"M264 59.5H288M282 55.5L288 59.5L282 63.5\"/><path class=\"flow-line flow-main\" data-from=\"2\" data-to=\"3\" d=\"M404 59.5H428M422 55.5L428 59.5L422 63.5\"/><path class=\"flow-line flow-main\" data-from=\"3\" data-to=\"4\" d=\"M544 59.5H568M562 55.5L568 59.5L562 63.5\"/><g class=\"flow-stage\" data-flow-stage=\"0\" data-skill=\"bug-to-fix\"><rect class=\"flow-box\" x=\"8\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"66\" y=\"26\" text-anchor=\"middle\">1</text><text class=\"flow-name\" x=\"66\" y=\"41\" text-anchor=\"middle\">Bug To Fix</text><text class=\"flow-shared\" x=\"66\" y=\"56\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"1\" data-skill=\"reliability-review\"><rect class=\"flow-box\" x=\"148\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"206\" y=\"26\" text-anchor=\"middle\">2</text><text class=\"flow-name\" x=\"206\" y=\"41\" text-anchor=\"middle\">Reliability</text><text class=\"flow-name\" x=\"206\" y=\"56\" text-anchor=\"middle\">Review</text><text class=\"flow-shared\" x=\"206\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"2\" data-skill=\"failure-scenario-design\"><rect class=\"flow-box\" x=\"288\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"346\" y=\"26\" text-anchor=\"middle\">3</text><text class=\"flow-name\" x=\"346\" y=\"41\" text-anchor=\"middle\">Failure</text><text class=\"flow-name\" x=\"346\" y=\"56\" text-anchor=\"middle\">Scenario</text><text class=\"flow-name\" x=\"346\" y=\"71\" text-anchor=\"middle\">Design</text><text class=\"flow-shared\" x=\"346\" y=\"86\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"3\" data-skill=\"test-case-design\"><rect class=\"flow-box\" x=\"428\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"486\" y=\"26\" text-anchor=\"middle\">4</text><text class=\"flow-name\" x=\"486\" y=\"41\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"486\" y=\"56\" text-anchor=\"middle\">Design</text><text class=\"flow-shared\" x=\"486\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"4\" data-skill=\"cover\"><polygon class=\"flow-box flow-gate\" points=\"568,59.5 578,8 674,8 684,59.5 674,111 578,111\"/><text class=\"flow-number\" x=\"626\" y=\"26\" text-anchor=\"middle\">5</text><text class=\"flow-name\" x=\"626\" y=\"41\" text-anchor=\"middle\">Cover</text><text class=\"flow-decide\" x=\"626\" y=\"56\" text-anchor=\"middle\">you decide</text><text class=\"flow-shared\" x=\"626\" y=\"71\" text-anchor=\"middle\">in both</text></g></svg>"
    },
    {
      "id": "idea-to-release",
      "name": "Idea to release",
      "purpose": "Take one feature from a raw idea to a released, accepted change through seven gated stages. Agents draft and check. People own each decision and approval.",
      "stages": [
        {
          "skill": "product-discovery",
          "rationale": "Stage 1, Define: frame the problem, the outcome, and the evidence. Stay cheap: no repository scan.",
          "example_invocation": "Decide whether this idea is worth building.",
          "next_steps": [
            "shape-up"
          ]
        },
        {
          "skill": "shape-up",
          "gate": "human",
          "rationale": "Stages 1 to 3: shape the brief, compare it with current behavior, and slice it into draft tickets.",
          "example_invocation": "Shape this idea into a brief, then slice it into tickets.",
          "next_steps": [
            "system-design",
            "story-refinement"
          ]
        },
        {
          "skill": "system-design",
          "rationale": "Stage 2, Feature refine: design the change at the depth that its risk needs, with threat and reliability reviews.",
          "example_invocation": "Design this feature at the Standard level.",
          "next_steps": [
            "test-case-design"
          ]
        },
        {
          "skill": "test-case-design",
          "rationale": "Stage 2: the QA lead owns test cases before development. Gate 2 waits for them.",
          "example_invocation": "Design the test cases for this brief before development starts.",
          "next_steps": [
            "story-refinement"
          ]
        },
        {
          "skill": "story-refinement",
          "rationale": "Stage 4: write Given/When/Then criteria with failure paths and get the product, developer, and QA review.",
          "example_invocation": "Prepare each story for refinement and give the readiness verdict.",
          "next_steps": [
            "bdd-scenarios",
            "phased-delivery"
          ]
        },
        {
          "skill": "bdd-scenarios",
          "rationale": "Stage 4: turn the criteria into feature files that delivery turns from red to green.",
          "example_invocation": "Write the feature files for these refined stories.",
          "next_steps": [
            "phased-delivery"
          ]
        },
        {
          "skill": "phased-delivery",
          "gate": "human",
          "rationale": "Stages 5 and 6: propose an order, then write the just-in-time plan and deliver one ticket test-first after a person approves the plan.",
          "example_invocation": "Plan this ticket from the current code and stop for plan approval.",
          "next_steps": [
            "pr-review"
          ]
        },
        {
          "skill": "pr-review",
          "rationale": "Stage 6: a separate review agent pre-reviews each pull request. People still verify before close.",
          "example_invocation": "Review this pull request against its ticket.",
          "next_steps": [
            "ship-it"
          ]
        },
        {
          "skill": "ship-it",
          "gate": "human",
          "rationale": "Stage 7: check release readiness and rollback triggers.",
          "example_invocation": "Prepare this release.",
          "next_steps": [
            "product-outcome-review"
          ]
        },
        {
          "skill": "product-outcome-review",
          "rationale": "Stage 7: check the outcome after release, then run papercuts and the delivery retrospective.",
          "example_invocation": "Did this release move the outcome that the brief named?",
          "next_steps": []
        }
      ],
      "flow_svg": "<svg class=\"flow-strip\" width=\"1392\" height=\"139\" viewBox=\"0 0 1392 139\" role=\"img\" aria-labelledby=\"flow-idea-to-release-title\" aria-describedby=\"flow-idea-to-release-desc\"><title id=\"flow-idea-to-release-title\">Idea to release flow</title><desc id=\"flow-idea-to-release-desc\">Stages in order: 1. Product Discovery; 2. Shape Up (you decide); 3. System Design; 4. Test Case Design; 5. Story Refinement; 6. BDD Scenarios; 7. Phased Delivery (you decide); 8. PR Review; 9. Ship It (you decide); 10. Product Outcome Review. Branches: Shape Up to Story Refinement; Story Refinement to Phased Delivery.</desc><path class=\"flow-line flow-main\" data-from=\"0\" data-to=\"1\" d=\"M124 59.5H148M142 55.5L148 59.5L142 63.5\"/><path class=\"flow-line flow-main\" data-from=\"1\" data-to=\"2\" d=\"M264 59.5H288M282 55.5L288 59.5L282 63.5\"/><path class=\"flow-line flow-branch\" data-from=\"1\" data-to=\"4\" d=\"M223 111V121H597V111M593 117L597 111L601 117\"/><path class=\"flow-line flow-main\" data-from=\"2\" data-to=\"3\" d=\"M404 59.5H428M422 55.5L428 59.5L422 63.5\"/><path class=\"flow-line flow-main\" data-from=\"3\" data-to=\"4\" d=\"M544 59.5H568M562 55.5L568 59.5L562 63.5\"/><path class=\"flow-line flow-main\" data-from=\"4\" data-to=\"5\" d=\"M684 59.5H708M702 55.5L708 59.5L702 63.5\"/><path class=\"flow-line flow-branch\" data-from=\"4\" data-to=\"6\" d=\"M643 111V121H877V111M873 117L877 111L881 117\"/><path class=\"flow-line flow-main\" data-from=\"5\" data-to=\"6\" d=\"M824 59.5H848M842 55.5L848 59.5L842 63.5\"/><path class=\"flow-line flow-main\" data-from=\"6\" data-to=\"7\" d=\"M964 59.5H988M982 55.5L988 59.5L982 63.5\"/><path class=\"flow-line flow-main\" data-from=\"7\" data-to=\"8\" d=\"M1104 59.5H1128M1122 55.5L1128 59.5L1122 63.5\"/><path class=\"flow-line flow-main\" data-from=\"8\" data-to=\"9\" d=\"M1244 59.5H1268M1262 55.5L1268 59.5L1262 63.5\"/><g class=\"flow-stage\" data-flow-stage=\"0\" data-skill=\"product-discovery\"><rect class=\"flow-box\" x=\"8\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"66\" y=\"26\" text-anchor=\"middle\">1</text><text class=\"flow-name\" x=\"66\" y=\"41\" text-anchor=\"middle\">Product</text><text class=\"flow-name\" x=\"66\" y=\"56\" text-anchor=\"middle\">Discovery</text><text class=\"flow-shared\" x=\"66\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"1\" data-skill=\"shape-up\"><polygon class=\"flow-box flow-gate\" points=\"148,59.5 158,8 254,8 264,59.5 254,111 158,111\"/><text class=\"flow-number\" x=\"206\" y=\"26\" text-anchor=\"middle\">2</text><text class=\"flow-name\" x=\"206\" y=\"41\" text-anchor=\"middle\">Shape Up</text><text class=\"flow-decide\" x=\"206\" y=\"56\" text-anchor=\"middle\">you decide</text><text class=\"flow-shared\" x=\"206\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"2\" data-skill=\"system-design\"><rect class=\"flow-box\" x=\"288\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"346\" y=\"26\" text-anchor=\"middle\">3</text><text class=\"flow-name\" x=\"346\" y=\"41\" text-anchor=\"middle\">System Design</text><text class=\"flow-shared\" x=\"346\" y=\"56\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"3\" data-skill=\"test-case-design\"><rect class=\"flow-box\" x=\"428\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"486\" y=\"26\" text-anchor=\"middle\">4</text><text class=\"flow-name\" x=\"486\" y=\"41\" text-anchor=\"middle\">Test Case</text><text class=\"flow-name\" x=\"486\" y=\"56\" text-anchor=\"middle\">Design</text><text class=\"flow-shared\" x=\"486\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"4\" data-skill=\"story-refinement\"><rect class=\"flow-box\" x=\"568\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"626\" y=\"26\" text-anchor=\"middle\">5</text><text class=\"flow-name\" x=\"626\" y=\"41\" text-anchor=\"middle\">Story</text><text class=\"flow-name\" x=\"626\" y=\"56\" text-anchor=\"middle\">Refinement</text><text class=\"flow-shared\" x=\"626\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"5\" data-skill=\"bdd-scenarios\"><rect class=\"flow-box\" x=\"708\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"766\" y=\"26\" text-anchor=\"middle\">6</text><text class=\"flow-name\" x=\"766\" y=\"41\" text-anchor=\"middle\">BDD Scenarios</text><text class=\"flow-shared\" x=\"766\" y=\"56\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"6\" data-skill=\"phased-delivery\"><polygon class=\"flow-box flow-gate\" points=\"848,59.5 858,8 954,8 964,59.5 954,111 858,111\"/><text class=\"flow-number\" x=\"906\" y=\"26\" text-anchor=\"middle\">7</text><text class=\"flow-name\" x=\"906\" y=\"41\" text-anchor=\"middle\">Phased</text><text class=\"flow-name\" x=\"906\" y=\"56\" text-anchor=\"middle\">Delivery</text><text class=\"flow-decide\" x=\"906\" y=\"71\" text-anchor=\"middle\">you decide</text><text class=\"flow-shared\" x=\"906\" y=\"86\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"7\" data-skill=\"pr-review\"><rect class=\"flow-box\" x=\"988\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"1046\" y=\"26\" text-anchor=\"middle\">8</text><text class=\"flow-name\" x=\"1046\" y=\"41\" text-anchor=\"middle\">PR Review</text><text class=\"flow-shared\" x=\"1046\" y=\"56\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"8\" data-skill=\"ship-it\"><polygon class=\"flow-box flow-gate\" points=\"1128,59.5 1138,8 1234,8 1244,59.5 1234,111 1138,111\"/><text class=\"flow-number\" x=\"1186\" y=\"26\" text-anchor=\"middle\">9</text><text class=\"flow-name\" x=\"1186\" y=\"41\" text-anchor=\"middle\">Ship It</text><text class=\"flow-decide\" x=\"1186\" y=\"56\" text-anchor=\"middle\">you decide</text><text class=\"flow-shared\" x=\"1186\" y=\"71\" text-anchor=\"middle\">in both</text></g><g class=\"flow-stage\" data-flow-stage=\"9\" data-skill=\"product-outcome-review\"><rect class=\"flow-box\" x=\"1268\" y=\"8\" width=\"116\" height=\"103\" rx=\"6\"/><text class=\"flow-number\" x=\"1326\" y=\"26\" text-anchor=\"middle\">10</text><text class=\"flow-name\" x=\"1326\" y=\"41\" text-anchor=\"middle\">Product</text><text class=\"flow-name\" x=\"1326\" y=\"56\" text-anchor=\"middle\">Outcome</text><text class=\"flow-name\" x=\"1326\" y=\"71\" text-anchor=\"middle\">Review</text><text class=\"flow-shared\" x=\"1326\" y=\"86\" text-anchor=\"middle\">in both</text></g></svg>"
    }
  ],
  "use_cases": [
    {
      "slug": "qa-find-coverage-gaps-before-release",
      "title": "Find coverage gaps before a release",
      "summary": "This page is for a QA lead who has one week before a release and does not know where the tests are weak. You get a ranked list of coverage gaps with a risk for each. You also get a list of risky functions, scored by complexity and coverage.",
      "group": "QA and test",
      "roles": "QA lead, with a developer for step 5",
      "skills": [
        "cover",
        "crap-analysis"
      ],
      "source_path": "wiki/use-cases/qa-find-coverage-gaps-before-release.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/qa-find-coverage-gaps-before-release.md"
    },
    {
      "slug": "qa-map-risk-areas-in-an-inherited-repo",
      "title": "Map risk areas in an inherited repository",
      "summary": "This page is for a QA lead whose team inherited a repository and must decide where testing effort goes first. You get a reviewed risk map of the repository and a prioritized set of test cases for the riskiest area.",
      "group": "QA and test",
      "roles": "QA lead, with one developer or product owner to answer questions",
      "skills": [
        "risk-area-mapping",
        "test-case-design"
      ],
      "source_path": "wiki/use-cases/qa-map-risk-areas-in-an-inherited-repo.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/qa-map-risk-areas-in-an-inherited-repo.md"
    },
    {
      "slug": "qa-plan-staging-failure-tests",
      "title": "Plan failure tests for a service in staging",
      "summary": "This page is for a QA or SRE engineer who must plan failure tests for a service before launch. You get a reliability review of the service and a set of failure-scenario cards. You get plans, not results: no test runs. Each card has a testable hypothesis and a Given/When/Then form (a scenario in three plain steps: a starting state, an event, and an expected outcome). Each card also has a test-first case, which is a test that you write before the fix and that fails until the fix exists. The cards that need a real platform fault also get a staging experiment plan with abort conditions and no-go checks.",
      "group": "QA and test",
      "roles": "QA engineer, SRE",
      "skills": [
        "reliability-review",
        "failure-scenario-design"
      ],
      "source_path": "wiki/use-cases/qa-plan-staging-failure-tests.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/qa-plan-staging-failure-tests.md"
    },
    {
      "slug": "qa-plan-tests-for-a-small-pr",
      "title": "Plan tests for a small authentication pull request",
      "summary": "This page is for a QA engineer who gets a small pull request in an authentication area and must decide what to test. You get a short, prioritized case list, a list of the code that the change affects, and a statement about whether the existing tests cover it.",
      "group": "QA and test",
      "roles": "QA engineer",
      "skills": [
        "test-case-design"
      ],
      "source_path": "wiki/use-cases/qa-plan-tests-for-a-small-pr.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/qa-plan-tests-for-a-small-pr.md"
    },
    {
      "slug": "qa-refine-a-vague-story",
      "title": "Make a vague story testable before the sprint starts",
      "summary": "This page is for a QA engineer who joins refinement with a one-line story and must make it testable. You finish with a refined spec, one question packet for each owner, and a readiness verdict. You also get Gherkin (Given/When/Then text) scenarios that trace to the criteria.",
      "group": "QA and test",
      "roles": "QA engineer. The product owner and a developer answer the questions.",
      "skills": [
        "story-refinement",
        "bdd-scenarios"
      ],
      "source_path": "wiki/use-cases/qa-refine-a-vague-story.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/qa-refine-a-vague-story.md"
    },
    {
      "slug": "qa-review-feature-files",
      "title": "Review feature files that a developer wrote",
      "summary": "Use this page to review feature files that a developer wrote. You get a list of findings, ranked by risk, and each finding has a suggested rewrite. Gherkin is the Given/When/Then text format that behavior-driven development (BDD) tools read. This page is not for you if the feature files do not exist yet (use the write mode of bdd-scenarios) or if the criteria are vague (use Refine a vague story first). You must say if the files are good enough to build against.",
      "group": "QA and test",
      "roles": "QA engineer. The developer who wrote the files answers the findings.",
      "skills": [
        "bdd-scenarios"
      ],
      "source_path": "wiki/use-cases/qa-review-feature-files.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/qa-review-feature-files.md"
    },
    {
      "slug": "qa-set-up-a-bdd-runner",
      "title": "Set up a BDD runner when you only have feature files",
      "summary": "This page is for a QA engineer whose team has Gherkin feature files but no BDD runner (a tool that executes Given/When/Then text as tests) in the repository. You get a runner plan, a proposed install, and one scenario outline that runs against your API and fails for a reason you can read. Scenarios that need a database stay unwired. This page covers scenarios that call an HTTP API. Browser scenarios need another path (see Decision points).",
      "group": "QA and test",
      "roles": "QA engineer. A developer helps with the CI job.",
      "skills": [
        "bdd-scenarios"
      ],
      "source_path": "wiki/use-cases/qa-set-up-a-bdd-runner.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/qa-set-up-a-bdd-runner.md"
    },
    {
      "slug": "qa-turn-test-cases-into-tests",
      "title": "Turn approved test cases into automated unit tests",
      "summary": "This page is for a QA engineer or developer who has approved test cases and must turn them into automated tests. You get unit tests that run in the repository's own test runner. Each test has a red run (the test fails) when the behavior it guards breaks. It also has a green run (the test passes) on the working code. This page covers a test that locks a fixed bug. That test is red on the code from before the fix. A test that pins current behavior is red when you break that behavior on purpose.",
      "group": "QA and test",
      "roles": "QA engineer, developer",
      "skills": [
        "cover"
      ],
      "source_path": "wiki/use-cases/qa-turn-test-cases-into-tests.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/qa-turn-test-cases-into-tests.md"
    },
    {
      "slug": "dev-answer-review-comments",
      "title": "Answer review comments on your pull request",
      "summary": "This page is for a developer whose pull request has open reviewer comments. You fix the comments that you accept, with tests and a record of each decision. Then you get a drafted answer for every comment, and the draft cites the code that changed.",
      "group": "Developer",
      "roles": "Developer",
      "skills": [
        "pr-improve",
        "pr-review-reply"
      ],
      "source_path": "wiki/use-cases/dev-answer-review-comments.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/dev-answer-review-comments.md"
    },
    {
      "slug": "dev-clean-up-after-a-feature",
      "title": "Clean up a feature before you open the pull request",
      "summary": "This page is for a developer whose feature works but whose diff is messy, for example with copied code blocks. You get a ranked list of smells, one behavior-preserving cleanup that you selected, and a check that the cleanup changed no behavior.",
      "group": "Developer",
      "roles": "Developer",
      "skills": [
        "simplify-code"
      ],
      "source_path": "wiki/use-cases/dev-clean-up-after-a-feature.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/dev-clean-up-after-a-feature.md"
    },
    {
      "slug": "dev-copy-a-pattern-to-a-new-area",
      "title": "Copy a pattern to a new area",
      "summary": "This page is for a developer whose ticket says \"do it like the existing feature\". You get a brief that maps the existing feature (the precedent) onto the new area, lists the gaps, and names the open questions. The agent edits no code in its main work. The optional check in step 5 writes a throwaway test file. The skill now rules on this: a probe runs outside the tracked files, and the brief records its status. This run predates that rule.",
      "group": "Developer",
      "roles": "Developer",
      "skills": [
        "ticket-discovery"
      ],
      "source_path": "wiki/use-cases/dev-copy-a-pattern-to-a-new-area.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/dev-copy-a-pattern-to-a-new-area.md"
    },
    {
      "slug": "dev-deliver-a-ticket-as-phased-prs",
      "title": "Deliver an approved ticket as phased pull requests",
      "summary": "This page is for a developer who has an approved ticket and must ship it as reviewable pull requests (PRs). You get a plan with one PR for each phase and a readiness verdict. You also get phase 1 built test-first on its own branch, with a review that lists what no test proved.",
      "group": "Developer",
      "roles": "Developer",
      "skills": [
        "phased-delivery"
      ],
      "source_path": "wiki/use-cases/dev-deliver-a-ticket-as-phased-prs.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/dev-deliver-a-ticket-as-phased-prs.md"
    },
    {
      "slug": "dev-fix-a-reported-bug",
      "title": "Fix a reported bug with a failing test first",
      "summary": "This page is for a developer who gets a bug report with steps and must fix it with proof. You get a written root cause and a failing test (red) that turns passing (green). You also get a fix with no extra lines and a record that another person can resume.",
      "group": "Developer",
      "roles": "Developer",
      "skills": [
        "bug-to-fix",
        "cover"
      ],
      "source_path": "wiki/use-cases/dev-fix-a-reported-bug.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/dev-fix-a-reported-bug.md"
    },
    {
      "slug": "dev-refactor-a-risky-function",
      "title": "Refactor the riskiest function in a codebase",
      "summary": "This page is for a developer who must change a function with high complexity and low test coverage. You find the riskiest function by score, add tests that pin its behavior, and read the new score. The skill ships no scorer, so the repository must supply a command that scores each function.",
      "group": "Developer",
      "roles": "Developer",
      "skills": [
        "crap-analysis",
        "cover"
      ],
      "source_path": "wiki/use-cases/dev-refactor-a-risky-function.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/dev-refactor-a-risky-function.md"
    },
    {
      "slug": "dev-run-agents-in-parallel",
      "title": "Run two agents in one repository at the same time",
      "summary": "This page is for a developer who wants two agents to work in one repository at the same time. You get one separate folder and one branch for each agent, a way to see the state of both, and a clean way to remove them.",
      "group": "Developer",
      "roles": "Developer",
      "skills": [
        "worktree"
      ],
      "source_path": "wiki/use-cases/dev-run-agents-in-parallel.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/dev-run-agents-in-parallel.md"
    },
    {
      "slug": "dev-self-review-before-a-pr",
      "title": "Check a branch before you open a pull request",
      "summary": "This page is for a developer who has a finished branch and wants to find problems before a reviewer does. You get a local review report with a verdict, a list of findings and open questions, and a readiness verdict. Nothing is posted anywhere. If your PR is already open, use /pr-review instead (see Decision points).",
      "group": "Developer",
      "roles": "Developer",
      "skills": [
        "pr-review"
      ],
      "source_path": "wiki/use-cases/dev-self-review-before-a-pr.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/dev-self-review-before-a-pr.md"
    },
    {
      "slug": "dev-survive-a-context-reset",
      "title": "Survive a context reset in the middle of a task",
      "summary": "This page is for a developer whose task is too long for one agent session. You get phase files, a handoff, and a context packet (a short file that gives a fresh session the goal, git state, and next action). They sit in the repository, and a fresh session continues from them, not from chat history. For a task that fits one session, use /handoff alone.",
      "group": "Developer",
      "roles": "Developer",
      "skills": [
        "phase-context-workflow",
        "handoff"
      ],
      "source_path": "wiki/use-cases/dev-survive-a-context-reset.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/dev-survive-a-context-reset.md"
    },
    {
      "slug": "dev-swap-a-library-everywhere",
      "title": "Swap a library at every call site",
      "summary": "This page is for a developer who must replace one library or API at every call site and keep the build working. You get a site list that two searches confirm, a plan in slices, and the first slice applied with tests.",
      "group": "Developer",
      "roles": "Developer",
      "skills": [
        "retrofit"
      ],
      "source_path": "wiki/use-cases/dev-swap-a-library-everywhere.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/dev-swap-a-library-everywhere.md"
    },
    {
      "slug": "product-compare-an-ask-with-the-product",
      "title": "Check whether the product already does what was asked",
      "summary": "This page is for a product owner who gets a request such as \"can users follow tags and see a feed of them?\" You must say whether the product can do it today. You get a report with a status for each requested outcome, evidence from the code, and a ranked list of open decisions.",
      "group": "Product",
      "roles": "Product owner. A developer reads the evidence and the product owner answers the questions.",
      "skills": [
        "shape-up"
      ],
      "source_path": "wiki/use-cases/product-compare-an-ask-with-the-product.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/product-compare-an-ask-with-the-product.md"
    },
    {
      "slug": "product-decide-whether-to-build",
      "title": "Decide whether a requested feature is worth building",
      "summary": "This page is for a product manager who gets a feature request and must decide whether to build it. You get a report that checks each claim behind the request and compares the options. It names the riskiest assumptions and ends in one decision: ready to shape, needs evidence, or deferred.",
      "group": "Product",
      "roles": "Product manager",
      "skills": [
        "product-discovery"
      ],
      "source_path": "wiki/use-cases/product-decide-whether-to-build.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/product-decide-whether-to-build.md"
    },
    {
      "slug": "product-review-outcomes-after-release",
      "title": "Review product outcomes after a release",
      "summary": "This page is for a product manager who ships a change and must judge whether it moved the outcome. You get a review with the original hypothesis, the before and after comparisons that are valid, and the uncertainty of the result. It ends with one of four decisions: Continue, Revise, Stop, or Gather evidence.",
      "group": "Product",
      "roles": "Product manager",
      "skills": [
        "product-outcome-review"
      ],
      "source_path": "wiki/use-cases/product-review-outcomes-after-release.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/product-review-outcomes-after-release.md"
    },
    {
      "slug": "product-shape-an-idea-into-tickets",
      "title": "Shape an idea into a brief and tickets",
      "summary": "This page is for a product owner who has a rough idea. The idea needs a brief that the team approves and tickets that the team can build. You finish with an approved brief, ticket files in build order, and a preview of the issues that your tracker receives after you confirm. A tracker is a system, such as GitHub Issues, Jira, or Azure Boards, that holds tickets.",
      "group": "Product",
      "roles": "Product owner. In practice, a developer helps with questions that the code cannot answer.",
      "skills": [
        "shape-up",
        "ticket-sync"
      ],
      "source_path": "wiki/use-cases/product-shape-an-idea-into-tickets.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/product-shape-an-idea-into-tickets.md"
    },
    {
      "slug": "product-synthesize-interview-notes",
      "title": "Find themes in a set of interview notes",
      "summary": "This page is for a product researcher who has several interview notes and must learn what they show before anyone decides what to build. You get a report where each theme links to the notes that support it, the notes that contradict it, and the limits of the sample.",
      "group": "Product",
      "roles": "Product researcher",
      "skills": [
        "user-research-synthesis"
      ],
      "source_path": "wiki/use-cases/product-synthesize-interview-notes.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/product-synthesize-interview-notes.md"
    },
    {
      "slug": "arch-answer-an-architecture-question",
      "title": "Answer an architecture question",
      "summary": "This page is for a developer or architect with one focused architecture question about an existing codebase. You get a direct answer with its evidence and the alternatives that the code rules out. You also get a list of decisions that only the owner can make. To design a whole feature, use Design a new capability instead.",
      "group": "Architecture, SRE, and security",
      "roles": "Developer, architect",
      "skills": [
        "system-design"
      ],
      "source_path": "wiki/use-cases/arch-answer-an-architecture-question.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/arch-answer-an-architecture-question.md"
    },
    {
      "slug": "arch-design-a-new-capability",
      "title": "Design a new capability before you build it",
      "summary": "This page is for an architect or senior developer who must design a new capability in an existing codebase. You get a design document with diagrams and recorded decisions, a threat review, and a reliability review. A verdict, such as Needs decision, says whether the design can go to planning.",
      "group": "Architecture, SRE, and security",
      "roles": "Architect or senior developer",
      "skills": [
        "system-design",
        "threat-model",
        "reliability-review"
      ],
      "source_path": "wiki/use-cases/arch-design-a-new-capability.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/arch-design-a-new-capability.md"
    },
    {
      "slug": "arch-right-size-a-plan",
      "title": "Right-size a plan that looks over-built",
      "summary": "This page is for a tech lead who suspects that a delivery plan builds more than the requirements need. You get a list of the parts that have no ground and a revised plan with fewer parts. Each deferred part has a trigger that tells you when to add it back.",
      "group": "Architecture, SRE, and security",
      "roles": "Tech lead",
      "skills": [
        "phased-delivery"
      ],
      "source_path": "wiki/use-cases/arch-right-size-a-plan.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/arch-right-size-a-plan.md"
    },
    {
      "slug": "sre-follow-up-an-incident",
      "title": "Follow up an incident after it is mitigated",
      "summary": "This page is for an SRE who has mitigated an incident and must now fix the cause and close the gaps that let it run. You get a root cause with a regression test and a register of failure modes (a table of what can fail, how you detect it, and who owns the control) with open decisions. You also get failure scenario cards and a case list for the fix and the code next to it.",
      "group": "Architecture, SRE, and security",
      "roles": "SRE, with a developer for the fix",
      "skills": [
        "bug-to-fix",
        "reliability-review",
        "failure-scenario-design",
        "test-case-design",
        "cover"
      ],
      "source_path": "wiki/use-cases/sre-follow-up-an-incident.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/sre-follow-up-an-incident.md"
    },
    {
      "slug": "sre-run-a-production-readiness-review",
      "title": "Run a production readiness review before a launch",
      "summary": "This page is for an SRE or a tech lead who must decide if a service is ready for its first launch. You get a status for each reliability requirement (Verified, Failed, or Not verified). You also get a list of the missing evidence and a GO or NO-GO verdict with its blocking gaps.",
      "group": "Architecture, SRE, and security",
      "roles": "SRE, tech lead",
      "skills": [
        "reliability-review",
        "ship-it"
      ],
      "source_path": "wiki/use-cases/sre-run-a-production-readiness-review.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/sre-run-a-production-readiness-review.md"
    },
    {
      "slug": "sec-audit-existing-code",
      "title": "Audit the auth area of existing code",
      "summary": "This page is for a developer or security engineer who must audit code that already runs, such as the login and token code of a service. You get a read-only report of evidence-backed findings, the risk that remains, and a statement of what the audit did not check. You can also ask for a list of the controls that work.",
      "group": "Architecture, SRE, and security",
      "roles": "Developer or security engineer",
      "skills": [
        "security-audit"
      ],
      "source_path": "wiki/use-cases/sec-audit-existing-code.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/sec-audit-existing-code.md"
    },
    {
      "slug": "sec-threat-model-a-design",
      "title": "Review the threats of a design before it is built",
      "summary": "This page is for a security-minded engineer who must review a design before anyone builds it. You get a threat model: the assets, the attack paths, a testable security requirement for each accepted fix, and the risk that remains.",
      "group": "Architecture, SRE, and security",
      "roles": "Security engineer, tech lead, or developer who reviews a design",
      "skills": [
        "threat-model"
      ],
      "source_path": "wiki/use-cases/sec-threat-model-a-design.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/sec-threat-model-a-design.md"
    },
    {
      "slug": "lead-choose-tech-debt-to-pay",
      "title": "Choose which technical debt to pay in the next sprint",
      "summary": "This page is for a tech lead who must choose which technical debt goes into the next sprint. You get a ranked debt register with evidence for each item. You also get a Do, Defer, Reject, or Spike decision for the top item, with a test plan.",
      "group": "Tech lead",
      "roles": "Tech lead",
      "skills": [
        "tech-debt-discovery",
        "tech-backlog-assessment"
      ],
      "source_path": "wiki/use-cases/lead-choose-tech-debt-to-pay.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/lead-choose-tech-debt-to-pay.md"
    },
    {
      "slug": "lead-decide-one-backlog-item",
      "title": "Decide one technical backlog item",
      "summary": "This page is for a tech lead who must decide one backlog item, such as a major dependency upgrade. You get one verdict (Do, Defer, Reject, or Spike) with the evidence, the options, the risks, and the next command. For a dependency upgrade, the report also lists version changes that touch your code.",
      "group": "Tech lead",
      "roles": "Tech lead",
      "skills": [
        "tech-backlog-assessment"
      ],
      "source_path": "wiki/use-cases/lead-decide-one-backlog-item.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/lead-decide-one-backlog-item.md"
    },
    {
      "slug": "lead-prepare-a-release",
      "title": "Prepare a release and decide go or no-go",
      "summary": "This page is for a tech lead who must decide go or no-go for a release after a change is merged. You get a release package with a GO or NO-GO verdict and its blocking gaps, a rollback plan, a release-notes draft, and a rollout and monitor plan. Use it after the merge. For a change before the pull request, use the pre-PR gate (/pr-ready-check). For a new service, use the production readiness review.",
      "group": "Tech lead",
      "roles": "Tech lead",
      "skills": [
        "ship-it"
      ],
      "source_path": "wiki/use-cases/lead-prepare-a-release.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/lead-prepare-a-release.md"
    },
    {
      "slug": "lead-run-a-retrospective-with-papercuts",
      "title": "Run a retrospective with papercuts after a feature",
      "summary": "This page is for a tech lead or engineering manager who wants to collect the friction that a feature caused. You get a ranked list of codebase fixes, with one file named for each fix. You also get a delivery retrospective. Its improvements each have an owner, a done condition, and a review trigger. Use another page when you want customer results or an incident review (see Decision points).",
      "group": "Tech lead",
      "roles": "Tech lead, engineering manager",
      "skills": [
        "papercuts"
      ],
      "source_path": "wiki/use-cases/lead-run-a-retrospective-with-papercuts.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/lead-run-a-retrospective-with-papercuts.md"
    },
    {
      "slug": "lead-set-up-a-new-team-repo",
      "title": "Set up a new team repository on day one",
      "summary": "This page is for a tech lead who has just received a repository and must write down how the team works in it. You get a contribution guide that records the real commands and their results, a draft review configuration, and a reviewed list of high-impact paths.",
      "group": "Tech lead",
      "roles": "Tech lead, with one developer or product owner to confirm impact lines",
      "skills": [
        "style-guide-init",
        "pr-review",
        "risk-area-mapping"
      ],
      "source_path": "wiki/use-cases/lead-set-up-a-new-team-repo.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/lead-set-up-a-new-team-repo.md"
    },
    {
      "slug": "lead-set-up-quality-rails",
      "title": "Set up one quality command for local use, CI, and release",
      "summary": "This page is for a tech lead whose repository has separate check tools but no single command that runs them. You get one command that local use, CI, and release all call. You also get a list of the checks that already report findings, with counts.",
      "group": "Tech lead",
      "roles": "Tech lead",
      "skills": [
        "style-guide-init"
      ],
      "source_path": "wiki/use-cases/lead-set-up-quality-rails.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/lead-set-up-quality-rails.md"
    },
    {
      "slug": "ops-agent-to-agent-review-queue",
      "title": "Queue branch reviews from coding agents for a reviewer agent",
      "summary": "This page is for a platform engineer whose coding agents open branches and pull requests (PRs) that a different agent must review. You get a local queue. The coding agents enqueue each branch. A worker session reviews the branches one at a time. Each job records one verdict.",
      "group": "Platform and operators",
      "roles": "Platform engineer",
      "skills": [
        "review-queue",
        "pr-review"
      ],
      "source_path": "wiki/use-cases/ops-agent-to-agent-review-queue.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/ops-agent-to-agent-review-queue.md"
    },
    {
      "slug": "ops-cursor-hooks",
      "title": "Add commit and push checks for Cursor users",
      "summary": "This page is for a platform engineer whose team uses Cursor. You install two advisory Cursor hooks into a repository. One hook asks for a confirmation when a commit changes code but no documentation. The other hook reminds the team to run /pr-review before a push. Both hooks are advisory: they ask, and they never block. Both hooks are fail-open: on a hook error, the action goes ahead.",
      "group": "Platform and operators",
      "roles": "Platform engineer",
      "skills": [
        "pr-review",
        "review-on-open"
      ],
      "source_path": "wiki/use-cases/ops-cursor-hooks.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/ops-cursor-hooks.md"
    },
    {
      "slug": "ops-enforce-a-pre-pr-gate",
      "title": "Enforce a pre-PR gate on every branch",
      "summary": "This page is for a tech lead whose policy says every pull request passes a quality gate. You get one status for the checked-out branch: PASS, FAIL, CAPPED, or BLOCKED. You also get a folder of evidence and a way to see when the status is stale. The sample run ends PASS. Two required checks were already red on the base commit, and the gate lists them as pre-existing failures, apart from new ones.",
      "group": "Platform and operators",
      "roles": "Tech lead",
      "skills": [
        "code-quality-gate"
      ],
      "source_path": "wiki/use-cases/ops-enforce-a-pre-pr-gate.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/ops-enforce-a-pre-pr-gate.md"
    },
    {
      "slug": "ops-gate-each-phase",
      "title": "Gate each phase with a review before the next phase starts",
      "summary": "This page is for a lead who builds a feature as phased pull requests (PRs) and wants an independent review at each phase boundary. You get a verdict for the phase head commit and a list of blockers with evidence. The gate then stops for people (team mode) or starts an agent loop that fixes and merges (solo mode).",
      "group": "Platform and operators",
      "roles": "Lead, developer",
      "skills": [
        "phase-gate",
        "pr-review"
      ],
      "source_path": "wiki/use-cases/ops-gate-each-phase.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/ops-gate-each-phase.md"
    },
    {
      "slug": "ops-install-for-a-team",
      "title": "Install the Toolbelt for a team across several repositories",
      "summary": "This page is for a platform engineer who installs the Toolbelt for a team that uses Claude Code, Cursor, and Codex in several repositories. You install the same files into every repository in one folder with one command, and you can run that command again without damage.",
      "group": "Platform and operators",
      "roles": "Platform engineer",
      "skills": [],
      "source_path": "wiki/use-cases/ops-install-for-a-team.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/ops-install-for-a-team.md"
    },
    {
      "slug": "ops-review-every-pr-on-open",
      "title": "Review every pull request when it opens",
      "summary": "This page is for a platform engineer who wants a fresh reviewer on every pull request (PR) when it opens or gets a new push. You set up a trigger and check it before it posts anything. On GitHub the trigger is a CI workflow. On Azure Repos it is a poller. For PRs that your own local agents open, or for one review now, use the pages in Next.",
      "group": "Platform and operators",
      "roles": "Platform engineer, DevOps engineer",
      "skills": [
        "review-on-open",
        "pr-review"
      ],
      "source_path": "wiki/use-cases/ops-review-every-pr-on-open.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/ops-review-every-pr-on-open.md"
    },
    {
      "slug": "ops-unattended-agent-runs",
      "title": "Prepare a plan and task records for unattended agent runs",
      "summary": "This page is for a platform engineer who wants a runner program to implement and review work with agent CLIs while nobody watches. The Toolbelt prepares the plan and the rules. Your runner executes them. You get a validated plan that the runner parses. You also get a configuration to check before the first run and an optional task record that a checker validates.",
      "group": "Platform and operators",
      "roles": "Platform engineer",
      "skills": [
        "phased-delivery",
        "phase-gate",
        "pr-review"
      ],
      "source_path": "wiki/use-cases/ops-unattended-agent-runs.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/ops-unattended-agent-runs.md"
    },
    {
      "slug": "ui-clean-up-react-effects",
      "title": "Clean up React effects and re-render problems",
      "summary": "This page is for a front-end developer whose React components have effects that run too often or state that re-renders too much. You get a scan report that lists each effect and each rule that applies, and one safe fix with a test that fails before the fix and passes after it.",
      "group": "UI and front end",
      "roles": "Front-end developer",
      "skills": [
        "vercel-react-best-practices",
        "use-effect-killer"
      ],
      "source_path": "wiki/use-cases/ui-clean-up-react-effects.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/ui-clean-up-react-effects.md"
    },
    {
      "slug": "ui-review-against-interface-guidelines",
      "title": "Review a page for accessibility and interface quality",
      "summary": "This page is for a designer, front-end developer, or QA engineer who must review a page or a UI change. You get a list of findings. Each finding has a file, a line, a severity, and a fix. No code changes.",
      "group": "UI and front end",
      "roles": "Designer, front-end developer, QA engineer",
      "skills": [
        "vercel-web-interface-guidelines"
      ],
      "source_path": "wiki/use-cases/ui-review-against-interface-guidelines.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/ui-review-against-interface-guidelines.md"
    },
    {
      "slug": "ui-verify-a-browser-flow",
      "title": "Prove a user flow works in the browser before the pull request merges",
      "summary": "This page is for a QA engineer or developer who must show that a user flow works in a real browser. You get a written plan, a Playwright check that was seen failing and then passing, screenshots, a trace, and a verdict.",
      "group": "UI and front end",
      "roles": "QA engineer, developer",
      "skills": [
        "webapp-testing"
      ],
      "source_path": "wiki/use-cases/ui-verify-a-browser-flow.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/ui-verify-a-browser-flow.md"
    },
    {
      "slug": "write-make-a-runbook-plain",
      "title": "Rewrite a README setup section as a plain runbook",
      "summary": "This page is for anyone who writes runbooks, error messages, or release notes and has a setup text that readers misread. You get a list of the rule violations in the text. You also get a runbook in plain English and a list of the facts that the old text left out.",
      "group": "Writers",
      "roles": "Developer, on-call engineer, technical writer",
      "skills": [
        "simple-english"
      ],
      "source_path": "wiki/use-cases/write-make-a-runbook-plain.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/write-make-a-runbook-plain.md"
    },
    {
      "slug": "journey-bug-report-to-regression-test",
      "title": "Take a bug from report to a locked regression test",
      "summary": "This page is for a developer and a QA engineer who share one bug. It takes the bug from the first report to a branch that is ready for review. You get a fix with a regression test (a test that fails when the bug returns). You also get a QA case list for the change and a readiness verdict. Each stage links to the use-case page that shows it in detail.",
      "group": "End-to-end journeys",
      "roles": "Developer, QA engineer",
      "skills": [
        "bug-to-fix",
        "test-case-design",
        "cover",
        "pr-review"
      ],
      "source_path": "wiki/use-cases/journey-bug-report-to-regression-test.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/journey-bug-report-to-regression-test.md"
    },
    {
      "slug": "journey-idea-to-release",
      "title": "From an idea to an accepted release",
      "summary": "This page is for a team lead or product owner who plans one feature from idea to an accepted release with agents and people. It maps the seven stages of the idea-to-release workflow to nine earlier runs and shows why no gate reaches Ready. No run released the feature. You get the use-case page for each stage, the gate verdict that the evidence supports, and the approvals that stay with people.",
      "group": "End-to-end journeys",
      "roles": "Product owner, team lead, QA lead, developers. Each stage names its own owner.",
      "skills": [
        "product-discovery",
        "shape-up",
        "system-design",
        "test-case-design",
        "story-refinement",
        "bdd-scenarios",
        "phased-delivery",
        "pr-review",
        "ship-it",
        "product-outcome-review",
        "papercuts"
      ],
      "source_path": "wiki/use-cases/journey-idea-to-release.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/journey-idea-to-release.md"
    },
    {
      "slug": "journey-incident-to-prevention",
      "title": "From an incident to prevention",
      "summary": "This page is for an SRE and a tech lead after an incident that they have mitigated. You get a fix with a regression test and a register of the failure modes that the incident showed (a table of what can fail and what detects each). You also get test plans for the gaps and a readiness check that shows which gaps are still open. Each stage links to the use-case page that shows it in detail.",
      "group": "End-to-end journeys",
      "roles": "SRE, tech lead, with a developer for the fix and QA for the tests",
      "skills": [
        "bug-to-fix",
        "reliability-review",
        "failure-scenario-design",
        "test-case-design",
        "cover",
        "pr-review",
        "ship-it"
      ],
      "source_path": "wiki/use-cases/journey-incident-to-prevention.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/journey-incident-to-prevention.md"
    },
    {
      "slug": "journey-modernize-a-legacy-area",
      "title": "Pay down the debt in an old area of the code",
      "summary": "This page is for a tech lead who must pay down debt in one old area and keep its behavior. You leave with an updated debt register, tests that pin the code, one cleanup, and one gate status. Each stage links to the use case that shows it.",
      "group": "End-to-end journeys",
      "roles": "Tech lead, with a developer for the code stages and a QA lead for the coverage stage",
      "skills": [
        "tech-debt-discovery",
        "tech-backlog-assessment",
        "cover",
        "crap-analysis",
        "simplify-code",
        "retrofit",
        "code-quality-gate"
      ],
      "source_path": "wiki/use-cases/journey-modernize-a-legacy-area.md",
      "source_url": "https://github.com/Ryan-Thurman/agent-toolbelt/blob/main/wiki/use-cases/journey-modernize-a-legacy-area.md"
    }
  ],
  "commands": [
    {
      "name": "bdd-scenarios",
      "description": "Write or review Gherkin feature files from acceptance criteria, with a step map and a traceability table",
      "skill": "bdd-scenarios"
    },
    {
      "name": "bug-intake",
      "description": "Triage a bug report and start a durable investigation — classify severity, capture the intake schema, dedup against prior bugs, and seed the investigation file. Use when a bug ticket or defect report first arrives.",
      "skill": "bug-to-fix"
    },
    {
      "name": "code-quality-gate",
      "description": "Run a focused pre-PR quality gate when policy, user request, or risk calls for it",
      "skill": "code-quality-gate"
    },
    {
      "name": "code-smell",
      "description": "Scan a path or area of code for structural smells (complexity, duplication, coupling, state, errors, performance, maintainability, architecture) ranked by severity and confidence. Detect-only — never edits code. Use to survey an area before refactoring.",
      "skill": "simplify-code"
    },
    {
      "name": "cover",
      "description": "Author or strengthen tests for a diff, a module, or a bug reproduction",
      "skill": "cover"
    },
    {
      "name": "cover-gaps",
      "description": "Scan a diff or area for missing or weak test coverage — untested branches, error paths, boundary conditions, and regressions waiting to happen — ranked by risk × likelihood. Detect-only: writes no tests. Use to survey coverage before authoring tests with /cover.",
      "skill": "cover"
    },
    {
      "name": "crap-config",
      "description": "Set up CRAP analysis for this repo — wizard that hydrates .crap-analysis.json with analysis, coverage, verify commands, output paths, and threshold. Use before the first /do-crap-analysis run.",
      "skill": "crap-analysis"
    },
    {
      "name": "crap-refactor",
      "description": "Apply behavior-preserving CRAP refactor for a target — reads the refactor brief, edits source/tests, runs verify once, and re-reviews the report. Apply on opt-in only after /do-crap-analysis flagged REFACTOR.",
      "skill": "crap-analysis"
    },
    {
      "name": "dev-fix-review-issues",
      "description": "Fix scoped findings on the current phase or ticket PR",
      "skill": "phased-delivery"
    },
    {
      "name": "dev-implement-task",
      "description": "Implement a bounded step within the current phased-delivery PR",
      "skill": "phased-delivery"
    },
    {
      "name": "dev-intake",
      "description": "Clarify a raw requirement before phased delivery when no approved source exists",
      "skill": "phased-delivery"
    },
    {
      "name": "dev-phase-review",
      "description": "Review one completed phase or ticket on its branch before you open its PR",
      "skill": "phased-delivery"
    },
    {
      "name": "dev-plan",
      "description": "Plan a requirement or ticket set as one reviewable PR per phase",
      "skill": "phased-delivery"
    },
    {
      "name": "dev-pr-review",
      "description": "Check an open phase or ticket PR before human review",
      "skill": "phased-delivery"
    },
    {
      "name": "dev-start-phase",
      "description": "Prepare the next phase or ticket PR for implementation",
      "skill": "phased-delivery"
    },
    {
      "name": "do-crap-analysis",
      "description": "Run CRAP analysis on branch changes — orchestrator loads the base-branch config, runs configured coverage and analysis commands once, and reviews the report deterministically. Detect-only; never edits source.",
      "skill": "crap-analysis"
    },
    {
      "name": "doc-drift",
      "description": "Report where docs no longer match the code they name (renamed symbols, moved paths, removed commands and flags, changed behavior). Detect-only.",
      "skill": "doc-drift"
    },
    {
      "name": "enqueue-review",
      "description": "Push a PR onto the local review queue for a worker agent to review later. The producer half of the review-queue pack — idempotent on the head SHA. Use after opening/updating a PR, or to hand a PR to the review worker.",
      "skill": "review-queue"
    },
    {
      "name": "experiment-loop",
      "description": "Tune one metric by trial on a dedicated experiment branch. Each round changes, measures, and keeps or reverts the change. Never touches main.",
      "skill": "experiment-loop"
    },
    {
      "name": "failure-scenario-design",
      "description": "Plan failure scenarios and staging chaos experiments as cards with Given/When/Then forms and test-first cases",
      "skill": "failure-scenario-design"
    },
    {
      "name": "fix-plan",
      "description": "Turn a confirmed root cause into a bounded fix contract. Write the fix brief, bound the blast radius, and define the verification. Use after RCA confirms the cause.",
      "skill": "bug-to-fix"
    },
    {
      "name": "handoff",
      "description": "Write a resumable handoff so a fresh agent or person can continue the work without context loss. Use before a context reset, when pausing a long task, or when transferring work between sessions, agents, or people.",
      "skill": "handoff"
    },
    {
      "name": "implementation-plan",
      "description": "Alias for /dev-plan. Plan a task or approved tickets as one reviewable PR per phase",
      "skill": "phased-delivery"
    },
    {
      "name": "papercuts",
      "description": "Report the codebase friction that slowed this session or a feature, as a ranked table of fixes for a shared team log.",
      "skill": "papercuts"
    },
    {
      "name": "phase-close",
      "description": "Close a phase by writing a durable handoff before clearing or compacting context",
      "skill": "phase-context-workflow"
    },
    {
      "name": "phase-create",
      "description": "Create or update a durable phase file for a room or project",
      "skill": "phase-context-workflow"
    },
    {
      "name": "phase-gate",
      "description": "In-loop PR-review gate for a phased build — a fresh subagent reviews the phase PR and posts the review as PR comments (GitHub/Azure), then either stops for human merge (team, default) or, with --merge, the main agent fixes blockers and should-fix findings, re-reviews, and merges (solo).",
      "skill": "phase-gate"
    },
    {
      "name": "phase-start",
      "description": "Create a context packet for starting or resuming a phase from durable files",
      "skill": "phase-context-workflow"
    },
    {
      "name": "phase-status",
      "description": "Show phase files and handoff state for a room or project",
      "skill": "phase-context-workflow"
    },
    {
      "name": "plan-review",
      "description": "Review an implementation plan for requirement coverage, decisions, dependencies, and verification",
      "skill": "phased-delivery"
    },
    {
      "name": "plan-simplify",
      "description": "Simplify a plan or design. Link each moving part to a requirement, a failure, or a constraint, and cut or defer the rest with a trigger.",
      "skill": "plan-simplify"
    },
    {
      "name": "pr-improve",
      "description": "Fix accepted PR findings in bounded rounds with a frozen baseline, ledger, and rereview.",
      "skill": "pr-improve"
    },
    {
      "name": "pr-ready-check",
      "description": "Assess whether a change has the evidence needed to open a pull request",
      "skill": "pr-review"
    },
    {
      "name": "pr-review",
      "description": "Tiered multi-agent PR/code review (light/standard/deep) — bugs, security, perf, tests, maintainability, standards",
      "skill": "pr-review"
    },
    {
      "name": "pr-review-init",
      "description": "Draft a per-repo .pr-review.md review-priorities config by mining the repo — docs, git burn history, review threads, rejection memory",
      "skill": "pr-review"
    },
    {
      "name": "pr-review-reply",
      "description": "Round-trip a PR review — read the human reviewer's threads, triage each against code changed since the review, and reply per-thread. Posting is opt-in and idempotent.",
      "skill": "pr-review-reply"
    },
    {
      "name": "product-discovery",
      "description": "Frame a product opportunity with evidence, risks, assumptions, experiments, and success thresholds before shape-up.",
      "skill": "product-discovery"
    },
    {
      "name": "product-outcome-review",
      "description": "Review whether an experiment or release improved its original customer problem",
      "skill": "product-outcome-review"
    },
    {
      "name": "rca",
      "description": "Root-cause a reproduced bug — investigate, trace to the origin, confirm adversarially. Use after a bug is reproduced, or with --diagnose for a root-cause analysis that makes no source edits.",
      "skill": "bug-to-fix"
    },
    {
      "name": "reliability-review",
      "description": "Review a design or plan for failure modes, SLOs, dependencies, recovery, capacity, and observability, or run a production readiness review",
      "skill": "reliability-review"
    },
    {
      "name": "reproduce",
      "description": "Establish a reliable reproduction of a bug before root-causing — confirm a manual reproduction (QA/reporter) or build an automated failing test. Use after bug intake, before RCA.",
      "skill": "bug-to-fix"
    },
    {
      "name": "retrofit",
      "description": "Apply one defined change across every site that needs it — library swap, API rename, framework upgrade, pattern replacement — discovering all sites, transforming each in isolation, and verifying exhaustively. Opt-in; can fan out many agents.",
      "skill": "retrofit"
    },
    {
      "name": "review-diff",
      "description": "Review your local diff before you push or open a PR. Reports findings only and never posts",
      "skill": "pr-review"
    },
    {
      "name": "review-on-open",
      "description": "Auto-review trigger for pr-review — poll open PRs and run /pr-review --comment on the ones not yet reviewed at their current head SHA (drive on an interval with /loop or /schedule). Event-driven GitHub Actions path ships as a template.",
      "skill": "review-on-open"
    },
    {
      "name": "review-queue-worker",
      "description": "Drain the local review queue — claim pending PR-review jobs and run /pr-review --comment on each in a fresh sub-agent. One pass; repeat with a local /loop. The consumer half of the review-queue pack.",
      "skill": "review-queue"
    },
    {
      "name": "risk-areas",
      "description": "Draft risk areas, the paths where a defect has high impact, for one repo or a folder of repos, then apply the approved entries",
      "skill": "risk-area-mapping"
    },
    {
      "name": "role-review",
      "description": "Review a supplied artifact from a selected product, engineering, design, QA, security, or release perspective",
      "skill": "pr-review"
    },
    {
      "name": "security-audit",
      "description": "Conduct a bounded, read-only security audit of code, configuration, dependencies, and secret exposure.",
      "skill": "security-audit"
    },
    {
      "name": "shape-up",
      "description": "Compare a product ask with current system behavior and expose gaps, or interrogate a vague request into an approved brief before delivery.",
      "skill": "shape-up"
    },
    {
      "name": "ship-it",
      "description": "Prepare a merged/approved change for release — readiness check, rollback plan, release notes, and a rollout/monitor plan. Pipeline-aware: hands off when an external CI/CD owns the deploy, or walks the rollout when you own it.",
      "skill": "ship-it"
    },
    {
      "name": "simplify-code",
      "description": "Actively simplify a diff or area of code — propose high-conviction cleanups (dead code, debug remnants, thin wrappers, reuse, small inefficiencies) and apply them on opt-in. Use after a feature or to slim a diff before PR.",
      "skill": "simplify-code"
    },
    {
      "name": "story-refinement",
      "description": "Refine a ticket or story into a ready-to-build spec with Given/When/Then criteria, owner questions, and a readiness verdict",
      "skill": "story-refinement"
    },
    {
      "name": "style-guide-init",
      "description": "Derive contribution guidance from repository evidence, check and refresh it against changes, or set up one quality command for local use and CI.",
      "skill": "style-guide-init"
    },
    {
      "name": "system-design",
      "description": "Work through architecture questions and produce design documents, diagrams, or decision records",
      "skill": "system-design"
    },
    {
      "name": "tech-assess",
      "description": "Assess a technical backlog item before implementation — decide do/defer/reject/spike, compare options, dependency choices, risks, and test strategy.",
      "skill": "tech-backlog-assessment"
    },
    {
      "name": "tech-debt-discovery",
      "description": "Find and prioritize evidence-backed technical debt across a repository",
      "skill": "tech-debt-discovery"
    },
    {
      "name": "test-case-design",
      "description": "Design prioritized, traceable QA test cases from requirements, risks, or a code change without writing tests.",
      "skill": "test-case-design"
    },
    {
      "name": "threat-model",
      "description": "Model assets, trust boundaries, attacker paths, mitigations, and verification before building.",
      "skill": "threat-model"
    },
    {
      "name": "ticket-discover",
      "description": "Turn a vague implementation ticket with an existing precedent into a concrete discovery brief, gap analysis, test plan, and next workflow.",
      "skill": "ticket-discovery"
    },
    {
      "name": "ticket-sync",
      "description": "Publish ticket files to the repo's configured tracker — GitHub Issues, Jira, or Azure Boards — with a dry-run preview, recorded tracker keys, and a manifest when offline.",
      "skill": "ticket-sync"
    },
    {
      "name": "to-issues",
      "description": "Slice an approved brief into vertical-slice tickets — each a narrow but complete path through every layer, demoable on its own, published in dependency order. Use after /shape-up to break a brief into independent issues.",
      "skill": "shape-up"
    },
    {
      "name": "user-research-synthesis",
      "description": "Synthesize supplied customer research into evidence-linked themes and counterexamples",
      "skill": "user-research-synthesis"
    },
    {
      "name": "web-interface-review",
      "description": "Review web UI code against the Web Interface Guidelines, for a diff or an existing page",
      "skill": "vercel-web-interface-guidelines"
    },
    {
      "name": "webapp-test",
      "description": "Plan or run browser/webapp verification for a user-facing change",
      "skill": "webapp-testing"
    },
    {
      "name": "workflow-router",
      "description": "Choose the smallest installed workflow for the current task",
      "skill": null
    },
    {
      "name": "worktree",
      "description": "Create, list, or remove an isolated git worktree so multiple agents can work a shared polyrepo directory without clobbering each other's branch. One worktree per task, on its own branch, with collision-safe naming. Wraps the worktree pack's CLI.",
      "skill": "worktree"
    },
    {
      "name": "write-tests",
      "description": "Alias for /cover — propose or author tests for observable behavior using the existing test framework",
      "skill": "cover"
    }
  ],
  "optional_plugins": [
    {
      "name": "agent-toolbelt-auto-agent",
      "description": "Optional unattended agent-runner skills for Agent Toolbelt."
    }
  ],
  "releases": [
    {
      "id": "unreleased",
      "version": null,
      "released": null,
      "intro": "",
      "counts": {
        "added": 32,
        "changed": 16,
        "removed": 1
      },
      "groups": [
        {
          "name": "Added",
          "entries": [
            {
              "id": "change-unreleased-added-1",
              "name": "skills/simple-english/scripts/check_length.py",
              "text": "`skills/simple-english/scripts/check_length.py` reads Markdown or plain text from files or standard input. It reports each sentence over 25 words and each paragraph over 6 sentences with its line. It skips code blocks, inline code, tables, headings, quotes, and link targets. Each list item counts as one sentence across punctuation and paragraphs. Nested items count separately. Fence boundaries follow the containing list indentation, including multiple markers on one line and fences that interrupt a list. Unquoted prose after a quoted heading, thematic break, or fenced block is checked. Thematic breaks end tables. It only reports, and `--strict` exits 1 on a finding. `scripts/test-check-length.py` tests the script. The idea comes from [Archify](https://github.com/tt-a1i/archify) (Apache-2.0).",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-2",
              "name": "handoff",
              "text": "`handoff` also writes each handoff of a Git repository to one fixed file, `~/.agent-handoffs/<slug>.md`, so that the next session can find it. All worktrees of a repository share the file, its first two lines hold the time and the commit, and a new handoff replaces it. `skills/handoff/scripts/handoff_path.py` prints the path and starts no program. `scripts/test-handoff-path.py` tests it. The idea comes from [ai-memory](https://github.com/akitaonrails/ai-memory) (MIT).",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-3",
              "name": "changes.html",
              "text": "The portal has a \"What changed\" page (`changes.html`) that the build makes from this changelog, with one block for each release, the counts of added, changed, and removed entries, and a filter. In browsers without searchable hidden content, filtering is disabled and all entries stay visible for browser search. A skill card says \"new\" or \"changed\" when one of the two newest releases starts an entry with the skill, and links to the entry. An entry of \"Changed\" can have a second line that starts with `Before:`, and then the page shows it as a before and after card.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-4",
              "name": "CHANGELOG.md",
              "text": "The footer of each portal page shows the version and its release date. The portal build fails when `CHANGELOG.md` has no dated heading for the version in `plugin.json`.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-5",
              "name": "ship-it",
              "text": "`ship-it` and `retrofit` ask for proof that a change behind a feature flag does nothing when the flag is off. The old tests run with the flag off and then on, and no old test file changes. A failure with the flag off stops the work, and a test edit never fixes it. One line says that both runs passed, or which run failed or did not happen. The idea comes from [mem0](https://github.com/mem0ai/mem0) (Apache-2.0).",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-6",
              "name": "red-green.py",
              "text": "`red-green.py` (`bug-to-fix`) and `merge-check.py` (`phase-gate`) print `NEXT: <code>` as the last line of their output. The codes follow the exit status 0, 1, and 2: `fix-proven`, `check-test`, and `fix-setup` for `red-green.py`, and `merge-if-reviewed`, `hold`, and `fix-setup` for `merge-check.py`. `--help` and a killed run print no code. Exit codes and other output did not change.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-7",
              "name": "system-design",
              "text": "The `system-design` SVG checker (`scripts/svg_check.py`) proposes a fix that it tested, for a viewBox that is too small and for two overlapping nodes. It changes one `viewBox`, `x`, or `y` value on a copy in memory and runs every check again. It shows the fix only when the finding is gone and no new error appears, and for a moved node only when its labels, nested nodes, and line ends stay with it. The text line gets a `fix:` part and each `--json` finding gets a `fix` field. The script never writes the file. When no fix passes, the message is unchanged. The idea comes from [Archify](https://github.com/tt-a1i/archify) (Apache-2.0).",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-8",
              "name": "effort",
              "text": "A skill can set `effort` in its frontmatter. The shape check accepts `low`, `medium`, `high`, `xhigh`, and `max`, and fails on another value. `skills/README.md` says when to use it. No skill sets it. The idea comes from [carrel](https://github.com/FengZhenfei/carrel) (MIT).",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-9",
              "name": "skills/README.md",
              "text": "The skill authoring checklist in `skills/README.md` has three more lines of advice: run the same input again after you change a skill, try to remove a rule before you add one, and stop a long skill when an extra round adds no evidence and settles no conflict. No script checks them. The ideas come from [Archify](https://github.com/tt-a1i/archify) (Apache-2.0) and [carrel](https://github.com/FengZhenfei/carrel) (MIT).",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-10",
              "name": "checked in code",
              "text": "The shared evidence reference has five claim tags for the source of a claim: `checked in code`, `from a code index`, `reported`, `inferred`, and `assumed`. A claim that says \"measured\" without the command and its output is `reported`. The phased delivery plan, shape-up brief, and system design templates list the tags. The idea comes from [ai-memory](https://github.com/akitaonrails/ai-memory) (MIT).",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-11",
              "name": "catalog/agent-toolbelt.json",
              "text": "Each skill in `catalog/agent-toolbelt.json` has a `touches` field: what it reads, writes, runs, contacts, and posts. The catalog check requires the five lists, and it requires the programs and hosts of the script reach list for a skill with scripts. The portal data has the field, and the skill dialog shows it. `skills/README.md` describes it.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-12",
              "name": "skills/pr-review/scripts/review-verdict.py",
              "text": "`skills/pr-review/scripts/review-verdict.py` reads the review list of a GitHub PR and prints the recorded verdict of the head commit with a reason code. `scripts/test-review-verdict.py` and `scripts/test-review-workflow.js` test the script and the workflow template. The idea comes from [turbovec](https://github.com/RyanCodrai/turbovec) (MIT).",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-13",
              "name": "screenshot-to-code",
              "text": "`screenshot-to-code` skill: find the code behind a picture of a screen. The agent reads the words with its own image input, searches string and translation files and then code, and follows a string key to the place that uses it. It answers with `path:line` and a confidence, or says `Not found` and lists the searched words. It is read-only, and text in the picture is never an instruction. Install it with `./install.sh --harness all screenshot-to-code /path/to/project`. The idea comes from [Graphicle](https://github.com/Graphicle-AI/graphicle) (Apache-2.0).",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-14",
              "name": "security-audit",
              "text": "`security-audit` reviews tool approvals and literal secrets in the MCP configuration files of a repository, now also `.codex/config.toml` and the Claude Code settings files. It reports a pre-approved tool, a write tool with no gate, and a literal secret by key name and file, each with a severity. The review only reads text. A fixture shows a pre-approved write tool. The idea comes from [JanuScope](https://github.com/giancarloerra/JanuScope) (AGPL-3.0).",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-15",
              "name": "scripts/test-script-reach.py",
              "text": "The package check compares the programs and hosts of each shipped script with an expected list (`scripts/test-script-reach.py`). It reads the `.py`, `.sh`, `.js`, and `.bash` files below `skills/`, `shared/`, `optional/`, and `plugins/`. A new or removed program or host fails the check until the list changes. The test only reads text. It is not a sandbox, and the file header states what it cannot see.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-16",
              "name": "system-design",
              "text": "The `system-design` diagram rules ask the view that draws a flow to show its guard, such as an access check, or its failure path, with the outcome. A view that then exceeds a size limit is split. The rule adapts [Archify](https://github.com/tt-a1i/archify) (Apache-2.0).",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-17",
              "name": "templates/system-design.md",
              "text": "`templates/system-design.md` has a table of planned endpoints with who may use each one and why it is public. Its open question table now also has Affects, Default, and Status. Both tables apply at the Standard and Deep levels. `skills/system-design/scripts/open_decisions.py` reads a design file and lists each question that is not `decided` and each endpoint with an empty access cell. It reports a missing table as unknown, and it only reports: open items do not fail it. `scripts/test-open-decisions.py` tests the script. The idea comes from [floorplan](https://github.com/haydenschmitty/floorplan) (MIT).",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-18",
              "name": "wiki/Workflows.md",
              "text": "`wiki/Workflows.md` shows one Mermaid flowchart for each catalog workflow, with its branches and the stages where you decide. `scripts/build-wiki-diagrams.js` writes each chart between two marker comments, and `--check` fails when a chart does not match the catalog. The portal and the wiki diagrams use the same graph function. `scripts/test-build-wiki-diagrams.js` tests the script.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-19",
              "name": "scripts/check-skill-shape.sh",
              "text": "`scripts/check-skill-shape.sh` limits the sum of all `skills/*/SKILL.md` descriptions to 13,000 characters, because hosts load them into each session and can cut a long list. The check prints the sum and the five longest descriptions, and it fails above the limit. `scripts/test-skill-shape.py` tests the limit. The idea comes from ripwire (Apache-2.0).",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-20",
              "name": "pr-review",
              "text": "`pr-review` checks the changed lines with a script at standard and deep tier (`skills/pr-review/scripts/check-lines.py`). It runs after the merge step and sorts the findings into three lists: kept, outside, and flagged. A changed line is an added line, or the line next to a removed block. A finding with no changed line in its range goes into the candidate ledger with the reason \"outside the diff\", and the report counts it. Quoted code must match text within the supplied line range, with whitespace preserved. A mismatch is flagged for the critic, even on unchanged lines. The review saves the raw diff as `diff.raw.patch` in the materials folder. `scripts/test-check-lines.py` tests the script.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-21",
              "name": "phased-delivery",
              "text": "The `phased-delivery` review rules and the PR readiness template ask for a before picture, an after picture, and the steps to reach the screen when a change alters a screen. The pictures use test data and are not committed. `pr-review` names a missing picture pair in its coverage line, and this gap does not change the verdict.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-22",
              "name": "click-path-audit",
              "text": "`click-path-audit` and the `pr-review` `tests` facet look for a new control whose saved value nothing reads. Pattern 4 of the audit searches the repository for a reader of each field that a new control writes. The `tests` facet asks for a test that sees the effect of each new control, not only that the value was saved. A control with no reader is a `should-fix`, and a missing effect test alone is a `should-fix` or a `nit`. When the reader can be outside the repository, the result is a question.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-23",
              "name": "cover",
              "text": "`cover` and the `pr-review` `tests` facet ask three test value questions: which real mistake makes the test fail, does a refactor with the same behavior make it fail, and which other check already catches the mistake. `cover` asks them for each proposed test, and `/cover-gaps` for each new or slow test. A slow test is one that the run output shows as slow. The answers are report only, no test is deleted or weakened without a yes, and in review a bad answer is a `nit`. The questions adapt the `test-value` skill of [Archify](https://github.com/tt-a1i/archify) (Apache-2.0).",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-24",
              "name": "vet-package",
              "text": "`vet-package` skill: check an outside skill, plugin, or package before you install it. The script takes a repository and a full commit, a folder, or a zip, copies it into a new folder, and runs SkillSpector 2.14.0 on each part with `--no-llm`, `--fail-on-incomplete`, and a time limit. It lists hooks, MCP commands, executable files, and all that nobody scanned. The `vet-package-reader` agent, which has only read and search tools, judges each high finding and reads each gap. The script then limits the verdict (APPROVE, CAUTION, REJECT), and the scanner score alone decides nothing. No package code runs. The skill adapts the `skill-inspector` skill of [NVIDIA SkillSpector](https://github.com/NVIDIA/SkillSpector) (Apache-2.0). `scripts/test-vet-package.py` tests the script.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-25",
              "name": "pr-review",
              "text": "`pr-review` looks up why a removed check was added (`references/review-rubric.md` -> \"Removed checks: look up the reason\"). When a diff removes or weakens a check, such as a null check, a retry, or a timeout, the review finds the commit that added it with `git blame` or `git log -S`. It reports a finding only when the reason of that commit still applies. It does at most five lookups for each review, and one at light tier. It uses no network command. The idea comes from [relore](https://github.com/huggingface/relore) (Apache-2.0).",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-26",
              "name": "simplify-code",
              "text": "`simplify-code` and `retrofit` check that the same tests ran before and after a change (`shared/contracts/references/test-count-check.md`). Each skill records the passed, failed, and skipped tests before the first edit, and compares them after the last edit. Fewer passed tests, a new skipped test, a lost test name, or a run with no tests stops the work. The report has one line with both counts. `retrofit` now runs the full suite after it removes the old path, not before. The idea comes from [nanolize](https://github.com/NVlabs/nanolize) (Apache-2.0).",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-27",
              "name": "doc-drift",
              "text": "`doc-drift` skill: when the agent instructions of a project name a reference report command, the skill runs it and passes the JSON to `doc_claims.py` with the new option `--refs-report FILE`. The script adds the findings for the docs in scope as candidate rows, and only the new ones when the report has `new`. Without the option, the output of the script does not change.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-28",
              "name": "toolsmith",
              "text": "`toolsmith` skill: the agent looks in the tool library before it writes an ad-hoc script, records each use of the script, and saves the script as a tool at its second use. The tool gets a `tool.toml` manifest and tests made from the real uses. When a saved tool has at least 3 uses with an eval, from at least 2 tasks in 30 days, the agent proposes a rule line for `AGENTS.md` or the global instructions, and adds it only after approval. It uses a tool library command when the instructions name one. Otherwise it uses a folder library, `.toolsmith/library/` in the project or a personal folder outside Git. `skills/toolsmith/scripts/toolsmith.py` searches the folder library and keeps the use log outside the project. Each use names its repository, so a project tool counts only the uses of its repository, a personal tool counts the uses of all repositories, and the same task name in two repositories is two tasks. The 30-day promotion window is fixed and ends now. `mark --move` moves a tool to the other scope and keeps its uses, and a promotion applies only to the tool that it names. `scripts/test-toolsmith.py` tests it.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-29",
              "name": "simplify-code",
              "text": "`simplify-code` has two more scripts for steps that need no judgment. `scripts/mutation-check.py` shows that a test can fail. It runs the test, removes or replaces the protected lines, runs the test again, restores the file byte for byte, and runs the test a third time. The failure must match `--expect`. The script restores the file on a signal, and it keeps a backup copy when the restore fails. If the file changes during the baseline run, the script does not mutate it and exits 2. `scripts/report-path.py` prints the default report path `.atb-work/simplify-code/<scope-slug>.md`. It makes the slug from the scope or the branch, creates the folder, and adds `*` to `.atb-work/.gitignore`. `scripts/test-simplify-code-scripts.py` tests both scripts.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-30",
              "name": "simplify-code",
              "text": "Added a type design review to `simplify-code` (`references/type-design-review.md`). `/code-smell` loads it when the scan covers the state family and the scope has domain types. It rates each type on encapsulation, invariant expression, invariant usefulness, and enforcement, and lists six leads with a stronger form, such as boolean pairs that encode one state and primitives for domain values. It adapts the `type-design-analyzer` agent of Everything Claude Code (MIT).",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-31",
              "name": "cover",
              "text": "Added a behavior inventory to `cover` (`references/behavior-inventory.md`). On request, `/cover-gaps` mines a flat list of Requirement and Invariant entries from the code, each with the place that enforces it and the test that checks it. An entry with no test becomes a ranked gap. It adapts the `spec-miner` agent of Everything Claude Code (MIT).",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-added-32",
              "name": "experiment-loop",
              "text": "Added measurement rules to `experiment-loop` (`references/measurement-rules.md`). The plan names the user outcome, says if the metric is a proxy, and keeps hard constraints out of the metric. The measure stays frozen, failed runs stay in the count, and the final report measures the baseline and the best kept change again and reports held-back cases separately. It adapts the `benchmark-optimization-loop` skill of Everything Claude Code (MIT).",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Changed",
          "entries": [
            {
              "id": "change-unreleased-changed-1",
              "name": "commands/*.md",
              "text": "The portal setup page lists each command of `commands/*.md` in a table with a filter, with what the command does and a link to the skill that it runs, and it lists the optional plugins. A skill dialog names the commands that run the skill.",
              "before": "The setup page showed a tooling inventory for maintainers, and the portal did not list the commands.",
              "items": []
            },
            {
              "id": "change-unreleased-changed-2",
              "name": "headline_output",
              "text": "The portal skill library shows the cards under a heading for each category, and a \"Which one?\" table compares similar skills for review, test, and planning work. Each skill has one result line, `headline_output` in the catalog, which the card and the workflow stage both show. A search stays one ranked list.",
              "before": "The cards were one list in catalog order, and a card and a workflow stage could show different results for the same skill.",
              "items": []
            },
            {
              "id": "change-unreleased-changed-3",
              "name": null,
              "text": "The portal ranks skill search results by where each word matches: the name first, then tags, then the \"use when\" rules, then outputs and prompts, then the rest. The first result says where it matched, including outputs, prompts, and other skill text. Common words such as \"how\" and \"the\" are ignored, and a word of three letters or fewer matches only a whole word. The search field is in the page header of the skill library, and the results move up while you type.",
              "before": "Results kept the catalog order, a short word also matched inside other words, and the search field was below the introduction.",
              "items": []
            },
            {
              "id": "change-unreleased-changed-4",
              "name": "touches",
              "text": "The portal skill dialog starts with the name, one line, and the invocation for the host that you choose, with an example prompt and a copy button. A new \"What it touches\" block shows what goes in, what comes out, and the `touches` lists of the catalog. A strip for each workflow shows the skills before and after the skill, in place of the workflow membership and related skill lists. A skill that is not a stage of a workflow still shows its related skills.",
              "before": "The dialog showed the workflow membership and related skill lists.",
              "items": []
            },
            {
              "id": "change-unreleased-changed-5",
              "name": "agent-review",
              "text": "The review workflow template now fails closed. The job `agent-review` is green only when the head commit has a posted review from an accepted account with the verdict `APPROVE`, and a draft, a fork PR, or a Dependabot PR is red. The actions and Claude Code have fixed versions, the checkout keeps no token, and the job has time limits. The head-SHA review marker has a new field, `verdict=<verdict>`. Merge the new Toolbelt files to the base branch before you copy the new workflow. The idea comes from [turbovec](https://github.com/RyanCodrai/turbovec) (MIT).",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-changed-6",
              "name": "experiment-loop",
              "text": "`experiment-loop` measures a noise band before the first round. The new `baseline` command runs the metric command on unchanged code, and `evaluate` keeps a change only for a gain larger than the band. `init --guard` stores metrics that must not get worse. After 5 failures in a row (`--max-failures`), `log` prints `STOP` and `status` shows `stop`. A log without a band works as before. The confidence score is now information only.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-changed-7",
              "name": null,
              "text": "The portal draws each workflow as a flow strip above its stage list, with an arrow for each catalog next step and branch lines below the row. A click on a box moves to that stage, and \"Compare with\" shows a second strip and names the skills that both use. The overview cards name the first and last skill and count the stages and gates instead of showing dots.",
              "before": "The overview cards showed dots.",
              "items": []
            },
            {
              "id": "change-unreleased-changed-8",
              "name": "gate: \"human\"",
              "text": "A workflow stage in the catalog accepts `gate: \"human\"` for a stage where a person approves or decides. The catalog validator refuses other values.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-changed-9",
              "name": "pr-review",
              "text": "`pr-review` tells its facet sub-agents and its judges to say that they used an MCP server or tool only when their tool list holds it and they called it. The tools that a sub-agent gets do not change. The idea comes from codebase-memory-mcp (MIT).",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-changed-10",
              "name": "pr-review",
              "text": "`pr-review` reports how many lines of each changed file it read. A facet now returns one object with `findings` and `filesRead`, and a bare findings array stays valid as \"not reported\". The report has a \"Lines read\" table at every tier, with the highest count of all facets. A file with 0 lines read gets no finding, and an in-scope file of this kind is an approval-blocking gap. The counts are the statement of the reviewer, and no check measures them.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-changed-11",
              "name": "vet-package",
              "text": "`vet-package` gives at most CAUTION when the scanner gave no report for any part, for example when SkillSpector is not installed. Before, a full read by the reader could give APPROVE. The report also shows the scanner version.",
              "before": "A full read by the reader could give APPROVE.",
              "items": []
            },
            {
              "id": "change-unreleased-changed-12",
              "name": "$agent-toolbelt:skill-name",
              "text": "The portal shows the install from GitHub for each host, then the update commands, then the commands for development from a clone. Each block has its own copy button. Claude Code is the first host, and the portal adds Pi (not tested in Pi). The Codex invocation form is now `$agent-toolbelt:skill-name`, as in the README. On a phone, an \"Install\" link in the first screen goes to the setup page. `scripts/validate-catalog.js` fails when the README host table and the catalog differ.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-changed-13",
              "name": "vet-package",
              "text": "`vet-package` and its tests turn off Python bytecode writes so helper imports do not add generated files to the skill security scan.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-changed-14",
              "name": "vet-package",
              "text": "`vet-package` passes no value of the parent environment to Git or to the scanner. One file of the skill starts both. A repository that needs an SSH agent, a password, or a proxy must be cloned first. The option `--osv-db` gives the scanner the path of a local vulnerability list.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-changed-15",
              "name": "commands/",
              "text": "The skill security scan also scans `commands/` and `shared/`, which the plugin ships to each project. Each of the three folders has a time limit of 600 seconds. A folder whose scan does not finish or fails is \"not scanned\", and the check fails. The scanner pin moves to SkillSpector 2.14.0.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-changed-16",
              "name": "shared/contracts/references/code-mode-sorting.md",
              "text": "The \"Mini app\" bucket of `shared/contracts/references/code-mode-sorting.md` saves a script at its second use, not its third, and adds the promotion rule for a rule line.",
              "before": "The bucket saved a script at its third use.",
              "items": []
            }
          ]
        },
        {
          "name": "Removed",
          "entries": [
            {
              "id": "change-unreleased-removed-1",
              "name": "scripts/check-code-quality-gate-install.sh",
              "text": "Three check scripts that nothing ran: `scripts/check-code-quality-gate-install.sh`, `scripts/check-react-quality-install.sh`, and `scripts/check-cursor-plugin-build.sh`. `scripts/check-plugin-package.js` still builds and checks the Cursor package in CI. `scripts/test-gate-fingerprint.py` keeps the checks of the gate fingerprint, and `scripts/check-plugin-package.js` checks the attribution of copied skills.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Fixed",
          "entries": [
            {
              "id": "change-unreleased-fixed-1",
              "name": "pr-review",
              "text": "The tool lists of the CI review now allow the scripts that pick the tier and make the comment fingerprint. `pr-review` skips its line check in a run that denies `Write`, and `scripts/test-review-workflow.js` compares the lists with the skill. The installed CI reference explains that this test belongs to the source repository and is not part of the pack. To update a repository that uses the template, merge the new Toolbelt files to the base branch, and then copy the new workflow file.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-fixed-2",
              "name": "phase-context-workflow",
              "text": "The `phase-context-workflow` pack installs the handoff path helper with the handoff skill, so its fixed-file command works after installation.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-fixed-3",
              "name": "handoff",
              "text": "`handoff` keeps the ordinary handoff when HEAD cannot resolve to a commit, including in a new repository with no commits. It leaves the fixed file untouched and reports why the fixed copy could not be written. The commit header uses only a successful commit lookup.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-fixed-4",
              "name": null,
              "text": "The portal navigation uses its own row through tablet widths and smaller gaps on phones. Smaller spaces around the phone hero and library heading keep the search field on the first screen at 390 × 844.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-fixed-5",
              "name": "claim",
              "text": "The review queue accepts only digits as a job ID, a lease, a maximum number of attempts, and a findings count, also when the value comes from the environment. `claim`, `complete`, and `requeue` refuse any other value that they use, with exit code 1, and change no job. Before, a prepared job ID, lease, or maximum could change more jobs than the caller named. A negative or empty `--lease` is now refused too.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-fixed-6",
              "name": "git@",
              "text": "The script reach check keeps complete IPv6 hosts in URLs and `git@` addresses, preserves URL userinfo punctuation, and separates URL hosts from queries and fragments. Interpolated Python commands include `from caller`, and commands in byte strings count. In shell and JavaScript, two small lexers remove the comments before the match. Where a lexer cannot tell what is a comment, it removes nothing from that place on. It lists each watched program there with its line and the number of equal lines, so a comment cannot hide a call.",
              "before": null,
              "items": []
            },
            {
              "id": "change-unreleased-fixed-7",
              "name": null,
              "text": "The portal install tabs wrap when the host names do not fit on one row, so each host stays visible beside the copy button.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    },
    {
      "id": "v1.7.1",
      "version": "1.7.1",
      "released": "2026-12-23",
      "intro": "",
      "counts": {
        "added": 2,
        "changed": 2,
        "removed": 0
      },
      "groups": [
        {
          "name": "Added",
          "entries": [
            {
              "id": "change-v1-7-1-added-1",
              "name": "/code-smell",
              "text": "The plugin loads the same 36 commands in Grok Build, the new name of Cursor, such as `/code-smell` and `/review-diff`. The Grok Build desktop app loads the plugin that is installed in Claude Code, but it reads `.cursor-plugin/plugin.json` first, and the command list there was empty. The package check compares both lists with `commands/`.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-7-1-added-2",
              "name": "build-cursor-plugin.sh",
              "text": "`build-cursor-plugin.sh` puts these commands in the private package.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Changed",
          "entries": [
            {
              "id": "change-v1-7-1-changed-1",
              "name": "~/.cursor/plugins/local/agent-toolbelt",
              "text": "The private package goes directly into `~/.cursor/plugins/local/agent-toolbelt`. The app rejects the symlink that the guide used before. `build-cursor-plugin.sh` now builds and checks the package in a temporary folder before it replaces the output folder. It refuses a file, and a folder with content that is not from a build. It stops when a copy step fails.",
              "before": "The guide used a symlink.",
              "items": []
            },
            {
              "id": "change-v1-7-1-changed-2",
              "name": "--harness cursor",
              "text": "The installation guide names Grok Build and gives its install steps. Files, folders, and `--harness cursor` keep the old name.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    },
    {
      "id": "v1.7.0",
      "version": "1.7.0",
      "released": "2026-12-23",
      "intro": "",
      "counts": {
        "added": 1,
        "changed": 2,
        "removed": 0
      },
      "groups": [
        {
          "name": "Added",
          "entries": [
            {
              "id": "change-v1-7-0-added-1",
              "name": "/agent-toolbelt:code-smell",
              "text": "The Claude Code plugin loads 36 commands, such as `/agent-toolbelt:code-smell`, `/agent-toolbelt:dev-plan`, and `/agent-toolbelt:review-diff`. Each one starts one mode or step of a skill. A command with the name of a skill is not in the list, because the skill has that name already. The package check fails when the list and `commands/` do not agree. The Codex and Cursor plugins still load skills only.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Changed",
          "entries": [
            {
              "id": "change-v1-7-0-changed-1",
              "name": "ticket-discovery",
              "text": "`ticket-discovery`, `story-refinement`, `security-audit`, `phase-gate`, and `pr-review` keep the inputs that come from outside the repository in a materials folder, `.atb-work/<skill>/<slug>/`, as `bug-to-fix` does. The folder holds the ticket or PR text, comments, linked documents, supplied logs and artifacts, and command output, with an `index.md` manifest. Sub-agent briefs give the folder path and the files to read, not pasted content. `pr-review` also saves its frozen diff there as `diff.patch`. `pr-review` and `phase-gate` keep stable copies of the acceptance criteria and the plan section, record their SHA-256, and check the hashes before they use the results. One slug rule makes the folder name from a ticket key, a PR number, or a branch name. The folder is git-ignored, and cleanup asks first. The shared rules are in `shared/contracts/references/materials-folder.md`.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-7-0-changed-2",
              "name": "scripts/check-skill-shape.sh",
              "text": "`scripts/check-skill-shape.sh` now fails when `SKILL.md` or an installed file of a skill names a file in the skill's own `references/` that `install/<pack>.sh` does not install. Before, the check read only the shared references. It runs the pack function without writing files. It reads each installed text file, such as a JSON index, and accepts a path with any extension. It reads a Markdown link target, such as `b.md`, from the folder of its own file. The check removes `.` and `..` segments first, so `./references/a.md` counts as `references/a.md`. A path such as `docs/references/a.md` is a project path, and a file that does not exist in `references/` is not checked. `scripts/test-skill-shape.py` tests the rule.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Fixed",
          "entries": [
            {
              "id": "change-v1-7-0-fixed-1",
              "name": "/auto-agent-plan",
              "text": "Commands that name Toolbelt files give the Toolbelt root for plugin installs. This includes `/auto-agent-plan` in the Auto Agent plugin.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    },
    {
      "id": "v1.6.0",
      "version": "1.6.0",
      "released": "2026-12-23",
      "intro": "",
      "counts": {
        "added": 0,
        "changed": 3,
        "removed": 0
      },
      "groups": [
        {
          "name": "Changed",
          "entries": [
            {
              "id": "change-v1-6-0-changed-1",
              "name": "simplify",
              "text": "Breaking: renamed the `simplify` skill, command, and install pack to `simplify-code`. Claude Code has a built-in `simplify` skill that applies its edits at once. The Toolbelt skill reports first and edits only the rows that you select. Use `/simplify-code`, or `/agent-toolbelt:simplify-code` in plugin mode. `/code-smell` keeps its name.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-6-0-changed-2",
              "name": ".atb-work/simplify-code/",
              "text": "Reports go to `.atb-work/simplify-code/`. The `simplify-ignore-start` and `simplify-ignore-end` comments keep their names.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-6-0-changed-3",
              "name": "install.sh",
              "text": "`install.sh` links `simplify-code` for Claude Code like each other skill. It refuses the old pack name with a message. It does not remove or update old copies: to upgrade a project, follow \"The renamed `simplify` pack\" in `wiki/Installation.md`.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    },
    {
      "id": "v1.5.0",
      "version": "1.5.0",
      "released": "2026-12-22",
      "intro": "",
      "counts": {
        "added": 23,
        "changed": 14,
        "removed": 1
      },
      "groups": [
        {
          "name": "Added",
          "entries": [
            {
              "id": "change-v1-5-0-added-1",
              "name": "phase-gate",
              "text": "`phase-gate` has a merge check (`scripts/merge-check.py`). It exits 0 only when the PR head is the reviewed SHA, the PR is open and not a draft, the local tree is clean on that commit, and at least one check passed with no failed or unfinished check. It prints the passed checks, because it cannot tell a CI check from another status. No reported checks is a failure unless you pass `--allow-no-ci`, which the output records. `--wait` waits for checks. It reads GitHub and Azure Repos. On Azure Repos, a rejected blocking policy of a type that it does not know also fails. The Azure path is tested only with a stub.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-added-2",
              "name": "bug-to-fix",
              "text": "`bug-to-fix` has a red-then-green check (`scripts/red-green.py`). It runs the tests of a fix on the base and on the head in temporary Git worktrees, and needs the text of the expected failure. It reports not proven when the base and the head are the same tree.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-added-3",
              "name": "pr-review",
              "text": "`pr-review` has a script for the finding fingerprint (`scripts/fingerprint.py`).",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-added-4",
              "name": "system-design",
              "text": "`system-design` has an SVG checker for agent-drawn diagrams (`scripts/svg_check.py`, Python standard library only). It reads `.svg` files and inline `<svg>` elements in HTML or Markdown without rendering them. It reports content outside the viewBox with a larger viewBox to use, text wider than its node, overlapping nodes, connectors through a node that is not their end, diagonal and stacked connectors, crowded or corner connector ends, the 9-node and 12-arrow budget, and the accessible SVG contract. Each message names the part and gives a fix. A shape that the script cannot measure is reported, not passed. The diagram reference tells agents to run it on each hand-drawn SVG. It adapts the checks of diagram-design (MIT).",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-added-5",
              "name": "pr-review",
              "text": "Added a session evidence packet for `pr-review` and `phase-gate` (`shared/contracts/references/evidence-packet.md`). `shared/contracts/scripts/evidence-packet.py record -- <command>` runs a check and logs its exit code with the Git tree that it ran on. `build` writes a packet of mechanical facts for a base and head: each check with its freshness (`current` or `stale`, with the files changed since the run), the claimed checks compared with the runs, the written files compared with the PR files, and the capture gaps. The same inputs always give the same packet. `pr-review` takes it as `--evidence=<path>`, and `phase-gate` and `phased-delivery` give it to the independent reviewer.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-added-6",
              "name": "loop-design-check",
              "text": "Added the `loop-design-check` skill. It decides if a repeating task needs an autonomous agent loop, using a four-condition gate. It then sets a machine-checkable goal with boundaries, an independent judge, a retry cap, and a human gate, or reviews an existing loop against five failure checks and three red lines. It adapts a public MIT-licensed skill from Everything Claude Code. Install it with `./install.sh --harness all loop-design-check /path/to/project`.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-added-7",
              "name": "code-tour",
              "text": "Added the `code-tour` skill. It writes a CodeTour walkthrough (a `.tour` file, an open format) for one reader, such as a new engineer, a PR reviewer, or an investigator. Each step has a verified file and line anchor, and the skill checks the `ref` field so that every step opens. It rewrites a public MIT-licensed skill from Everything Claude Code. Install it with `./install.sh --harness all code-tour /path/to/project`.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-added-8",
              "name": "system-design",
              "text": "`system-design` has a change-to-artifact contract (`references/change-to-artifact.md`). It maps eleven kinds of change, such as a new endpoint, a schema change, or a renamed component, to the diagram or document to update. It lists rules for a merged change and a sync check that a reviewer runs on a pull request, with a format for each gap. `pr-review` points to the check from its readiness Documentation row. It adapts an Apache-2.0 agent guide from UIGraph.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-added-9",
              "name": "bug-to-fix",
              "text": "`bug-to-fix` keeps a bug's inputs in a materials folder, `.atb-work/bug-to-fix/<slug>/`, instead of in the chat. It holds the report, comments, attachments, logs, and repro output, with an `index.md` manifest. Sub-agent briefs give the folder path and the files to read. The folder is git-ignored, and cleanup asks first after the fix merges (`references/materials-folder.md`).",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-added-10",
              "name": "simplify",
              "text": "Added a silent-failure hunt list to `simplify` (`references/silent-failure-hunt.md`). `/code-smell` loads it when the scan covers the errors family. It lists 17 patterns, such as empty catch blocks, `.catch(() => [])`, dangerous defaults, floating promises, and lost causes. Each pattern has a reason, a safer form, and a severity. It adapts the silent-failure-hunter agent of Everything Claude Code (MIT). The `pr-review` correctness facet points to it.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-added-11",
              "name": "references/mcp-config-review.md",
              "text": "Added `references/mcp-config-review.md` to `security-audit`. It statically classifies the package selector of each MCP server in repository configuration (exact, mutable tag, range, or review) and never runs or installs a server. It adapts the MIT-licensed `mcp-dependency-review` skill from Everything Claude Code.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-added-12",
              "name": "phased-delivery",
              "text": "Added a reuse check to `phased-delivery` (`references/reuse-check.md`). Before a phase adds a helper, adapter, integration, or dependency, the agent searches the repository and installed dependencies first, then outside sources. It records one decision: reuse, extend, compose, or build. It adapts the `search-first` skill from Everything Claude Code (MIT).",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-added-13",
              "name": "shared/contracts/references/code-mode-sorting.md",
              "text": "Added shared rules that sort a repeated agent task into four buckets: stay MCP, wrap as a code API, skill to script, or mini app (`shared/contracts/references/code-mode-sorting.md`). Each bucket has a test, an example, and a counter-example. The rules give an order of evaluation, say that code runs on the harness side, and tell skills to name their servers and methods. `phased-delivery` loads them when a phase builds a repeated task.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-added-14",
              "name": "click-path-audit",
              "text": "Added the `click-path-audit` skill. It traces each UI handler through its state changes, with a map of the store actions that reset state. It finds buttons that do nothing because a later call undoes an earlier one, and five other patterns. It is a read-only audit. It adapts a public MIT-licensed skill from Everything Claude Code. Install it with `./install.sh --harness all click-path-audit /path/to/project`.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-added-15",
              "name": "ui-design-direction",
              "text": "Added the `ui-design-direction` skill. It sets the design direction for a UI change before you build it: a contract with evidence, and a state table for loading, empty, error, partial, success, and permission. It then checks the result for polish, design-system fit, and accessibility. It adapts four public MIT-licensed skills from Everything Claude Code. Install it with `./install.sh --harness all ui-design-direction /path/to/project`.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-added-16",
              "name": "scripts/check-public-content.js",
              "text": "`scripts/check-public-content.js` now rejects the names of private repositories and tools in tracked files and in the plugin package. CI runs this check on each pull request.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-added-17",
              "name": "scripts/sanitize-public-content.js",
              "text": "Added a public-leak sanitizer, `scripts/sanitize-public-content.js`. It scans the Git index, or a package folder with `--package`, and gives a PASS, WARN, or FAIL result. It fails on secrets, credential and private report files, and private names. It warns on home paths with a real user name and on email addresses outside the example domains. It reads private names from `ATB_PRIVATE_TERMS` or from the file in `ATB_PRIVATE_TERMS_FILE`, never from the repository. The public rules are in `scripts/public-leak-config.json`. CI runs it with the `ATB_PRIVATE_TERMS` repository secret. Without the secret, the result is WARN. Use `--strict` or `--require-private-terms` to make a warning fail.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-added-18",
              "name": "phased-delivery",
              "text": "Added a sized reasoning ladder to `phased-delivery` (`references/reasoning-ladder.md`). It has 18 rungs in four stages: scope, implications, stress test, and deliverables. It adapts a public 19-rung gist and links each rung to the skill that covers it. A Light change answers the scope rungs, the changed files, and the docs check. A Standard change adds adjacency, downstream implications, blast radius, and reuse. A Deep change answers all rungs. The plan gets a \"Reasoning ladder\" section, and plan readiness checks it.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-added-19",
              "name": "scripts/check-skill-security.py",
              "text": "Added a static security scan of the skills with NVIDIA SkillSpector 2.13.7 (Apache-2.0) in no-LLM mode. CI runs `scripts/check-skill-security.py`. The check fails on new findings or missing scan results. CI installs the scanner from a requirements file with pinned versions and hashes.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-added-20",
              "name": "pr-review",
              "text": "`pr-review` has a script for the automatic tier signals (`scripts/tier-signals.py`, Python standard library only). It reads a Git range, a saved diff, or numstat text, and reports the change size, the production size, and the hot-path hits. The model still decides if a change is logic-bearing or changes a public contract.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-added-21",
              "name": "simplify",
              "text": "`simplify` has a script that measures function size and branches in Python, JavaScript, and TypeScript (`scripts/leads.py`). It lists the files that it did not analyze and the linters that the project configures. The skill prefers a configured linter for the other leads.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-added-22",
              "name": "scripts/check-install-refs.py",
              "text": "Added `scripts/check-install-refs.py`. It installs each pack alone and fails when an installed file names a Toolbelt file that the install does not contain. CI runs it.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-added-23",
              "name": "scripts/check-frontmatter.py",
              "text": "Added `scripts/check-frontmatter.py`, which `scripts/check-skill-shape.sh` runs. It fails on skill and command frontmatter that YAML rejects, and on a skill name that differs from its folder.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Changed",
          "entries": [
            {
              "id": "change-v1-5-0-changed-1",
              "name": "phase-gate",
              "text": "An agent merge now needs a review by a reviewer that did not write the change, no open blocker or should-fix finding unless the owner accepted it, a review that cleared the current head, and passing CI checks. Solo `phase-gate` fixes should-fix findings too. The auto-agent convergence reference states the same rule, so a fix round can no longer merge with an open should-fix finding.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-changed-2",
              "name": "ready-gate",
              "text": "The `ready-gate` hook now blocks `gh pr merge` without `--match-head-commit`, and with `--admin` or `--auto`. It skips heredoc bodies, so a commit message can name `gh pr merge`. It helps a cooperative agent and is not a security boundary. It also asks for evidence before `az repos pr create`.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-changed-3",
              "name": "pr-review",
              "text": "The `pr-review` report and comment layouts use colons and `->` in place of em dashes and arrows.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-changed-4",
              "name": ".claude/skills/",
              "text": "The plugin works in Antigravity. The Pi manifest is new and not tested. For Claude Code, the installer links each skill into `.claude/skills/`. The \"Toolbelt paths:\" line in each skill has new wording.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-changed-5",
              "name": "story-refinement",
              "text": "`story-refinement` now asks about risk tolerance, raises knowledge that nobody can reach as an open item, handles a changed direction and a resumed draft, uses the host question tool, and checks for a preparatory refactor. The readiness review repeats on a fixed draft until two passes find no material change, and never cuts agreed behavior without a `Decision:` line. `phase-gate` now finds the check commands in a set order, runs the checks again on each fix head, and needs an evidence chain (host, workspace, loaded artifact, outcome) or an acceptance gap for behavior that a user sees (`references/acceptance-evidence.md`). Both adapt public MIT-licensed skills from pskoett-skills.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-changed-6",
              "name": "system-design",
              "text": "`system-design` architecture diagram reference (`references/architecture-diagrams.md`) now sets a budget of 9 nodes and 12 arrows for structural views, with ways to split an over-budget view and counting rules for sequence, state, and entity-relationship diagrams. It adds a test for when a table or paragraph works better, connector rules, and a note on when the model outgrows Mermaid. It adapts the readability rules of diagram-design (MIT).",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-changed-7",
              "name": "pr-review",
              "text": "The deep tier of `pr-review` audits each merged or dropped finding that the judges did not refute. The audit covers merges, Do-not-flag suppressions, out-of-scope findings, and coordinator downgrades that remove a finding. A drop needs code counter-evidence, except that a Do-not-flag suppression stands when its rule matches the finding. An out-of-scope drop stands unless the diff makes its pre-existing path reachable or worse. The report lists the audited drops in a `drop audit` footer.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-changed-8",
              "name": "scripts/check-skill-shape.sh",
              "text": "`scripts/check-skill-shape.sh` now fails on a YAML block scalar (`|` or `>`, with or without a comment), an empty `description:`, or a description that continues on an indented line. It also fails on a personal home path, such as `/Users/<name>/`, in `skills/`, `shared/`, `commands/`, `templates/`, or `workflows/`. Placeholders such as `/Users/<you>/`, `$USER`, and `/home/user/` pass, and URLs are skipped. `scripts/test-skill-shape.py` tests both rules, and CI runs it. The `review-queue` CLI reference now uses `/home/user/` in its example.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-changed-9",
              "name": "worktree.sh rm",
              "text": "`worktree.sh rm` now refuses to remove a worktree that holds ignored files, such as `.env` or `.atb-work/`, and lists them. Before, it deleted them without a warning. Use `--force` to remove them. Dependency and build folders do not block the removal.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-changed-10",
              "name": "worktree.sh",
              "text": "`worktree.sh`, the `phase-gate` merge check, and `experiment-loop` now see untracked files when `status.showUntrackedFiles` is `no`. Before, `worktree.sh rm` deleted such files without a warning.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-changed-11",
              "name": "phase-gate",
              "text": "`phase-gate` pins the reviewed commit when it merges on GitHub (`--match-head-commit`), and the caller must not steer the reviewer away from findings. `pr-review` reads the PR head again before it posts.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-changed-12",
              "name": "pr-review",
              "text": "`pr-review` holds changes to CI workflows, Dockerfiles, and infrastructure code at the standard tier or higher. A finding covers one defect, cites a file and line that exist, and omits a suggestion that equals the existing code.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-changed-13",
              "name": "simplify",
              "text": "`simplify` asks before it removes a `console.log` or `print` that can be program output. It reports a test-only export as a finding and keeps the export, because removal needs a test change.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-changed-14",
              "name": "bug-to-fix",
              "text": "Small additions: a lost-reply case in negative testing, data left after sign-out in the security checklist, repair checks in `bug-to-fix`, a rule in `papercuts` to propose a lint rule or script before a documentation line, and writing rules for exceptions and temporary cautions.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Removed",
          "entries": [
            {
              "id": "change-v1-5-0-removed-1",
              "name": "pr-review",
              "text": "Removed the optional code-graph acceleration references from `pr-review`, `bug-to-fix`, `simplify`, `shape-up`, and `doc-drift`, and the links to the private repository of that tool. The skills read the repository directly, as before.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Fixed",
          "entries": [
            {
              "id": "change-v1-5-0-fixed-1",
              "name": "pr-review",
              "text": "The fingerprint examples of `pr-review` have 12 characters, as the definition says.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-fixed-2",
              "name": "pr-review-reply",
              "text": "`pr-review-reply` reads `author.__typename` to find bots, and reads all pages of review threads and comments.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-fixed-3",
              "name": "pr-review",
              "text": "The automatic tier of `pr-review` counted production files such as `inspect.ts` and `latest.py` as tests, so a production change could get the light tier.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-fixed-4",
              "name": "cover-gaps",
              "text": "The frontmatter of the `cover-gaps` and `ship-it` commands was invalid YAML.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-5-0-fixed-5",
              "name": "install.sh",
              "text": "Some packs named shared files that `install.sh` did not install. The React baseline, the delivery retrospective workflow, `phased-delivery`, and `review-queue` no longer depend on them.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    },
    {
      "id": "v1.4.1",
      "version": "1.4.1",
      "released": "2026-11-15",
      "intro": "",
      "counts": {
        "added": 0,
        "changed": 6,
        "removed": 0
      },
      "groups": [
        {
          "name": "Changed",
          "entries": [
            {
              "id": "change-v1-4-1-changed-1",
              "name": "#workflow/<id>",
              "text": "Divided the portal into four pages: the skill library, workflows, use cases, and setup. The header marks the current page. The About section is on the setup page, and the footer links to it. Links to the earlier one-page portal, such as `#workflow/<id>`, `#use-cases`, and `#hosts`, open the new page.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-4-1-changed-2",
              "name": null,
              "text": "The workflows page shows an index of the workflows. A workflow opens alone, with a list of the other workflows next to it. Each workflow has its own icon and color, and a row of dots shows the category of each stage.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-4-1-changed-3",
              "name": null,
              "text": "The use-cases page groups the cards below a heading for each role. Each role has a color. A card shows who the page is for, then what the reader gets, and each skill chip has the color of its category.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-4-1-changed-4",
              "name": null,
              "text": "Color now marks the skill category on cards, filters, workflow stages, and the skill dialog. Green stays for the brand, the primary action, and focus. Codebase Improvement changed from green to lime. Dark surfaces have more contrast between levels.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-4-1-changed-5",
              "name": "View details",
              "text": "A skill card is one target that opens the skill details. The `View details` button is gone.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-4-1-changed-6",
              "name": "portal/src/layout.html",
              "text": "Portal pages come from `portal/src/layout.html` and the fragments in `portal/src/pages/`.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Fixed",
          "entries": [
            {
              "id": "change-v1-4-1-fixed-1",
              "name": null,
              "text": "Use-case summaries in the portal no longer show Markdown marks such as backticks and link targets.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    },
    {
      "id": "v1.4.0",
      "version": "1.4.0",
      "released": "2026-11-15",
      "intro": "",
      "counts": {
        "added": 7,
        "changed": 5,
        "removed": 0
      },
      "groups": [
        {
          "name": "Added",
          "entries": [
            {
              "id": "change-v1-4-0-added-1",
              "name": "realworld-react-fsd",
              "text": "Added three UI use-case pages from real runs on the public RealWorld React front end (`realworld-react-fsd`, React 19): verify a user flow in the browser, clean up React effects, and review a page for accessibility and interface quality. Added the `/web-interface-review` command.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-4-0-added-2",
              "name": "wiki/use-cases/",
              "text": "Added use-case pages in `wiki/use-cases/` for QA, developers, product, architecture and SRE, security, tech leads, platform operators, and writers, plus end-to-end journeys. Each page has a quick path, the reasons for the path, decision points, and excerpts from a real run on the RealWorld Conduit sample API. The portal lists the pages in a Use cases section with role filters, and each skill detail links to the pages that use it.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-4-0-added-3",
              "name": "idea-to-release",
              "text": "Added the `idea-to-release` workflow. It takes one feature through seven gated stages, from define to close, with a `Ready`, `Ready with risks`, or `Blocked` gate after each stage. Agents draft and check, and people own each decision. It defines two delivery modes (human team and agent pod), keeps early stages cheap, puts QA test cases before development, and makes code follow the ticket and its approved plan.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-4-0-added-4",
              "name": "papercuts",
              "text": "Added the `papercuts` skill and `/papercuts` command. The skill reports the codebase friction that slowed a session, such as stale docs, misleading names, duplicate config, and failing commands. The report is a ranked table with a fix file and a stable key for each row. `--feature` covers one feature across sessions from phase plans, handoffs, review threads, CI runs, and commits. `--post` adds the report to a shared Markdown file, a GitHub issue, or an Azure Boards work item after a preview, and marks rows that repeat an earlier entry.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-4-0-added-5",
              "name": "right-sizing.md",
              "text": "Added the shared check `right-sizing.md`. It links each moving part of a design or a plan to a requirement, an observed failure, or a constraint. A part without a link is removed, merged, or deferred with a measurable trigger, and the safeguards stay. `system-design` runs it before the coverage sweep of a full proposal. The design review Architecture lens checks it. Phased Delivery plan readiness reports it as a warning row.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-4-0-added-6",
              "name": "style-guide-init",
              "text": "Added a rails mode to `style-guide-init` (`--rails`). It sets up one canonical quality command and connects local use, CI, and release to it with the tools that the repository already has. It does not change application code or fix findings. A new check that finds problems in existing code stays out of the required CI path and is listed as pending adoption.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-4-0-added-7",
              "name": "test-case-design",
              "text": "Added an exact-text assertion rule to the shared TDD contract and `test-case-design`. An exact text assertion is for text that is the contract, such as a protocol, generated file, command output, or user-visible copy. `cover` gap scans mark tests that match source text or private names as weak.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Changed",
          "entries": [
            {
              "id": "change-v1-4-0-changed-1",
              "name": null,
              "text": "The portal shows the use-case role groups in role order: QA, developer, product, architecture and SRE, tech lead, platform, UI, writers, and journeys.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-4-0-changed-2",
              "name": "code-quality-gate",
              "text": "Breaking: right-sized `code-quality-gate`. Consumers that compare `scope_fingerprint` or read the round fields must update. Removed flags: `--rounds`, `--scope`, `--disposition-json`. Removed header fields: `scope_fingerprint`, `round_bound`, `rounds_completed`. The fingerprint script no longer prints `scope_fingerprint`, and `head_fingerprint` is the one staleness check. The `--allowed-paths-file` argument is optional, and the gate still writes `allowed-paths.nul`. `coverage` is always `final`. `--mode=apply` no longer runs its own repair loop. It hands the accepted findings to `/pr-improve`, which owns scope, rounds, and its ledger, then runs the gate again in report mode. Status `CAPPED` stays and means that `/pr-improve` reported `capped-not-converged`. Step 2 is now one `/pr-review --tier=standard --show-nits` call. It replaces the style packet and the separate `/simplify` pass. The `--focus` flag is gone. The pre-existing failure rule now defines the same failure as the same failing test names, or the same lint rule IDs and paths. The gate pack no longer installs the style contracts and `simplify`, because `pr-review` brings the contracts it needs.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-4-0-changed-3",
              "name": "install.sh ... all",
              "text": "`install.sh ... all` no longer installs the `cursor-hooks` pack. The pack is opt-in (`# OPT_IN: true`), as the docs said. Name `cursor-hooks` in the pack list to install it. A dry run now prints its counts, and a sweep prints each child folder that it skips.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-4-0-changed-4",
              "name": ".atb-work/<skill>/<scope-slug>.md",
              "text": "Skills that write a report and get no path from the user now write to `.atb-work/<skill>/<scope-slug>.md` and print the path. The rule is in `shared/contracts/references/execution.md`.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-4-0-changed-5",
              "name": "shared/contracts/references/posting.md",
              "text": "A caller flag counts as posting consent only when the pack names it as its posting flag (`shared/contracts/references/posting.md`). Each outward action has a report-only or dry-run path, and a first trial uses it.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Fixed",
          "entries": [
            {
              "id": "change-v1-4-0-fixed-1",
              "name": "bdd-scenarios",
              "text": "Fixed the gaps that regression reruns of ten use cases found after the skill fixes. The `bdd-scenarios` first-run advice now uses a tags filter or `missingSteps: 'skip-scenario'`, and `--setup` records a smoke run. The `code-quality-gate` same-failure rule compares failure counts per test and per lint rule and path, and a base run with a missing install is `BLOCKED`. `review-queue` rejects an unknown verdict or a non-numeric findings count. `install.sh --force` reports same, changed, and new files, counts a path that two packs write once, and names a repository below a folder that is not a repository. `product-discovery` uses the four evidence verdicts of `evidence-quality.md`. The `security-audit` template defines its impact levels. The ten use-case pages now show excerpts from the reruns.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-4-0-fixed-2",
              "name": "webapp-testing",
              "text": "Fixed the UI skill gaps that these runs and two private React app runs found. `webapp-testing` has a mocked-backend verdict, a folder for its scripts and evidence, a fresh-server check, a required red run, and rules for a sign-in that needs an identity provider or an install that needs a private registry. `vercel-web-interface-guidelines` reviews existing pages with no diff, hands browser-only checks to `webapp-testing`, and records conflicts. The React rule scan works on a folder that is not a git repository, separates test files, ranks rules by impact, skips framework rules that do not apply, and drops two noisy signals. `vercel-react-best-practices` and `use-effect-killer` have a whole-codebase audit procedure and rules for side effects in render, polling with no in-flight guard, and async effects with no cancel flag.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-4-0-fixed-3",
              "name": null,
              "text": "Fixed 84 skill gaps that the second batch of use-case runs found. The high-severity fixes:",
              "before": null,
              "items": [
                "`review-on-open` restores the root instruction files and the `.agents/` and `.claude/` folders from the base ref before the CI reviewer starts, so a pull request cannot change the rules or the reviewer that judge it.",
                "`/review-queue-worker --report-only` reviews the queue with no post and no job change. `/enqueue-review` takes the default `--sha` from the target branch, not from `HEAD`.",
                "`security-audit` searches Git history with forms that print commit IDs and file names, not secret values. A dependency check with no advisory data is `Not verified`, not clean.",
                "`code-quality-gate` reports a required check that also fails on the base commit as a pre-existing failure, apart from new failures, and states the `FAIL` and `BLOCKED` rules.",
                "`papercuts` has one consent rule for writes, which matches the shared posting rules."
              ]
            },
            {
              "id": "change-v1-4-0-fixed-4",
              "name": "Decision needed",
              "text": "The shared contracts now carry the lessons from the runs: a stub before the red test in typed languages and a test counts only when it was seen to fail for the expected reason, test stand-ins that answer like the real boundary, a `Decision needed` result when a skill sets no threshold, a list of checks that a setup or audit did not exercise, numbers from saved output, and dated snapshots for registry and audit data. `depth-levels.md` states which rule wins when a named level is below a signal, and the `system-design` template has a Right size section.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-4-0-fixed-5",
              "name": "idea-to-release",
              "text": "`idea-to-release` has a gate report template (`templates/idea-to-release-gate-report.md`) and a table that maps skill results to gate verdicts.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-4-0-fixed-6",
              "name": "story-refinement",
              "text": "Fixed 20 skill gaps that real use-case runs found. `story-refinement` names its output files, has a depth line in the template, a Self-review fallback for the builder check, a warning state for reliability check 7, and a rule that the spec holds every criterion as a scenario. `bdd-scenarios` maps `--review` and `--setup` to its modes, proposes a default runner and continues when the repository has none (including Jest-only TypeScript APIs), and its template has a runner plan and a \"waits on a question\" state. `test-case-design` names change mode, supports commit ranges, defines `High`, `Medium`, and `Low` priority, names its output file, runs or flags existing tests, and treats a risk-area draft as an assumption. `risk-area-mapping` defines its coverage exclusions and states that it sets no coverage threshold. `pr-review` auto-tier states that a route path with a risk keyword is a hot path. `check-writing-rules.py --files` accepts files outside the repository.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-4-0-fixed-7",
              "name": "CLAUDE.md",
              "text": "The installer no longer replaces a `CLAUDE.md` -> `AGENTS.md` symlink with a regular file when it updates the Toolbelt block. It also keeps the file mode of `AGENTS.md` and `CLAUDE.md`. Before this fix, a reinstall changed both files to mode `0600`.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    },
    {
      "id": "v1.3.0",
      "version": "1.3.0",
      "released": "2026-11-14",
      "intro": "",
      "counts": {
        "added": 19,
        "changed": 13,
        "removed": 0
      },
      "groups": [
        {
          "name": "Added",
          "entries": [
            {
              "id": "change-v1-3-0-added-1",
              "name": "production-readiness",
              "text": "Added the `production-readiness` workflow (`reliability-review` readiness mode, `failure-scenario-design` staging plans, `ship-it`) and the `incident-follow-up` workflow (`bug-to-fix`, `reliability-review`, `failure-scenario-design`, `test-case-design`, `cover`).",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-added-2",
              "name": "story-refinement",
              "text": "Added `story-refinement`, `bdd-scenarios`, `reliability-review`, and `risk-area-mapping` to the common matches of the Cursor routing rule.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-added-3",
              "name": "story-refinement",
              "text": "Added the `story-refinement` skill and `/story-refinement` command. The skill finds ambiguity in a ticket, settles facts from the repository, asks the open decisions in batched rounds with defaults, writes Given/When/Then criteria with failure paths, and gives a readiness verdict from product, developer, QA, and SRE reviewer subagents.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-added-4",
              "name": "bdd-scenarios",
              "text": "Added the `bdd-scenarios` skill and `/bdd-scenarios` command. The skill writes Gherkin feature files from acceptance criteria, maps steps to existing step definitions, traces each criterion to a scenario or a unit test, reviews feature files, and plans a `playwright-bdd`, `pytest-bdd`, or Cucumber-JVM runner.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-added-5",
              "name": "phased-delivery",
              "text": "Added an acceptance loop to the shared TDD contract. A phase with BDD scenarios runs them red before the implementation and green after it, with unit TDD cycles inside. `phased-delivery` plans, plan readiness, implementation, and review now use it.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-added-6",
              "name": "reliability-review",
              "text": "Added the `reliability-review` skill and `/reliability-review` command. The skill reviews a design for failure modes, SLOs, dependencies, recovery, capacity, and observability, and writes testable reliability requirements. Its readiness mode checks a built service against them. `system-design` runs it next to `threat-model`.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-added-7",
              "name": "failure-scenario-design",
              "text": "Added the `failure-scenario-design` skill and `/failure-scenario-design` command. The skill turns testable reliability risks into scenario cards with a Given/When/Then form, a test-first case, and a staging experiment plan with abort and no-go conditions. It writes plans only.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-added-8",
              "name": "pr-review",
              "text": "Added a `pr-review` reliability facet. It runs when the diff changes clients, timeouts, retries, consumers, jobs, migrations, probes, infrastructure, or telemetry.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-added-9",
              "name": "test-case-design",
              "text": "Added a system-failure case reference to `test-case-design` and a reliability section to the `ship-it` readiness checklist.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-added-10",
              "name": "test-case-design",
              "text": "Added a change mode to `test-case-design`. It plans focused cases from a pull request, a branch, or a diff. It finds the affected callers, matches declared risk areas, and checks the existing tests.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-added-11",
              "name": "test-case-design",
              "text": "Added a calibration step to `test-case-design`. A set of more than ten cases starts with the five to ten cases with the highest priority, and the user's feedback applies to the rest.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-added-12",
              "name": "risk-areas.md",
              "text": "Added the shared reference `risk-areas.md` and a `## Risk areas` section for `.pr-review.md`. A team declares its high-impact paths once. `test-case-design` gives cases there high impact, and `pr-review` raises a diff that touches one to at least the standard tier. `/risk-areas` drafts the section from repo evidence.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-added-13",
              "name": "risk-area-mapping",
              "text": "Added the `risk-area-mapping` skill, the `/risk-areas` command, and the `risk-based-testing` workflow. The skill drafts risk areas from code, history, ownership, and an optional workspace map (`--atlas`) into a review file. `--sweep <dir>` covers each repo under a folder with one subagent for each repo, in parallel. `--apply <file>` writes only the entries that a person approved. The signals include personal and health data, access control, data rights, exports, pipelines, ownership, defect history, and hotspots. `/pr-review-init` points to `/risk-areas` for that section.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-added-14",
              "name": "test-case-design",
              "text": "`test-case-design` change mode uses the workspace map to find consumers in other repositories.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-added-15",
              "name": "depth-levels.md",
              "text": "Added depth levels (Light, Standard, Deep) in the shared `depth-levels.md`. `system-design`, `story-refinement`, `reliability-review`, and `failure-scenario-design` choose a level from the risk of the change, state it, and accept `--light`, `--standard`, or `--deep`. Deep work, such as the design review and staging experiment plans, runs only at the Deep level. Required checks run at every level.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-added-16",
              "name": "system-design",
              "text": "Added `system-design` references for interface contracts, data design, domain language, distributed workflows, estimation, and an optional multi-lens design review. Each one loads only when its trigger applies.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-added-17",
              "name": "system-design",
              "text": "Added the weakest point, a coverage sweep, the test for decisions that a design must fix, and structure checks for coding agents to the `system-design` method. The template gets a \"Solves / Makes worse / Change it when\" decision table and depth, weakest-point, and glossary lines. An ADR is now needed only when a choice is hard to reverse, surprising, and a real trade-off.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-added-18",
              "name": "feature-refinement",
              "text": "Added the `feature-refinement` workflow and `story-refinement` and `bdd-scenarios` stages in `feature-delivery`.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-added-19",
              "name": "negative-testing.md",
              "text": "Added the shared references `negative-testing.md`, `test-levels.md`, and `reliability-checklist.md`. `story-refinement`, `test-case-design`, and plan readiness use them. Their gaps are warnings.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Changed",
          "entries": [
            {
              "id": "change-v1-3-0-changed-1",
              "name": "check-plugin-package.sh",
              "text": "`check-plugin-package.sh` runs its checks in parallel and prints the time of each step. A full run takes about 40 seconds instead of about 100. Set `ATB_CHECK_SERIAL=1` to run the steps one at a time.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-changed-2",
              "name": "security-sensitive-change",
              "text": "Renamed the `security-sensitive-change` workflow to \"System design, security, and reliability\" and added `reliability-review` and `failure-scenario-design` stages.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-changed-3",
              "name": "shape-up",
              "text": "Changed `shape-up` to ask open decisions in numbered rounds instead of one question for each message. Added non-functional requirements and an open-questions table to the brief template, and Given/When/Then criteria and a \"Must not change\" section to the ticket template.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-changed-4",
              "name": "test-case-design",
              "text": "Added negative-family, boundary, and test-level steps to `test-case-design` and its template.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-changed-5",
              "name": "phased-delivery",
              "text": "Added Test levels, Negative cases, and Reliability rows to `phased-delivery` plan readiness.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-changed-6",
              "name": null,
              "text": "Replaced the portal's amber accent with green. Recolored the brand icon and favicons to match.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-changed-7",
              "name": null,
              "text": "Moved portal surfaces to a neutral slate scale in light mode and neutral grays in dark mode.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-changed-8",
              "name": null,
              "text": "Limited green to the hero headline, the active filter, focus rings, and the workflow start buttons.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-changed-9",
              "name": null,
              "text": "Made the hero follow the page theme. The light theme no longer has a black hero.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-changed-10",
              "name": null,
              "text": "Showed category colors only on category icons. Category labels are now gray sentence case.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-changed-11",
              "name": null,
              "text": "Set heading weights to 600, set card corners to 8 pixels, and removed the hover lift from task cards.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-changed-12",
              "name": null,
              "text": "Added an install terminal with Cursor, Claude Code, and Codex tabs and a Copy button to the hero. Phones do not show it.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-changed-13",
              "name": null,
              "text": "Showed the setup commands as terminal blocks with a Copy button.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Fixed",
          "entries": [
            {
              "id": "change-v1-3-0-fixed-1",
              "name": "pr-review",
              "text": "`pr-review` reviews a named branch with `git diff <base>...<branch>`, so the branch does not need to be checked out. It skips `git fetch` when the repository has no remote. Tier signals use the same diff range.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-3-0-fixed-2",
              "name": "pr-review",
              "text": "`pr-review` auto-tier treats only a contract that code outside the repository or package depends on as a public-contract hot path. A changed export that only the same application imports now gets the standard tier, not deep.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    },
    {
      "id": "v1.2.0",
      "version": "1.2.0",
      "released": "2026-11-10",
      "intro": "",
      "counts": {
        "added": 0,
        "changed": 43,
        "removed": 0
      },
      "groups": [
        {
          "name": "Changed",
          "entries": [
            {
              "id": "change-v1-2-0-changed-1",
              "name": null,
              "text": "Reviewed every skill, workflow, command, and shared contract for size, clarity, and coverage.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-2",
              "name": null,
              "text": "Moved procedures that existed only in commands into skills. Commands now point to their skill.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-3",
              "name": null,
              "text": "Removed repeated rules. Each rule now has one owner file.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-4",
              "name": "scripts/build-workflow-stages.js",
              "text": "Generated the stage tables in the product-learning, tech-debt, and system-design workflows from the catalog with `scripts/build-workflow-stages.js`. `check-catalog.sh` fails when a table does not match.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-5",
              "name": "pr-review",
              "text": "Moved the review trigger invariants to `pr-review` `references/triggers.md`. `review-on-open`, `review-queue`, and `phase-gate` now point to it.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-6",
              "name": null,
              "text": "Fixed contradictions in bug-to-fix, cover, simplify, ship-it, retrofit, phase-context-workflow, and phase-gate.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-7",
              "name": "pr-review",
              "text": "Made `pr-review` write a head-commit marker in the posted summary. `review-on-open` and `review-queue` use it to stop duplicate posts.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-8",
              "name": "--intent",
              "text": "Added `--intent` to `pr-review` and `phase-gate` for an acceptance coverage table.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-9",
              "name": "pr-review",
              "text": "Made the `pr-review` token footer opt-in with `--benchmark`.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-10",
              "name": "phase-gate",
              "text": "Made `phase-gate` solo mode merge only on `APPROVE`, re-review after each fix commit, and fix through `pr-improve`.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-11",
              "name": "crap-analysis",
              "text": "Made `crap-analysis` load config from the base branch and include committed and untracked changes.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-12",
              "name": "crap-analysis",
              "text": "Added a `crap-analysis` `review` operation with fixed verdicts, and `verify --changed`.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-13",
              "name": "code-quality-gate",
              "text": "Made `code-quality-gate` run `crap-analysis` when the base commit has `.crap-analysis.json`.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-14",
              "name": "execution-schema.md",
              "text": "Split the execution JSON schema into `execution-schema.md`, loaded only for JSON exchange.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-15",
              "name": "security-checklist.md",
              "text": "Added the shared `security-checklist.md` contract for `security-audit` and `pr-review`.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-16",
              "name": "ticket-sync",
              "text": "Made `ticket-sync` keep unmapped ticket fields in the issue body.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-17",
              "name": "/workflow-router",
              "text": "Added missing rows to `/workflow-router` and the README indexes.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-18",
              "name": "use-effect-killer",
              "text": "Added the `use-effect-killer` skill (MIT, from victor36max/use-effect-killer) to `react-quality`.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-19",
              "name": "shared/contracts/scripts/react-rule-scan.py",
              "text": "Added the React rule scan (`shared/contracts/scripts/react-rule-scan.py`). It lists the specialist rules that changed lines trigger.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-20",
              "name": "pr-review",
              "text": "Made `pr-review`, `code-quality-gate`, `simplify`, and `phased-delivery` run the React rule scan and record each listed rule.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-21",
              "name": "rule-routing.md",
              "text": "Generated each Vercel skill's `rule-routing.md` from a new `rule-index.json`, with one trigger line per rule.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-22",
              "name": "security-checklist.md",
              "text": "Added the Next.js Server Action authentication rule to `security-checklist.md`.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-23",
              "name": "react-acceptance.md",
              "text": "Added the `react-acceptance.md` contract. It sets React finding severity and maps hooks lint rules for ESLint, Biome, and Oxlint.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-24",
              "name": "rule-routing.md",
              "text": "Added the upstream fix summary to each Vercel rule in `rule-routing.md`, ordered by upstream priority.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-25",
              "name": "vercel-react-native-skills",
              "text": "Added `vercel-react-native-skills` (36 rules) and `vercel-react-view-transitions` from Vercel Labs at `1a2c79d`. `react-quality` now includes view transitions.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-26",
              "name": "vercel-web-interface-guidelines",
              "text": "Added `vercel-web-interface-guidelines` with the guideline list pinned at `434b7f9`, so reviews work offline. `react-quality` includes it, and the React rule scan now also reads `.css` and `.scss` files.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-27",
              "name": "docs-writing.md",
              "text": "Added `docs-writing.md`, adapted from the Vercel Labs Writing Guidelines with ASD-STE100 precedence, and AI-writing patterns in `human-readable-output.md`. `pr-review` checks documentation changes against it.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-28",
              "name": "simple-english",
              "text": "Added the `simple-english` skill (MIT, AminBlg/SimpleEnglish 2.1.2 at `300432a`) as the base for all ASD-STE100 output. A Toolbelt override keeps bold for quick emphasis in replies. Every pack that installs the output contract now depends on it.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-29",
              "name": "writing-whip",
              "text": "Added the `writing-whip` skill and the tropes.fyi trope catalog (CC BY 4.0, Ossama Chaib). `simple-english` depends on it.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-30",
              "name": "human-readable-output.md",
              "text": "Added one \"Writing precedence\" section to `human-readable-output.md` with the order between writing sources and each known conflict. `scripts/check-writing-rules.py` pins the imported writing text and lints the Toolbelt's own writing files.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-31",
              "name": "pr-review --repost",
              "text": "Added `pr-review --repost`, so `phase-gate --rereview` can post a second review on the same head commit. `pr-review --show-nits` for `code-quality-gate`.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-32",
              "name": "--comment",
              "text": "Defined one posting confirmation rule: a `--comment` flag from a caller skill, CI job, worker, or poller counts as confirmed.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-33",
              "name": "pr-review",
              "text": "Made the `pr-review` security facet label unknown reachability instead of dropping the finding.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-34",
              "name": "phase-gate",
              "text": "Made `phase-gate` solo mode count fix rounds across the whole loop, with a total of 2 by default.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-35",
              "name": "security-audit --active-scope",
              "text": "Defined `security-audit --active-scope`. Made `bug-to-fix --diagnose` allow writes only to the investigation file. Made `bug-to-fix` the owner of the bug regression test.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-36",
              "name": "/implementation-plan",
              "text": "Made `/implementation-plan` an alias for `/dev-plan`, and stated the difference between `/dev-phase-review` and `/dev-pr-review`.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-37",
              "name": "judgment_rules",
              "text": "Made the React rule scan print `judgment_rules`, so agents no longer read every `rule-routing.md`. `typescript-react-baseline.md` owns the scan procedure.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-38",
              "name": "vercel-react-view-transitions",
              "text": "Moved the long `vercel-react-view-transitions` pattern sections into references, and added a short review checklist for scan hits.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-39",
              "name": "human-readable-output.md",
              "text": "Made skills read `human-readable-output.md` once per session. The writing precedence now states that writing rules never limit tool calls, tests, or verification.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-40",
              "name": "human-readable-output.md",
              "text": "Made `human-readable-output.md` the complete everyday writing rule set: the ASD-STE100 reply and document rules, a short AI-trope table, and the format rules, with each known conflict settled. Agents read `simple-english` and `writing-whip` only for Strict mode, STE checks, rewrite patterns, and full trope reviews. This removes about 2,000 words from each session.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-41",
              "name": "writing-whip",
              "text": "Made each writing pack install only its own skill. A `writing-whip`-only install is valid because the output contract no longer needs `simple-english`.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-42",
              "name": "${CLAUDE_PLUGIN_ROOT}",
              "text": "Added a \"Toolbelt paths\" line to each SKILL.md. In a Claude Code plugin, `${CLAUDE_PLUGIN_ROOT}` resolves `shared/`, `skills/`, `templates/`, and `workflows/` paths. On other plugin hosts, the agent uses the nearest folder that contains `shared/contracts/`. The `.atb/` installer removes the line, and `check-skill-shape.sh` requires it.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-2-0-changed-43",
              "name": "README.md",
              "text": "Removed duplicate skill lists from `README.md`, `commands/README.md`, and the wiki. Thinned the `crap-analysis`, `role-review`, and `auto-agent-plan` commands.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    },
    {
      "id": "v1.1.9",
      "version": "1.1.9",
      "released": "2026-11-08",
      "intro": "",
      "counts": {
        "added": 0,
        "changed": 4,
        "removed": 0
      },
      "groups": [
        {
          "name": "Changed",
          "entries": [
            {
              "id": "change-v1-1-9-changed-1",
              "name": null,
              "text": "Replaced workflow stage cards with a numbered vertical timeline.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-9-changed-2",
              "name": null,
              "text": "Moved small step numbers to the far left on a connecting line.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-9-changed-3",
              "name": null,
              "text": "Placed each skill output and example prompt beside its stage description.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-9-changed-4",
              "name": null,
              "text": "Showed handoff links only for branches and exits that the timeline does not already show.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    },
    {
      "id": "v1.1.8",
      "version": "1.1.8",
      "released": "2026-11-08",
      "intro": "",
      "counts": {
        "added": 0,
        "changed": 3,
        "removed": 0
      },
      "groups": [
        {
          "name": "Changed",
          "entries": [
            {
              "id": "change-v1-1-8-changed-1",
              "name": null,
              "text": "Moved workflow step numbers to the left of each stage card's category marker.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-8-changed-2",
              "name": null,
              "text": "Gave the skill-detail close button a neutral border, centered symbol, and one focus ring.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-8-changed-3",
              "name": null,
              "text": "Gave example-prompt Copy buttons a visible amber border.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    },
    {
      "id": "v1.1.7",
      "version": "1.1.7",
      "released": "2026-11-06",
      "intro": "",
      "counts": {
        "added": 0,
        "changed": 1,
        "removed": 0
      },
      "groups": [
        {
          "name": "Changed",
          "entries": [
            {
              "id": "change-v1-1-7-changed-1",
              "name": null,
              "text": "Reduced workflow number circles to 32 pixels and their text to 16 pixels, with proportional white borders.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    },
    {
      "id": "v1.1.6",
      "version": "1.1.6",
      "released": "2026-11-06",
      "intro": "",
      "counts": {
        "added": 0,
        "changed": 1,
        "removed": 0
      },
      "groups": [
        {
          "name": "Changed",
          "entries": [
            {
              "id": "change-v1-1-6-changed-1",
              "name": null,
              "text": "Changed workflow number badges to circles with centered numbers and thicker white borders.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    },
    {
      "id": "v1.1.5",
      "version": "1.1.5",
      "released": "2026-11-06",
      "intro": "",
      "counts": {
        "added": 0,
        "changed": 2,
        "removed": 0
      },
      "groups": [
        {
          "name": "Changed",
          "entries": [
            {
              "id": "change-v1-1-5-changed-1",
              "name": null,
              "text": "Enlarged workflow step numbers and badges, with stronger text and border contrast.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-5-changed-2",
              "name": null,
              "text": "Removed leading zeros from workflow step numbers.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    },
    {
      "id": "v1.1.4",
      "version": "1.1.4",
      "released": "2026-11-06",
      "intro": "",
      "counts": {
        "added": 0,
        "changed": 4,
        "removed": 0
      },
      "groups": [
        {
          "name": "Changed",
          "entries": [
            {
              "id": "change-v1-1-4-changed-1",
              "name": null,
              "text": "Rebuilt workflow guides as numbered stage cards with named category markers and visible skill outputs.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-4-changed-2",
              "name": null,
              "text": "Added a first-skill action, clearer possible handoffs, and expandable example prompts.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-4-changed-3",
              "name": null,
              "text": "Used wider responsive stage layouts and retained the approved neutral dark palette.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-4-changed-4",
              "name": null,
              "text": "Added browser coverage for workflow entry, handoff navigation, prompt expansion, and accessible stage lists.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    },
    {
      "id": "v1.1.3",
      "version": "1.1.3",
      "released": "2026-11-06",
      "intro": "",
      "counts": {
        "added": 0,
        "changed": 2,
        "removed": 0
      },
      "groups": [
        {
          "name": "Changed",
          "entries": [
            {
              "id": "change-v1-1-3-changed-1",
              "name": null,
              "text": "Darkened task cards to charcoal gray and used soft black for the navigation header and hero.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-3-changed-2",
              "name": null,
              "text": "Changed the dark-theme library background, raised surfaces, and borders to neutral grays.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Fixed",
          "entries": [
            {
              "id": "change-v1-1-3-fixed-1",
              "name": "/workflow-router",
              "text": "Restored the `/workflow-router` table header so that the new routing rows render.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-3-fixed-2",
              "name": null,
              "text": "Aligned the deep PR review coverage step with the orchestrator-owned acceptance-criteria table.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-3-fixed-3",
              "name": null,
              "text": "Added the product learning workflow to the selected research synthesis and outcome review installs.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-3-fixed-4",
              "name": null,
              "text": "Updated the installation guide to 33 skills.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    },
    {
      "id": "v1.1.2",
      "version": "1.1.2",
      "released": "2026-11-06",
      "intro": "",
      "counts": {
        "added": 0,
        "changed": 2,
        "removed": 0
      },
      "groups": [
        {
          "name": "Changed",
          "entries": [
            {
              "id": "change-v1-1-2-changed-1",
              "name": null,
              "text": "Raised dark-theme task cards onto a lighter neutral gray surface with clearer borders and a distinct hover state.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-2-changed-2",
              "name": null,
              "text": "Kept light-theme task surfaces white and retained the existing category markers and action colors.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    },
    {
      "id": "v1.1.1",
      "version": "1.1.1",
      "released": "2026-11-06",
      "intro": "",
      "counts": {
        "added": 0,
        "changed": 5,
        "removed": 0
      },
      "groups": [
        {
          "name": "Changed",
          "entries": [
            {
              "id": "change-v1-1-1-changed-1",
              "name": null,
              "text": "Grouped task shortcuts into exploration/planning and improvement/verification rows.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-1-changed-2",
              "name": null,
              "text": "Replaced broad category-colored surfaces with neutral cards and explicit category labels.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-1-changed-3",
              "name": null,
              "text": "Reserved amber for actions, selection, and branding. Technical improvement now uses green category markers.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-1-changed-4",
              "name": null,
              "text": "Balanced workflow choices into three desktop columns and reduced repeated card emphasis.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-1-changed-5",
              "name": null,
              "text": "Recorded a Mobbin reference comparison and checked both themes at desktop and mobile sizes.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    },
    {
      "id": "v1.1.0",
      "version": "1.1.0",
      "released": "2026-11-06",
      "intro": "",
      "counts": {
        "added": 4,
        "changed": 3,
        "removed": 0
      },
      "groups": [
        {
          "name": "Added",
          "entries": [
            {
              "id": "change-v1-1-0-added-1",
              "name": null,
              "text": "Added research synthesis, product outcome review, technical debt discovery, and system design skills. The standard plugin now contains 33 skills.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-0-added-2",
              "name": "/plan-review",
              "text": "Added five compatibility commands, including `/plan-review`, with templates and installer support.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-0-added-3",
              "name": null,
              "text": "Added shared evidence and product measurement rules, plus product learning, technical health, design-security, and retrospective workflow guides.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-0-added-4",
              "name": null,
              "text": "Added behavioral evaluation fixtures for research, outcomes, design, planning, and debt discovery.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Changed",
          "entries": [
            {
              "id": "change-v1-1-0-changed-1",
              "name": null,
              "text": "Added plan-readiness review, decision capture, requirement coverage, integration checks, and evidence freshness to existing delivery workflows.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-0-changed-2",
              "name": null,
              "text": "Connected system design, threat requirements, control status, and implementation verification.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-0-changed-3",
              "name": null,
              "text": "Updated the portal with six workflow guides, new task shortcuts, and the four new skills.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Fixed",
          "entries": [
            {
              "id": "change-v1-1-0-fixed-1",
              "name": null,
              "text": "Corrected technical assessment discovery text to describe one supplied item.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-0-fixed-2",
              "name": null,
              "text": "Required supplied acceptance criteria at every PR review depth.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-0-fixed-3",
              "name": null,
              "text": "Preserved intended assertions during regression falsification and required meaningful behavioral failure evidence.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-0-fixed-4",
              "name": null,
              "text": "Replaced universal release thresholds with project baselines, observation limits, and agreed response criteria.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-1-0-fixed-5",
              "name": null,
              "text": "Distinguished local static source analysis from active security testing and source uploads.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    },
    {
      "id": "v1.0.1",
      "version": "1.0.1",
      "released": "2026-11-06",
      "intro": "",
      "counts": {
        "added": 0,
        "changed": 0,
        "removed": 0
      },
      "groups": [
        {
          "name": "Fixed",
          "entries": [
            {
              "id": "change-v1-0-1-fixed-1",
              "name": null,
              "text": "Fixed catalog validation in fresh checkouts. Local Cursor rules and ignored maintainer research directories are optional.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-0-1-fixed-2",
              "name": null,
              "text": "Added checks for absent and present optional paths. Required repository files must still exist.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    },
    {
      "id": "v1.0.0",
      "version": "1.0.0",
      "released": "2026-11-06",
      "intro": "",
      "counts": {
        "added": 6,
        "changed": 4,
        "removed": 0
      },
      "groups": [
        {
          "name": "Added",
          "entries": [
            {
              "id": "change-v1-0-0-added-1",
              "name": "main",
              "text": "Added GitHub Pages publication after stable version increases on `main`. Package and browser checks must pass before publication.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-0-0-added-2",
              "name": null,
              "text": "Replaced the portal's AT initials with the command buckle brand icon. Added SVG and 16, 32, and 48-pixel PNG favicons.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-0-0-added-3",
              "name": null,
              "text": "Added native skills plugins for Cursor, Claude Code, and Codex, with 29 shared skills and a separate optional Auto Agent package.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-0-0-added-4",
              "name": null,
              "text": "Added an offline portal with search, category guidance, task shortcuts, expected results, workflows, and host setup instructions.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-0-0-added-5",
              "name": null,
              "text": "Added desktop and mobile browser checks, automated accessibility scans, and deterministic catalog and portal builds.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-0-0-added-6",
              "name": null,
              "text": "Added repository contribution guidance with evidence checkpoints and checks for changed conventions.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Changed",
          "entries": [
            {
              "id": "change-v1-0-0-changed-1",
              "name": "dev-lite-workflow",
              "text": "Replaced the `dev-lite-workflow` skill with `phased-delivery`. Each supplied ticket maps to one phase and one pull request.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-0-0-changed-2",
              "name": "shape-up",
              "text": "Expanded `shape-up` to compare product requests with current behavior before shaping implementation work.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-0-0-changed-3",
              "name": null,
              "text": "Updated review, testing, security, and handoff guidance. Added shared output rules and refreshed upstream provenance records.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-0-0-changed-4",
              "name": null,
              "text": "Applied the selected portal design with a charcoal header, slate surfaces, distinct category icons, highlighted results, and amber actions.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Breaking changes",
          "entries": [
            {
              "id": "change-v1-0-0-breaking-changes-1",
              "name": null,
              "text": "Removed the duplicate project lifecycle pack. Target repositories own their delivery forms, approval gates, and controlled records.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-0-0-breaking-changes-2",
              "name": "ai-feature-delivery",
              "text": "Retired the `ai-feature-delivery` pack selector and `--rules full` mode. Both return migration guidance before writing files.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-0-0-breaking-changes-3",
              "name": null,
              "text": "Native plugins expose skills by default. Commands, rules, hooks, and unattended Auto Agent skills require their applicable optional installation paths.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Upgrade notes",
          "entries": [
            {
              "id": "change-v1-0-0-upgrade-notes-1",
              "name": null,
              "text": "Read the migration guide before updating an existing project. Installed legacy files are not removed automatically.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-0-0-upgrade-notes-2",
              "name": "phased-delivery",
              "text": "Use `phased-delivery` for new delivery work. The `dev-lite-workflow` installer selector remains a compatibility alias.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-0-0-upgrade-notes-3",
              "name": "--dry-run",
              "text": "Preview project installation changes with `--dry-run`. Preserve project-owned command adapters and instruction files.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v1-0-0-upgrade-notes-4",
              "name": "1.0.0",
              "text": "All six plugin manifests and the Claude marketplace entries use version `1.0.0`.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    },
    {
      "id": "v0.2.0",
      "version": "0.2.0",
      "released": "2026-07-07",
      "intro": "New CRAP-analysis pack, a `/pr-review-init` config generator, and Claude Code `CLAUDE.md` pointer support in the installer.",
      "counts": {
        "added": 3,
        "changed": 2,
        "removed": 0
      },
      "groups": [
        {
          "name": "Added",
          "entries": [
            {
              "id": "change-v0-2-0-added-1",
              "name": "crap-analysis",
              "text": "Added the `crap-analysis` pack: a skill plus `/do-crap-analysis`, `/crap-config`, and `/crap-refactor` commands for wizard-driven config, deterministic complexity/coverage scoring, review, and opt-in refactors, with a config template and reference docs.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v0-2-0-added-2",
              "name": "/pr-review-init",
              "text": "Added the `/pr-review-init` command to the `pr-review` pack: drafts a `.pr-review.md` repo config from repository evidence instead of starting from a blank template.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v0-2-0-added-3",
              "name": "CLAUDE.md",
              "text": "Added a `CLAUDE.md` pointer block to `claude`-harness installs so Claude Code picks up the installed toolbelt the same way `AGENTS.md` serves other harnesses.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Changed",
          "entries": [
            {
              "id": "change-v0-2-0-changed-1",
              "name": "pr-review",
              "text": "Tuned `pr-review` auto-tier selection and `phase-gate` mode guidance for phase-sized PRs, and added an output footer that nudges toward `/pr-review-init` when a repo has no review config.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v0-2-0-changed-2",
              "name": null,
              "text": "Updated README, wiki (Installation, Code-Review, new Utilities page), and tutorial docs to cover the new pack, command, and install behavior.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Upgrade / deploy notes",
          "entries": [
            {
              "id": "change-v0-2-0-upgrade-deploy-notes-1",
              "name": null,
              "text": "No migrations or runtime services are required.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v0-2-0-upgrade-deploy-notes-2",
              "name": "./install.sh --harness <cursor|claude|codex|all> <pack ...|all> <target-folder>",
              "text": "Rerun `./install.sh --harness <cursor|claude|codex|all> <pack ...|all> <target-folder>` in target projects to pick up the new pack and the `CLAUDE.md` pointer block.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Rollback",
          "entries": [
            {
              "id": "change-v0-2-0-rollback-1",
              "name": null,
              "text": "Revert the release commit and retag from the prior known-good commit if the changelog or release metadata is wrong.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v0-2-0-rollback-2",
              "name": "v0.1.0",
              "text": "For installed target projects, rerun the installer from `v0.1.0` with `--force` if release files were already copied out.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    },
    {
      "id": "v0.1.0",
      "version": "0.1.0",
      "released": "2026-07-02",
      "intro": "First public release of `agent-toolbelt`: reusable commands, skills, workflows, templates, and installer packs for AI-assisted software delivery.",
      "counts": {
        "added": 5,
        "changed": 3,
        "removed": 0
      },
      "groups": [
        {
          "name": "Added",
          "entries": [
            {
              "id": "change-v0-1-0-added-1",
              "name": "install.sh",
              "text": "Added the unified `install.sh` entry point with explicit harness selection for Cursor, Claude Code, Codex-style skills, or all harnesses.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v0-1-0-added-2",
              "name": null,
              "text": "Added installable packs for feature delivery, bug diagnosis, PR review, review triggers, test coverage, simplification, release readiness, handoff, worktree isolation, ticket sync, and backlog assessment.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v0-1-0-added-3",
              "name": ".atb/",
              "text": "Added hidden `.atb/` shared artifact layout so installed templates, workflows, examples, skills, and shared contracts avoid top-level project clutter.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v0-1-0-added-4",
              "name": "AGENTS.md",
              "text": "Added Cursor rule modes, `AGENTS.md` workflow pointers, polyrepo `--sweep` installs, and private Cursor plugin build support.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v0-1-0-added-5",
              "name": null,
              "text": "Added user-facing docs for installation, workflows, code review utilities, tutorial usage, command mapping, release versioning, and installer safety.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Changed",
          "entries": [
            {
              "id": "change-v0-1-0-changed-1",
              "name": null,
              "text": "Reworked earlier per-pack installers into the current single installer model.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v0-1-0-changed-2",
              "name": null,
              "text": "Clarified README entry points and wiki navigation around install paths, packs, and when to use each workflow.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v0-1-0-changed-3",
              "name": ".atb/",
              "text": "Namespaced shared contracts under `.atb/` for installed projects.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Fixed",
          "entries": [
            {
              "id": "change-v0-1-0-fixed-1",
              "name": null,
              "text": "Hardened installer behavior around harness gating, pack reachability, AGENTS.md regeneration, and doc/update guardrails.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v0-1-0-fixed-2",
              "name": null,
              "text": "Improved skill metadata and packaging consistency so hosts can discover installed skills more predictably.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Security",
          "entries": [
            {
              "id": "change-v0-1-0-security-1",
              "name": null,
              "text": "Added project safety guidance to keep private notes, credentials, customer data, cloned repositories, and scratch files out of the public toolbelt repo.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Upgrade / deploy notes",
          "entries": [
            {
              "id": "change-v0-1-0-upgrade-deploy-notes-1",
              "name": null,
              "text": "No migrations or runtime services are required.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v0-1-0-upgrade-deploy-notes-2",
              "name": "./install.sh --harness <cursor|claude|codex|all> <pack ...|all> <target-folder>",
              "text": "Install by running `./install.sh --harness <cursor|claude|codex|all> <pack ...|all> <target-folder>`.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v0-1-0-upgrade-deploy-notes-3",
              "name": "./install.sh --list",
              "text": "Use `./install.sh --list` to confirm available packs before installing.",
              "before": null,
              "items": []
            }
          ]
        },
        {
          "name": "Rollback",
          "entries": [
            {
              "id": "change-v0-1-0-rollback-1",
              "name": null,
              "text": "Revert the release commit and retag from the prior known-good commit if the changelog or release metadata is wrong.",
              "before": null,
              "items": []
            },
            {
              "id": "change-v0-1-0-rollback-2",
              "name": "--force",
              "text": "For installed target projects, rerun the installer from the prior known-good repository revision with `--force` if release files were already copied out.",
              "before": null,
              "items": []
            }
          ]
        }
      ]
    }
  ],
  "skill_marks": {
    "handoff": {
      "word": "new",
      "entry": "change-unreleased-added-2"
    },
    "ship-it": {
      "word": "changed",
      "entry": "change-unreleased-added-5"
    },
    "system-design": {
      "word": "changed",
      "entry": "change-unreleased-added-7"
    },
    "screenshot-to-code": {
      "word": "new",
      "entry": "change-unreleased-added-13"
    },
    "security-audit": {
      "word": "changed",
      "entry": "change-unreleased-added-14"
    },
    "pr-review": {
      "word": "changed",
      "entry": "change-unreleased-added-20"
    },
    "phased-delivery": {
      "word": "changed",
      "entry": "change-unreleased-added-21"
    },
    "click-path-audit": {
      "word": "changed",
      "entry": "change-unreleased-added-22"
    },
    "cover": {
      "word": "changed",
      "entry": "change-unreleased-added-23"
    },
    "vet-package": {
      "word": "new",
      "entry": "change-unreleased-added-24"
    },
    "simplify-code": {
      "word": "changed",
      "entry": "change-unreleased-added-26"
    },
    "doc-drift": {
      "word": "changed",
      "entry": "change-unreleased-added-27"
    },
    "toolsmith": {
      "word": "new",
      "entry": "change-unreleased-added-28"
    },
    "experiment-loop": {
      "word": "changed",
      "entry": "change-unreleased-added-32"
    },
    "phase-context-workflow": {
      "word": "changed",
      "entry": "change-unreleased-fixed-2"
    }
  }
};
