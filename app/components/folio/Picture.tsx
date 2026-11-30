import { images, type ImageKey, type ImageRecord } from "~/content/images"
import { cn } from "~/lib/utils"

// A published image (T-029): AVIF, then WebP, from the sizes the pipeline
// wrote (tools/images/build.mjs → app/content/images.ts). width/height come
// from the record, so the box is reserved before the file loads (no CLS).
// Lazy and async-decoded by default; `priority` for an image above the fold.
// Alt text comes from the record (tools/images/sources.mjs); pass `alt` only
// to say something more specific in context, or "" when the image is purely
// decorative next to text that says the same.

const record = (key: ImageKey): ImageRecord => images[key]

/** Whether the pipeline has published an image for this key (else keep the placeholder). */
export function hasImage(key: string): key is ImageKey {
  return key in images
}

/** The largest WebP, e.g. for a no-JS link to the full-size image. */
export function fullSizeUrl(key: ImageKey): string {
  const r = record(key)
  return `${r.base}${r.widths[r.widths.length - 1]}.webp`
}

/** Another crop of the same image for a media query (art direction, e.g. the
 *  wide case-study header from lg, T-062). Its sources come first; only the
 *  matching one is fetched. Its own width/height keep the box right (no CLS). */
export type ArtDirection = { image: ImageKey; media: string; sizes: string }

export function Picture({
  image,
  sizes,
  alt,
  priority = false,
  className,
  art,
}: {
  image: ImageKey
  /** The rendered width, as an HTML `sizes` value (e.g. "(width >= 64rem) 33vw, 100vw"). */
  sizes: string
  alt?: string
  priority?: boolean
  className?: string
  art?: ArtDirection
}) {
  const r = record(image)
  const set = (rec: ImageRecord, ext: "avif" | "webp") => rec.widths.map((w) => `${rec.base}${w}.${ext} ${w}w`).join(", ")
  const fallback = `${r.base}${r.widths[Math.min(1, r.widths.length - 1)]}.webp`
  const a = art ? record(art.image) : null
  return (
    <picture>
      {art && a && (
        <>
          <source media={art.media} type="image/avif" srcSet={set(a, "avif")} sizes={art.sizes} width={a.width} height={a.height} />
          <source media={art.media} type="image/webp" srcSet={set(a, "webp")} sizes={art.sizes} width={a.width} height={a.height} />
        </>
      )}
      <source type="image/avif" srcSet={set(r, "avif")} sizes={sizes} />
      <source type="image/webp" srcSet={set(r, "webp")} sizes={sizes} />
      <img
        src={fallback}
        width={r.width}
        height={r.height}
        alt={alt ?? r.alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : undefined}
        className={cn("block h-auto w-full", className)}
      />
    </picture>
  )
}
