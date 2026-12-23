# Silent failure hunt

A silent failure is a failure that the code hides. The program goes on, and the error shows up later
in a different place, or never. Use this list in `/code-smell` mode for the errors family.
This list finds leads. Read the code to confirm each lead before you report it.
The scan is detect-only. A fix that changes error behavior is a behavior change, so do not route it to `/simplify-code`.

## How to confirm a lead

A lead is a real finding only when all of these are true:

1. A failure can reach this code. Name the call that can fail and how.
2. The code hides the failure. No caller, log, metric, or return value shows it.
3. The hidden failure has a consequence: wrong data, a stuck state, or a diagnosis that takes longer.
4. The repo does not state the behavior as a rule. Look for a comment with a reason, a test that expects the swallow, or a documented best-effort path.

A hidden failure is intended when the code is best-effort by design. Examples are a cache write, a metric send, and a cleanup in a `finally` block.
For these, a log line at low severity is enough. Report them as `low` severity, or drop them.

## Hunt list

Severity is the default. Raise it when the code writes data, moves money, or handles auth. Lower it for best-effort paths.

| Pattern | Why it is a defect | Safer form | Severity |
| --- | --- | --- | --- |
| Empty handler: the catch block has no code, or only a comment. | The error is lost. The caller cannot tell success from failure. | Handle the error, or let it propagate. If the swallow is intended, write the reason in a comment and log at debug level. | high |
| Failure turned into a value: `catch` returns `null`, `[]`, `{}`, `0`, or `false`. | The caller reads "no data" when the truth is "the call failed". A later step then acts on false data. | Return an explicit result type, or throw. Keep "empty" and "failed" as different outcomes. | high |
| Rejection turned into a default: `.catch(() => [])`, `.catch(() => null)`, `or_else(\|_\| default)`. | The same as above, in one line. It is easy to miss in review. | Handle only the expected error kind. Let others propagate. | high |
| Dangerous fallback: a default value hides a missing config, a missing key, or a failed lookup. For example `process.env.KEY \|\| "dev"` or `d.get("x", 0)` for a required field. | The program runs with a wrong value, often in production. | Fail at startup or at first use for a required value. Allow a default only for an optional value. | high |
| Catch-all handler: `catch (e)`, `except Exception`, `rescue => e`, or `recover()` around a wide block. | It also catches bugs and errors that the code did not plan for. | Catch the narrow error type. Keep the `try` block small. | medium |
| Log and forget: the handler logs and then goes on as if the step succeeded. | The log is the only trace. No caller or alarm can react to it. | Log and rethrow, or log and return a failure the caller must check. | medium |
| Log with no context: `log("error")`, or a message with no operation, input id, or error object. | The log line cannot be traced to a cause. | Log the operation, the key ids, and the error with its stack. | low |
| Wrong severity: a data-loss error logged at `info` or `debug`. | Alerts and dashboards do not see it. | Use the severity that matches the effect. | medium |
| Lost cause: a rethrow that drops the original error, such as `throw new Error("failed")`, or `raise X` without `from e`. | The stack trace and the root cause are gone. | Wrap with the cause: `new Error("...", { cause: e })`, `raise X from e`, `fmt.Errorf("...: %w", err)`. | medium |
| Lost error in a return: Go `_ = f()` or `x, _ := f()` for a call that can fail. Unchecked result of a call that returns an error code. | The failure has no path to a caller. | Check the error. Write `_ =` only with a comment that gives the reason. | high |
| Floating promise: an `async` call with no `await`, no `.catch`, and no returned promise. A task started with no join and no error hook. | A rejection becomes an unhandled rejection, or vanishes. The caller sees success. | `await` the call, return it, or attach an error handler. | high |
| Callback error ignored: a Node callback that does not check its `err` argument. An event handler with no `error` listener. | The error is dropped, and the data argument is `undefined`. | Check `err` first, in every callback. Add the listener. | medium |
| Partial failure hidden: a batch or `Promise.allSettled` loop where failed items are dropped and the code reports success. | Some work is lost with no sign. | Collect the failures. Report them, or fail the batch. | high |
| No timeout or error path on I/O: a network, file, or database call with no timeout and no handler. | A slow dependency hangs the caller. A failure has no defined result. | Set a timeout. Handle the failure at a boundary that can act on it. | medium |
| No rollback: a multi-step write where a failed step leaves earlier steps in place. | The data stays half-done. | Use a transaction, or add a compensating step on failure. | high |
| Retry that hides the failure: a retry loop that gives up and returns normally, or retries with no limit. | The caller treats a final failure as success, or the loop never ends. | Limit the retries. Throw or return the last error after the limit. | medium |
| Success status on failure: an HTTP handler or job that returns 200 or exit code 0 after it caught an error. | Clients, CI, and schedulers read the run as good. | Return a failure status that matches the error. | high |

## Short examples

Each pair shows the lead and a safer form.

```ts
// Lead: a failed read looks like an empty list.
const users = await fetchUsers().catch(() => []);
// Safer: handle the one expected error. Let others propagate.
const users = await fetchUsers().catch((e) => {
  if (e instanceof NotFoundError) return [];
  throw e;
});
```

```python
# Lead: a bare except hides every error, including bugs.
try:
    save(order)
except Exception:
    pass
# Safer: catch the narrow type, keep the cause, and tell the caller.
try:
    save(order)
except DuplicateOrder as e:
    raise OrderRejected(order.id) from e
```

```go
// Lead: the error from Close is dropped on a write path.
defer f.Close()
// Safer: return the Close error when the write path needs it.
if err := f.Close(); err != nil {
    return fmt.Errorf("close %s: %w", name, err)
}
```

## Cues for a first pass

Treat these as leads only. The taxonomy rule applies: a cue is not a finding.

- An empty `{}` after `catch`, `except ...: pass`, or `rescue; end`.
- `.catch(() =>`, `catch (_`, `_ = ` on a call, `|| ""`, `|| []`, `|| {}`, `?? defaultValue` on required data.
- An `async` function call as a bare statement.
- A `console.error`, `log.error`, or `logger.warn` call that is the last statement in a handler.

## Report rules

- Put each confirmed finding in the `errors` category. Give the pattern name, the call that can fail, and the consequence.
- Set `risk` to `review`. Set `action` to `guard` when a check is missing, or `inspect` when the lead needs more reading. The fix changes how errors flow, so a `safe` row is wrong here.
- When the lead is a bug that already causes wrong output, put it in `Out of scope` and hand it to `bug-to-fix`.
