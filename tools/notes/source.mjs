// Notes (D36) for the build (react-router.config.ts): read each
// app/content/notes/<slug>.mdx's frontmatter from disk and validate it with
// the same rules the app uses (app/content/notesModel.ts), for the
// prerender list, the sitemap and RSS.
import fs from "node:fs"
import path from "node:path"
import { parse } from "yaml"

import { parseFrontmatter } from "../../app/content/notesModel.ts"

export function readNotes(dir) {
  if (!fs.existsSync(dir)) return []
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => {
      const slug = f.slice(0, -".mdx".length)
      const source = fs.readFileSync(path.join(dir, f), "utf8")
      const m = source.match(/^---\r?\n([\s\S]*?)\r?\n---/)
      return { slug, ...parseFrontmatter(slug, m ? parse(m[1]) : undefined) }
    })
}
