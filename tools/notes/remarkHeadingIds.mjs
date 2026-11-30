// Notes (D36): give every h2–h6 a stable id from its text, with the same
// rules as "On this page" (app/content/notesModel.ts tocFromSource), so the
// contents links land on the right heading.
import { headingIds } from "../../app/content/notesModel.ts"

const text = (node) => (typeof node.value === "string" ? node.value : (node.children ?? []).map(text).join(""))

export default function remarkHeadingIds() {
  return (tree) => {
    const id = headingIds()
    const walk = (node) => {
      if (node.type === "heading" && node.depth >= 2) {
        node.data ??= {}
        node.data.hProperties = { ...node.data.hProperties, id: id(text(node).trim()) }
      }
      node.children?.forEach(walk)
    }
    walk(tree)
  }
}
