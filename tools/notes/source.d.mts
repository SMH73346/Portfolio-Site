// Types for source.mjs (imported by react-router.config.ts).
import type { NoteFrontmatter } from "../../app/content/notesModel"
export function readNotes(dir: string): (NoteFrontmatter & { slug: string })[]
