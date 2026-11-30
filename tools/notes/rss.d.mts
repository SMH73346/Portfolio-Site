import type { NoteFrontmatter } from "../../app/content/notesModel"
export function notesRss(notes: (NoteFrontmatter & { slug: string })[], o: { origin: string; title: string; description: string }): string
