import { mcpSetups } from '../agents/setup'
import { absoluteUrl } from '../site'

/**
 * An absolute docs URL as a link, at the configured origin: what an agent
 * should be given. In MDX write `<DocsUrl path="/llms.txt" />`.
 */
export function DocsUrl({ path }: { path: string }) {
  const url = absoluteUrl(path)
  return <a href={url}>{url}</a>
}

/** How to connect common MCP clients to the docs' server. In MDX write `<McpSetup />`. */
export function McpSetup() {
  return mcpSetups().map(({ client, file, code }) => (
    <figure key={client} className="example" aria-label={`Connect ${client}`}>
      <figcaption>
        {client}
        {file && (
          <>
            , in <code>{file}</code>
          </>
        )}
      </figcaption>
      <pre>
        <code>{code}</code>
      </pre>
    </figure>
  ))
}
