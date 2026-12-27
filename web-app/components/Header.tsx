'use client'

import { PanelLeft, Sun, Moon, Monitor } from 'lucide-react'
import { useTheme } from '@/components/ThemeProvider'

interface HeaderProps {
  onSearch: (query: string) => void
  onMenuToggle: () => void
  sidebarOpen?: boolean
  progressPct?: number
  done?: number
  total?: number
  onHome?: () => void
}

export default function Header({
  onSearch,
  onMenuToggle,
  progressPct = 0,
  done = 0,
  total = 0,
  onHome,
}: HeaderProps) {
  const { theme, cycleTheme } = useTheme()
  const ThemeIcon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor

  return (
    <header className="desk-top">
      <button type="button" className="desk-icon" onClick={onMenuToggle} aria-label="Toggle navigation">
        <PanelLeft className="w-4 h-4" />
      </button>
      <button type="button" className="desk-brand" onClick={onHome}>
        Tech Mastery
        <small>Study desk</small>
      </button>
      <div className="desk-progress" title="Lessons marked done">
        <span><b>{done}</b>/{total || '–'}</span>
        <div className="desk-bar" aria-hidden><span style={{ width: `${progressPct}%` }} /></div>
      </div>
      <input
        className="desk-search"
        type="search"
        placeholder="Search lessons"
        onChange={(e) => onSearch(e.target.value)}
      />
      <button type="button" className="desk-icon" onClick={cycleTheme} aria-label="Toggle theme">
        <ThemeIcon className="w-4 h-4" />
      </button>
    </header>
  )
}
