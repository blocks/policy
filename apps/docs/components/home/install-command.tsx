'use client'

import { Terminal } from 'lucide-react'
import { useState } from 'react'
import { CopyButton } from '../copy-button'
import { installCommands, type PackageManager } from './content'

const managers = Object.keys(installCommands) as PackageManager[]

/** The quick start's install command, for the chosen package manager. What it shows is what it copies. */
export function InstallCommand() {
  const [manager, setManager] = useState<PackageManager>('Bun')
  const command = installCommands[manager]
  return (
    <>
      <fieldset className="install-tabs" aria-label="Package manager">
        {managers.map((name) => (
          <button key={name} type="button" aria-pressed={name === manager} onClick={() => setManager(name)}>
            {name}
          </button>
        ))}
      </fieldset>
      <div className="command-line">
        <Terminal size={16} aria-hidden />
        <code id="install-command">{command}</code>
        <CopyButton label="Copy selected install command" value={command} selects="install-command" />
      </div>
    </>
  )
}
