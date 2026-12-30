(function attachPortalApp(root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.AgentToolbeltApp = factory();
    if (root.document) {
      const start = () => root.AgentToolbeltApp.init(root.AGENT_TOOLBELT_DATA);
      if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', start);
      else start();
    }
  }
}(typeof globalThis === 'object' ? globalThis : this, function createPortalApp() {
  'use strict';

  const categoryVisuals = {
    'Discovery & Planning': { tone: 'violet', path: 'M9 17h6v-2a6 6 0 1 0-6 0v2Zm0 2h6m-5 3h4' },
    'Feature Delivery': { tone: 'blue', path: 'm8 7-5 5 5 5m8-10 5 5-5 5m-3-12-2 14' },
    'Debugging & Repair': { tone: 'orange', path: 'M8 8h8v7a4 4 0 0 1-8 0V8Zm2-3h4l2 3H8l2-3ZM3 11h5m8 0h5M3 16h5m8 0h5M6 3l3 3m9-3-3 3M12 8v11' },
    'Review & Quality': { tone: 'indigo', path: 'M21 11v1a9 9 0 1 1-5.3-8.2M8 11l4 4L22 5' },
    'Security & Risk': { tone: 'rose', path: 'M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6l-8-3Zm-4 9 3 3 5-6' },
    'Codebase Improvement': { tone: 'lime', path: 'm12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5' },
    'Testing & Verification': { tone: 'cyan', path: 'M9 3h6m-5 0v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3M8 14h8' },
    'Agent Operations': { tone: 'slate', path: 'M4 4h16v16H4zM7 8l3 3-3 3m6 1h4' }
  };

  // Each workflow has its own icon and tone. A workflow with no entry uses the category of its first stage.
  const workflowVisuals = {
    'product-learning': { tone: 'violet', path: categoryVisuals['Discovery & Planning'].path },
    'feature-delivery': { tone: 'blue', path: categoryVisuals['Feature Delivery'].path },
    'feature-refinement': { tone: 'indigo', path: 'M4 6h9M4 12h9M4 18h6m6-11 2 2 3-4m-5 9 2 2 3-4' },
    'risk-based-testing': { tone: 'cyan', path: categoryVisuals['Testing & Verification'].path },
    'bug-fixing': { tone: 'orange', path: categoryVisuals['Debugging & Repair'].path },
    'pr-review': { tone: 'slate', path: categoryVisuals['Review & Quality'].path },
    'codebase-improvement': { tone: 'lime', path: categoryVisuals['Codebase Improvement'].path },
    'security-sensitive-change': { tone: 'rose', path: categoryVisuals['Security & Risk'].path },
    'production-readiness': { tone: 'magenta', path: 'M3 12h4l3-8 4 16 3-8h4' },
    'incident-follow-up': { tone: 'orange', path: 'M12 4 2.5 20h19L12 4Zm0 6v4m0 3v.5' },
    'idea-to-release': { tone: 'blue', path: 'M5 21V4m0 1h12l-2.5 4 2.5 4H5' }
  };

  const roleTones = {
    'QA and test': 'cyan',
    Developer: 'blue',
    Product: 'violet',
    'Architecture, SRE, and security': 'rose',
    'Tech lead': 'indigo',
    'Platform and operators': 'slate',
    'UI and front end': 'magenta',
    Writers: 'orange',
    'End-to-end journeys': 'lime'
  };

  const changeTones = { Added: 'blue', Changed: 'violet', Removed: 'rose' };

  const commonWords = new Set('a an and are can do for how i in is it me my need of on or the to want we what when with you'.split(' '));

  // Hashes of the earlier one-page portal, and the page that now holds each section.
  const movedSections = {
    workflows: 'workflows.html',
    'start-here': 'workflows.html',
    'use-cases': 'use-cases.html',
    hosts: 'setup.html',
    capabilities: 'setup.html#commands'
  };

  function normalizeText(value) {
    return String(value == null ? '' : value).toLowerCase().replace(/\s+/g, ' ').trim();
  }

  // The text as words with one space around each, so that includes() finds whole words only.
  function words(value) {
    return ` ${normalizeText(value).replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
  }

  function unique(values) {
    return Array.from(new Set(values));
  }

  function skillSearchText(skill) {
    return normalizeText([
      skill.id,
      skill.display_name,
      skill.description,
      skill.short_description,
      skill.category,
      skill.primary_purpose,
      skill.preferred_context,
      ...(skill.tags || []),
      ...(skill.use_when || []),
      ...(skill.avoid_when || []),
      ...(skill.expected_outputs || []),
      ...(skill.example_prompts || [])
    ].join(' '));
  }

  function filterSkills(skills, options) {
    const settings = options || {};
    const category = settings.category && settings.category !== 'all' ? settings.category : '';
    const tags = (settings.tags || []).map(normalizeText).filter(Boolean);
    return (skills || []).filter((skill) => {
      if (category && skill.category !== category) return false;
      return !tags.length || tags.every((tag) => (skill.tags || []).map(normalizeText).includes(tag));
    });
  }

  function queryTerms(query) {
    return normalizeText(query).split(' ')
      .map((term) => term.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
      .filter((term) => term && !commonWords.has(term));
  }

  // The skills that hold every term, best first. The reason names the strongest field that matched.
  function rankSkills(skills, options) {
    const terms = queryTerms((options || {}).query);
    const ranked = filterSkills(skills, options).map((skill) => {
      // Outputs and prompts rank above the rest, so that a passing word in a description does not decide the order.
      // avoid_when stays in the rest: it is not a reason to use the skill.
      const fields = [
        { reason: 'name', text: normalizeText(`${skill.id} ${skill.display_name}`) },
        { reason: 'tag', text: normalizeText((skill.tags || []).join(' ')) },
        { reason: 'use when', text: normalizeText((skill.use_when || []).join(' ')) },
        { reason: 'output or prompt', text: normalizeText([...(skill.expected_outputs || []), ...(skill.example_prompts || [])].join(' ')) },
        { reason: 'other skill text', text: skillSearchText(skill) }
      ];
      let score = 0;
      let best = 0;
      let reason = '';
      for (const term of terms) {
        let termScore = 0;
        for (let index = 0; index < fields.length; index += 1) {
          const { text } = fields[index];
          const whole = words(text).includes(words(term));
          if (!whole && (term.length <= 3 || !text.includes(term))) continue;
          termScore = 2 * (fields.length - index) + (whole ? 2 : 1);
          if (termScore > best) {
            best = termScore;
            reason = fields[index].reason;
          }
          break;
        }
        if (!termScore) return null;
        score += termScore;
      }
      return { skill, score, reason };
    }).filter(Boolean);
    // The sort is stable: equal scores keep the catalog order.
    return ranked.sort((left, right) => right.score - left.score);
  }

  function parseHash(hash) {
    const value = String(hash || '').replace(/^#/, '');
    if (!value) return { type: 'start', id: null };
    const separator = value.indexOf('=') >= 0 ? '=' : '/';
    const split = value.split(separator);
    const type = split[0];
    const id = split.slice(1).join(separator);
    if (type === 'skill' || type === 'workflow' || type === 'use-case') return { type, id: decodeURIComponent(id) };
    return { type: value, id: null };
  }

  function serializeHash(type, id) {
    return `#${type}/${encodeURIComponent(id)}`;
  }

  function invocationFor(host, skillId) {
    const template = typeof host === 'string' ? host : host && host.invocation_template;
    if (!template) return String(skillId || '');
    return template.replace(/\{skill_id\}/g, String(skillId || ''));
  }

  function clearFilters() {
    return { query: '', category: 'all', tags: [] };
  }

  // The primary purpose, or nothing when the description already says it in the same words.
  function extraPurpose(description, purpose) {
    return words(description).includes(words(purpose)) ? '' : purpose;
  }

  // A reader can type the command with its slash.
  function filterCommands(commands, query) {
    const needle = String(query || '').trim().toLowerCase().replace(/^\//, '');
    return commands.filter((command) => [command.name, command.description, command.skill || '']
      .some((value) => value.toLowerCase().includes(needle)));
  }

  function categorySkillIds(skills, category) {
    return (skills || []).filter((skill) => skill.category === category).map((skill) => skill.id);
  }

  function categoryBucketState(currentCategory, nextCategory, categories) {
    if (!Array.isArray(categories) || !categories.includes(nextCategory)) return currentCategory || null;
    return currentCategory === nextCategory ? null : nextCategory;
  }

  // The library without a search: each category that has a shown skill, in the order of the catalog.
  // A chooser shows one time, in the category of its first skill. Its other skills can be in other categories.
  function librarySections(shown, data) {
    const categoryOf = new Map(data.skills.map((skill) => [skill.id, skill.category]));
    return data.categories.map((category) => ({
      category,
      skills: shown.filter((skill) => skill.category === category),
      choosers: (data.choosers || []).filter((chooser) => categoryOf.get(chooser.skills[0]) === category)
    })).filter((section) => section.skills.length);
  }

  // The changelog marks that the page draws: code spans and https links. All other markup stays text.
  function inlineParts(text) {
    const source = String(text == null ? '' : text);
    const parts = [];
    let end = 0;
    for (const match of source.matchAll(/`([^`]+)`|\[([^\]]+)\]\((https:\/\/[^\s()]+)\)/g)) {
      if (match.index > end) parts.push({ type: 'text', text: source.slice(end, match.index) });
      if (match[1] !== undefined) parts.push({ type: 'code', text: match[1] });
      else parts.push({ type: 'link', text: match[2], href: match[3] });
      end = match.index + match[0].length;
    }
    if (end < source.length) parts.push({ type: 'text', text: source.slice(end) });
    return parts;
  }

  function themeState(savedTheme, prefersDark) {
    const theme = savedTheme === 'dark' || savedTheme === 'light' ? savedTheme : (prefersDark ? 'dark' : 'light');
    const isDark = theme === 'dark';
    return {
      theme,
      isDark,
      buttonText: isDark ? 'Light mode' : 'Dark mode',
      ariaLabel: isDark ? 'Use light theme' : 'Use dark theme'
    };
  }

  function filterChangeGroups(groups, value, supportsUntilFound) {
    const active = supportsUntilFound ? value : 'all';
    groups.forEach((group) => {
      if (active === 'all' || group.dataset.changeGroup === active) group.removeAttribute('hidden');
      else group.setAttribute('hidden', 'until-found');
    });
    return active;
  }

  function init(data, documentOverride) {
    const documentRef = documentOverride || (typeof document !== 'undefined' ? document : null);
    if (!data || !documentRef) return null;
    const state = { ...clearFilters(), expandedCategory: null, workflow: null, stage: 0, compare: '', useCase: null };
    const byId = (id) => documentRef.getElementById(id);
    const page = documentRef.body.dataset.page || 'index';
    const on = (id, type, handler) => { const element = byId(id); if (element) element.addEventListener(type, handler); };
    const setText = (id, text) => { const element = byId(id); if (element) element.textContent = text; };
    const skillById = new Map(data.skills.map((skill) => [skill.id, skill]));
    const workflowById = new Map(data.workflows.map((workflow) => [workflow.id, workflow]));
    const dialog = byId('skill-dialog');
    let dialogReturnFocus = null;
    // The host of the dialog invocation. It stays when the reader opens another skill.
    let chosenHost = data.hosts[0];

    function createElement(tag, className, text) {
      const element = documentRef.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    }

    function applyCategory(element, category) {
      element.dataset.categoryTone = (categoryVisuals[category] || categoryVisuals['Agent Operations']).tone;
    }

    function iconElement(iconPath) {
      const wrapper = createElement('span', 'category-icon');
      wrapper.setAttribute('aria-hidden', 'true');
      // The paths are constants in this file. The parser gives the elements the SVG namespace.
      wrapper.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${iconPath}"/></svg>`;
      return wrapper;
    }

    function categoryIcon(category) {
      return iconElement((categoryVisuals[category] || categoryVisuals['Agent Operations']).path);
    }

    function workflowVisual(workflow) {
      if (workflowVisuals[workflow.id]) return workflowVisuals[workflow.id];
      const firstSkill = skillById.get(workflow.stages[0].skill);
      return categoryVisuals[firstSkill && firstSkill.category] || categoryVisuals['Agent Operations'];
    }

    function workflowCounts(workflow) {
      const gates = workflow.stages.filter((stage) => stage.gate === 'human').length;
      const stages = workflow.stages.length;
      return `${stages} stage${stages === 1 ? '' : 's'}, ${gates} gate${gates === 1 ? '' : 's'}`;
    }

    function skillName(skillId) {
      const skill = skillById.get(skillId);
      return skill ? skill.display_name : skillId;
    }

    // One scroll container with the strip that the build wrote. The build escapes all text in it.
    function flowScroller(workflow) {
      const scroller = createElement('div', 'flow-scroll');
      scroller.setAttribute('role', 'region');
      scroller.setAttribute('aria-label', `${workflow.name} flow`);
      scroller.tabIndex = 0;
      scroller.innerHTML = workflow.flow_svg;
      return scroller;
    }

    function stageLabel(workflow, index) {
      const stage = workflow.stages[index];
      return `Stage ${index + 1}: ${skillName(stage.skill)}${stage.gate === 'human' ? ', you decide' : ''}`;
    }

    // Mark the current stage on its box and on its list item. With move, go to the list item.
    function setStage(article, index, move) {
      state.stage = index;
      const boxes = article.querySelectorAll('.flow-primary .flow-stage');
      const items = article.querySelectorAll('.workflow-stage');
      [boxes, items].forEach((elements) => elements.forEach((element, position) => {
        element.classList.toggle('is-current', position === index);
        if (position === index) element.setAttribute('aria-current', 'step');
        else element.removeAttribute('aria-current');
      }));
      if (move && items[index]) items[index].querySelector('.stage-skill').focus();
    }

    // Draw the second strip and mark the skills that both workflows use.
    function drawComparison(article, workflow) {
      const slot = article.querySelector('.flow-compare-slot');
      const other = workflowById.get(state.compare);
      slot.replaceChildren();
      const own = new Set(workflow.stages.map((stage) => stage.skill));
      const shared = new Set(other ? other.stages.map((stage) => stage.skill).filter((id) => own.has(id)) : []);
      if (other) {
        slot.append(createElement('h3', 'flow-compare-name', other.name), flowScroller(other));
        const names = workflow.stages.filter((stage) => shared.has(stage.skill)).map((stage) => skillName(stage.skill));
        slot.appendChild(createElement('p', 'flow-compare-summary', names.length ? `Both use: ${names.join(', ')}.` : 'No skill is in both.'));
      }
      article.querySelectorAll('.flow-stage').forEach((box) => box.classList.toggle('is-shared', shared.has(box.dataset.skill)));
      article.querySelectorAll('.flow-primary .flow-stage').forEach((box, index) => {
        const both = shared.has(box.dataset.skill) ? ', in both workflows' : '';
        box.setAttribute('aria-label', `${stageLabel(workflow, index)}${both}`);
      });
    }

    function renderFlow(article, workflow) {
      const section = createElement('div', 'workflow-flow');
      const primary = flowScroller(workflow);
      primary.classList.add('flow-primary');
      // The boxes of this strip are buttons, so the picture is a group and not one image.
      primary.querySelector('svg').setAttribute('role', 'group');
      const activate = (event) => {
        const box = event.target.closest('.flow-stage');
        if (!box) return;
        event.preventDefault();
        setStage(article, Number(box.dataset.flowStage), true);
      };
      primary.querySelectorAll('.flow-stage').forEach((box) => {
        box.setAttribute('role', 'button');
        box.setAttribute('tabindex', '0');
      });
      primary.addEventListener('click', activate);
      primary.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') activate(event);
      });
      section.append(primary, createElement('p', 'flow-legend', 'A box with pointed sides and the words “you decide” is a gate: a person decides there.'));

      const label = createElement('label', 'flow-compare', 'Compare with');
      const select = createElement('select', 'flow-select');
      [{ id: '', name: 'No comparison' }, ...data.workflows.filter((entry) => entry.id !== workflow.id)].forEach((entry) => {
        const option = createElement('option', '', entry.name);
        option.value = entry.id;
        select.appendChild(option);
      });
      select.value = state.compare;
      select.addEventListener('change', () => {
        state.compare = select.value;
        drawComparison(article, workflow);
      });
      label.appendChild(select);
      section.append(label, createElement('div', 'flow-compare-slot'));
      return section;
    }

    function skillChip(skillId) {
      const skill = skillById.get(skillId);
      const button = createElement('button', 'skill-chip');
      button.type = 'button';
      button.dataset.openSkill = skillId;
      if (skill) applyCategory(button, skill.category);
      const dot = createElement('span', 'tone-dot');
      dot.setAttribute('aria-hidden', 'true');
      button.append(dot, createElement('span', '', skill ? skill.display_name : skillId));
      return button;
    }

    function renderTaskShortcuts() {
      const target = byId('task-shortcuts');
      if (!target) return;
      target.replaceChildren();
      const groups = [
        {
          id: 'explore-plan',
          title: 'Explore and plan',
          tasks: [
            { skill: 'user-research-synthesis', title: 'Understand customers', hint: 'Connect research to evidence' },
            { skill: 'product-discovery', title: 'Plan a feature', hint: 'Clarify the problem' },
            { skill: 'system-design', title: 'Design a system', hint: 'Document design and threats' }
          ]
        },
        {
          id: 'improve-verify',
          title: 'Improve and verify',
          tasks: [
            { skill: 'bug-to-fix', title: 'Fix a bug', hint: 'Find the root cause' },
            { skill: 'tech-debt-discovery', title: 'Find technical debt', hint: 'Choose useful improvements' },
            { skill: 'pr-review', title: 'Review a PR', hint: 'Check a change' }
          ]
        }
      ];
      groups.forEach((group) => {
        const section = createElement('section', 'task-group');
        section.dataset.taskGroup = group.id;
        const heading = createElement('h3', 'task-group-title', group.title);
        heading.id = `task-group-${group.id}`;
        section.setAttribute('aria-labelledby', heading.id);
        section.appendChild(heading);
        const choices = createElement('div', 'task-shortcuts');
        group.tasks.forEach((task) => {
          const skill = skillById.get(task.skill);
          if (!skill) return;
          const button = createElement('button', 'task-shortcut');
          button.type = 'button';
          button.dataset.openSkill = skill.id;
          applyCategory(button, skill.category);
          const identity = createElement('span', 'task-identity');
          identity.append(categoryIcon(skill.category), createElement('span', 'task-category', skill.category));
          button.appendChild(identity);
          button.appendChild(createElement('strong', '', task.title));
          button.appendChild(createElement('span', 'task-hint', task.hint));
          const arrow = createElement('span', 'task-arrow', '↗');
          arrow.setAttribute('aria-hidden', 'true');
          button.appendChild(arrow);
          choices.appendChild(button);
        });
        section.appendChild(choices);
        target.appendChild(section);
      });
    }

    function addList(parent, values, className) {
      const list = createElement('ul', className);
      values.forEach((value) => list.appendChild(createElement('li', '', value)));
      parent.appendChild(list);
      return list;
    }

    function renderHosts() {
      setText('skill-count', data.skills.length);
      setText('workflow-count', data.workflows.length);
      setText('host-count', data.hosts.length);
      const hosts = byId('hero-hosts');
      if (!hosts) return;
      hosts.replaceChildren();
      data.hosts.forEach((host) => {
        const row = createElement('div', 'host-pill');
        row.append(createElement('span', 'host-pill-name', host.name), createElement('code', 'host-pill-use', invocationFor(host, 'skill-name')));
        hosts.appendChild(row);
      });
    }

    // A terminal-style Copy button. The status span gives screen readers the result.
    function installCopyButton(host, commands, kind) {
      const button = createElement('button', 'install-copy');
      button.type = 'button';
      button.dataset.copyText = commands.join('\n');
      button.appendChild(createElement('span', 'install-copy-label', 'Copy'));
      const status = createElement('span', 'copy-status');
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');
      button.appendChild(status);
      button.setAttribute('aria-label', `Copy ${host.name} ${kind} commands`);
      return button;
    }

    function renderHeroInstall() {
      const target = byId('hero-install');
      if (!target) return;
      target.replaceChildren();
      const bar = createElement('div', 'install-bar');
      const tabs = createElement('div', 'install-tabs');
      tabs.setAttribute('role', 'tablist');
      tabs.setAttribute('aria-label', 'Install commands by agent host');
      const panel = createElement('div', 'install-panel');
      panel.id = 'hero-install-panel';
      panel.setAttribute('role', 'tabpanel');
      const copySlot = createElement('span');
      const tabButtons = data.hosts.map((host) => {
        const tab = createElement('button', 'install-tab', host.name);
        tab.type = 'button';
        tab.id = `hero-install-tab-${host.id}`;
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-controls', panel.id);
        tab.dataset.installHost = host.id;
        tabs.appendChild(tab);
        return tab;
      });
      const select = (index, focus) => {
        const host = data.hosts[index];
        tabButtons.forEach((tab, tabIndex) => {
          const selected = tabIndex === index;
          tab.setAttribute('aria-selected', String(selected));
          tab.tabIndex = selected ? 0 : -1;
        });
        if (focus) tabButtons[index].focus();
        panel.setAttribute('aria-labelledby', tabButtons[index].id);
        panel.replaceChildren(...host.install_commands.map((command) => createElement('code', 'install-line', command)));
        panel.querySelectorAll('.install-line').forEach((line) => {
          const prompt = createElement('span', 'install-prompt', '$');
          prompt.setAttribute('aria-hidden', 'true');
          line.prepend(prompt);
        });
        copySlot.replaceChildren(installCopyButton(host, host.install_commands, 'install'));
        setText('hero-install-note', host.installation.join(' '));
      };
      tabs.addEventListener('click', (event) => {
        const tab = event.target.closest('[data-install-host]');
        if (tab) select(tabButtons.indexOf(tab), false);
      });
      tabs.addEventListener('keydown', (event) => {
        const current = tabButtons.findIndex((tab) => tab.getAttribute('aria-selected') === 'true');
        const last = tabButtons.length - 1;
        const next = { ArrowRight: current === last ? 0 : current + 1, ArrowLeft: current === 0 ? last : current - 1, Home: 0, End: last }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        select(next, true);
      });
      bar.append(tabs, copySlot);
      target.append(bar, panel);
      select(0, false);
    }

    function hostCommandBlock(host, label, commands, kind, note) {
      const block = createElement('div', 'host-block');
      block.appendChild(createElement('h4', '', label));
      if (note) block.appendChild(createElement('p', 'host-block-note', note));
      if (commands.length) {
        const commandList = createElement('div', 'host-command-list');
        commands.forEach((command) => commandList.appendChild(createElement('code', 'host-command', command)));
        commandList.appendChild(installCopyButton(host, commands, kind));
        block.appendChild(commandList);
      }
      return block;
    }

    function renderHostSetup() {
      const target = byId('host-setup-list');
      if (!target) return;
      target.replaceChildren();
      data.hosts.forEach((host) => {
        const card = createElement('article', 'host-setup-card');
        card.appendChild(createElement('h3', '', host.name));
        const steps = createElement('ol', 'host-steps');
        host.installation.forEach((step) => steps.appendChild(createElement('li', '', step)));
        card.appendChild(steps);
        card.appendChild(createElement('p', 'host-browser-note', host.browser_hint));
        card.appendChild(hostCommandBlock(host, 'Install', host.install_commands, 'install'));
        card.appendChild(hostCommandBlock(host, 'Update', host.update_commands, 'update', host.update_note));
        if (host.local_install_commands.length) {
          card.appendChild(hostCommandBlock(host, 'For development from a clone', host.local_install_commands, 'development'));
        }
        const invocation = createElement('p', 'host-invocation-note');
        invocation.appendChild(createElement('span', '', 'Try a skill: '));
        invocation.appendChild(createElement('code', '', invocationFor(host, 'skill-name')));
        card.appendChild(invocation);
        target.appendChild(card);
      });
    }

    function renderStartHere() {
      const target = byId('start-here-list');
      if (!target) return;
      target.replaceChildren();
      data.workflows.forEach((workflow) => {
        const link = createElement('a', 'start-card');
        link.href = serializeHash('workflow', workflow.id);
        const visual = workflowVisual(workflow);
        link.dataset.categoryTone = visual.tone;
        const top = createElement('div');
        top.appendChild(iconElement(visual.path));
        top.appendChild(createElement('h2', '', workflow.name));
        top.appendChild(createElement('p', '', workflow.purpose));
        link.appendChild(top);
        const footer = createElement('span', 'start-card-footer');
        const path = createElement('span', 'start-card-path');
        const arrow = createElement('span', '', '→');
        arrow.setAttribute('aria-hidden', 'true');
        path.append(
          createElement('span', 'start-card-first', skillName(workflow.stages[0].skill)), ' ', arrow,
          createElement('span', 'sr-only', 'to'), ' ',
          createElement('span', 'start-card-last', skillName(workflow.stages[workflow.stages.length - 1].skill))
        );
        footer.append(path, createElement('span', 'start-card-count', workflowCounts(workflow)));
        link.appendChild(footer);
        target.appendChild(link);
      });
    }

    function makeChip(label, value, group, pressed) {
      const chip = createElement('button', 'chip');
      if (group === 'category' && value !== 'all') {
        applyCategory(chip, value);
        chip.appendChild(categoryIcon(value));
      }
      chip.appendChild(createElement('span', 'filter-name', label));
      chip.type = 'button';
      chip.dataset.filterGroup = group;
      chip.dataset.filterValue = value;
      chip.setAttribute('aria-pressed', String(pressed));
      if (group === 'category') {
        const count = value === 'all' ? data.skills.length : categorySkillIds(data.skills, value).length;
        const badge = createElement('span', 'filter-count', String(count));
        badge.setAttribute('aria-hidden', 'true');
        chip.appendChild(badge);
      }
      return chip;
    }

    function renderCategoryBuckets() {
      const target = byId('category-buckets');
      target.replaceChildren();
      data.categories.forEach((category) => {
        const button = createElement('button', 'category-bucket');
        button.type = 'button';
        button.dataset.categoryBucket = category;
        applyCategory(button, category);
        button.appendChild(categoryIcon(category));
        button.setAttribute('aria-expanded', String(state.expandedCategory === category));
        button.setAttribute('aria-controls', 'category-bucket-panel');
        button.appendChild(createElement('span', 'category-bucket-count', `${categorySkillIds(data.skills, category).length} skills`));
        button.appendChild(createElement('h3', '', category));
        button.appendChild(createElement('p', '', data.category_guidance[category]));
        button.appendChild(createElement('span', 'category-bucket-action', state.expandedCategory === category ? 'Hide skills ↑' : 'Show skills →'));
        target.appendChild(button);
      });
    }

    function renderCategoryBucketPanel() {
      const panel = byId('category-bucket-panel');
      const title = byId('category-bucket-panel-title');
      const description = byId('category-bucket-panel-description');
      const target = byId('category-bucket-skills');
      const category = state.expandedCategory;
      const isOpen = Boolean(category && data.categories.includes(category));
      panel.hidden = !isOpen;
      target.replaceChildren();
      if (!isOpen) return;
      const matches = rankSkills(data.skills, { ...state, category }).map((result) => result.skill);
      title.textContent = category;
      description.textContent = `${data.category_guidance[category]} ${matches.length} skill${matches.length === 1 ? '' : 's'} shown${state.query ? ' for this search' : ''}.`;
      matches.forEach((skill) => {
        const card = createElement('article', 'category-skill-card');
        applyCategory(card, skill.category);
        card.appendChild(createElement('h4', '', skill.display_name));
        card.appendChild(createElement('p', 'skill-id', skill.id));
        card.appendChild(createElement('p', '', skill.short_description));
        const open = createElement('button', 'card-open', 'View details →');
        open.type = 'button';
        open.dataset.openSkill = skill.id;
        card.appendChild(open);
        target.appendChild(card);
      });
      if (!matches.length) target.appendChild(createElement('p', 'category-empty', 'No skills in this bucket match the current search or filters.'));
    }

    function renderFilters() {
      const categories = byId('category-filters');
      categories.replaceChildren();
      categories.appendChild(makeChip('All', 'all', 'category', state.category === 'all'));
      data.categories.forEach((category) => categories.appendChild(makeChip(category, category, 'category', state.category === category)));

      const tags = byId('tag-filters');
      tags.replaceChildren();
      data.discovery_tags.forEach((tag) => tags.appendChild(makeChip(`#${tag}`, tag, 'tag', state.tags.includes(tag))));
    }

    function renderSkillCard(skill, reason, headingTag) {
      const card = createElement('article', 'skill-card');
      card.dataset.skillId = skill.id;
      applyCategory(card, skill.category);
      const head = createElement('div', 'skill-card-head');
      head.appendChild(categoryIcon(skill.category));
      const category = createElement('span', 'skill-card-category', skill.category);
      head.appendChild(category);
      if (skill.documentation_completeness.status === 'specialized') head.appendChild(createElement('span', 'specialized-badge', 'Specialized'));
      const mark = data.skill_marks[skill.id];
      if (mark) {
        const link = createElement('a', 'skill-mark', mark.word);
        link.href = `changes.html#${mark.entry}`;
        link.setAttribute('aria-label', `${mark.word}: ${skill.display_name}, see what changed`);
        head.appendChild(link);
      }
      card.appendChild(head);
      // The title button covers the whole card, so the card is one target.
      const title = createElement(headingTag);
      const open = createElement('button', 'card-open', skill.display_name);
      open.type = 'button';
      open.dataset.openSkill = skill.id;
      title.appendChild(open);
      card.appendChild(title);
      card.appendChild(createElement('p', 'skill-id', skill.id));
      if (reason) card.appendChild(createElement('p', 'skill-match', `Best match: ${reason}`));
      card.appendChild(createElement('p', 'skill-purpose', skill.short_description));
      const output = createElement('div', 'skill-output');
      output.appendChild(createElement('span', 'output-label', 'Result'));
      output.appendChild(createElement('p', '', skill.headline_output));
      card.appendChild(output);
      return card;
    }

    function renderChooser(chooser) {
      const table = createElement('table', 'chooser');
      table.appendChild(createElement('caption', '', `Which one? ${chooser.title}`));
      const head = table.appendChild(createElement('thead')).appendChild(createElement('tr'));
      ['Your situation', 'Skill'].forEach((label) => {
        const cell = createElement('th', '', label);
        cell.scope = 'col';
        head.appendChild(cell);
      });
      const body = table.appendChild(createElement('tbody'));
      chooser.rows.forEach((row) => {
        const line = body.appendChild(createElement('tr'));
        line.appendChild(createElement('td', '', row.question));
        line.appendChild(createElement('td')).appendChild(skillChip(row.skill));
      });
      return table;
    }

    function renderSkillGroup({ category, skills, choosers }, index) {
      const section = createElement('section', 'skill-group');
      applyCategory(section, category);
      const heading = createElement('h3', 'skill-group-title', category);
      heading.id = `skill-group-${index + 1}`;
      section.setAttribute('aria-labelledby', heading.id);
      const cards = createElement('div', 'skills-grid');
      skills.forEach((skill) => cards.appendChild(renderSkillCard(skill, '', 'h4')));
      section.append(heading, ...choosers.map(renderChooser), cards);
      return section;
    }

    function renderSkills() {
      const results = rankSkills(data.skills, state);
      const grid = byId('skills-grid');
      const empty = byId('empty-state');
      grid.replaceChildren();
      // A query of common words only ranks nothing, so it keeps the categories.
      if (queryTerms(state.query).length) {
        results.forEach(({ skill, reason }, index) => grid.appendChild(renderSkillCard(skill, index === 0 ? reason : '', 'h3')));
      } else {
        grid.append(...librarySections(results.map((result) => result.skill), data).map(renderSkillGroup));
      }
      empty.hidden = results.length !== 0;
      const summary = byId('result-summary');
      summary.textContent = results.length === data.skills.length && state.category === 'all' && !state.tags.length
        ? `Showing all ${data.skills.length} skills`
        : `${results.length} skill${results.length === 1 ? '' : 's'} match your filters`;
      const clearSearch = byId('clear-search');
      clearSearch.hidden = !state.query;
    }

    function renderWorkflow(workflow) {
      const article = createElement('article', 'workflow-card');
      article.id = `workflow-${workflow.id}`;
      const visual = workflowVisual(workflow);
      article.dataset.categoryTone = visual.tone;
      const firstSkill = skillById.get(workflow.stages[0].skill);
      const header = createElement('div', 'workflow-card-header');
      header.appendChild(iconElement(visual.path));
      const headerCopy = createElement('div', 'workflow-heading');
      const heading = createElement('h2', '', workflow.name);
      heading.id = `workflow-title-${workflow.id}`;
      heading.tabIndex = -1;
      article.setAttribute('aria-labelledby', heading.id);
      headerCopy.append(heading, createElement('p', '', workflow.purpose));
      header.appendChild(headerCopy);
      const meta = createElement('div', 'workflow-meta');
      const count = createElement('span', 'workflow-count');
      count.textContent = workflowCounts(workflow);
      meta.appendChild(count);
      if (firstSkill) {
        const first = createElement('button', 'workflow-start', 'View first skill →');
        first.type = 'button';
        first.dataset.openSkill = firstSkill.id;
        meta.appendChild(first);
      }
      header.appendChild(meta);
      article.appendChild(header);
      article.appendChild(renderFlow(article, workflow));
      const stages = createElement('ol', 'workflow-stages');
      stages.setAttribute('role', 'list');
      stages.setAttribute('aria-label', `${workflow.name} stages`);
      workflow.stages.forEach((stage, index) => {
        const stageElement = createElement('li', 'workflow-stage');
        const skill = skillById.get(stage.skill);
        if (skill) applyCategory(stageElement, skill.category);
        const number = createElement('span', 'stage-number', String(index + 1));
        number.setAttribute('aria-hidden', 'true');
        stageElement.appendChild(number);

        const main = createElement('div', 'stage-main');
        const title = createElement('h3', 'stage-title');
        const stageButton = createElement('button', 'stage-skill', skill ? skill.display_name : stage.skill);
        stageButton.type = 'button';
        stageButton.dataset.openSkill = stage.skill;
        stageButton.id = `${workflow.id}-stage-${index + 1}`;
        title.appendChild(stageButton);
        stageElement.setAttribute('aria-labelledby', stageButton.id);
        main.appendChild(title);
        main.appendChild(createElement('span', 'stage-current', 'Current stage'));
        if (skill) {
          const identity = createElement('div', 'stage-identity');
          identity.append(categoryIcon(skill.category), createElement('span', 'stage-category', skill.category));
          main.appendChild(identity);
        }
        main.appendChild(createElement('p', 'stage-rationale', stage.rationale));
        stageElement.appendChild(main);

        const aside = createElement('div', 'stage-aside');
        if (skill) {
          // The card shows the same field, so one skill never has two result lines.
          const output = createElement('div', 'stage-output');
          output.append(createElement('span', 'stage-label', 'Output'), createElement('p', '', skill.headline_output));
          aside.appendChild(output);
        }
        const prompt = createElement('details', 'stage-prompt');
        prompt.appendChild(createElement('summary', '', 'Example prompt'));
        prompt.appendChild(createElement('p', 'stage-example', stage.example_invocation));
        aside.appendChild(prompt);
        // The timeline already shows the following stage; list only branches and exits.
        const followingSkill = workflow.stages[index + 1] && workflow.stages[index + 1].skill;
        const branches = stage.next_steps.filter((nextId) => nextId !== followingSkill);
        if (branches.length) {
          const handoff = createElement('div', 'stage-handoff');
          handoff.appendChild(createElement('span', 'stage-label', followingSkill ? 'Can also lead to' : 'After this workflow'));
          const next = createElement('div', 'stage-next');
          branches.forEach((nextId) => {
            const nextButton = createElement('button', 'next-link');
            nextButton.type = 'button';
            nextButton.dataset.openSkill = nextId;
            nextButton.appendChild(createElement('span', '', skillById.has(nextId) ? skillById.get(nextId).display_name : nextId));
            const arrow = createElement('span', 'next-arrow', '→');
            arrow.setAttribute('aria-hidden', 'true');
            nextButton.appendChild(arrow);
            next.appendChild(nextButton);
          });
          handoff.appendChild(next);
          aside.appendChild(handoff);
        }
        stageElement.appendChild(aside);
        stages.appendChild(stageElement);
      });
      article.appendChild(stages);
      drawComparison(article, workflow);
      setStage(article, state.stage, false);
      return article;
    }

    // The workflows page shows the index of all workflows, or one workflow with a rail of the others.
    function renderWorkflowView() {
      const index = byId('start-here-list');
      const detail = byId('workflow-detail');
      if (!index || !detail) return;
      const workflow = workflowById.get(state.workflow);
      index.hidden = Boolean(workflow);
      detail.hidden = !workflow;
      if (!workflow) return;
      const rail = byId('workflow-rail-list');
      rail.replaceChildren();
      data.workflows.forEach((entry) => {
        const link = createElement('a', 'workflow-rail-link');
        link.href = serializeHash('workflow', entry.id);
        const visual = workflowVisual(entry);
        link.dataset.categoryTone = visual.tone;
        if (entry.id === workflow.id) link.setAttribute('aria-current', 'true');
        link.append(iconElement(visual.path), createElement('span', '', entry.name));
        rail.appendChild(link);
      });
      byId('workflow-list').replaceChildren(renderWorkflow(workflow));
    }

    function renderUseCases() {
      const list = byId('use-case-list');
      const chips = byId('use-case-groups');
      if (!list || !chips) return;
      const useCases = data.use_cases || [];
      const groups = [...new Set(useCases.map((useCase) => useCase.group))];
      let active = null;
      function draw() {
        list.replaceChildren();
        groups.filter((group) => !active || group === active).forEach((group, groupIndex) => {
          const cases = useCases.filter((useCase) => useCase.group === group);
          const section = createElement('section', 'use-case-section');
          section.dataset.categoryTone = roleTones[group] || 'slate';
          const heading = createElement('h2', 'use-case-group');
          heading.id = `use-case-group-${groupIndex}`;
          section.setAttribute('aria-labelledby', heading.id);
          const dot = createElement('span', 'tone-dot');
          dot.setAttribute('aria-hidden', 'true');
          heading.append(dot, createElement('span', 'use-case-group-name', group), createElement('span', 'filter-count', String(cases.length)));
          section.appendChild(heading);
          const grid = createElement('div', 'use-case-grid');
          cases.forEach((useCase) => {
            const card = createElement('article', 'use-case-card');
            card.id = `use-case-${useCase.slug}`;
            const title = createElement('h3');
            const link = createElement('a', '', useCase.title);
            link.href = serializeHash('use-case', useCase.slug);
            title.appendChild(link);
            card.appendChild(title);
            card.appendChild(createElement('p', 'use-case-summary', useCase.summary));
            const skills = createElement('div', 'detail-related use-case-skills');
            useCase.skills.forEach((skillId) => skills.appendChild(skillChip(skillId)));
            card.appendChild(skills);
            const source = sourceLink(useCase);
            source.setAttribute('aria-label', `Source file: ${useCase.title}`);
            card.appendChild(source);
            grid.appendChild(card);
          });
          section.appendChild(grid);
          list.appendChild(section);
        });
      }
      chips.replaceChildren();
      [null, ...groups].forEach((group) => {
        const chip = createElement('button', 'chip');
        chip.type = 'button';
        if (group) {
          chip.dataset.categoryTone = roleTones[group] || 'slate';
          const dot = createElement('span', 'tone-dot');
          dot.setAttribute('aria-hidden', 'true');
          chip.appendChild(dot);
        }
        chip.appendChild(createElement('span', '', group || 'All roles'));
        chip.setAttribute('aria-pressed', String(group === active));
        chip.addEventListener('click', () => {
          active = group;
          chips.querySelectorAll('.chip').forEach((other) => other.setAttribute('aria-pressed', String(other === chip)));
          draw();
        });
        chips.appendChild(chip);
      });
      draw();
    }

    function sourceLink(useCase) {
      const link = createElement('a', 'inline-link use-case-source', 'Source file');
      link.href = useCase.source_url;
      link.target = '_blank';
      link.rel = 'noopener';
      return link;
    }

    function renderUseCase(useCase) {
      const view = byId('use-case-view');
      view.dataset.categoryTone = roleTones[useCase.group] || 'slate';
      const title = createElement('h1', 'page-title', useCase.title);
      title.tabIndex = -1;
      const skills = createElement('div', 'detail-related use-case-skills');
      useCase.skills.forEach((skillId) => skills.appendChild(skillChip(skillId)));
      const body = createElement('div', 'use-case-body');
      // The build escapes all text in it.
      body.innerHTML = useCase.html;
      view.replaceChildren(createElement('p', 'eyebrow', useCase.group), title, skills, sourceLink(useCase), body);
    }

    // The use cases page shows the index, or one use case. The index stays drawn, so that its role filter stays.
    // The same slug again changes nothing: popstate and hashchange both come here, and a new view would take
    // the focus from the link that a closed skill dialog gives it back to.
    function showUseCase(slug) {
      const useCase = (data.use_cases || []).find((entry) => entry.slug === slug);
      const next = useCase ? useCase.slug : null;
      if (next === state.useCase) return;
      const previous = state.useCase;
      state.useCase = next;
      byId('use-case-index').hidden = Boolean(useCase);
      byId('use-case-detail').hidden = !useCase;
      if (useCase) {
        renderUseCase(useCase);
        byId('main-content').scrollIntoView({ block: 'start' });
        byId('use-case-view').querySelector('h1').focus({ preventScroll: true });
        return;
      }
      const card = byId(`use-case-${previous}`);
      if (card) card.querySelector('h3 a').focus();
      else byId('main-content').scrollIntoView({ block: 'start' });
    }

    function showHeading(id) {
      const heading = byId(id);
      if (!heading || !byId('use-case-view').contains(heading)) return;
      heading.tabIndex = -1;
      heading.scrollIntoView({ block: 'start' });
      heading.focus({ preventScroll: true });
    }

    function appendInline(parent, text) {
      inlineParts(text).forEach((part) => {
        if (part.type === 'code') parent.appendChild(createElement('code', '', part.text));
        else if (part.type === 'link') {
          const link = createElement('a', 'inline-link');
          appendInline(link, part.text);
          link.href = part.href;
          link.target = '_blank';
          link.rel = 'noopener';
          parent.appendChild(link);
        } else parent.appendChild(documentRef.createTextNode(part.text));
      });
      return parent;
    }

    function changeCard(entry) {
      const card = createElement('article', 'change-card');
      card.id = entry.id;
      const column = (label, text) => {
        const element = createElement('div', 'change-column');
        if (label) element.appendChild(createElement('p', 'change-label', label));
        element.appendChild(appendInline(createElement('p', 'change-text'), text));
        return element;
      };
      const after = column(entry.before ? 'After' : '', entry.text);
      if (entry.items.length) {
        const list = createElement('ul', 'change-items');
        entry.items.forEach((item) => list.appendChild(appendInline(createElement('li'), item)));
        after.appendChild(list);
      }
      if (entry.before) {
        card.classList.add('has-before');
        card.appendChild(column('Before', entry.before));
      }
      card.appendChild(after);
      return card;
    }

    function changeRelease(release) {
      const section = createElement('section', 'change-release');
      const heading = createElement('h2', '', release.version ? `v${release.version}` : 'Unreleased');
      heading.id = `release-${release.id.replace(/\./g, '-')}`;
      section.setAttribute('aria-labelledby', heading.id);
      if (release.released) {
        const date = createElement('time', 'change-date', release.released);
        date.dateTime = release.released;
        heading.append(' ', date);
      }
      const counts = createElement('ul', 'change-counts');
      ['added', 'changed', 'removed'].forEach((name) => {
        const count = createElement('li');
        count.dataset.count = name;
        count.append(createElement('strong', '', String(release.counts[name])), ` ${name}`);
        counts.appendChild(count);
      });
      section.append(heading, counts);
      if (release.intro) section.appendChild(appendInline(createElement('p', 'change-intro'), release.intro));
      release.groups.forEach((group) => {
        // The filter hides this wrapper. It has no box of its own, so a hidden group takes no space.
        const wrapper = createElement('div', 'change-group');
        wrapper.dataset.changeGroup = group.name.toLowerCase();
        wrapper.dataset.categoryTone = changeTones[group.name] || 'slate';
        const body = createElement('div', 'change-group-body');
        body.appendChild(createElement('h3', 'change-group-title', group.name));
        group.entries.forEach((entry) => body.appendChild(changeCard(entry)));
        wrapper.appendChild(body);
        section.appendChild(wrapper);
      });
      return section;
    }

    // beforematch is the feature signal for searchable hidden="until-found" content.
    const supportsUntilFound = 'onbeforematch' in documentRef.createElement('div');

    function setChangeFilter(value) {
      const list = byId('change-list');
      value = filterChangeGroups(list.querySelectorAll('.change-group'), value, supportsUntilFound);
      byId('change-filters').querySelectorAll('.chip').forEach((chip) => chip.setAttribute('aria-pressed', String(chip.dataset.filterValue === value)));
    }

    function renderChanges() {
      const list = byId('change-list');
      const chips = byId('change-filters');
      if (!list || !chips) return;
      byId('change-filter-note').hidden = supportsUntilFound;
      list.replaceChildren(...data.releases.map(changeRelease));
      chips.replaceChildren(...['All', 'Added', 'Changed', 'Removed'].map((label) => {
        const chip = createElement('button', 'chip', label);
        chip.type = 'button';
        chip.dataset.filterValue = label.toLowerCase();
        chip.disabled = !supportsUntilFound && label !== 'All';
        chip.addEventListener('click', () => setChangeFilter(chip.dataset.filterValue));
        return chip;
      }));
      // The browser found a match in a hidden group: show all, so the chips agree with the page.
      list.addEventListener('beforematch', () => setChangeFilter('all'));
      setChangeFilter('all');
    }

    // The browser looks for the anchor before this file draws the cards, so go to the card here.
    function showChange(id) {
      const card = byId(id);
      if (!card || !card.classList.contains('change-card')) return;
      setChangeFilter('all');
      card.scrollIntoView({ block: 'start' });
    }

    function renderCommands() {
      const target = byId('command-list');
      if (!target) return;
      const input = byId('command-filter');
      const draw = () => {
        const shown = filterCommands(data.commands, input.value);
        setText('command-count', shown.length === data.commands.length
          ? `${shown.length} commands`
          : `${shown.length} of ${data.commands.length} commands`);
        if (!shown.length) {
          target.replaceChildren(createElement('p', 'command-empty', 'No commands match this filter.'));
          return;
        }
        const table = createElement('table', 'command-table');
        table.setAttribute('aria-labelledby', 'commands-title');
        const head = table.appendChild(createElement('thead')).appendChild(createElement('tr'));
        ['Command', 'What it does', 'Skill'].forEach((label) => {
          const cell = createElement('th', '', label);
          cell.scope = 'col';
          head.appendChild(cell);
        });
        const body = table.appendChild(createElement('tbody'));
        shown.forEach((command) => {
          const line = body.appendChild(createElement('tr'));
          line.appendChild(createElement('td')).appendChild(createElement('code', '', `/${command.name}`));
          line.appendChild(createElement('td', '', command.description));
          const skill = line.appendChild(createElement('td'));
          if (command.skill) skill.appendChild(skillChip(command.skill));
        });
        target.replaceChildren(table);
      };
      input.addEventListener('input', draw);
      draw();
    }

    function renderOptionalPlugins() {
      const target = byId('optional-plugin-list');
      if (!target) return;
      target.replaceChildren(...data.optional_plugins.map((plugin) => {
        const item = createElement('li');
        item.append(createElement('code', '', plugin.name), ` ${plugin.description}`);
        return item;
      }));
    }

    function detailBlock(title, className) {
      const block = createElement('section', className ? `detail-block ${className}` : 'detail-block');
      block.appendChild(createElement('h3', '', title));
      return block;
    }

    function invocationBlock(skill) {
      const block = detailBlock('Invoke on your host', 'detail-invoke');
      const label = createElement('label', 'flow-compare', 'Host');
      const select = createElement('select', 'flow-select');
      data.hosts.forEach((entry) => {
        const option = createElement('option', '', entry.name);
        option.value = entry.id;
        select.appendChild(option);
      });
      select.value = chosenHost.id;
      label.appendChild(select);
      const command = createElement('code', 'invoke-command');
      const button = createElement('button', 'copy-button');
      button.type = 'button';
      button.appendChild(createElement('span', 'copy-label', 'Copy'));
      const copyStatus = createElement('span', 'copy-status');
      copyStatus.setAttribute('role', 'status');
      copyStatus.setAttribute('aria-live', 'polite');
      copyStatus.setAttribute('aria-atomic', 'true');
      button.appendChild(copyStatus);
      const show = (host) => {
        command.textContent = invocationFor(host, skill.id);
        button.dataset.copyText = command.textContent;
        button.setAttribute('aria-label', `Copy ${host.name} invocation`);
      };
      select.addEventListener('change', () => {
        chosenHost = data.hosts.find((entry) => entry.id === select.value);
        show(chosenHost);
      });
      show(chosenHost);
      const row = createElement('div', 'invoke-row');
      row.append(command, button);
      block.append(label, row);
      if (skill.example_prompts.length) block.appendChild(createElement('p', 'invoke-example', `Example prompt: ${skill.example_prompts[0]}`));
      return block;
    }

    // What goes in and comes out, then the five lists of the catalog. All text goes in as text.
    function touchesBlock(skill) {
      const block = detailBlock('What it touches', 'detail-touches');
      const lane = createElement('div', 'touch-lane');
      const part = (title, className) => {
        const element = createElement('div', `touch-part ${className}`);
        element.appendChild(createElement('h4', '', title));
        return element;
      };
      const arrow = () => {
        const element = createElement('span', 'touch-arrow', '→');
        element.setAttribute('aria-hidden', 'true');
        return element;
      };
      const input = part('Goes in', 'touch-in');
      input.appendChild(createElement('p', '', skill.preferred_context));
      const self = part('Skill', 'touch-skill');
      self.appendChild(createElement('p', '', skill.display_name));
      const output = part('Comes out', 'touch-out');
      addList(output, skill.expected_outputs);
      lane.append(input, arrow(), self, arrow(), output);
      block.appendChild(lane);

      const list = createElement('dl', 'touch-list');
      [['reads', 'Reads'], ['writes', 'Writes'], ['runs', 'Runs'], ['network', 'Network'], ['posts', 'Posts']].forEach(([key, title]) => {
        const value = createElement('dd');
        if (skill.touches[key].length) addList(value, skill.touches[key]);
        else value.textContent = 'nothing';
        list.append(createElement('dt', '', title), value);
      });
      block.appendChild(list);
      if (skill.touches.note) block.appendChild(createElement('p', 'touch-note', skill.touches.note));
      return block;
    }

    function workflowButtons(workflowIds) {
      const list = createElement('div', 'detail-workflows');
      workflowIds.forEach((workflowId) => {
        const workflow = workflowById.get(workflowId);
        const button = createElement('button', '', workflow ? workflow.name : workflowId);
        button.type = 'button';
        button.dataset.openWorkflow = workflowId;
        list.appendChild(button);
      });
      return list;
    }

    // One strip for each workflow where the skill is a stage. A skill with no stage shows its related skills.
    function neighborBlock(skill) {
      const staged = skill.neighbors.length > 0;
      const block = detailBlock(staged ? 'Before and after in workflows' : 'Workflows and related skills', 'detail-wide detail-neighbors');
      skill.neighbors.forEach((entry) => {
        const strip = createElement('div', 'near-flow');
        // The build escapes all text in the SVG.
        strip.innerHTML = entry.svg;
        block.append(workflowButtons([entry.workflow]), strip);
      });
      const shown = new Set(skill.neighbors.map((entry) => entry.workflow));
      const supported = skill.workflow_membership.filter((id) => !shown.has(id));
      if (supported.length) block.append(createElement('p', 'near-note', 'Supports, but is not a stage of:'), workflowButtons(supported));
      if (!staged) {
        if (!supported.length) block.appendChild(createElement('p', 'near-note', 'not part of a workflow'));
        const related = createElement('div', 'detail-related');
        skill.related_skills.forEach((relatedId) => related.appendChild(skillChip(relatedId)));
        block.appendChild(related);
      }
      return block;
    }

    function renderDetail(skill) {
      const detail = byId('skill-detail');
      applyCategory(detail, skill.category);
      detail.replaceChildren();
      const header = createElement('div', 'detail-header');
      const titleBlock = createElement('div');
      titleBlock.appendChild(createElement('p', 'eyebrow', skill.category));
      const detailTitle = createElement('h2', '', skill.display_name);
      detailTitle.id = 'detail-title';
      titleBlock.appendChild(detailTitle);
      titleBlock.appendChild(createElement('p', 'skill-id', skill.id));
      header.appendChild(titleBlock);
      if (skill.documentation_completeness.status === 'specialized') header.appendChild(createElement('span', 'specialized-badge', 'Specialized compatibility skill'));
      detail.appendChild(header);
      detail.appendChild(createElement('p', 'detail-description', skill.short_description));
      detail.appendChild(invocationBlock(skill));
      // Below the invocation: a skill can have many commands, and the host and Copy controls stay in the first view.
      const commands = data.commands.filter((command) => command.skill === skill.id);
      if (commands.length) {
        const line = createElement('p', 'detail-commands');
        line.appendChild(createElement('strong', '', 'Commands'));
        commands.forEach((command) => line.append(' ', createElement('code', '', `/${command.name}`)));
        detail.appendChild(line);
      }
      detail.appendChild(touchesBlock(skill));

      const grid = createElement('div', 'detail-grid');
      const use = detailBlock('Use when');
      addList(use, skill.use_when);
      const avoid = detailBlock('Avoid when');
      addList(avoid, skill.avoid_when);
      grid.append(use, avoid);
      if (skill.documentation_completeness.status === 'specialized') grid.appendChild(createElement('p', 'detail-specialized detail-wide', skill.documentation_completeness.notes));
      const about = detailBlock('Description', 'detail-wide detail-about');
      about.appendChild(createElement('p', '', skill.description));
      const purpose = extraPurpose(skill.description, skill.primary_purpose);
      if (purpose) about.appendChild(createElement('p', '', purpose));
      grid.appendChild(about);
      grid.appendChild(neighborBlock(skill));
      if (skill.recommended_changes.length) {
        const notes = detailBlock('Catalog note', 'detail-wide');
        addList(notes, skill.recommended_changes);
        grid.appendChild(notes);
      }
      const tags = detailBlock('Intent tags');
      const tagList = createElement('div', 'detail-tags');
      skill.tags.forEach((tag) => tagList.appendChild(createElement('span', 'tag', tag)));
      tags.appendChild(tagList);
      grid.appendChild(tags);
      const prompts = detailBlock('Example prompts', 'detail-wide');
      const promptList = createElement('div', 'prompt-list');
      skill.example_prompts.forEach((prompt) => {
        const item = createElement('div', 'prompt-item');
        item.appendChild(createElement('span', '', prompt));
        const copy = createElement('button', 'copy-button', 'Copy');
        copy.type = 'button';
        copy.dataset.copyText = prompt;
        item.appendChild(copy);
        promptList.appendChild(item);
      });
      prompts.appendChild(promptList);
      grid.appendChild(prompts);
      const cases = (data.use_cases || []).filter((useCase) => useCase.skills.includes(skill.id));
      if (cases.length) {
        const caseBlock = detailBlock('Use cases');
        const caseList = createElement('ul', 'detail-use-cases');
        cases.forEach((useCase) => {
          const item = createElement('li');
          const link = createElement('a', '', useCase.title);
          link.href = `use-cases.html${serializeHash('use-case', useCase.slug)}`;
          item.appendChild(link);
          caseList.appendChild(item);
        });
        caseBlock.appendChild(caseList);
        grid.appendChild(caseBlock);
      }
      detail.appendChild(grid);
      const source = createElement('div', 'detail-source');
      source.appendChild(createElement('span', '', `Canonical source: ${skill.source_path}`));
      const link = createElement('a', '', 'Open repository source ↗');
      link.href = skill.source_url;
      link.target = '_blank';
      link.rel = 'noreferrer';
      source.appendChild(link);
      detail.appendChild(source);
    }

    function showDialog() {
      documentRef.body.classList.add('dialog-open');
      if (typeof dialog.showModal === 'function' && !dialog.open) dialog.showModal();
      else dialog.setAttribute('open', '');
      byId('detail-close').focus();
    }

    // The address to show when no skill dialog is open.
    function restingUrl() {
      if (page === 'workflows' && state.workflow) return serializeHash('workflow', state.workflow);
      if (state.useCase) return serializeHash('use-case', state.useCase);
      return `${window.location.pathname}${window.location.search}`;
    }

    function closeDialog(updateUrl) {
      if (dialog.open && typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
      documentRef.body.classList.remove('dialog-open');
      const returnFocus = dialogReturnFocus;
      dialogReturnFocus = null;
      if (returnFocus && typeof returnFocus.focus === 'function') returnFocus.focus();
      if (updateUrl && window.location.hash.startsWith('#skill/')) window.history.pushState(null, '', restingUrl());
    }

    function openSkill(id, updateUrl) {
      const skill = skillById.get(id);
      if (!skill) return;
      if (!dialog.open) dialogReturnFocus = documentRef.activeElement;
      renderDetail(skill);
      byId('detail-kicker').textContent = `${skill.category} · Skill details`;
      showDialog();
      dialog.scrollTop = 0;
      if (updateUrl !== false && window.location.hash !== serializeHash('skill', id)) window.history.pushState(null, '', serializeHash('skill', id));
    }

    function showWorkflow(id, moveFocus) {
      const next = workflowById.has(id) ? id : null;
      if (next !== state.workflow) Object.assign(state, { stage: 0, compare: '' });
      state.workflow = next;
      renderWorkflowView();
      if (!state.workflow) return;
      const heading = byId(`workflow-title-${state.workflow}`);
      byId('workflow-detail').scrollIntoView({ block: 'start' });
      if (moveFocus && heading) heading.focus({ preventScroll: true });
    }

    function openWorkflow(id, updateUrl) {
      if (!workflowById.has(id)) return;
      if (page !== 'workflows') {
        window.location.href = `workflows.html${serializeHash('workflow', id)}`;
        return;
      }
      closeDialog(false);
      showWorkflow(id, true);
      if (updateUrl !== false && window.location.hash !== serializeHash('workflow', id)) window.history.pushState(null, '', serializeHash('workflow', id));
    }

    function applyHash() {
      const locationHash = parseHash(window.location.hash);
      if (page === 'index') {
        // Send links to the earlier one-page portal to the page that now holds the section.
        if (locationHash.type === 'workflow' && workflowById.has(locationHash.id)) {
          window.location.replace(`workflows.html${serializeHash('workflow', locationHash.id)}`);
          return;
        }
        if (movedSections[locationHash.type]) {
          window.location.replace(movedSections[locationHash.type]);
          return;
        }
      }
      if (locationHash.type === 'skill' && skillById.has(locationHash.id)) {
        openSkill(locationHash.id, false);
        return;
      }
      closeDialog(false);
      if (page === 'changes') showChange(window.location.hash.slice(1));
      if (page === 'use-cases') {
        if (locationHash.type === 'use-case') {
          const [slug, heading] = locationHash.id.split('/');
          showUseCase(slug);
          if (heading) showHeading(heading);
        } else if (locationHash.type === 'start') showUseCase(null);
      }
      if (page !== 'workflows') return;
      if (locationHash.type === 'workflow' && workflowById.has(locationHash.id)) showWorkflow(locationHash.id, true);
      else if (locationHash.type === 'start') showWorkflow(null, false);
    }

    function updateFilter(group, value) {
      if (group === 'category') state.category = value;
      if (group === 'tag') state.tags = state.tags.includes(value) ? state.tags.filter((tag) => tag !== value) : [...state.tags, value];
      state.expandedCategory = null;
      renderFilters();
      renderSkills();
      renderCategoryBuckets();
      renderCategoryBucketPanel();
      const filterContainer = byId(group === 'category' ? 'category-filters' : 'tag-filters');
      const selected = Array.from(filterContainer.children).find((button) => button.dataset.filterValue === value);
      if (selected) selected.focus({ preventScroll: true });
    }

    function toggleCategoryBucket(category) {
      state.expandedCategory = categoryBucketState(state.expandedCategory, category, data.categories);
      state.category = state.expandedCategory || 'all';
      renderCategoryBuckets();
      renderCategoryBucketPanel();
      renderFilters();
      renderSkills();
      const selected = Array.from(byId('category-buckets').children).find((button) => button.dataset.categoryBucket === category);
      if (selected) selected.focus({ preventScroll: true });
    }

    function fallbackCopy(text) {
      const input = documentRef.createElement('textarea');
      input.value = text;
      input.style.position = 'fixed';
      input.style.opacity = '0';
      documentRef.body.appendChild(input);
      input.select();
      let copied = false;
      try {
        copied = typeof documentRef.execCommand === 'function' && documentRef.execCommand('copy');
      } catch (_) {
        copied = false;
      }
      input.remove();
      return Boolean(copied);
    }

    function copyText(button, text) {
      const original = button.textContent;
      const status = button.querySelector('.copy-status');
      const done = (copied) => {
        const message = copied ? 'Copied' : 'Copy failed';
        if (status) {
          status.textContent = message;
          window.setTimeout(() => { status.textContent = ''; }, 1200);
        } else {
          button.textContent = message;
          window.setTimeout(() => { button.textContent = original; }, 1200);
        }
      };
      const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : null;
      if (clipboard && typeof clipboard.writeText === 'function') {
        clipboard.writeText(text).then(() => done(true), () => done(fallbackCopy(text)));
      } else done(fallbackCopy(text));
    }

    function applyTheme(theme) {
      const resolved = themeState(theme, false);
      documentRef.documentElement.dataset.theme = resolved.theme;
      const toggle = byId('theme-toggle');
      toggle.textContent = resolved.buttonText;
      toggle.setAttribute('aria-label', resolved.ariaLabel);
      toggle.setAttribute('aria-pressed', String(resolved.isDark));
    }

    function resetFinder() {
      Object.assign(state, clearFilters());
      state.expandedCategory = null;
      byId('skill-search').value = '';
      renderFilters();
      renderSkills();
      renderCategoryBuckets();
      renderCategoryBucketPanel();
    }

    const hasFinder = Boolean(byId('skills-grid'));
    if (hasFinder) {
      on('skill-search', 'input', (event) => {
        state.query = event.target.value;
        renderSkills();
        renderCategoryBucketPanel();
        // The results move up to the reader. Hiding the hero instead would not help a reader who is lower in the list.
        if (state.query) documentRef.querySelector('.results-bar').scrollIntoView({ block: 'start' });
      });
      on('clear-search', 'click', () => {
        state.query = '';
        byId('skill-search').value = '';
        renderSkills();
        renderCategoryBucketPanel();
        byId('skill-search').focus();
      });
      on('clear-filters', 'click', resetFinder);
      on('empty-clear', 'click', resetFinder);
      on('category-buckets', 'click', (event) => {
        const button = event.target.closest('[data-category-bucket]');
        if (button) toggleCategoryBucket(button.dataset.categoryBucket);
      });
      on('category-filters', 'click', (event) => {
        const button = event.target.closest('[data-filter-group="category"]');
        if (button) updateFilter('category', button.dataset.filterValue);
      });
      on('tag-filters', 'click', (event) => {
        const button = event.target.closest('[data-filter-group="tag"]');
        if (button) updateFilter('tag', button.dataset.filterValue);
      });
    }
    on('workflow-back', 'click', (event) => {
      event.preventDefault();
      showWorkflow(null, false);
      window.history.pushState(null, '', restingUrl());
      byId('main-content').scrollIntoView({ block: 'start' });
    });
    on('use-case-back', 'click', (event) => {
      event.preventDefault();
      window.history.pushState(null, '', `${window.location.pathname}${window.location.search}`);
      showUseCase(null);
    });
    documentRef.addEventListener('click', (event) => {
      const skillButton = event.target.closest('[data-open-skill]');
      if (skillButton) openSkill(skillButton.dataset.openSkill);
      const workflowButton = event.target.closest('[data-open-workflow]');
      if (workflowButton) openWorkflow(workflowButton.dataset.openWorkflow);
      const copyButton = event.target.closest('[data-copy-text]');
      if (copyButton && !skillButton) copyText(copyButton, copyButton.dataset.copyText);
    });
    documentRef.addEventListener('keydown', (event) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k' || dialog.open || !hasFinder) return;
      event.preventDefault();
      byId('skill-search').focus();
    });
    byId('detail-close').addEventListener('click', () => closeDialog(true));
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      closeDialog(true);
    });
    byId('theme-toggle').addEventListener('click', () => {
      const isDark = documentRef.documentElement.dataset.theme === 'dark';
      const nextTheme = isDark ? 'light' : 'dark';
      applyTheme(nextTheme);
      try { window.localStorage.setItem('agent-toolbelt-theme', nextTheme); } catch (_) { /* Storage is optional for file://. */ }
    });
    let savedTheme = null;
    try {
      savedTheme = window.localStorage.getItem('agent-toolbelt-theme');
    } catch (_) { /* Storage is optional for file://. */ }
    const prefersDark = Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    applyTheme(themeState(savedTheme, prefersDark).theme);
    window.addEventListener('hashchange', applyHash);
    window.addEventListener('popstate', applyHash);
    renderHosts();
    renderTaskShortcuts();
    renderHeroInstall();
    renderHostSetup();
    renderStartHere();
    if (hasFinder) {
      renderCategoryBuckets();
      renderFilters();
      renderSkills();
      renderCategoryBucketPanel();
    }
    renderWorkflowView();
    renderUseCases();
    renderChanges();
    renderCommands();
    renderOptionalPlugins();
    applyHash();
    return { state, openSkill, openWorkflow, renderSkills };
  }

  return { categoryBucketState, categorySkillIds, clearFilters, extraPurpose, filterChangeGroups, filterCommands, filterSkills, inlineParts, invocationFor, init, librarySections, normalizeText, parseHash, rankSkills, serializeHash, skillSearchText, themeState };
}));
