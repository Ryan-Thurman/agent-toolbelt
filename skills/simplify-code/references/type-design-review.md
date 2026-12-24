# Type design review

A type design review asks one question: can the code build a value that the domain does not allow?
An invariant is a rule that is always true for a valid value, for example "a refund amount is never more than the paid amount".
Use this list in `/code-smell` mode for the state family, when the scope has domain types such as classes, structs, records, enums, or schema types.
This list finds leads. Read the code to confirm each lead before you report it.
The scan is detect-only. A new type or a new constructor changes the public interface, so do not mark it `safe` for `/simplify-code`.

## Four checks

Rate each domain type on the four checks. Use `strong`, `partial`, or `weak` for each check, not a number.

| Check | Question | Weak signs |
| --- | --- | --- |
| Encapsulation | Can code outside the type break its invariant? | Public mutable fields. Setters with no validation. A collection field that callers can change in place. |
| Invariant expression | Does the type state the domain rule, or does a comment state it? | A comment such as "must be positive" with no check. Two optional fields where exactly one must have a value. A status string that any text can fill. |
| Invariant usefulness | Does the invariant stop a real bug in this domain? | A check that the domain does not need. A rule that blocks a value that the product accepts. |
| Enforcement | Does the compiler or one constructor enforce the rule, or does each caller enforce it? | The same validation in many callers. A cast, `any`, `unknown`, `as`, `!`, or `unsafe` that skips the check. A public constructor next to a validating factory. |

## Leads to look for

| Pattern | Why it is a defect | Stronger form | Severity |
| --- | --- | --- | --- |
| Boolean pair or optional pair that encodes one state, for example `isLoading` and `error` together. | Code can build a state that has no meaning, such as loading and failed at the same time. | One tagged union or enum with one variant for each state. | medium |
| Primitive for a domain value: a plain `string` for an email, an ID, or a currency, or a plain `number` for money. | Callers can swap two IDs, or add cents to dollars, and the compiler accepts it. | A small value type or a branded type with one validating constructor. | medium |
| Validation in callers, not in the type. | One caller forgets the check, and an invalid value enters the system. | Validate once at construction. Make other construction paths private. | high when the value writes data, moves money, or handles auth |
| Mutable field that other fields depend on, for example `items` and `total`. | A change to one field leaves the other wrong. | Derive the dependent value, or change both in one method. | medium |
| Escape hatch near the boundary: a cast, a non-null assertion, or an `unknown` parsed without a check. | The type claims a guarantee that the code never checked. | Parse at the boundary with a schema or a guard, then pass the checked type. | high at a trust boundary, medium elsewhere |
| Status field with free text, or an enum with transitions that any code can set. | Code can move an entity to a state that the workflow does not allow. | A closed enum, and one function that owns each transition. | medium |

## How to confirm a lead

A lead is a real finding only when all of these are true:

1. You can name a value that the type allows and the domain does not allow.
2. Code that can build that value exists in the scope, or a public API lets a caller build it.
3. The invalid value has a consequence: wrong data, a crash later, or a check that each caller must repeat.
4. The repository does not choose the loose type on purpose. Look for a comment with a reason, a generated type, or an interface owned by another system.

Do not report a generated type, a vendored type, or a wire format that another system owns.
For these, suggest a checked wrapper at the boundary in place of a change to the type.

## Report

Report each confirmed lead as a `/code-smell` finding in the state family.
In `evidence`, name the type and its file, the four ratings, and the invalid value that the code can build.
In `recommendation`, name the stronger form from the table.
Set `risk` to `review` and `action` to `refactor`, or `inspect` when the lead needs more reading. Do not mark a type change `safe`.
