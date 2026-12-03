# Review loop rules

These rules apply to each loop that reviews, fixes, and reviews again. Plan readiness review and
`pr-improve` use them. The round rules are adapted from
[google/elephant-goldfish-model](https://github.com/google/elephant-goldfish-model) (Apache-2.0).

## Terms

- **Settled finding:** a finding that the loop decided and closed, such as a rejected or deferred
  finding. A reviewer must not reopen it without new evidence.
- **Fixed finding:** a finding that an edit addressed. The next round checks the fix.
- **New finding:** a finding that is neither settled nor fixed, and that no earlier round raised.

## Clean round

A round is **clean** when every reviewer that the round needs ran and parsed, and the round has no new
finding. A settled finding or a re-raised fixed finding that stays fixed does not make a round
dirty.

## Reviewer that did not run

A reviewer that failed, timed out, or returned output that you cannot parse is **not run**. It is
never zero findings. Retry it once. If it still fails, the round is not clean and not dirty.
Report `not run` for that reviewer. A loop that ends with a reviewer not run cannot report
`converged`.

## Convergence

- Two clean rounds in a row mean the loop **converged**. Stop.
- The loop runs at most 5 rounds. When round 5 is not the second clean round, stop and report
  `capped-not-converged` with the open findings. A cap is not convergence.
- **Churn:** a new finding at the scope of a fix that the loop applied in the round before is churn.
  Two rounds of churn on one scope mean the structure is wrong. Stop editing and escalate the
  structural choice with the findings from both rounds.
- A round that adds no fix and no new finding but had a reviewer not run does not count toward
  the two clean rounds.

## Fresh-context reviewer

A reviewer that shares the conversation of the author is not a fresh-context review. The reviewer
gets the artifact and a reading list, and no author history. When the host has no sub-agent tool,
run a self-review, label it `Self-review: not independent`, and do not report an independent
result.
