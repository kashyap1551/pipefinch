# PF-1c report: private commit email, tighter permissions, push

**Status:** branch `pf-2n-core`, work commit 483a0d7 (this report is in the commit right after it). `npm run verify` green: tsc, lint 0 errors 0 warnings, 307 tests (299 before), build. Browser test not run (no app code changed). Everything is on GitHub.

## Branch tips, old → new

| Branch | Old | New |
| - | - | - |
| `main` | f216a1b | d593d9f |
| `pf-1-foundation` | ad97aac | 90fe20f |
| `pf-2n-core` | 11b9e7c (the "PF-1c: reviewer files" commit) | b2370a8, then 483a0d7 |

The files are exactly the same before and after the re-signing, and the messages are unchanged. Every commit ID and commit date changed (the dates are now the time of re-signing).

<details><summary>All re-signed commits</summary>

| Old | New | Subject |
| - | - | - |
| f216a1b | d593d9f | PF-1: clean Next.js 16.5.0 scaffold (create-next-app) |
| 70a14f4 | f900b87 | PF-1: foundation - safety tooling, domain core, PDL and Hunter modules, demo mode, docs |
| 3dec34b | 5446a70 | PF-1: handoff note |
| 19fb983 | d284769 | PF-1b: round files and builder permissions |
| b1e05d9 | 990dcce | PF-1b: report, handoff and decisions (push refused by GitHub) |
| ad97aac | 90fe20f | PF-2N: reviewer files (permissions, PF-1c round) |
| a232961 | 3f15570 | PF-2N A: ranking rule in code with checkable reasons |
| 0634d13 | 448dbfd | PF-2N B: search service and API route behind the data switch, access code and caps |
| 717f748 | e7fcf0f | PF-2N C: work email lookup for one picked lead |
| 2cdf1f8 | b9fc572 | PF-2N D: CSV import with skipped-row reasons |
| 4e21b6f | 76113aa | PF-2N E: CSV export for HubSpot and Pipedrive with formula protection |
| b8ec584 | e692f2d | PF-2N F: demo page shows ranked leads with checkable reasons |
| 9f94591 | 10acd5f | PF-2N: report, handoff and decisions |
| 11b9e7c | b2370a8 | PF-1c: reviewer files |

</details>

## Author check

`git log --format='%h %ae %s' --all`, taken after the push:

```
483a0d7 257561071+kashyap1551@users.noreply.github.com PF-1c: noreply email, tighter permissions
b2370a8 257561071+kashyap1551@users.noreply.github.com PF-1c: reviewer files
10acd5f 257561071+kashyap1551@users.noreply.github.com PF-2N: report, handoff and decisions
e692f2d 257561071+kashyap1551@users.noreply.github.com PF-2N F: demo page shows ranked leads with checkable reasons
d593d9f 257561071+kashyap1551@users.noreply.github.com PF-1: clean Next.js 16.5.0 scaffold (create-next-app)
90fe20f 257561071+kashyap1551@users.noreply.github.com PF-2N: reviewer files (permissions, PF-1c round)
76113aa 257561071+kashyap1551@users.noreply.github.com PF-2N E: CSV export for HubSpot and Pipedrive with formula protection
990dcce 257561071+kashyap1551@users.noreply.github.com PF-1b: report, handoff and decisions (push refused by GitHub)
b9fc572 257561071+kashyap1551@users.noreply.github.com PF-2N D: CSV import with skipped-row reasons
d284769 257561071+kashyap1551@users.noreply.github.com PF-1b: round files and builder permissions
e7fcf0f 257561071+kashyap1551@users.noreply.github.com PF-2N C: work email lookup for one picked lead
5446a70 257561071+kashyap1551@users.noreply.github.com PF-1: handoff note
448dbfd 257561071+kashyap1551@users.noreply.github.com PF-2N B: search service and API route behind the data switch, access code and caps
f900b87 257561071+kashyap1551@users.noreply.github.com PF-1: foundation - safety tooling, domain core, PDL and Hunter modules, demo mode, docs
3f15570 257561071+kashyap1551@users.noreply.github.com PF-2N A: ranking rule in code with checkable reasons
```

Committer addresses were the same single noreply address. A search of files and commit messages for common personal mail domains found nothing, and a search of the code, test and docs folders for key-shaped strings found nothing.

The old commits with the personal address are still in this computer's local git records until git clears them. They were not uploaded.

## Permissions

Checked against https://code.claude.com/docs/en/permissions and https://code.claude.com/docs/en/permission-modes .

**Confirmed:** deny beats ask, ask beats allow. An explicit ask rule still prompts in `acceptEdits`, so `rm`, `rmdir`, `sed`, `git commit --amend` and `git push` ask. The three new documentation domains match those exact hosts only.

**Changed (all stricter):**

| Gap | Before | Now |
| - | - | - |
| `git switch --force`, the long spelling of `-f` | ran without asking | denied |
| `git checkout -b <name> -f` (or `--force`) | ran without asking | denied, as is `git checkout -f` |
| `git pull --ff-only` followed by other options, such as `--upload-pack` (can run a program) | ran without asking | only the bare command and `... origin` run without asking |
| `git push -d` (deletes on GitHub) | asked | denied |

`tests/claudeGuards.test.ts` now pins the deny list, the ask list, the page-fetch domains and what happens to sample commands. Its matching helper now follows the documented wildcard rules. No earlier expectation changed.

**Still open (not changed):**

- Bundled or shortened flags (`git switch -qf`, `git add -Af`) still get through an allow rule. The docs call this kind of pattern fragile.
- `git diff`, `git log` and `git show` with `--output=<file>` can overwrite a file without asking.
- The `npm` and `npx` entries run code from the repo, which the builder can edit.
- The env-file rules do not stop every search: the docs give `grep -r` over a folder as an example. My own first mail-address search covered all tracked files, which includes `.env.example`; nothing was printed. Later searches listed folders instead.

## Push

| Branch | Result |
| - | - |
| `main` | pushed (d593d9f) |
| `pf-1-foundation` | pushed (90fe20f) |
| `pf-2n-core` | pushed (483a0d7), then again with this report |

Nothing was refused. No pull request was opened. Before the push, the owner confirmed that `.env.example` holds names only.

## For the owner

- The push starts the automatic checks on GitHub for the first time. I have not seen the result: please look at the repository's **Actions** tab.

## For the reviewer

- **Fix PF-3 before it runs.** It says to read `~/Desktop/career-copilot` (package.json and lib/ai/). CLAUDE.md rule 8 says never to touch that folder; only `career-copilot-auto` may be read.
- PF-1c.md still quotes ad97aac (now 90fe20f). I left round files as written.
