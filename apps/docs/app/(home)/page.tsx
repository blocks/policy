import { Button, Heading, Stack } from '@blocks/design-system'
import { BookOpen, Bot, Terminal } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { exampleSource } from '../../agents/components'
import { BlocksLogo } from '../../components/blocks-logo'
import { CodeBlock } from '../../components/code-block'
import { CopyButton } from '../../components/copy-button'
import { exampleFile, installCommands, links, quickStartIntro, tagline } from '../../components/home/content'
import { InstallCommand } from '../../components/home/install-command'
import { repositoryUrl, siteTitle } from '../../site'

export const metadata: Metadata = {
  alternates: { canonical: '/', types: { 'text/markdown': '/index.md' } },
}

function GithubIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 16 16" fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82A7.64 7.64 0 0 1 8 3.86c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  )
}

function Brand() {
  return (
    <Link href="/" className="brand" aria-label={`${siteTitle} home`}>
      <BlocksLogo size={36} />
      <span>Blocks</span>
    </Link>
  )
}

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="home-header">
        <div className="frame nav">
          <div className="identity">
            <Brand />
            <span className="brand-divider" />
            <span className="brand-descriptor">Policy</span>
          </div>
          <nav aria-label="Main navigation">
            <Link href={links.quickstart}>Docs</Link>
            <span className="nav-divider" />
            <a href={repositoryUrl} className="github" aria-label="GitHub repository">
              <GithubIcon />
              <span>GitHub</span>
            </a>
          </nav>
        </div>
      </header>
      <main id="main" className="frame" tabIndex={-1}>
        <section className="hero" aria-labelledby="hero-title">
          <Heading as="h1" id="hero-title" dangerouslySetClassName="hero-title">
            {siteTitle}
          </Heading>
          <p className="intro">{tagline}</p>
          <Stack direction="row" align="center" gap="lg" wrap="wrap" dangerouslySetClassName="hero-actions">
            <Button as="a" href="#start" size="lg" variant="primary" dangerouslySetClassName="get-started">
              <BookOpen size={17} aria-hidden />
              Get started
            </Button>
            <CopyButton className="hero-install" value={installCommands.Bun} label="Copy bun install command" selects="hero-install">
              <Terminal size={16} aria-hidden />
              <code id="hero-install">{installCommands.Bun}</code>
            </CopyButton>
          </Stack>
        </section>

        <section className="quickstart" id="start" aria-labelledby="start-title">
          <div className="start-copy">
            <Heading as="h2" id="start-title" dangerouslySetClassName="section-title">
              Get started
            </Heading>
            <p>{quickStartIntro}</p>
            <InstallCommand />
            <div className="start-links">
              <Link className="plain-link" href={links.quickstart}>
                <BookOpen size={16} aria-hidden />
                Quickstart
              </Link>
              <Link className="plain-link" href={links.agents}>
                <Bot size={16} aria-hidden />
                Using the docs from an agent
              </Link>
            </div>
          </div>
          <CodeBlock code={exampleSource(exampleFile)} language="ts" title={exampleFile} copyLabel="Copy the example" />
        </section>
      </main>
      <footer className="home-footer">
        <div className="frame footer-row">
          <div className="footer-brand">
            <Brand />
          </div>
          <a href={repositoryUrl} className="footer-repo">
            <GithubIcon />
            blocks/policy
          </a>
        </div>
      </footer>
    </>
  )
}
