import type { ContentItem } from '@/lib/contentLoader'

export interface CourseTrack {
  id: string
  title: string
  blurb: string
  sectionIds: string[]
  accent: string
}

/** Maps existing sidebar sections. Files stay in their current folders. */
export const COURSE_TRACKS: CourseTrack[] = [
  {
    id: 'fastapi',
    title: 'Python & FastAPI',
    blurb: 'Python from values to tests, then every app in the fastapi folder, with a 3D request stack and flows.',
    sectionIds: ['fastapi'],
    accent: '#4cb782',
  },
  {
    id: 'ai',
    title: 'AI & Agentic AI',
    blurb: 'ML foundations, RAG, prompts, and production MLOps.',
    sectionIds: ['ai-ml'],
    accent: '#5b9bff',
  },
  {
    id: 'programming',
    title: 'Python & Programming',
    blurb: 'Python zero to hero, JavaScript, and TypeScript.',
    sectionIds: ['python', 'programming'],
    accent: '#4cb782',
  },
  {
    id: 'dsa',
    title: 'DSA & Coding',
    blurb: 'Patterns, labs, and interview problem sets.',
    sectionIds: ['fundamentals', 'programming-challenges'],
    accent: '#d9a648',
  },
  {
    id: 'cloud',
    title: 'Cloud & DevOps',
    blurb: 'AWS, Terraform, Linux, and infrastructure notes.',
    sectionIds: ['cloud-platforms', 'devops', 'infrastructure-notebooks', 'devops-infrastructure-advanced'],
    accent: '#5fb0be',
  },
  {
    id: 'networking',
    title: 'Networking',
    blurb: 'CCNA-style notes already in the guides library.',
    sectionIds: ['networking'],
    accent: '#8f9bb3',
  },
  {
    id: 'systems',
    title: 'System Design',
    blurb: 'Architecture, databases, and performance.',
    sectionIds: ['system-design', 'architecture-design', 'databases', 'performance-engineering'],
    accent: '#e5707a',
  },
  {
    id: 'labs',
    title: 'Projects & Labs',
    blurb: 'Backend, frontend, security, and PDF library.',
    sectionIds: ['backend-development', 'frontend-development', 'security-testing', 'pdf-library', 'extras'],
    accent: '#67a3ff',
  },
]

export function flattenLeaves(items: ContentItem[]): ContentItem[] {
  const out: ContentItem[] = []
  const walk = (nodes: ContentItem[]) => {
    nodes.forEach((node) => {
      if (node.path || node.pdfUrl) out.push(node)
      if (node.children?.length) walk(node.children)
    })
  }
  walk(items)
  return out
}

export function findById(items: ContentItem[], id: string): ContentItem | null {
  for (const item of items) {
    if (item.id === id) return item
    if (item.children?.length) {
      const found = findById(item.children, id)
      if (found) return found
    }
  }
  return null
}

export function firstLeaf(item: ContentItem): ContentItem | null {
  if (item.path) return item
  for (const child of item.children || []) {
    const leaf = firstLeaf(child)
    if (leaf) return leaf
  }
  return null
}
