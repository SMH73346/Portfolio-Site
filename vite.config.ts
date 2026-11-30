import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import mdx from "@mdx-js/rollup";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdxFrontmatter from "remark-mdx-frontmatter";
import notesMeta from "./tools/notes/vite.mjs";
import remarkCodeMeta from "./tools/notes/remarkCodeMeta.mjs";
import remarkHeadingIds from "./tools/notes/remarkHeadingIds.mjs";

export default defineConfig(({ mode }) => {
  return {
    define: {
      // QA hooks (the globe's `window.__globeCheck`): in dev and
      // `npm run build:qa` (the build `npm run check` runs on), stripped from
      // the production build (`npm run check:prod` confirms).
      __QA__: JSON.stringify(mode !== "production"),
    },
    plugins: [
      // Notes (D36): `note.mdx?meta` is the frontmatter alone (index, home, nav);
      // MDX before React Router so .mdx compiles to JSX first (post bodies).
      notesMeta(),
      { enforce: "pre", ...mdx({ remarkPlugins: [remarkFrontmatter, [remarkMdxFrontmatter, { name: "frontmatter" }], remarkGfm, remarkHeadingIds, remarkCodeMeta] }) },
      tailwindcss(),
      reactRouter(),
    ],
    resolve: {
      tsconfigPaths: true,
    },
    preview: {
      // The build prerenders through Vite's preview server, in the same
      // process. On "localhost" it listened on ::1 only; the prerender client
      // then raced Node's 250 ms happy-eyeballs window while the build was
      // busy, fell back to 127.0.0.1 (refused) and failed the build
      // (".data: " with no reason; 4 of 5 builds on 2026-11-26). One IPv4
      // address: no fallback, no race. Also `npm run preview` (:4173).
      host: "127.0.0.1",
    },
    optimizeDeps: {
      // Pre-bundle deps so dev doesn't force a full reload the first time
      // they load.
      include: [
        "class-variance-authority",
        "cn/config",
        "radix-ui",
      ],
    },
  };
});
