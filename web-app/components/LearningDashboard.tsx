'use client'

import type { ContentItem } from '@/lib/contentLoader'
import { COURSE_TRACKS, findById, flattenLeaves } from '@/lib/courseTracks'
import type { LearningProgress } from '@/lib/learningProgress'
import { stripEmojis } from '@/lib/navIcons'

interface LearningDashboardProps {
  structure: ContentItem[]
  progress: LearningProgress
  searchQuery?: string
  onOpen: (item: ContentItem) => void
  onOpenTrack: (trackId: string) => void
}

function leavesUnder(structure: ContentItem[], sectionIds: string[]) {
  const leaves: ContentItem[] = []
  sectionIds.forEach((id) => {
    const section = findById(structure, id)
    if (section) leaves.push(...flattenLeaves([section]))
  })
  return leaves
}

export default function LearningDashboard({
  structure,
  progress,
  searchQuery = '',
  onOpen,
  onOpenTrack,
}: LearningDashboardProps) {
  const allLeaves = flattenLeaves(structure)
  const byId = new Map(allLeaves.map((item) => [item.id, item]))
  const done = progress.completed.filter((id) => byId.has(id)).length
  const recent = progress.recent.map((id) => byId.get(id)).filter(Boolean) as ContentItem[]
  const bookmarks = progress.bookmarks.map((id) => byId.get(id)).filter(Boolean) as ContentItem[]
  const query = searchQuery.trim().toLowerCase()
  const matches = query
    ? allLeaves.filter((item) => stripEmojis(item.title).toLowerCase().includes(query)).slice(0, 16)
    : []

  const tracks = COURSE_TRACKS.map((track) => ({
    ...track,
    leaves: leavesUnder(structure, track.sectionIds),
  })).filter((track) => track.leaves.length > 0)

  return (
    <div className="desk-view">
      <header className="page-head">
        <h1>Your courses</h1>
        <p className="lede">
          Pick a course, then a lesson. Notes stay in a reading column. Progress stays in this browser.
        </p>
      </header>

      <section className="stats">
        <div className="stat"><div className="v">{allLeaves.length}</div><div className="k">lessons</div></div>
        <div className="stat"><div className="v">{done}</div><div className="k">marked done</div></div>
        <div className="stat"><div className="v">{bookmarks.length}</div><div className="k">bookmarks</div></div>
      </section>

      {recent[0] && !query && (
        <button type="button" className="topic-card" style={{ marginBottom: 18 }} onClick={() => onOpen(recent[0])}>
          <h3>Continue · {stripEmojis(recent[0].title)}</h3>
          <p>{recent[0].description || 'Last lesson you opened.'}</p>
        </button>
      )}

      {matches.length > 0 && (
        <div className="chap-list" style={{ marginBottom: 22 }}>
          {matches.map((item) => (
            <button key={item.id} type="button" className="chap" onClick={() => onOpen(item)}>
              <span className="chap-n">→</span>
              <b>{stripEmojis(item.title)}</b>
              <span />
            </button>
          ))}
        </div>
      )}

      {!query && (
        <div className="topic-grid">
          {tracks.map((track) => {
            const trackDone = track.leaves.filter((item) => progress.completed.includes(item.id)).length
            return (
              <button key={track.id} type="button" className="topic-card" onClick={() => onOpenTrack(track.id)}>
                <h3>{track.title}</h3>
                <p>{track.blurb}</p>
                <div className="meta">
                  <span>{track.leaves.length} lessons</span>
                  <span>{trackDone} done</span>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
