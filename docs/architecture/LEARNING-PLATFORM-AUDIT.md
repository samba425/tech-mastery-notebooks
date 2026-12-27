# Learning platform audit

Audit of `tech-mastery-notebooks` and the design reference
`/Users/sambasiva/Documents/fast_API_lean/CCNALEARN/ccna-preparation-3d`.
No course files were moved. The existing Next.js app in `web-app/` remains the
learning surface so GitHub Pages, GitLab CI, and `generate-content.js` keep working.

## Reference UI (CCNA Study Desk)

Inspected: `index.html`, `assets/css/themes.css`, `assets/css/styles.css`, `assets/css/notes.css`.

What to reuse:

- Dark graphite canvas (`#0a0c10`) with a single blue accent (`#5b9bff`) and a light theme token set.
- Sticky glass sidebar (268px), brand block, current-page rail.
- Top bar with overall progress, study modes, and theme toggle.
- Glass cards, chips, 6px progress bars, Inter + JetBrains Mono.
- Local progress in `localStorage` (`ccna-prep.progress.v1`).
- One question / one note at a time, with diagrams in `assets/js/visualizations.js`.

What not to copy: the CCNA app is a single HTML page over 82 exam batches. This
repository is a multi-course markdown library. Components should be reusable
across Python, DSA, AWS, and networking, not a second quiz-only app.

## Repository inventory (top level)

| Area | What is actually there | In the web app? |
| --- | --- | --- |
| `web-app/` | Next.js 14 reader: sidebar, markdown, PDF iframe, theme | Yes — this is the product |
| `guides/` | Zero-to-hero notes: Python, JS, TS, AI/ML, AWS, DSA, system design, Linux, Git | Yes, via `contentLoader.ts` + `generate-content.js` |
| `AWS-Certified-Solutions-Architect-Associate-SAA-C03-main/` | SAA-C03 domain notes, diagrams, practice questions | Partially, under cloud guides |
| `DSA/`, `system-design/dsa-labs/` | Jupyter labs (trees, sorts, graphs, interviews) | Partially, as DSA labs |
| `DSA With Python Animation Notes By siva/` | Section notes plus many LeetCode PDFs | Partially |
| `dsa-patterns-notebook/` | Handwritten HTML notebook + PDF generated from `DSA-Patterns-Master.docx` | Separate; not inside the Next app |
| `pythonclass/`, `Python/`, `learning/` | Course markdown, 30-days exercises, demos | Partially |
| `programming-challenges/`, `traversy-js-challenges/` | Python and JS challenge sets | JS challenges are source material; not all are in the sidebar |
| `networking/` | CCNA guide and packet-tracer style material | Under networking guides |
| `filesLearn/` | PDF library (certs, books) | Yes, PDF index |
| `vedic-maths-zero-to-hero/` | Vedic maths notes | Check extras / guides |
| Root PDFs | Agentic AI course, Terraform Training, DSA Patterns docx | On disk; not all are first-class courses in the UI |
| `infrastructure/`, `docs/`, deploy scripts | Terraform, CI, GitHub Pages | Deployment only |

## Problems found

- Folder names do not match a learning path. The same topic appears in `guides/`, `learning/`, `pythonclass/`, and `DSA/`.
- The web app opened a document immediately. There was no dashboard, progress, bookmarks, or “continue”.
- Visual system was a generic light/dark Tailwind slate theme, not the study-desk look.
- Moving 3,000 files into `apps/` and `courses/` would break `generate-content.js`, PDF paths, and deploy scripts. That migration is deferred.

## What this change does

- Study-desk shell: graphite background, glass sidebar, blue accent, progress in the header.
- Home dashboard: tracks, continue learning, recent lessons, bookmarks.
- Lesson actions: mark done, bookmark. Stored in `localStorage` key `tm-learning-progress.v1`.
- Existing markdown, PDFs, and routes stay where they are.
