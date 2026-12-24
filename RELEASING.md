# Releasing Etyma

Three packages — `@etyma/core`, `@etyma/angular`, `@etyma/analog` — share one version and
are released together. A changeset for any of them releases all three.

Neither `@etyma/tooling`, `@etyma/astro` nor `@etyma/cli` is in that group. `@etyma/tooling`
is a catalog validator; `@etyma/astro` is the Astro adapter; `@etyma/cli` is the `etyma`
binary built on top of tooling, an MCP server and CMS integrations may follow — and each
evolves at its own pace: a new diagnostic code, an Astro compatibility fix, or a new CLI
command is a real change worth releasing, but none of it has anything to do with the runtime
engine, and a runtime-only consumer installing `@etyma/core` should not see an unrelated
version bump because tooling, the Astro adapter or the CLI shipped a release. `@etyma/astro`
specifically also evolves against Astro's own release schedule, which has nothing to do with
Angular or Analog's. All three are therefore versioned independently in
`.changeset/config.json` (simply by being absent from `fixed` and `linked`, which is what
makes a package independent under Changesets — no extra configuration was needed). A
changeset touching only `@etyma/astro` releases only `@etyma/astro`; the runtime trio,
`@etyma/tooling` and `@etyma/cli` only move when a changeset actually names one of them.
`tools/scripts/pack.mjs` and `package-check.mjs` check the runtime trio's shared version and
each independent package's own boundary as separate assertions for the same reason.

Each independently-versioned package's _first_ release hits the same bootstrap problem `0.1.0`
did (below): npm Trusted Publishing cannot be configured for a package that does not exist
yet. `@etyma/tooling` and `@etyma/cli` have both been through it and are published, so their
releases now go through the normal flow below.

## The first stable release (1.0.0)

The first stable milestone is one coordinated release of all six public packages -
`@etyma/core`, `@etyma/angular`, `@etyma/analog`, `@etyma/astro`, `@etyma/tooling` and
`@etyma/cli` - each moving from `0.x` to `1.0.0` through a single `major` changeset. That is a
one-time milestone, not a change of grouping: afterwards the fixed runtime trio versions
together and the other three version independently, exactly as above. [V1.md](V1.md) is the
readiness record and defines what the stability promise covers. It is released like any other
version: merge the changeset's PR, then review and merge the generated **release: version
packages** PR.

The process is deliberately in three separable steps, even though only the first two need a
human:

1. **Describe** — a changeset in the pull request that made the change.
2. **Version** — `release.yml` opens a pull request that applies the pending changesets.
   Merging it is the decision to release.
3. **Publish** — `release.yml` triggers `publish.yml` automatically, the moment it finds
   nothing left to version - which is exactly the state right after step 2's pull request is
   merged. It re-runs every gate and publishes. No separate dispatch needed for a normal
   release; `publish.yml` stays manually dispatchable for a dry run or for the one thing
   automation cannot do on its own - see [Historical Bootstrap](#historical-bootstrap-010)
   below. If it crashes computing its plan before publishing anything, see
   [Troubleshooting a changeset publish crash](#troubleshooting-a-changeset-publish-crash).

## 1. Describing a change

```sh
pnpm changeset
```

Pick the packages, pick the bump, and write the entry in the words a consumer would use.
Commit the generated file with the change it describes.

## 2. The release pull request

Every push to `main` runs `release.yml`, which uses
[changesets/action](https://github.com/changesets/action) to open or update a pull request
titled **release: version packages**. That pull request:

- bumps all three packages to the same new version,
- writes `CHANGELOG.md` entries from the changesets,
- deletes the consumed changeset files,
- refreshes the lockfile.

Review it like any other change. Merging it is the release decision.

## 3. Publishing

Nothing to do. The moment the release pull request from step 2 is merged, `release.yml`'s
`version` job runs again on that merge commit, finds no changesets left, and its `publish`
job calls `publish.yml` - `use-oidc: true`, the current default - which re-runs every gate
and publishes from the `npm-publish` environment.

The repository side is already prepared for Trusted Publishing: `publish.yml` runs in the
protected `npm-publish` environment, grants `id-token: write` to the publish job, upgrades
npm before publishing, and sets provenance. The npm-side trusted publisher binding cannot
be proven from this repository: a package that is not bound fails with `ENEEDAUTH` before
anything is published. Bind it on npmjs.com and re-run the failed job.

### Manual dispatch

`publish.yml` still takes `workflow_dispatch` directly - **Actions → Publish → Run
workflow** - for the two cases automation cannot handle on its own:

- **A dry run.** `dry-run: true` runs every gate and packs the tarballs without publishing,
  for rehearsing a release.
- **A package's first-ever publish**, or any run needing `use-oidc: false` - see
  [Historical Bootstrap](#historical-bootstrap-010).

Inputs:

- **use-oidc** — publish with npm Trusted Publishing instead of `NPM_TOKEN`. Default `true`,
  which only publishes when `release.yml` is the caller (see below).
- **dry-run** — run every gate and pack the tarballs without publishing. Default `false`.

On npmjs.com, each package's **Settings → Trusted Publisher** must be bound to:

- Organization or user: `Andersseen`
- Repository: `etyma`
- Workflow filename: `release.yml`
- Environment: `npm-publish`
- Allowed actions: `npm publish`

npm checks the [**calling** workflow](https://docs.npmjs.com/trusted-publishers), not the
file that contains the publish command. A binding expires if nothing is published through it
within two days, so bind a package right before it is released. `@etyma/astro` and
`@etyma/cli` still need theirs, before their next version.

## Troubleshooting a `changeset publish` crash

`changeset publish` computes one plan across every package in the workspace before
publishing any of them, by asking the registry for each package's current versions via
`pnpm info`. Diagnosed here because it took several wrong guesses to actually find: if
`publish.yml`'s "Publish" step throws `TypeError: Cannot read properties of undefined
(reading 'includes')` in `getPublishPlan.mjs`, before anything is published, it is this bug,
not a new one.

**Real cause:** pnpm 10's `pnpm info <pkg> --json` shells out to the system `npm` for the
registry lookup. npm 12 changed `npm view`/`npm info --json`'s output to always wrap the
result in an array, even for one exact match - `@changesets/cli@3.0.1` still assumes the
older, unwrapped object shape, reads `.versions` off an array (`undefined`), and crashes
calling `.includes()` on it. `publish.yml`'s own `npm install --global npm@11` (not
`npm@latest`) is what avoids this - Trusted Publishing needs npm >= 11.5.1, and 11.x does
not have npm 12's array-wrapping change. Confirmed by reproducing the exact crash locally
with `npx npm@latest`, and confirming `npx npm@11` does not have it.

It never reproduced running the identical `pnpm run release` locally against the same
commit with the _default_ npm - which is what made this take three attempts to actually
find: the plan computation only breaks once the runner's npm has been upgraded past 11.x,
something a local run does not do unless told to.

If this crash reappears, the most likely cause is `publish.yml` having been changed back to
`npm@latest` (or some other unpinned "get whatever is newest" upgrade) rather than a new
bug - check that first.

## Historical Bootstrap: `0.1.0`

npm Trusted Publishing has to be configured _on an existing package_, and none of the
`@etyma` packages existed before `0.1.0`. That first release therefore used a short-lived
token, with the token intended to be revoked immediately afterwards.

**Before running the workflow**

1. On npmjs.com, confirm you can publish to the `@etyma` organization.
2. Create a **granular access token** scoped to _only_ `@etyma/core`, `@etyma/angular` and
   `@etyma/analog`, with **read and write** permission and the shortest expiry npm offers.
   Do not use a classic automation token: it can publish anything you own.
3. In the repository: **Settings → Environments → New environment → `npm-publish`**.
   - Add **required reviewers** (yourself is enough).
   - Restrict the deployment branch to `main`.
   - Add the token as the environment secret **`NPM_TOKEN`**.

The token lives in the environment, never in a file, never in a repository-level secret.

**Publishing**

1. Merge the release pull request that sets the version to `0.1.0`.
2. Run **Publish** with `use-oidc: false`. Optionally run it once with `dry-run: true`
   first.
3. Approve the environment when prompted.
4. Check the three packages on npm: version `0.1.0`, public, and each showing a provenance
   attestation.

Provenance works in this stage too — the workflow requests `id-token: write` and sets
`NPM_CONFIG_PROVENANCE`, so the attestation is signed by the workflow even though the
registry credential is still a token.

## Switching To OIDC

Once the packages exist, move off the token. Do this immediately — the whole point of the
bootstrap token is that it is temporary.

1. For **each** package, on npmjs.com:
   **Settings → Trusted Publisher → GitHub Actions**, and bind it to exactly:
   - Organization or user: `Andersseen`
   - Repository: `etyma`
   - Workflow filename: `release.yml`
   - Environment: `npm-publish`
2. Confirm the workflow already has `id-token: write` (it does) and that it upgrades npm to
   the 11.x line (it does — Trusted Publishing needs npm >= 11.5.1, but not npm 12: npm 12
   changed `npm view --json`'s output to always wrap the result in an array, which crashes
   `changeset publish`'s own registry-info lookup before anything gets published - see the
   comment in `publish.yml`).
3. Let `release.yml` publish the next release and confirm it succeeds.
4. **Revoke `NPM_TOKEN`** on npmjs.com, and delete the `NPM_TOKEN` secret from the
   `npm-publish` environment.

From then on every release is OIDC-authenticated and provenance-backed, and the repository
holds no publishing credential at all.

## What must never happen

- No npm token in a file, a commit, or a repository-level secret. The environment is the
  only place one may live, and only until step 4 above.
- No publishing from a local machine. `pnpm release` exists for the workflow to call; run
  locally it would publish an unverified build under whichever npm identity happens to be
  logged in.
- No publishing a version whose gates did not pass on that exact commit.

## Deploying the playground

Unrelated to publishing, and separate on purpose: `deploy-playground.yml` runs after a
healthy `main`, builds the playground with Analog's Cloudflare Pages preset and deploys it
with Wrangler.

It needs a `cloudflare-playground` environment with:

- `CLOUDFLARE_API_TOKEN` — a token with the **Cloudflare Pages: Edit** permission for the
  account, and nothing else.
- `CLOUDFLARE_ACCOUNT_ID`.

The Pages project itself has to exist first; create one named `etyma-playground` (matching
`name` in `apps/playground/wrangler.toml`) with **Direct Upload**, not the dashboard's Git
integration — the build that is deployed should be the one CI tested.

To try the production build locally:

```sh
pnpm --filter @etyma/playground run build:cloudflare
pnpm --filter @etyma/playground run preview:cloudflare   # Wrangler, on :8788
```
