'use client'

import { ChevronRight, ChevronDown, X } from 'lucide-react'
import { useState, useEffect } from 'react'
import type { ContentItem } from '@/lib/contentLoader'
import { stripEmojis } from '@/lib/navIcons'

interface SidebarProps {
  contentStructure: ContentItem[]
  selectedContent: ContentItem | null
  onSelectContent: (content: ContentItem) => void
  onHome?: () => void
  deskActive?: boolean
  searchQuery: string
  isOpen: boolean
  isCollapsed?: boolean
  onClose?: () => void
}

const badgeStyles: Record<string, string> = {
  'Start Here':
    'bg-emerald-100/80 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800/80',
  Start:
    'bg-emerald-100/80 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800/80',
  Reference:
    'bg-slate-200/60 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-300/50 dark:border-slate-600',
  New:
    'bg-sky-100/80 text-sky-800 dark:bg-sky-950 dark:text-sky-400 border border-sky-200/80 dark:border-sky-800/80',
  default:
    'bg-slate-200/60 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border border-slate-300/50 dark:border-slate-600',
}

function badgeClass(badge?: string) {
  if (!badge) return badgeStyles.default
  return badgeStyles[badge] ?? badgeStyles.default
}

function findAncestorIds(items: ContentItem[], targetId: string, trail: string[] = []): string[] | null {
  for (const item of items) {
    if (item.id === targetId) return trail
    if (item.children?.length) {
      const found = findAncestorIds(item.children, targetId, [...trail, item.id])
      if (found) return found
    }
  }
  return null
}

export default function Sidebar({
  contentStructure,
  selectedContent,
  onSelectContent,
  onHome,
  deskActive = false,
  searchQuery,
  isOpen,
  isCollapsed = false,
  onClose,
}: SidebarProps) {
  /** All sections collapsed by default — user expands what they need */
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(() => new Set())

  useEffect(() => {
    if (!selectedContent?.id) return
    const ancestors = findAncestorIds(contentStructure, selectedContent.id)
    if (!ancestors?.length) return
    setExpandedFolders((prev) => {
      const next = new Set(prev)
      ancestors.forEach((id) => next.add(id))
      return next
    })
  }, [selectedContent?.id, contentStructure])

  const toggleFolder = (folderId: string) => {
    const next = new Set(expandedFolders)
    if (next.has(folderId)) next.delete(folderId)
    else next.add(folderId)
    setExpandedFolders(next)
  }

  const filterContent = (items: ContentItem[]): ContentItem[] => {
    if (!searchQuery) return items
    const q = searchQuery.toLowerCase()
    return items.filter((item) => {
      if (item.children) {
        if (filterContent(item.children).length > 0) return true
      }
      return (
        item.title.toLowerCase().includes(q) ||
        stripEmojis(item.title).toLowerCase().includes(q)
      )
    })
  }

  const renderItems = (items: ContentItem[], level = 0) =>
    filterContent(items).map((item) => {
      const isExpanded = expandedFolders.has(item.id)
      const isSelected = selectedContent?.id === item.id
      const hasChildren = Boolean(item.children?.length)
      const isLeaf = Boolean(item.path || item.pdfUrl)
      const label = stripEmojis(item.title)

      return (
        <div key={item.id}>
          <button
            type="button"
            onClick={() => {
              if (hasChildren) toggleFolder(item.id)
              if (item.path || item.pdfUrl) onSelectContent(item)
            }}
            className={`side-link${isSelected && isLeaf ? ' current' : ''}`}
            style={{ paddingLeft: `${level * 12 + 8}px` }}
          >
            {hasChildren ? (
              <span className="flex-shrink-0 w-4 h-4 text-slate-400 dark:text-slate-500">
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </span>
            ) : (
              <span className="w-4 flex-shrink-0" aria-hidden />
            )}

            <span className="flex-1 text-[13.5px] leading-snug line-clamp-2 min-w-0">
              {label}
            </span>

            {item.badge && (
              <span
                className={`flex-shrink-0 text-[10px] px-1.5 py-0.5 rounded font-medium ${badgeClass(item.badge)}`}
              >
                {item.badge}
              </span>
            )}
          </button>

          {hasChildren && isExpanded && (
            <div className="ml-3 border-l border-slate-200/90 dark:border-slate-700/90">
              {renderItems(item.children!, level + 1)}
            </div>
          )}
        </div>
      )
    })

  return (
    <>
      {isOpen && (
        <button
          type="button"
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-40 lg:hidden"
          onClick={onClose}
          aria-label="Close navigation"
        />
      )}

      <aside
        className={`
          flex flex-col z-50 h-full
          bg-[var(--surface)] border-r border-[var(--line)]
          shadow-xl lg:shadow-none
          transition-[width,transform,opacity] duration-300 ease-out
          fixed lg:relative inset-y-0 left-0
          ${isOpen ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-0 lg:opacity-100'}
          ${isCollapsed ? 'lg:w-0 lg:overflow-hidden lg:border-r-0' : 'w-[min(100vw,18rem)] lg:w-64'}
        `}
        aria-hidden={isCollapsed && !isOpen}
      >
        <div className="desk-side-head">
          <button type="button" className="desk-brand" onClick={onHome}>
            {deskActive ? 'Courses' : 'All lessons'}
            <small>Tech Mastery</small>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="nav-label">Library</p>
        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-2 pb-4">
          {renderItems(contentStructure)}
        </nav>
      </aside>
    </>
  )
}
