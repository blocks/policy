# @blocks/policy: build plan

A tiny, dependency-free authorization library, published as `@blocks/policy`, with a docs site built on `@blocks/design-system` that is also readable by agents (`/llms.txt`, Markdown URLs, `/mcp`).

This file is the runbook for the implementing agents. Sections 1 to 5 are the spec; section 6 is the work, one row per agent.

## 1. Where this comes from

The same idea already exists four times, each slightly different:

| Where | Shape | What is app-specific in it |
| --- | --- | --- |
| `pundit-community/pundit.js` (`pundit` on npm, 0.4.1) | `new Policy(user, record)`, `policy.can('edit')`, runtime `add`/`copy`/`setup`, React `When` and `PunditProvider` | Untyped (`unknown`), needs `this.setup.apply(this)`, bundles React |
| `mono/packages/policy` (`@app/policy`) | `abstract class Policy<TResource>` with `constructor(user: CurrentUser, resource)`, one boolean method per action | `CurrentUser` carries a hard-coded `FeatureFlag` union; `mtc-api` copies the source with `scripts/syncPolicy.js` because it cannot depend on the workspace package |
| `june.dev/packages/policy` | `Policy<T>` built from `{ user, organization, membership, resource }` | `User` has `clerkId`; roles fixed to admin/member/viewer; ships `WorkspacePolicy`, `ResourcePolicy` |
| `fundfolio.dev/packages/policy` | A copy of June's plus `isOwner`, `belongsToOrganization` | Same, plus asset/portfolio/trade policies |

What all four agree on is the part worth sharing: **one class per resource, one method per action, every method returns a boolean**, asked of a current user with an id, a role and some flags. Role names, flag names, organizations and memberships are each app's own and stay there.

## 2. The library

One source file, `packages/policy/src/index.ts`. The exported names and signatures below are binding; bodies are left to the implementer.

```ts
export interface CurrentUserData<TRole extends string = string, TFlag extends string = string> {
  id: string
  role: TRole
  /** Feature flags the caller already resolved. Missing means off. */
  flags?: Readonly<Partial<Record<TFlag, boolean>>>
}

/** Who is acting: an id, one role, and the flags resolved for them. Extend it to add fields. */
export class CurrentUser<TRole extends string = string, TFlag extends string = string> {
  readonly id: string
  readonly role: TRole
  readonly flags: Readonly<Partial<Record<TFlag, boolean>>>

  constructor(data: CurrentUserData<NoInfer<TRole>, NoInfer<TFlag>>)

  /** Whether the user's role is one of these. */
  hasRole(...roles: TRole[]): boolean
  /** Whether the user's id is this owner's. Never true for null or undefined. */
  isOwner(ownerId: string | null | undefined): boolean
  /** Whether the flag was resolved to exactly `true`. */
  hasFlag(name: TFlag): boolean
}

/** One class per resource, one method per action, every method returns a boolean. */
export abstract class Policy<TResource, TUser = CurrentUser> {
  protected readonly user: TUser
  protected readonly resource: TResource

  constructor(user: TUser, resource: TResource)
}

/** A policy's action names: its public methods that take nothing and return a boolean. */
export type ActionOf<TPolicy> = {
  [K in keyof TPolicy]: TPolicy[K] extends () => boolean ? K : never
}[keyof TPolicy] & string

/** Whether the policy allows the action. Only a method that returns exactly `true` allows. */
export function can<TPolicy extends object>(policy: TPolicy, action: ActionOf<TPolicy>): boolean

/** Throws NotAuthorizedError unless `can(policy, action)`. */
export function authorize<TPolicy extends object>(policy: TPolicy, action: ActionOf<TPolicy>): void

export class NotAuthorizedError extends Error {
  readonly name: 'NotAuthorizedError'
  /** The policy's class name. */
  readonly policy: string
  readonly action: string

  constructor(policy: string, action: string)
}
```

Settled while building P1, and binding for later rows:

- `CurrentUser`'s constructor takes `NoInfer` data. Without it, `new CurrentUser({ id, role: 'member' })` infers `TRole = 'member'` and `hasRole('admin')` stops compiling, which breaks "with the defaults any string is accepted". The published declarations therefore need TypeScript 5.4 or newer.
- `can` denies every name found on `Object.prototype`, even one a policy class redefines.
- `NotAuthorizedError`'s message is `"<Policy> does not allow <action>"`.

The resource comes first in `Policy<TResource, TUser = CurrentUser>` so the common case names only the resource, which is also how mono's policies are already written. The constructor stays `(user, resource)`.

Usage, which is also the home page example:

```ts
import { CurrentUser, Policy, authorize } from '@blocks/policy'

class PostPolicy extends Policy<Post> {
  update() {
    return this.user.isOwner(this.resource.authorId)
  }
  destroy() {
    return this.user.hasRole('admin')
  }
}

const user = new CurrentUser({ id: session.userId, role: session.role })
const policy = new PostPolicy(user, post)

policy.update()               // boolean, for rendering
authorize(policy, 'destroy')  // throws NotAuthorizedError, for the server
```

An app that wants its role and flag names checked, or more fields on the user, extends once:

```ts
type Role = 'teacher' | 'school_admin'
type Flag = 'unified-import-alpha'

class AppUser extends CurrentUser<Role, Flag> {
  readonly schoolId: string
  constructor(data: CurrentUserData<Role, Flag> & { schoolId: string }) {
    super(data)
    this.schoolId = data.schoolId
  }
}

abstract class AppPolicy<TResource> extends Policy<TResource, AppUser> {}
```

`TUser` is unconstrained: an app whose actor is not a `CurrentUser` at all (June's `{ user, organization, membership }`) passes its own type.

### Semantics the tests must pin

- **Deny by default.** `can` returns `true` only when `policy[action]` is a function and calling it on the policy returns exactly `true`. An unknown name, a non-function, a truthy non-boolean, and a Promise (an `async` action) are all `false`. This is why `can` exists next to calling the method directly: an async action called without `await` is always truthy, and `can` refuses it.
- **Inherited names never allow.** `toString`, `valueOf`, `hasOwnProperty`, `__proto__` and `constructor` return `false` from `can` and never throw from the library itself.
- **Errors in a policy method propagate.** `can` and `authorize` do not catch.
- **`NotAuthorizedError` carries names only**: the policy's class name and the action. Never the user or the resource, so it is safe to log and serialize. `instanceof Error` and `instanceof NotAuthorizedError` both hold.
- **`CurrentUser`.** `hasRole()` with no arguments is `false`. `isOwner(null)`, `isOwner(undefined)` and `isOwner('')` are `false`. `hasFlag` is `true` only for a flag set to exactly `true`; a missing flag, a missing `flags` and any other value are `false`. `flags` defaults to an empty object. A subclass keeps all three methods and can add fields.
- **Types.** `ActionOf` excludes `user` and `resource` (protected), methods with required parameters, and async methods. A misspelled action in `can`/`authorize` is a compile error. With `CurrentUser<Role, Flag>`, a misspelled role in `hasRole` or flag in `hasFlag` is a compile error; with the defaults any string is accepted. An instance of a `CurrentUser` subclass is accepted by a policy declared with the default user.
- **No runtime surface beyond this.** No globals, no registry, no side effects on import.

### Deliberately not in the library

Each of these is a documented recipe on the docs site, not an export.

| Left out | Why |
| --- | --- |
| Role names, flag names | The app's. `CurrentUser` takes them as type parameters. |
| `Organization`, `Membership`, multiple roles per user | June's and Fundfolio's models. They extend `CurrentUser` or pass their own `TUser`. |
| Async actions | Every existing policy decides from data the server already resolved. Resolve first, then decide. |
| Scopes, a policy registry, `policyFor(record)` | Mono dropped them on purpose; nothing in any repo uses them. |
| React `When` / provider | Would be a dependency. A five-line `<Can>` is shown as a recipe. |
| Denial reasons | A boolean is the contract; add later if a consumer needs it. |

## 3. Package contract

`packages/policy/package.json`:

- `"name": "@blocks/policy"`, `"version": "0.0.0"`, `"license": "MIT"`, `"type": "module"`, `"sideEffects": false`
- `"exports"`: `"."` → `{ "types": "./dist/index.d.ts", "default": "./dist/index.js" }`, and `"./package.json"`
- `"files"`: `dist`, `README.md`, `CHANGELOG.md`, `LICENSE`
- **No `dependencies`, no `peerDependencies`, no install scripts.** `devDependencies`: `typescript` and `@types/bun` only.
- No `engines` on the published package: the output is plain ES2022 and must run in Node, Bun, browsers and edge runtimes.

Build is `tsc -p tsconfig.build.json` alone (JS and declarations, no bundler). `tsconfig.build.json` sets `lib: ["es2022"]` and `types: []` so nothing from DOM, Node or Bun can leak into the source.

The package `README.md` is the quickstart plus the API in full, because it is what an agent finds in `node_modules`. The repo's root `README.md` is one line.

## 4. Repository shape

Mirror `blocks/design-system` (`/Users/johno/c/design-system`): Bun workspaces, Turborepo, Biome, a shared `tsconfig.base.json`, a `Makefile` for releasing. Copy tool versions from its `package.json` files exactly rather than choosing new ones (Bun 1.4.4, Node 22.12 or newer, turbo 2.11.7, typescript 5.9.3, Biome 2.6.9, Next 16.4.6, React 19.3.0, Playwright 1.64.0).

```
package.json            private root: workspaces packages/* and apps/*, packageManager bun@1.4.4
turbo.json  biome.json  tsconfig.base.json  .gitignore  LICENSE
AGENTS.md               commands, package contract, testing rules, shipping loop
CLAUDE.md               "@AGENTS.md"
README.md               one line
Makefile                make release [patch|minor|major]
SOURCES.md              what was ported from where, with donor SHAs
packages/policy/        the library (section 2 and 3)
  src/index.ts  src/index.test.ts  src/types.test-d.ts
  scripts/check-dist.mjs
  tsconfig.json  tsconfig.build.json  README.md  CHANGELOG.md  LICENSE
apps/docs/              Next.js docs on @blocks/design-system (section 5)
fixtures/node-consumer  fixtures/bun-consumer     installed from the packed tarball
scripts/pack-check.ts   scripts/release-version.ts
```

Root scripts:

| Script | Runs |
| --- | --- |
| `bun run dev` | docs at http://localhost:4400, rebuilding the package as it changes |
| `bun run lint` | `biome lint --error-on-warnings` |
| `bun run typecheck` | every workspace, including `types.test-d.ts` |
| `bun run build` | package, then docs |
| `bun run test` | `bun test` in the package and in the docs examples |
| `bunx turbo run check` | dist contract, size budget, API reference coverage |
| `bun run e2e` | builds, then Playwright journeys against `next start` on :4410 |
| `bun run pack:check` | pack, install the tarball in both fixtures outside the repo, run and typecheck them |
| `bun run verify` | all of the above: the shipping gate |

Testing rule, which differs from the design system because this is logic and not UI: `bun test` for the library and the docs examples, Playwright only for docs journeys. No other runners.

`packages/policy/scripts/check-dist.mjs` fails when: `dist` exports any value other than `Policy`, `CurrentUser`, `can`, `authorize` and `NotAuthorizedError`, or any type other than `ActionOf` and `CurrentUserData`; the manifest has any dependency, peer dependency or install script; or the entry exceeds 1 kB minified and gzipped.

## 5. Docs site

Port `apps/docs` from the design system rather than starting fresh: it is already a docs-only Next.js app on `@blocks/design-system` with the agent interfaces in `apps/docs/agents/` (about 1,100 lines), itself adapted from `june.dev/apps/www`.

**Keep:** the app shell and docs layout, `app/nav.ts`, the MDX plugins in `mdx/`, `mdx-components.tsx`, `proxy.ts` (serves Markdown for `.md` URLs and `Accept: text/markdown`), `site.ts` (`DOCS_ORIGIN`), `agents/*`, `app/llms.txt`, `app/llms-full.txt`, `app/markdown`, `app/mcp`, `app/sitemap.ts`, `app/sitemap.md`, `app/robots.ts`, the Playwright harness.

**Drop:** every component reference page, `props.json` and `scripts/check-reference.ts`, `examples/themes`, the `(demos)` group, `art/`, `playwright.packed.config.ts`, and the entries in `agents/components.ts` for MDX components the new pages do not use.

**Change:** `@blocks/design-system` comes from npm, pinned to the exact published version (0.0.1 when this was written), not `workspace:*`. Ports 4400 (dev) and 4410 (start). `site.ts` title, description and repository URL.

Pages, in nav order:

| Section | Page | Covers |
| --- | --- | --- |
| | Home `/` | What it is in three sentences, install, the example from section 2 |
| Getting started | Quickstart | Install, write a policy, call it, test it |
| Guides | Writing policies | A class per resource, a method per action, deny conditions first, private helpers |
| | The current user | `CurrentUser`, roles, ownership and flags; typing role and flag names; extending it with fields; using a different user type entirely |
| | Enforcing | `authorize` on the server and mapping `NotAuthorizedError` to a 403; booleans for rendering; a client check never replaces the server's |
| | Testing | Table-driven tests with `bun test` or Vitest; a policy needs no harness |
| | Recipes | Organization and membership context, several roles per user, a `<Can>` component, each as code to copy |
| | Migrating | From `@app/policy`, from June's `policy`, from `pundit` |
| Reference | API | `Policy`, `CurrentUser`, `CurrentUserData`, `ActionOf`, `can`, `authorize`, `NotAuthorizedError` |
| Agents | Overview, Markdown, MCP | Ported from the donor and reworded |

Rules for the content:

- **Every code sample is a real file.** Samples live in `apps/docs/examples/*.ts`, import from `@blocks/policy`, and are shown through the donor's example plugin (`mdx/remark-example.mjs`) so the displayed text is the file. `apps/docs/examples/*.test.ts` runs them under `bun test`.
- **The API page cannot drift.** `apps/docs/scripts/check-reference.ts` (new, small) reads `packages/policy/dist/index.d.ts` and fails `check` unless every export has a heading on the API page and the page names nothing that is not exported.
- **Prose is written fresh.** Mono's `packages/policy/README.md` is a good statement of the argument (why one home per rule, when not to reach for this) and the right reference for tone, but it belongs to another organization's repo, so it is not copied.
- Credit Pundit and pundit.js as prior art.

## 6. Work

Five agents, at most two at a time. Each row is one agent, works only inside the paths it owns, commits locally in the listed commits, and pushes nothing. Rows 2 and 3 run in separate worktrees; whoever merges runs `bun install` to reconcile `bun.lock`.

```
P1 ──┬── P2 ── P4 ──┐
     └── P3 ────────┴── P5
```

### P1. Foundation and library

Owns: every root file, `packages/policy/`.

1. Root scaffold from section 4, including the root scripts and the Turbo tasks the later rows will use (`test`, `check`, `e2e`), and `AGENTS.md`.
2. The library from sections 2 and 3: source, `index.test.ts` covering each bullet under "Semantics the tests must pin", `types.test-d.ts` with `@ts-expect-error` cases for a misspelled action, an async method, a method with a required parameter, and a misspelled role and flag on a typed `CurrentUser`, `check-dist.mjs`, the package README and `CHANGELOG.md` with `## Unreleased`.

Commits: "Scaffold the workspace", "Add @blocks/policy".
Done when: `bun install --frozen-lockfile && bun run lint && bun run typecheck && bun run build && bun run test && bunx turbo run check` passes from a clean checkout, and `git grep -n '"dependencies"\|"peerDependencies"' packages/policy/package.json` finds nothing.

### P2. Docs shell and agent interfaces (after P1, parallel with P3)

Owns: `apps/docs/`, `SOURCES.md`.

Port the donor as section 5 describes, with the Home page and one stub page per nav section so the nav, `llms.txt` and the MCP server have real entries. Record the donor SHA and paths in `SOURCES.md` and the commit body.

Build against the published `@blocks/design-system` (`npm view @blocks/design-system version`), pinned exactly. The donor app builds against its workspace's unreleased 0.0.2, so where the shell uses a component, prop or stylesheet the published version lacks, change the shell to use what is published, and list each such change in the commit body and the final report. Do not vendor design system source.

Journeys (Playwright, production build): the home page renders and the nav reaches every page; `/llms.txt` lists every nav page and each link returns Markdown; a page URL with `Accept: text/markdown` and the same URL with `.md` return the same Markdown; `/llms-full.txt` contains every page; `/mcp` lists its tools and returns a page; an unknown `.md` URL is a 404 that points to `/llms.txt`.

Commits: "Port the docs shell from the design system", "Add journeys for the agent interfaces".
Done when: `bun run build && bun run e2e` passes and no file under `apps/docs` mentions a design system component page.

### P3. Pack check and release tooling (after P1, parallel with P2)

Owns: `fixtures/`, `scripts/`, `Makefile`.

Adapt `scripts/pack-check.ts`, `scripts/release-version.ts` and the `Makefile` from the design system.

- `fixtures/node-consumer`: a plain `.mjs` that imports the package and exercises all five exports under Node, plus a `.ts` file typechecked twice, with `moduleResolution` `nodenext` and `bundler`.
- `fixtures/bun-consumer`: the same under `bun test`.
- `pack-check.ts` packs the tarball, copies the fixtures to a temporary directory outside the repo, installs the tarball there, runs them, asserts the tarball's file list exactly, and writes the tarball's SHA-256, the Git SHA and the size to `.pack/pack.json`.
- `make release [patch|minor|major]` keeps the donor's steps (preflight, version, verify, pack and tag, push, publish). Write it; do not run it.

Commits: "Check the packed tarball in Node and Bun consumers", "Add the release Makefile".
Done when: `bun run pack:check` passes and `make -n release` prints the steps without error.

### P4. Docs content (after P1 and P2)

Owns: `apps/docs/app/(docs)/**`, `apps/docs/app/(home)/**`, `apps/docs/examples/`, `apps/docs/scripts/check-reference.ts`, `apps/docs/app/nav.ts`.

Write the pages in section 5 with their example files and tests, the reference check, and extend the journeys so they cover the final nav. The Migrating page needs the real before and after for each source, so read `mono/packages/policy/src/policy.ts` and `current-user.ts`, `june.dev/packages/policy/src/policy.ts` and pundit.js's `src/policy.ts` first.

Commits: one per nav section, then "Check the API reference against the package's exports".
Done when: `bun run test && bunx turbo run check && bun run e2e` passes, every code block on the site comes from a file under `examples/`, and `/llms-full.txt` reads as a complete manual on its own.

### P5. Review and gate (after P3 and P4)

A fresh agent that wrote none of the code, given this file and the commit range, not a summary.

1. Review the range against sections 2 to 5: does the library do exactly what section 2 says and nothing more; does any test assert less than its bullet; does anything on the docs site describe behavior the library does not have.
2. Run `bun run verify` on the final SHA. Fix what fails, one commit per fix.
3. Report: findings and what was done about each, the verify output, the tarball's size and SHA-256 from `.pack/pack.json`.

## 7. Not part of this plan

- Creating `github.com/blocks/policy`, pushing, deploying the docs, and `npm publish`. The repo has no remote today and the release tooling is built but not run.
- Moving mono, June or Fundfolio onto the package. Mono's policies (`class X extends Policy<Resource>`, `new X(user, resource)`, `this.user.hasRole(...)`) keep compiling once its `CurrentUser` extends this one with its flag union and `extensionInstalled`; June and Fundfolio pass their own `TUser`. The Migrating page documents both. Mono's `syncPolicy.js` copies mono's own policy classes as well as the base class, so publishing this package shortens that script but does not remove it.
- CI. The design system has none; `bun run verify` is the gate. A workflow that runs it is a small follow-up.

## 8. Decisions

Settled on 2026-12-03:

1. **Classes, not object literals.** `class PostPolicy extends Policy<Post>`.
2. **`resource`, not `record`.**
3. **A generic, extendable `CurrentUser` ships** with `hasRole`, `isOwner` and `hasFlag`, typed by the app's role and flag names. It is the default `TUser`, which is why `Policy`'s type parameters are `<TResource, TUser = CurrentUser>`.
4. **The docs build against the published `@blocks/design-system`**, adapting the shell where the donor relies on unreleased 0.0.2 behavior.
