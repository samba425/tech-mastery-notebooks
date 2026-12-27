'use client'

import type { ContentItem } from '@/lib/contentLoader'
import { COURSE_TRACKS, findById, flattenLeaves } from '@/lib/courseTracks'
import { stripEmojis } from '@/lib/navIcons'

interface CourseHomeProps {
  trackId: string
  structure: ContentItem[]
  completed: string[]
  onOpen: (item: ContentItem) => void
  onBack: () => void
}

export default function CourseHome({ trackId, structure, completed, onOpen, onBack }: CourseHomeProps) {
  const track = COURSE_TRACKS.find((item) => item.id === trackId)
  if (!track) return null

  const sections = track.sectionIds
    .map((id) => findById(structure, id))
    .filter(Boolean) as ContentItem[]

  return (
    <div className="desk-view">
      <div className="crumb">
        <button type="button" onClick={onBack}>Courses</button>
        <span>/</span>
        <span>{track.title}</span>
      </div>
      <header className="page-head">
        <h1>{track.title}</h1>
        <p className="lede">{track.blurb}</p>
      </header>

      {sections.map((section) => {
        const lessons = flattenLeaves([section])
        return (
          <section key={section.id} style={{ marginTop: 28 }}>
            <h2 style={{ fontSize: '1.05rem', margin: '0 0 10px' }}>{stripEmojis(section.title)}</h2>
            <div className="chap-list">
              {lessons.map((lesson, index) => (
                <button
                  key={lesson.id}
                  type="button"
                  className={`chap${completed.includes(lesson.id) ? ' done' : ''}`}
                  onClick={() => onOpen(lesson)}
                >
                  <span className="chap-n">{completed.includes(lesson.id) ? '✓' : index + 1}</span>
                  <span>
                    <b>{stripEmojis(lesson.title)}</b>
                    {lesson.description && <span>{lesson.description}</span>}
                  </span>
                  <span>{lesson.readTime ? `${lesson.readTime} min` : ''}</span>
                </button>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
