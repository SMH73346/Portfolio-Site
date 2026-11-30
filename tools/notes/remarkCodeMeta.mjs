// Notes (D36): keep a fenced code block's language and `title="file.ts"`
// on the <code> element (data-lang, data-title), so the code block can show
// its filename bar. ```ts title="hero-sheet.ts"
export default function remarkCodeMeta() {
  return (tree) => {
    const walk = (node) => {
      if (node.type === "code") {
        const title = node.meta?.match(/title="([^"]+)"/)?.[1]
        node.data ??= {}
        node.data.hProperties = { ...node.data.hProperties, ...(node.lang ? { "data-lang": node.lang } : {}), ...(title ? { "data-title": title } : {}) }
      }
      node.children?.forEach(walk)
    }
    walk(tree)
  }
}
