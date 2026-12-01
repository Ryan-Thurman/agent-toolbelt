# Accelerate with rct (optional)

This skill works with `scripts/doc_claims.py` and `git grep`. That is the default and always applies.
If the [rct](https://github.com/Ryan-Thurman/RyansContextToolbelt) tools are in the session
(a graph of this repository is indexed), use them for the lookups that text search does badly.
Nothing here is required. If the tools are not present, ignore this file.

| Step | rct tool |
| --- | --- |
| A symbol is missing by name. Find the renamed or moved one. | `search_text({query})`, `build_context_pack({query})` |
| A doc names a function. Read its current signature and callers. | `get_definition({symbol})`, `context_for({symbol})` |
| A doc says why code exists. Check the recorded rationale. | `why({symbol})` |
| A doc names a file. Confirm that the file exists under another name. | `find_files({query})` |

The graph shows structure. It does not show strings, config keys, or flags, so still run `git grep` for those.
Read the file for any detail that the graph leaves out.
