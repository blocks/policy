# Blocks Policy

This repository builds `@blocks/policy`, a tiny, dependency-free authorization library (one class per resource, one method per action, every method returns a boolean), and the Next.js docs site that documents it. `PLAN.md` is the build plan and spec; `SOURCES.md` records what was ported from where.

## Commands

Bun 1.4.4 (pinned in `package.json`) and Node 22.12 or newer.

```sh
bun install --frozen-lockfile
bun run dev           # docs at http://localhost:4400, rebuilding the package as it changes
bun run lint          # Biome, warnings are errors
bun run typecheck     # every workspace, including packages/policy/src/types.test-d.ts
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

## Shipping loop

Each row of `PLAN.md` section 6 is done by one agent, inside the paths it owns, as the commits the row lists. Commit locally and push nothing: no remote, no `npm publish`, no deploy. Keep `README.md` at the root to one line.
