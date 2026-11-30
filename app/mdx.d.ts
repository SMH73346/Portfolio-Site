// .mdx modules (Notes, D36): compiled by @mdx-js/rollup; frontmatter via
// remark-mdx-frontmatter (validated in app/content/notesModel.ts).
declare module "*.mdx" {
  import type { ComponentType, ReactNode } from "react"
  export const frontmatter: Record<string, unknown>
  export type MDXComponents = Record<string, ComponentType<any> | keyof JSX.IntrinsicElements>
  const MDXContent: ComponentType<{ components?: MDXComponents; children?: ReactNode }>
  export default MDXContent
}
