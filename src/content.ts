export const profile = {
  name: 'Edward L',
  role: 'Software developer',
  email: 'im@edlei.dev',
  github: 'https://github.com/leied',
  location: 'Pacific Northwest',
  bio: 'I’m an undergraduate at the University of Washington. I build tools for reading, learning, and organizing everyday work.',
  skills: ['TypeScript', 'Python', 'Web development', 'Linux', 'Networking', 'Security'],
  research: 'I’m interested in usable security and privacy, human–computer interaction, and AI. How can a reader check an AI-generated claim? How much personal data does a useful tool really need?',
  mission: '',
}

export interface Project {
  id: string
  name: string
  description: string
  detail: string
  links: [string, string][]
}

export const featured: Project[] = [
  {
    id: 'embedidraw', name: 'Embedidraw',
    description: 'I built a way to put an Excalidraw sketch on any web page. The author decides whether visitors can edit the drawing.',
    detail: 'Web embeds · Excalidraw',
    links: [['Visit site', 'https://embedidraw.edlei.dev'], ['GitHub', 'https://github.com/leied/embedidraw']],
  },
  {
    id: 'advanced-paper-reader', name: 'Advanced Paper Reader',
    description: 'A research reader that lets you follow citations between papers, listen to audio summaries, and ask questions grounded in the text.',
    detail: 'OpenAlex · Cloudflare Workers · PostgreSQL',
    links: [['Visit site', 'https://archypapers.edlei.dev']],
  },
  {
    id: 'qgen', name: 'qgen',
    description: 'I built a workflow that turns course material into draft questions. Reviewers can inspect validation results, reject a draft, or approve it for publication.',
    detail: 'AI evaluation · Human review · Database rollback',
    links: [],
  },
  {
    id: 'dailycalsync', name: 'DailyCalSync',
    description: 'My Obsidian plugin syncs Google Calendar and iCalendar events into a daily note. It updates the schedule locally and leaves the rest of your writing alone.',
    detail: 'Obsidian · OAuth 2.0 · iCalendar',
    links: [['GitHub', 'https://github.com/leied/obcaldian'], ['Download', 'https://github.com/leied/obcaldian/releases/latest']],
  },
  {
    id: 'midnight', name: 'Midnight',
    description: 'A link page built from one configuration file. The build packs the icons, styles, and keyboard shortcuts into a single HTML file.',
    detail: 'Static sites · Keyboard navigation',
    links: [],
  },
]

export const other: Project[] = [
  {id: 'redblurer', name: 'RedBlurer', description: 'Blur media and pause hidden videos until you choose to reveal them.', detail: 'Browser extension', links: []},
  {id: 'bookmark-bot', name: 'Bookmark Bot', description: 'Save a Discord message and its attachments to your DMs, with a link back to the original.', detail: 'Discord', links: [['GitHub', 'https://github.com/leied/bookmark-bot']]},
  {id: 'transitcast', name: 'TransitCast', description: 'Turn RSS feeds and papers into a personal audio briefing for offline listening.', detail: 'Audio', links: [['Visit site', 'https://transitcast.edlei.dev'], ['GitHub', 'https://github.com/leied/transitcast']]},
  {id: 'cf-browser-mcp', name: 'cf-browser-mcp', description: 'Give an AI assistant a browser view of a page, from a screenshot to its accessibility tree.', detail: 'Cloudflare', links: [['Server', 'https://headless.mcp.edlei.dev']]},
]
export const projects = [...featured, ...other]
export const scenes = ['exterior', 'studio', 'library', 'commons', 'study', 'observatory', 'workshop', 'research', 'mountains']
export const rooms = ['Exterior', 'Drawing studio', 'Library', 'The Commons', 'Study', 'Observatory', 'Workshop', 'Seminar room', 'Rooftop']
