# Blocks Policy

This repository builds `@blocks/policy`, a tiny, dependency-free authorization library (one class per resource, one method per action, every method returns a boolean), and the Next.js docs site that documents it. `PLAN.md` is the build plan and spec; `SOURCES.md` records what was ported from where.

## Commands

Bun 1.4.4 (pinned in `package.json`) and Node 22.12 or newer.

```sh
bun install --frozen-lockfile
bun run dev           # docs at http://localhost:4400, rebuilding the package as it changes
bun run lint          # Biome, warnings are errors
bun run typecheck     # every workspace, including packages/policy/src/types.test-d.ts and scripts/*.ts
bun run build         # package (tsc), then docs (production)
bun run test          # bun test in the package and in the docs examples
bunx turbo run check  # dist exports, manifest and 1 kB size budget; API reference coverage
bun run e2e           # builds, then Playwright journeys against next start on :4410
bun run pack          # pack and record the tarball's SHA-256 and Git SHA in .pack/
bun run pack:check    # pack, install the tarball in the Node and Bun fixtures outside the repo, run and typecheck them
bun run verify        # all of the above: the shipping gate
```

Run `bun run verify` on the final SHA before calling a milestone done.

## Package contract

`packages/policy` publishes one entry, `@blocks/policy`, built by `tsc -p tsconfig.build.json` alone into plain ES2022 JavaScript and declarations. It must run unchanged in Node, Bun, browsers and edge runtimes.

| Export | Kind |
| --- | --- |
| `Policy`, `CurrentUser`, `NotAuthorizedError` | classes |
| `can`, `authorize` | functions |
| `ActionOf`, `CurrentUserData` | types |

- Nothing else is exported. Adding an export, an option or a behavior is a spec change in `PLAN.md` section 2 first.
- No `dependencies`, no `peerDependencies`, no install scripts, no `engines`. `devDependencies` are `typescript` and `@types/bun` only.
- No globals, no registry, no side effects on import (`"sideEffects": false`).
- The source is one file, `src/index.ts`, built with `lib: ["es2022"]` and `types: []` so nothing from DOM, Node or Bun can leak in. It stays within TypeScript's erasable syntax: no enums, no parameter properties, no namespaces.
- `can` allows only when the action is a method that returns exactly `true`; everything else denies. `NotAuthorizedError` carries the policy's class name and the action, never the user or the resource.
- The entry stays under 1 kB minified and gzipped. `scripts/check-dist.mjs` enforces the exports, the manifest and the budget under both Node and Bun.
- The package `README.md` is the quickstart plus the full API, because it is what an agent finds in `node_modules`. Keep it in step with the source. Notes for the next version go under `## Unreleased` in `packages/policy/CHANGELOG.md`.

## Testing

This is logic, not UI, so the rule differs from the design system: `bun test` for the library and the docs examples, Playwright only for docs journeys. No other runners. Type-level behavior is pinned in `src/types.test-d.ts` with `@ts-expect-error` and checked by `bun run typecheck`. Do not weaken a test or a check to make it pass.

## Docs

`apps/docs` is a Next.js site on the published `@blocks/design-system` (pinned exactly, not from a workspace). `app/nav.ts` lists every page; the sidebar, the pager, the journeys and every agent interface read it.

- **Code samples are real files.** A sample lives under `apps/docs/examples/`, imports from `@blocks/policy`, and is shown with `<Example src="…" title="…" />`, so the page displays the file's text. A `*.test.ts` beside it runs it under `bun test ./examples` (`bun run test`), and the docs typecheck covers it. A journey fails if a `ts`/`tsx` block on a page is not an `<Example>`; the only exceptions are the API page's signatures and Migrating's "Before:" blocks.
- **The API page cannot drift.** `apps/docs/scripts/check-reference.ts` (run by `bunx turbo run check`) fails unless the API page has one `##` heading per export of the built `dist/index.d.ts`, nothing else, and under each heading the published declaration (comments aside) as its first code block. After changing a signature, rebuild and copy the declaration the check prints.
- **Every page is also Markdown for agents.** The same MDX is served as Markdown at `<page>.md` and with `Accept: text/markdown`, indexed in `/llms.txt`, `/llms-full.txt` and `/sitemap.md`, and searchable through the MCP server at `/mcp`. An MDX component needs a Markdown form in `apps/docs/agents/components.ts`; one without fails the build.
- **Claims need proof.** Say only what the library does and a test or check proves. Name no private repository or company on a page.

## Releasing

`make release [patch|minor|major]` (patch by default) publishes `@blocks/policy` from a clean, up-to-date `main`. Before running it, describe the changes under `## Unreleased` in `packages/policy/CHANGELOG.md` and commit them. It then runs, stopping at the first failure:

1. `release-preflight`: on `main`, clean tree, not behind `origin/main`, logged in to npm, changelog notes present, tag not taken.
2. `release-version`: bumps `packages/policy/package.json`, renames `## Unreleased` to the version, refreshes `bun.lock`, and commits `Release @blocks/policy X.Y.Z`.
3. `release-verify`: `bun run verify` on that commit.
4. `release-pack`: `bun run pack`, checks `.pack/pack.json` came from that clean commit, and tags `vX.Y.Z` with the tarball's SHA-256.
5. `release-push`: pushes the commit and the tag to `origin` atomically.
6. `release-publish`: `npm publish` of that tarball with `--access public`. Pass `OTP=123456` for two-factor auth; if it fails after the push, fix the cause and run `make release-publish`.

`make -n release` prints the steps without running them. The `Makefile` header has the details. Only the owner runs a release.

## Shipping loop

`PLAN.md` section 6 was the initial build, one agent per row. For later work, commit locally in small, plainly described commits and push nothing unless the owner asks: no remote, no `npm publish`, no deploy. Run `bun run verify` before calling work done. Keep `README.md` at the root to one line.
