# DESC: active code cleanup (apply on opt-in) + detect-only smell scan
pack_simplify() {
  cmd simplify
  cmd code-smell

  skill simplify SKILL.md
  skill simplify references/smell-taxonomy.md
  skill simplify references/apply-discipline.md
  skill simplify references/code-graph-acceleration.md
}
