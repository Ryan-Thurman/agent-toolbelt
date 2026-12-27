# Test count check

Use this check when a change must keep behavior. A green result does not show that the same tests ran.

## Record before the first edit

- Take the test command that the skill already uses for its last test run. Do not add another command or a wider scope.
- Run it one time on the tree as it is before your first edit.
- Record the command, its folder, and the number of passed, failed, and skipped tests. Count tests, not test files.
- Record the test names with their results when the runner prints them with a normal flag. Use the same flag in both runs.

## Compare after the last edit

- Run the same command from the same folder on the final tree. A later edit makes the comparison out of date.
- Compare the passed, failed, and skipped counts, the total, and the names.
- List the tests that this work added, and subtract them before you compare. A new test can hide a lost one.
- Compare the total too. A failed test that now passes can hide a lost test.

## Differences that stop the work

Stop and find the reason for each of these results:

- Fewer passed tests
- A new skipped test
- A test name that is gone
- A run that collected no tests, before or after the edits

Then decide what the difference is:

1. Repeat the same command one time.
2. If the difference goes away, report a flaky test. Give its name when you know it.
3. If the difference stays, only these reasons are valid. Name each one in the report, with its tests:
   - The test covered code that the plan removes.
   - The test moved. Give its new name.
4. For any other reason, correct or revert the change.
5. If you cannot, report that the work is not complete, and give the difference.

## Tests that failed before

A recorded test failure from before the first edit does not block continuation or completion when it is unchanged.
List each existing failure in the report. New failures block completion.

## Report

The report has one line with the counts:

`Tests: before <p> passed, <f> failed, <s> skipped. After <p> passed, <f> failed, <s> skipped.`

After that line, list the added tests, the valid reasons, the flaky tests, and the tests that failed before.

When the runner gives no counts, or one of the two runs does not exist, write `Tests: test count not checked (<reason>)`.
Never say in that case that the tests are the same.
When you have counts but no names, say that you did not compare the names.
