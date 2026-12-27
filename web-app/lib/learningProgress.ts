export interface LearningProgress {
  completed: string[]
  bookmarks: string[]
  recent: string[]
}

const KEY = 'tm-learning-progress.v1'
const EMPTY: LearningProgress = { completed: [], bookmarks: [], recent: [] }

export function loadProgress(): LearningProgress {
  if (typeof window === 'undefined') return EMPTY
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (!raw || typeof raw !== 'object') return EMPTY
    return {
      completed: Array.isArray(raw.completed) ? raw.completed : [],
      bookmarks: Array.isArray(raw.bookmarks) ? raw.bookmarks : [],
      recent: Array.isArray(raw.recent) ? raw.recent : [],
    }
  } catch {
    return EMPTY
  }
}

function save(next: LearningProgress) {
  localStorage.setItem(KEY, JSON.stringify(next))
}

export function toggleCompleted(id: string): LearningProgress {
  const current = loadProgress()
  const completed = current.completed.includes(id)
    ? current.completed.filter((x) => x !== id)
    : [...current.completed, id]
  const next = { ...current, completed }
  save(next)
  return next
}

export function toggleBookmark(id: string): LearningProgress {
  const current = loadProgress()
  const bookmarks = current.bookmarks.includes(id)
    ? current.bookmarks.filter((x) => x !== id)
    : [id, ...current.bookmarks]
  const next = { ...current, bookmarks }
  save(next)
  return next
}

export function rememberRecent(id: string): LearningProgress {
  const current = loadProgress()
  const recent = [id, ...current.recent.filter((x) => x !== id)].slice(0, 8)
  const next = { ...current, recent }
  save(next)
  return next
}
