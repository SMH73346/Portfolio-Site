// Notes (D36): `app/content/notes/<slug>.mdx?meta` resolves to a module with
// only `export const frontmatter = { …, words, toc }`, so the Notes index, the
// home block and the nav import a note's metadata without its body (the body
// stays in the post route's chunk). The word count uses the same countWords()
// as the build (app/content/notesModel.ts).
import fs from "node:fs"
import { parse } from "yaml"

import { countWords, tocFromSource } from "../../app/content/notesModel.ts"

const SUFFIX = ".mdx?meta"
// A virtual id that doesn't end in .mdx, so @mdx-js/rollup (which filters on
// the path without its query) leaves it alone.
const VIRTUAL = "\0folio-note-meta:"
const META_EXT = ".meta.js"

export default function notesMeta() {
  return {
    name: "folio-notes-meta",
    enforce: "pre",
    async resolveId(id, importer) {
      if (!id.endsWith(SUFFIX)) return null
      const resolved = await this.resolve(id.slice(0, -"?meta".length), importer, { skipSelf: true })
      return resolved ? `${VIRTUAL}${resolved.id}${META_EXT}` : null
    },
    load(id) {
      if (!id.startsWith(VIRTUAL)) return null
      const file = id.slice(VIRTUAL.length, -META_EXT.length)
      this.addWatchFile(file)
      const source = fs.readFileSync(file, "utf8")
      const m = source.match(/^---\r?\n([\s\S]*?)\r?\n---/)
      const frontmatter = { ...(m ? parse(m[1]) : {}), words: countWords(source), toc: tocFromSource(source) }
      return { code: `export const frontmatter = ${JSON.stringify(frontmatter)};\n`, moduleType: "js" }
    },
  }
}
