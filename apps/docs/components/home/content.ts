/**
 * What the homepage says, shared by the page and its Markdown representation
 * (agents/homepage.ts), so the two can't drift. The displayed install command
 * is the same value the copy buttons copy. Client components import this
 * module, so it holds values only: the example's text is read from its file
 * on the server.
 */

/** What the library is, in three sentences. */
export const tagline =
  'Authorization in plain classes. Write one class per resource and one method per action, and every method returns a boolean. Ask a policy before you render a button, and ask it again on the server before you do the work.'

export const quickStartIntro =
  'Install the package, write a policy for a resource, and call it. It has no dependencies and is plain ES2022 that uses no Node, Bun or browser API.'

export const installCommands = {
  Bun: 'bun add @blocks/policy',
  npm: 'npm install @blocks/policy',
} as const

export type PackageManager = keyof typeof installCommands

/** The homepage's example: a file under apps/docs/examples, run by `bun test`. */
export const exampleFile = 'quickstart/post-policy.ts'

export const links = {
  quickstart: '/getting-started/quickstart',
  agents: '/agents',
} as const
