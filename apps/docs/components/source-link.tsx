import { Tooltip, TooltipContent, TooltipTrigger } from '@blocks/design-system'
import { CodeXml } from 'lucide-react'
import { repositoryUrl } from '../site'

/** The header's icon-only link to the repository, with a tooltip. */
export function SourceLink() {
  return (
    <Tooltip>
      <TooltipTrigger render={<a href={repositoryUrl} className="source-link" aria-label="Source on GitHub" />}>
        <CodeXml aria-hidden size={20} />
      </TooltipTrigger>
      <TooltipContent side="bottom">View the source and issues on GitHub</TooltipContent>
    </Tooltip>
  )
}
