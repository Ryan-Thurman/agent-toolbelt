# Closed rule

A closed rule names the input that the software accepts, and gives one answer for all other input.
Without it, each new form of the input becomes one more repair.

## When it applies

A closed rule is required when the title or the behavior of a slice says that the software detects,
recognizes, parses, matches, classifies, or guesses input. Acceptance criteria are part of the behavior.
Another word for the same act counts, such as `validate a file`, `import`, or `extract`.
So does the same act in another language, and an act behind a flag or a condition.
When you are not sure, it applies.
When it clearly does not apply, leave the part out and report nothing.

## Ask for a smaller promise first

Ask if a smaller promise is enough. For example, the user picks the format, and the software does not guess it.
When the smaller promise leaves no input form to judge, record it as a decision. No rule is necessary then.

## Write the rule

1. **Accepted forms.** A short, finite list. An open end, such as `etc.`, `such as`, or `common formats`,
   does not close it. A list of forms to refuse does not close it.
2. **One safe answer for all else.** For example `unknown`, a refusal that names the reason, or no change.
   A best guess is not a safe answer.
3. **Acceptable mistake.** Name one mistake that is fine and one that is not fine.
   The safe answer must cause only the fine one.

## Example

A service reads a timeout setting that a user types.

Bad: "Accept the usual ways to write a duration, and reject bad ones."
Nobody can list the usual ways, so each review finds one more.

Good:

- Accepted: a whole number followed directly by `s`, `m`, or `h`.
- All else: refuse it with a message that names the setting, and keep the old value.
- Fine mistake: `1.5h` is refused.
- Mistake that is not fine: `5` is read as 5 minutes.
