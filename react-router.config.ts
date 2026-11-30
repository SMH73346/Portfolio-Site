import { readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Config } from "@react-router/dev/config";

import { getProjectSlugs } from "./app/content/projects";
import { getShortNoteSlugs } from "./app/content/shortNotes";
import { site } from "./app/content/site";
import { writeHeaders } from "./tools/deploy/headers.mjs";
import { isLive, isPublished } from "./app/content/notesModel";
import { readNotes } from "./tools/notes/source.mjs";
import { notesRss } from "./tools/notes/rss.mjs";
import { notesPage } from "./app/content/site";

// Every indexable route; also the sitemap (T-016; URLs there end in "/",
// as Cloudflare Pages serves them). /404 is prerendered separately and stays out of it.
// Notes (D36) join them only once live (3 published notes); until then
// they're prerendered (noindex) but stay out of the sitemap and RSS.
const notes = readNotes(fileURLToPath(new URL("./app/content/notes", import.meta.url)));
const notesLive = isLive(notes);
const notePaths = (list: typeof notes) => ["/notes", ...list.map((n) => `/notes/${n.slug}`)];
const routes = [
  "/",
  "/work",
  "/about",
  // The CV page (T-072); the PDF stays at /cv/syed-muhammad-hussain-cv.pdf.
  "/cv",
  ...getProjectSlugs().map((slug) => `/work/${slug}`),
  // Short case notes (T-064), on the same route.
  ...getShortNoteSlugs().map((slug) => `/work/${slug}`),
  ...(notesLive ? notePaths(notes.filter(isPublished)) : []),
];
const hiddenNotes = notesLive ? [] : notePaths(notes);

export default {
  // Static site: no runtime server. Every route is prerendered to HTML.
  ssr: false,
  async prerender() {
    return [
      ...routes,
      ...hiddenNotes,
      // Linked from the footer, noindex, not in the sitemap (privacy notice, 2026-11-09).
      "/privacy",
      // Rendered by the catch-all route, then turned into /404.html below.
      "/404",
    ];
  },
  async buildEnd({ reactRouterConfig }) {
    const { buildDirectory } = reactRouterConfig;
    const client = join(buildDirectory, "client");

    // Static hosts (Vercel, Cloudflare Pages) serve /404.html for unknown
    // URLs. Ship it WITHOUT scripts: hydrating it at an arbitrary URL (e.g.
    // /work/unknown) would match a different route and cause a hydration
    // mismatch. All its links are plain <a href>, so it works without JS.
    // Its one script is /404.js (public/; same origin, so the base CSP allows
    // it): the requested path, the report link's body and the entrance (T-032).
    // Classic and in <head>, so it sets the entrance state before first paint.
    const html = await readFile(join(client, "404", "index.html"), "utf8");
    // The "Reduce motion" toggle is prerendered disabled (it needs React
    // elsewhere). Here it's enabled; its one label fits every state, /404.js
    // sets html[data-motion] in <head> and aria-pressed + the click handler on
    // DOMContentLoaded (app.css: html[data-static-404]).
    const toggle = /<button\b([^>]*\bdata-motion-toggle=""[^>]*)>([\s\S]*?)<\/button>/;
    if (!toggle.test(html)) throw new Error("404.html: Motion toggle not found (MotionToggle's data-motion-toggle)");
    const staticHtml = html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "")
      .replace(/<link rel="modulepreload"[^>]*>/g, "")
      .replace(/<html\b/, "<html data-static-404=\"\"")
      .replace(toggle, (_, attrs: string, inner: string) => `<button${attrs.replace(/\sdisabled=""/, "")}>${inner}</button>`)
      .replace("</head>", '<script src="/404.js"></script></head>');
    await writeFile(join(client, "404.html"), staticHtml);
    await rm(join(client, "404"), { recursive: true, force: true });

    // robots.txt and sitemap.xml from the routes (T-016). site.origin is a
    // placeholder until the personal domain exists (O12).
    const sitemap =
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      routes.map((r) => `  <url><loc>${site.origin}${r === "/" ? r : `${r}/`}</loc></url>\n`).join("") +
      `</urlset>\n`;
    await writeFile(join(client, "sitemap.xml"), sitemap);
    await writeFile(join(client, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${site.origin}/sitemap.xml\n`);

    // Notes RSS (D36): only once live; published notes only.
    if (notesLive) {
      await writeFile(
        join(client, "notes", "rss.xml"),
        notesRss(notes, { origin: site.origin, title: `Notes from the build — ${site.name}`, description: notesPage.intro }),
      );
    }

    // Cloudflare Pages headers (T-017): security headers, a per-page CSP with
    // the hashes of that page's inline scripts, and cache rules. Last, so the
    // hashes match the HTML as shipped.
    writeHeaders(client);

    // The server bundle is only used to prerender; deploy build/client alone.
    await rm(join(buildDirectory, "server"), { recursive: true, force: true });
  },
} satisfies Config;
