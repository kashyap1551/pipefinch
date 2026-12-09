# PF-66 report — only `main` deploys on Vercel

Branch `pf-66-deploy-main-only`, built on an up-to-date `main` (which already holds PF-59 to PF-65). Pushed, not merged. No network use apart from `git pull` and `git push`. No package installed, no `.env*` file read.

## Decide before merging

1. **Merging this is what turns the rule on.** Vercel reads `vercel.json` from the branch it builds. On `main`, from the next push, branches stop deploying. This branch itself is the last one that may still get a preview, if Vercel reads the file only after the merge.
2. **Pull requests now have fewer checks.** Until now a pull request showed "Vercel" and "Vercel Preview Comments" beside GitHub's own checks (PF-23 counted six). Those two will not appear. If a branch protection rule on GitHub **requires** the Vercel check, a pull request could wait for a check that never comes. I cannot see GitHub's settings from here (no network, and `gh` is not installed). If a pull request is stuck on "Expected", that rule is the cause, and removing the Vercel check from the required list is the fix.
3. **I did not read Vercel's documentation** (no network this round). The file and its meaning are as the round file gives them. The first real proof is what happens next: a push to any other branch should make no deployment, and the merge to `main` should make exactly one.

## The file

`vercel.json` at the repo root, with exactly the content in the round file: `git.deploymentEnabled` with `"**": false` and `"main": true`. There was no `vercel.json` before. No build, rewrite or header setting was added.

## Anything that used preview links

**Nothing.** I searched code, CI files, tests, docs and all round files for `VERCEL_URL`, `VERCEL_ENV`, `VERCEL_GIT`, "preview deploy", "preview link", "preview URL" and any `vercel.app` address other than the production one. The only matches were this round's own file. The words "Preview of the leads table" in the app are a picture on the home page, not a deployment. Two old records mention Vercel as one of six checks on a pull request (PF-23 and docs/DECISIONS.md, 2026-12-05); they are history and were not changed. `npm run smoke:live` checks the live site only and needs no change. Changes made to words or scripts: none.

## The test and its break check

`tests/vercelConfig.test.ts` (2 tests): `git.deploymentEnabled["**"]` is `false` and `git.deploymentEnabled.main` is `true`; and the file names no other branch, so that no other branch can deploy by a rule added later without this test being looked at.

**Break check:** `main` set to `false` → the test failed ("expected false to be true"); restored byte for byte, and the test passed again.

## Checks

- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 100 test files, 2,425 passed; build OK.
- `npm run e2e` not run: `vercel.json` cannot affect the local browser tests, which run their own server on port 3200.
- GitHub: left to the reviewer.

## Closing

- **Out of scope:** the project's dashboard settings, any other Vercel project, build settings, a different way to get previews (for example a manual deploy of one branch).
- **A failure that would surprise a junior engineer:** a config file can be correct and still do nothing, because the thing that reads it lives outside the repository. The test proves what the file says, not that Vercel obeys it. Only the next push to a branch, and the next merge, prove that.
- **Did we solve the right problem?** It stops the waste that used the daily allowance up. It also removes the preview a reviewer could open for a pull request, so a reviewer now checks a branch with `npm run dev` or after the merge with `npm run smoke:live`. If the allowance is shared with other projects, those projects may still spend it; this file only controls Pipefinch.
