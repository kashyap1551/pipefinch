# PF-1b report

**Status:** branch `pf-1-foundation`; work commit 19fb983 (this report is in the commit right after it). `npm run verify` green: tsc, lint 0 errors 0 warnings, 143 tests, build. Browser test not run (no app code changed).

**The round is not complete: nothing is on GitHub yet.**

## Done

- The three reviewer additions are checked and committed. The deny and ask lists match PF-1 apart from formatting.
- 3 new tests in `tests/claudeGuards.test.ts`: every PF-1 deny rule is still there; no allow entry names `git push`, `rm`, `curl`, `wget`, an env path or `npm install`/`npm i`; no allow entry is wide enough to cover a push, delete, download or install command.
- Remote `origin` added. Before pushing: the repo could not be read without a login, and showed no branches with one.
- Handoff and decisions updated.

## Push result

| Branch | Result |
| - | - |
| `main` | refused |
| `pf-1-foundation` | not attempted: its commits carry the same address |

Exact error lines:

```
remote: error: GH007: Your push would publish a private email address.
 ! [remote rejected] main -> main (push declined due to email privacy restrictions)
```

This is not the `workflow` permission refusal. Whether the token has that permission is still untested.

## Decision for the owner: how to get the push through

The commits are signed with an email address that GitHub is set to keep private.

- **A (recommended): sign with GitHub's private "noreply" address.** The owner copies it from GitHub → Settings → Emails (it looks like `ID+USERNAME@users.noreply.github.com`). The builder sets it for this repo only and re-signs all existing commits on both branches. Cost: commit IDs change, including those quoted in the handoff. No force-push is needed, because nothing is on GitHub.
- **B: switch off "Block command line pushes that expose my email" on that GitHub page.** Nothing is rewritten. Cost: the address is stored in the commits on GitHub, readable by anyone who can ever read the repo.

GitHub's page says the check looks at the most recent commit. So re-signing only the newest commit would pass the check but still upload the address in the older ones.

Also before the push: the history includes `.env.example` (from PF-1). The builder may not open env files, so the owner may want to confirm it holds no real key.

## Allow list: what is too broad

Nothing was changed; these are for the reviewer to decide. Most serious first.

| Entry | Why | Suggested change |
| - | - | - |
| `defaultMode: acceptEdits` | It also auto-approves `rm`, `rmdir`, `mv`, `cp`, `sed`, `mkdir`, `touch` inside the project. So `rm file` or `rm -r folder` runs without asking (only the `rm -rf` forms are denied), and so does `sed -i`, which rule 7 forbids. The new tests check the allow list only and do not catch this. | Add ask rules for `rm`, `rmdir` and `sed`, and check that they prompt. |
| `Bash(git diff*)` | Also matches `git difftool`, which can run any program. `git diff --no-index` can print any file, including an env file, and no Bash deny rule names that. | `Bash(git diff)` and `Bash(git diff *)`; deny `--no-index` and env paths. |
| `npm run verify`, `npm test*`, `npm run test*`, `npm run build`, `npm run lint*`, `npm run e2e`, `npx vitest *`, `npx playwright test*`, `npx eslint *` | They run code from the repo, which the builder can edit without asking. What a script does inside is not checked against the command rules. | Needed for building. Accept knowingly; narrow `npm run test*`. |
| `Bash(git switch *)` | Includes `-f` / `--discard-changes` (throws away uncommitted work) and `-C` (moves an existing branch). | Deny those flags. |
| `Bash(git fetch*)` | `--upload-pack` can run a program. | `Bash(git fetch)` and `Bash(git fetch origin)`. |
| `Bash(git add *)`, `Bash(git commit *)` | Include `git add -f` on an ignored env file, and `git commit --amend`. | Deny the force-add forms; ask for `--amend`. |
| `Bash(ls*)` | Also matches any command starting with "ls", such as `lsof`. Minor. | `Bash(ls)` and `Bash(ls *)`. |

`WebSearch` and the `WebFetch` documentation sites look fine; `domain:hunter.io` does not cover `api.hunter.io`.

Sources: https://code.claude.com/docs/en/permissions , https://code.claude.com/docs/en/permission-modes , https://docs.github.com/en/account-and-profile/how-tos/email-preferences/blocking-command-line-pushes-that-expose-your-personal-email-address , https://docs.github.com/en/account-and-profile/reference/email-addresses-reference . The `git` options named above are from general git knowledge and were not run.
