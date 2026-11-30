import { createCn } from "cn/config"

/**
 * Class merging (clsx + tailwind-merge semantics, via shadcn's `cn` package).
 *
 * Folio's custom theme keys must be registered here, otherwise the merger
 * can't tell e.g. `text-display` (size) from `text-ink` (colour) and drops one.
 * Keep in sync with the `@theme` blocks in app/app.css.
 */
export const cn = createCn({
  extend: {
    theme: {
      spacing: ["gutter", "section"],
    },
    classGroups: {
      "font-size": [
        { text: ["display", "hero", "headline", "spread", "title", "subtitle", "lede", "read", "body", "body-sm", "label", "micro"] },
      ],
      rounded: [{ rounded: ["pill"] }],
      shadow: [{ shadow: ["sheet", "press", "press-sm"] }],
      "drop-shadow": [{ "drop-shadow": ["float", "print", "sheet"] }],
      aspect: [{ aspect: ["cert"] }],
    },
  },
})
