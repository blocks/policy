# Sources

What this repository ported from elsewhere, from where, and at which commit. Paths on the left are in this repository; paths on the right are in the donor at the named commit.

## Docs site: blocks/design-system at 6636d3f

`apps/docs` is ported from `blocks/design-system` at `6636d3f1a916a3f9bd282782281041de546c6a64` ("Release @blocks/design-system 0.0.2"), `apps/docs/`. Several of those files were themselves adapted from `johno/june` (`apps/www`, at `33402905` and `d22e27b3`); their header comments keep that attribution.

| Here | Donor path | How |
| --- | --- | --- |
| `apps/docs/agents/discovery.ts` | `apps/docs/agents/discovery.ts` | Reworded the `llms.txt` summary for this library |
| `apps/docs/agents/edits.ts` | `apps/docs/agents/edits.ts` | As is |
| `apps/docs/agents/negotiate.ts` | `apps/docs/agents/negotiate.ts` | As is |
| `apps/docs/agents/representation.ts` | `apps/docs/agents/representation.ts` | Example routes in comments only |
| `apps/docs/agents/routes.ts` | `apps/docs/agents/routes.ts` | Example section name in a comment only |
| `apps/docs/agents/knowledge.ts` | `apps/docs/agents/knowledge.ts` | Resource URIs are `blocks://policy/` instead of `blocks://docs/` |
| `apps/docs/agents/mcp-server.ts` | `apps/docs/agents/mcp-server.ts` | Server name `blocks-policy`; instructions, tool titles, descriptions and examples reworded for this library |
| `apps/docs/agents/resources.ts` | `apps/docs/agents/resources.ts` | Descriptions reworded |
| `apps/docs/agents/setup.ts` | `apps/docs/agents/setup.ts` | Server name `blocks-policy` |
| `apps/docs/agents/components.ts` | `apps/docs/agents/components.ts` | Kept the Markdown forms of `Example`, `DocsUrl` and `McpSetup` and the build failure for any other component; dropped `Source`, `PropsTable`, `ScalarTokenTables`, `SemanticColorTable` and `kbd` |
| `apps/docs/agents/homepage.ts` | `apps/docs/agents/homepage.ts` | Rewritten around this library's homepage; the example is read from its file |
| `apps/docs/mdx/page-metadata.mjs` | `apps/docs/mdx/page-metadata.mjs` | Example routes in comments only |
| `apps/docs/mdx/remark-page-metadata.mjs` | `apps/docs/mdx/remark-page-metadata.mjs` | Example routes in comments only |
| `apps/docs/mdx/remark-example.mjs` | `apps/docs/mdx/remark-example.mjs` | Only the code half: `<Example src>` gets the file's text as `source`. The live React preview (importing the file into the page) and `<Source>` are gone |
| `apps/docs/mdx-components.tsx` | `apps/docs/mdx-components.tsx` | Only `a`, `pre`, `DocsUrl`, `Example` and `McpSetup` |
| `apps/docs/proxy.ts` | `apps/docs/proxy.ts` | As is |
| `apps/docs/site.ts` | `apps/docs/site.ts` | Title, description, repository URL, default origin on port 4410 |
| `apps/docs/next.config.mjs` | `apps/docs/next.config.mjs` | As is |
| `apps/docs/turbo.json` | `apps/docs/turbo.json` | As is |
| `apps/docs/tsconfig.json` | `apps/docs/tsconfig.json` | Sets the DOM libs and JSX itself, which this repository's base config leaves out |
| `apps/docs/playwright.config.ts` | `apps/docs/playwright.config.ts` | Chromium only, port 4410, no packed-consumer project |
| `apps/docs/package.json` | `apps/docs/package.json` | `@blocks/design-system` pinned to the published 0.0.1 from npm; `@blocks/policy` from the workspace; ports 4400 and 4410; no token CSS build step; `check` runs this repository's own `scripts/check-reference.ts` (written here, not ported); `test` runs `bun test` over the examples |
| `apps/docs/app/nav.ts` | `apps/docs/app/nav.ts` | This library's sections and pages |
| `apps/docs/app/(docs)/layout.tsx` | `apps/docs/app/(docs)/layout.tsx` | Site title from `site.ts`; no `Toaster`, since nothing toasts |
| `apps/docs/app/(home)/layout.tsx` | `apps/docs/app/(home)/layout.tsx` | Comment only |
| `apps/docs/app/(home)/page.tsx`, `home.css` | `apps/docs/app/(home)/page.tsx`, `home.css` | Kept the header, hero, install commands, quickstart and footer; dropped the assembly studies, the system cards and their samples |
| `apps/docs/app/globals.css` | `apps/docs/app/globals.css` | Dropped the swatch, live preview and recipe styles; the props table's styles became the styles for every Markdown table |
| `apps/docs/app/icon.png`, `apps/docs/public/blocks-logo.png` | same paths | As is |
| `apps/docs/app/llms.txt/route.ts`, `app/llms-full.txt/route.ts`, `app/markdown/[[...path]]/route.ts`, `app/mcp/route.ts`, `app/sitemap.md/route.ts`, `app/sitemap.ts` | same paths | As is |
| `apps/docs/app/robots.ts` | `apps/docs/app/robots.ts` | No `/demos/` rule |
| `apps/docs/app/(docs)/agents/page.mdx`, `agents/markdown/page.mdx`, `agents/mcp/page.mdx` | same paths | Reworded for this library |
| `apps/docs/components/agent-setup.tsx`, `blocks-logo.tsx`, `code-block.tsx`, `code-block.module.css`, `copy-button.tsx`, `copy-button.css`, `pager.tsx`, `site-nav.tsx` | same paths | As is |
| `apps/docs/components/highlight.ts` | `apps/docs/components/highlight.ts` | Without the CSS, HTML and MDX grammars |
| `apps/docs/components/example.tsx` | `apps/docs/components/example.tsx` | Code only, no live preview |
| `apps/docs/components/source-link.tsx` | `apps/docs/components/source-link.tsx` | Links to `repositoryUrl` |
| `apps/docs/components/home/content.ts`, `home/install-command.tsx` | same paths | This library's copy and install commands |
| `apps/docs/e2e/docs-navigation.spec.ts`, `e2e/agents.spec.ts` | `apps/docs/e2e/docs-navigation.spec.ts`, `e2e/agents.spec.ts` | Rewritten as this site's journeys (PLAN.md section 6, P2), in the donor's style and with its MCP client checks. `e2e/examples.spec.ts` is new |

Not ported: the donor's `scripts/check-reference.ts` (this one is new and checks the API page against `dist/index.d.ts`); the component, foundations, recipes and other getting-started pages; `examples/` (including `examples/themes` and its `build-editor-css.ts` step); `props.json` use, `components/props-table.tsx` and `components/token-tables.tsx`; the `(demos)` route group; `art/` and `public/home/`; `components/home/study.tsx` and `appearance-specimen.tsx`; `playwright.packed.config.ts`, `e2e/packed/` and every other journey.

## Pack check and release: blocks/design-system at 6636d3f

Adapted from `blocks/design-system` at `6636d3f1a916a3f9bd282782281041de546c6a64`.

| Here | Donor path | How |
| --- | --- | --- |
| `scripts/pack-check.ts` | `scripts/pack-check.ts` | Packs `@blocks/policy` only, asserts its exact file list and manifest, and runs the Node and Bun consumers; dropped the Next build, Playwright, CSS, React and footprint parts |
| `fixtures/bun-consumer/` | `fixtures/bun-consumer/` | Rewritten for this library |
| `fixtures/node-consumer/` | `fixtures/next-consumer/` (`package.json` with a `file:` tarball dependency, `tsconfig.package-types.json`) | A plain Node `.mjs` plus a `.ts` typechecked with `nodenext` and `bundler` resolution, instead of a Next app |
| `scripts/release-version.ts` | `scripts/release-version.ts` | Package path and name |
| `Makefile` | `Makefile` | Package path and name |
