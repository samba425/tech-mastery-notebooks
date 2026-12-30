'use client'

import { isValidElement, type ReactNode } from 'react'
import ReactMarkdown from 'react-markdown'
import FlowDiagram from '@/components/FlowDiagram'
import LayerScene from '@/components/LayerScene'
import CodeTrace from '@/components/CodeTrace'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import rehypeSlug from 'rehype-slug'
import remarkCustomHeadingId from '@/lib/remark-custom-heading-id'
import { enrichChildren, prepareMarkdownForDisplay } from '@/lib/sectionRefs'
import type { ContentItem } from '@/lib/contentLoader'
import type { ReadingWidth } from '@/lib/uiPreferences'
import { stripEmojis } from '@/lib/navIcons'
import 'highlight.js/styles/github-dark.css'

function textOf(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (isValidElement(node)) return textOf((node.props as { children?: ReactNode }).children)
  return ''
}

interface ContentViewerProps {
  content: ContentItem | null
  loading?: boolean
  onNavigate?: (content: ContentItem) => void
  prevContent?: ContentItem | null
  nextContent?: ContentItem | null
  sidebarOpen?: boolean
  onToggleSidebar?: () => void
  readingWidth?: ReadingWidth
  onReadingWidthChange?: (w: ReadingWidth) => void
  fontScale?: number
  onFontScaleChange?: (scale: number) => void
  bookmarked?: boolean
  completed?: boolean
  onToggleBookmark?: () => void
  onToggleCompleted?: () => void
  onBack?: () => void
  backLabel?: string
}

export default function ContentViewer({
  content,
  loading,
  onNavigate,
  prevContent,
  nextContent,
  sidebarOpen = true,
  onToggleSidebar,
  readingWidth = 'full',
  onReadingWidthChange,
  fontScale = 100,
  onFontScaleChange,
  bookmarked = false,
  completed = false,
  onToggleBookmark,
  onToggleCompleted,
  onBack,
  backLabel = 'Courses',
}: ContentViewerProps) {
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500 dark:text-slate-400">Loading guide…</p>
        </div>
      </div>
    )
  }

  if (!content) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] px-6">
        <div className="text-center max-w-md">
          <p className="text-zinc-600 dark:text-zinc-400">Choose a course from the list.</p>
        </div>
      </div>
    )
  }

  const isGitHubPages =
    typeof window !== 'undefined' && window.location.hostname === 'samba425.github.io'
  const basePath = isGitHubPages ? '/tech-mastery-notebooks' : ''
  const resolvedPdfUrl = content.pdfUrl
    ? content.pdfUrl.startsWith('http')
      ? content.pdfUrl
      : `${basePath}${content.pdfUrl}`
    : null

  const markdownBody = prepareMarkdownForDisplay(content.content || '')
  const containerClass = 'desk-view'

  const withSectionRefs = (Tag: keyof JSX.IntrinsicElements) => {
    return ({ children, ...props }: React.HTMLAttributes<HTMLElement>) => {
      const Component = Tag as 'p'
      return <Component {...props}>{enrichChildren(children)}</Component>
    }
  }

  return (
    <div className={containerClass}>
      <article className="lesson-panel">
        <header>
          {onBack && (
            <div className="crumb">
              <button type="button" onClick={onBack}>{backLabel}</button>
              <span>/</span>
              <span>{stripEmojis(content.title)}</span>
            </div>
          )}
          <h1 style={{ fontSize: '1.7rem', letterSpacing: '-0.02em', margin: 0 }}>
            {stripEmojis(content.title)}
          </h1>
          {content.description && <p className="lede" style={{ marginTop: 10 }}>{content.description}</p>}
          <div className="lesson-actions">
            {onFontScaleChange && (
              <button
                type="button"
                className="btn"
                onClick={() => onFontScaleChange(fontScale === 100 ? 110 : fontScale === 110 ? 125 : 100)}
              >
                Text {fontScale}%
              </button>
            )}
            {onToggleCompleted && (
              <button type="button" className={`btn${completed ? ' ok' : ''}`} onClick={onToggleCompleted}>
                {completed ? 'Done' : 'Mark done'}
              </button>
            )}
            {onToggleBookmark && (
              <button type="button" className={`btn${bookmarked ? ' on' : ''}`} onClick={onToggleBookmark}>
                {bookmarked ? 'Bookmarked' : 'Bookmark'}
              </button>
            )}
          </div>
        </header>

        <div className="markdown-content" style={{ fontSize: `${fontScale}%` }}>
          {resolvedPdfUrl ? (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <a
                  href={resolvedPdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 text-sm font-medium bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                >
                  Open PDF in new tab
                </a>
                <a
                  href={resolvedPdfUrl}
                  download
                  className="px-4 py-2 text-sm font-medium border border-slate-200 dark:border-slate-600 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  Download PDF
                </a>
              </div>
              <div className="w-full h-[85vh] border border-[var(--line)] rounded-xl overflow-hidden">
                <iframe
                  src={`${resolvedPdfUrl}#toolbar=1&navpanes=1&scrollbar=1`}
                  title={content.title}
                  className="w-full h-full"
                />
              </div>
            </div>
          ) : (
            <ReactMarkdown
              remarkPlugins={[remarkGfm, remarkCustomHeadingId]}
              rehypePlugins={[rehypeSlug, rehypeHighlight]}
              components={{
                pre: ({ children }) => {
                  const child = Array.isArray(children) ? children[0] : children
                  if (isValidElement(child)) {
                    const props = child.props as { className?: string; children?: ReactNode }
                    const language = String(props.className || '')
                    const source = textOf(props.children).replace(/\n$/, '')
                    if (language.includes('language-flow')) return <FlowDiagram source={source} />
                    if (language.includes('language-layers')) return <LayerScene source={source} />
                    if (language.includes('language-trace')) return <CodeTrace source={source} />
                  }
                  return <pre>{children}</pre>
                },
                p: withSectionRefs('p'),
                li: withSectionRefs('li'),
                td: withSectionRefs('td'),
                th: withSectionRefs('th'),
                strong: withSectionRefs('strong'),
                em: withSectionRefs('em'),
                h1: withSectionRefs('h1'),
                h2: withSectionRefs('h2'),
                h3: withSectionRefs('h3'),
                h4: withSectionRefs('h4'),
                a: ({ href, children, ...props }) => {
                  if (href?.startsWith('#')) {
                    return (
                      <a
                        href={href}
                        onClick={(e) => {
                          e.preventDefault()
                          const id = href.replace('#', '')
                          const element = document.getElementById(id)
                          if (element) {
                            const container = element.closest('main')
                            const offset = 100
                            if (container) {
                              container.scrollTo({
                                top: element.offsetTop - offset,
                                behavior: 'smooth',
                              })
                            }
                          }
                        }}
                        className="text-primary-600 dark:text-primary-400 hover:underline cursor-pointer"
                        {...props}
                      >
                        {children}
                      </a>
                    )
                  }
                  return (
                    <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
                      {children}
                    </a>
                  )
                },
              }}
            >
              {markdownBody}
            </ReactMarkdown>
          )}
        </div>

        {(prevContent || nextContent) && (
          <footer className="pager">
            {prevContent ? (
              <button type="button" onClick={() => onNavigate?.(prevContent)}>
                <span className="muted">Previous</span>
                {stripEmojis(prevContent.title)}
              </button>
            ) : <span />}
            {nextContent ? (
              <button type="button" onClick={() => onNavigate?.(nextContent)} style={{ textAlign: 'right', marginLeft: 'auto' }}>
                <span className="muted">Next</span>
                {stripEmojis(nextContent.title)}
              </button>
            ) : null}
          </footer>
        )}
      </article>
    </div>
  )
}
