# Deep-tier orchestration

Extends the standard fan-out (`fan-out.md`). Read that first: this only adds the deep upgrades. The
deep tier is the "reach for the thermo-nuclear bar" tier: maximum coverage + adversarial
verification. It costs about 8× a light review.

## 0. Setup and blast-radius map

- Run the standard setup in `fan-out.md` §0, including the frozen diff and the repo config.
- **Blast-radius map.** For each exported/public symbol the diff changes, grep importers and
  matching test files, and produce a short impact map (changed symbol -> who depends on it -> which tests
  cover it). Pass this to every facet so they reason about ripple effects, not just the hunk.
  When code-graph graph tools are in the tool list, build the map with `code-graph-acceleration.md`.

## 1. Select facets (deep = everything)

Run **all** facets: correctness, security, performance, tests, standards, and **maintainability via
`facets/maintainability-deep.md`** (thermo-nuclear bar). Add **spec-alignment**
(`facets/spec-alignment.md`) when supplied intent includes checkable acceptance criteria. Add **reliability**
(`facets/reliability.md`) when the change signal in `fan-out.md` applies, or when repo **Always run**
or `--focus` names it. For the facets that always run at deep, **Always run** is a no-op.
**Emphasis**/`--focus` still tell a facet to go deeper and lower its threshold.

## 2. Spawn facet sub-agents in parallel

As standard, and add the blast-radius map to each prompt.

## 3. Dual-judge verification (replaces the single critic)

After aggregate and dedup (`fan-out.md` §3), run the procedure in `dual-judge.md`. When the judges
**refute** a finding (false or no real consequence, not stale), record it in the rejection memory
(`rejection-memory.md`), as the standard critic does, but only after the recheck in section 3.5.

## 3.5. Recheck of dropped findings

Run `dropped-recheck.md` on the findings that the judges refuted (not stale) before you record any
rejection.

Without a sub-agent tool, use the self-review path in `fan-out.md`. The two judges then run in one
session and are not blind to each other. Label the report `Self-review: facets not independent`.

## 4. Remaining steps

Run `fan-out.md` §5–8 and its failure handling unchanged. With `--benchmark`, the token footer
includes facet, dual-judge, and tiebreaker tokens.
