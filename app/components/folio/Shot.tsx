import { Picture, hasImage, type ArtDirection } from "~/components/folio/Picture"
import { cn } from "~/lib/utils"

/**
 * A project screenshot slot (T-015): the published image when the pipeline
 * has one for `image` (top-aligned, cropped to the slot), else the
 * "printed on paper" placeholder with "[ Screenshot to come ]".
 * The slot's size comes from `className` (aspect ratio or height), so the
 * box is the same either way (no layout shift when the image arrives).
 * `art`: another crop for a media query (the wide case-study header, T-062),
 * used only when that image is published too.
 */
export function Shot({
  image,
  sizes,
  priority = false,
  className,
  placeholder = "[ Screenshot to come ]",
  art,
}: {
  image: string
  sizes: string
  priority?: boolean
  className?: string
  /** Text in the empty slot (Notes figures use "[ Image to come ]"). */
  placeholder?: string
  art?: Omit<ArtDirection, "image"> & { image: string }
}) {
  if (hasImage(image)) {
    const wide = art && hasImage(art.image) ? { ...art, image: art.image } : undefined
    return (
      <div className={cn("overflow-hidden", className)}>
        <Picture image={image} sizes={sizes} priority={priority} art={wide} className="h-full object-cover object-top" />
      </div>
    )
  }
  return (
    <div className={cn("placeholder-stripes flex items-center justify-center p-5 text-center font-mono text-label", className)}>
      {placeholder}
    </div>
  )
}
