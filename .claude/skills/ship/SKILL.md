---
name: ship
description: Ship the current branch without waiting - run the local CI gate, commit, push, open the pull request and squash-merge it into main straight away. Use only when the user asks to "ship", "commit, PR and merge" or "merge it", or from /pipeline. Not for a plain "commit" or "open a PR".
---

# Ship

Commit, pull request, merge, in one go. **The local gate is the CI**: nothing on GitHub has to be waited for, so a merge is only
as good as the gate. Being asked for `/ship` is the go-ahead to merge this branch; don't ask again and don't wait for hosted checks.
If the user said "no merge" or "draft", stop after step 4.

## 1. Branch
`git fetch origin main && git branch --show-current`. Never `main`: if you are on it, make a `feat/`, `fix/` or `docs/` branch first
(use the branch the session was told to use, if there is one). If `origin/main` has moved, `git merge --no-edit origin/main` now.
The same merge is how you go on using a branch whose last pull request was squash-merged: never reset it, or the push would need force.

## 2. Gate and review
```bash
node .claude/skills/ship/gate.mjs --plan   # what will run and why
node .claude/skills/ship/gate.mjs          # 2 s for docs, about 3.5 min for src/world (run it in the background)
```
It picks the checks from the files changed, runs them in parallel and stamps the exact git tree that passed. Port 5173 must be free.
It also prints `LOOK` when the change is visible: a merge then needs screenshots you have opened (`/screenshot`), which no script can judge.

**Review:** while the gate runs, one read-only agent that did not write the change reads `git diff origin/main` plus untracked files: `bug-hunter` for code,
`docs-auditor` for docs and skills, the matching auditor from the table in `/pipeline` for the rest. Check each finding yourself. If you fix one, the gate runs again.
Skip this only when `/pipeline` has just done it.

**Red gate:** fix the cause and run it again, at most 2 fix rounds, then stop (see "When not to merge"). Never get to green by
skipping a test, widening an `ALLOW` list, loosening a threshold or editing the gate.

## 3. Commit and push
Stage the files you meant to change by name, read `git diff --cached --stat`, and commit as `feat:` / `fix:` / `docs:` / `test:` / `chore:`
with the session's attribution lines. The repo is public: no secrets, home paths, emails or hosting details. Then:
```bash
node .claude/skills/ship/gate.mjs --check && git push -u origin HEAD
```
`--check` fetches, and fails if anything was edited after the gate passed or if `main` moved. Then run the gate again; don't argue with it.

## 4. Pull request
Reuse the branch's open pull request, or create one (REST, so it works where `gh pr` is refused). Write the body to a scratch file:
what changed and why, the gate's `passed` line, screenshots looked at, anything left undone.
```bash
gh api repos/{owner}/{repo}/pulls -f title='<commit subject>' -f head="$(git branch --show-current)" -f base=main -F body=@<scratch>/body.md --jq '.number'
```

## 5. Merge now
```bash
gh api -X PUT repos/{owner}/{repo}/pulls/<n>/merge -f merge_method=squash -f sha="$(git rev-parse HEAD)" --jq '.merged'
```
`sha` makes GitHub refuse if the branch is not exactly what passed. If it refuses:
- **405, mergeability still being computed** (right after creating it): try again after 5 s, up to 3 times.
- **405 draft:** mark it ready first (`gh pr ready <n>`, or `gh api -X POST repos/{owner}/{repo}/pulls/<n>/ccr/ready_for_review` in a cloud session).
- **409 or a conflict:** someone else moved the branch or `main`. Merge it in, back to step 2.
- **A review, a required check or a branch rule blocks it, or permission is denied:** leave the pull request open and report it. Never bypass a rule, and never approve your own work.

## 6. Prove it landed
```bash
git fetch origin main && git diff --quiet HEAD origin/main && echo "main is the tree that passed"
```
If they differ, another merge got in between: check it as it is: `git switch --detach origin/main && node .claude/skills/ship/gate.mjs --all`. If `main` is broken, ship a revert of your commit
first, then fix forward on a new branch. Report the pull request link, the gate result and what was not checked.

## When not to merge
Push, leave the pull request as a **draft**, and say why, when: the gate is still red after 2 fix rounds; an independent review found a
correctness problem you have not fixed; a visible change has not been looked at; or the diff adds or removes a dependency, changes the
architecture, or touches `.claude/settings.json` or `.claude/hooks/` and the user did not ask for that.
