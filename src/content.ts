export const interests = ['Usable security', 'Privacy', 'Human–computer interaction', 'AI']
// Add linked papers and research notes here. These appear before software
// projects on the first floor, in the résumé and in the text export.
export const research: { title: string; url?: string }[] = [
  { title: 'How can a reader check an AI-generated claim?' },
  { title: 'How much personal data does a useful tool really need?' },
]

export const profile = {
  name: 'Edward L',
  role: 'Software developer',
  focus: 'Research & software',
  email: 'im@edlei.dev',
  github: 'https://github.com/leied',
  location: 'Pacific Northwest',
  bio: 'I’m a University of Washington undergraduate interested in usable security, privacy, human–computer interaction, and AI.',
  skills: ['TypeScript', 'Python', 'Web development', 'Linux', 'Networking', 'Security'],
  mission: '',
}

export interface Project {
  id: string
  name: string
  description: string
  summary: string
  links: [string, string][]
}

export const featured: (Project & { scene: string; room: string })[] = [
  {
    scene: 'library', room: 'Library',
    id: 'advanced-paper-reader', name: 'Advanced Paper Reader',
    description: 'A research reader that lets you follow citations between papers, listen to audio summaries, and ask questions grounded in the text.',
    summary: 'Follow citations, listen to summaries, and ask questions about a paper.',
    links: [['Visit site', 'https://archypapers.edlei.dev']],
  },
  {
    scene: 'commons', room: 'The Commons',
    id: 'qgen', name: 'qgen',
    description: 'I built a workflow that turns course material into draft questions. Reviewers can inspect validation results, reject a draft, or approve it for publication.',
    summary: 'Turn course notes into questions for review.',
    links: [],
  },
  {
    scene: 'studio', room: 'Drawing studio',
    id: 'embedidraw', name: 'Embedidraw',
    description: 'I built a way to put an Excalidraw sketch on any web page. The author decides whether visitors can edit the drawing.',
    summary: 'Embed Excalidraw sketches with optional editing.',
    links: [['Visit site', 'https://embedidraw.edlei.dev'], ['GitHub', 'https://github.com/leied/embedidraw']],
  },
  {
    scene: 'study', room: 'Study',
    id: 'dailycalsync', name: 'DailyCalSync',
    description: 'My Obsidian plugin syncs Google Calendar and iCalendar events into a daily note. It updates the schedule locally and leaves the rest of your writing alone.',
    summary: 'Sync calendar events into your daily Obsidian note.',
    links: [['GitHub', 'https://github.com/leied/obcaldian'], ['Download', 'https://github.com/leied/obcaldian/releases/latest']],
  },
  {
    scene: 'observatory', room: 'Observatory',
    id: 'midnight', name: 'Midnight',
    description: 'A link page built from one configuration file. The build packs the icons, styles, and keyboard shortcuts into a single HTML file.',
    summary: 'A keyboard-driven link page in one HTML file.',
    links: [],
  },
]

export const other: Project[] = [
  {id: 'redblurer', name: 'RedBlurer', description: 'Blur media and pause hidden videos until you choose to reveal them.', summary: 'Hide media until you’re ready.', links: []},
  {id: 'bookmark-bot', name: 'Bookmark Bot', description: 'Save a Discord message and its attachments to your DMs, with a link back to the original.', summary: 'Save Discord messages and files to your DMs.', links: [['GitHub', 'https://github.com/leied/bookmark-bot']]},
  {id: 'transitcast', name: 'TransitCast', description: 'Turn RSS feeds and papers into a personal audio briefing for offline listening.', summary: 'Listen to feeds and papers offline.', links: [['Visit site', 'https://transitcast.edlei.dev'], ['GitHub', 'https://github.com/leied/transitcast']]},
  {id: 'cf-browser-mcp', name: 'cf-browser-mcp', description: 'Give an AI assistant a browser view of a page, from a screenshot to its accessibility tree.', summary: 'Give AI assistants a view of a web page.', links: [['Server', 'https://headless.mcp.edlei.dev']]},
]
export const projects = [...featured, ...other]
export const floors = [
  { id: 'top', name: 'Overview', scene: 'exterior', room: 'Exterior' },
  { id: 'research', name: 'Research', scene: 'research', room: 'Seminar room' },
  ...featured,
  { id: 'everything', name: 'Other projects', scene: 'workshop', room: 'Workshop' },
  { id: 'about', name: 'About & contact', scene: 'mountains', room: 'Rooftop' },
]
export const scenes = floors.map(floor => floor.scene)
export const rooms = floors.map(floor => floor.room)
