import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

// T-071: which Umami event a link click is. The booking URL is empty in
// site.ts until the owner sends it, so the tests set one.
vi.mock("~/content/site", async (importOriginal) => {
  const real = await importOriginal<typeof import("~/content/site")>()
  return { ...real, site: { ...real.site, booking: { ...real.site.booking, href: "https://cal.com/example" } } }
})

const { eventForLink } = await import("./analytics")
const { site } = await import("~/content/site")

// eventForLink reads the link's resolved href and window.location: stand in for both.
const link = (href: string) => ({ getAttribute: () => href, href: new URL(href, "https://example.test/").href }) as unknown as HTMLAnchorElement

beforeAll(() => vi.stubGlobal("window", { location: { href: "https://example.test/", origin: "https://example.test" } }))
afterAll(() => vi.unstubAllGlobals())

describe("eventForLink", () => {
  it("the booking page and any page under it are booking-click", () => {
    expect(eventForLink(link("https://cal.com/example"))).toEqual(["booking-click"])
    expect(eventForLink(link("https://cal.com/example/30min"))).toEqual(["booking-click"])
  })
  it("another Cal.com page isn't", () => {
    expect(eventForLink(link("https://cal.com/someone-else"))).toBeNull()
  })
  it("the existing events are unchanged", () => {
    expect(eventForLink(link(site.cv.href))).toEqual(["cv-download"])
    expect(eventForLink(link(`mailto:${site.email}`))).toEqual(["email-click"])
    expect(eventForLink(link("/work/sterlington-law/"))).toEqual(["project-click", { slug: "sterlington-law" }])
  })
})
