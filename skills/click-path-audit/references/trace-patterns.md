# Trace patterns and report formats

Load this file at step 2 of the audit, and again for steps 4 and 6.

## Store map format

Write one block for each store. List each action with the fields it sets and the fields it resets.

```
STORE: editorStore
  openEditor(doc)        sets: {doc, isEditing}
  setDraftDirty(bool)    sets: {isDirty}
  loadDocument(id)       sets: {doc}   resets: {isDirty, saveError}
  reset()                resets: everything

DANGEROUS RESETS
  loadDocument resets isDirty, which setDraftDirty owns.
```

An action that clears a field it does not own is a `dangerous reset`. Every later trace uses this list.

## Touchpoint trace format

```
TOUCHPOINT: "Save draft" button, Toolbar:42
  onClick:
    1. setDraftDirty(true)    sets {isDirty: true}
    2. loadDocument(doc.id)   resets {isDirty: false}   <- conflict
  EXPECTED: the unsaved-changes marker shows
  ACTUAL: isDirty is false after the handler
  VERDICT: finding, sequential undo
```

## The six patterns

### 1. Sequential undo

A later call resets state that an earlier call set. The earlier call has no lasting effect.
Check each call after the first against the `dangerous reset` list of the store map.

### 2. Async race

Two async calls write the same state. The final value depends on which call finishes last.
Check handlers that start two requests, and handlers that start a new request before an old one settles.

### 3. Stale closure

A handler reads a state value that the closure captured. Two updates in a row both use the old value,
so the state changes once, not twice. Look for `setX(x + 1)` called twice, and for a `useCallback`
with a missing dependency. A functional update, `setX(prev => prev + 1)`, does not have this fault.

### 4. Missing transition

The label promises an action that the handler does not do. Examples: "Save" only validates,
"Delete" sets a flag and never calls the API, "Send" calls an endpoint that no longer exists.

**Written and never read** is the same fault: a control saves a value, and no code acts on it. For each
field that a new control writes, search the whole repository for a reader, also outside the audit scope.
A reader is code that changes the screen, a request, or other behavior because of the value. The write,
the type, the default value, a test, and the control that shows its own value are not readers. A field
with no reader is a finding. If the reader can be outside the repository, for example in a backend
service, mark the finding `Suspected` and ask the user where the code reads the value.

### 5. Conditional dead path

A branch guard is false at the time the handler runs, so the main action never runs.
Trace the value of the guard at the call, not at the time you wrote the code.

### 6. Effect interference

The handler sets a state value. An effect that watches that value, or a value that the handler changes,
resets it. The user sees nothing happen. Search the component for each effect that lists the written field.

## Finding format

```
CLICK-PATH-001: High
  Touchpoint: "Save draft" button in Toolbar.tsx:42
  Pattern: sequential undo
  Status: Confirmed | Suspected
  Trace:
    1. setDraftDirty(true)    sets {isDirty: true}
    2. loadDocument(doc.id)   resets {isDirty: false}
  Expected: the unsaved-changes marker shows.
  Actual: the marker stays hidden.
  Fix: reorder the calls, or remove the reset from loadDocument and give isDirty one owner.
  Test: a test that clicks the button and expects the marker.
```

Number the findings in report order. Put the findings first, then the table of traced touchpoints with their verdicts.
