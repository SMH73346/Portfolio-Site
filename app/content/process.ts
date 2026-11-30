/**
 * Story → How I work (FOLIO.dc.html, after the Experience spread). Plain data.
 * Copy from the design; Build and Test wording confirmed by the owner
 * (2026-10-20).
 */

export type ProcessStep = { name: string; text: string }

export const howIWork = {
  heading: { lead: "How I", em: "work" },
  steps: [
    { name: "Understand", text: "Goals, audience, content and constraints." },
    { name: "Plan", text: "Structure, platform choice, data model." },
    {
      name: "Build",
      text: "Custom code over plugin piles.",
    },
    {
      name: "Test",
      text: "Devices, speed, rehearsed migrations.",
    },
    { name: "Deliver & maintain", text: "Launch, then ongoing care." },
  ],
} as const satisfies { heading: { lead: string; em: string }; steps: readonly ProcessStep[] }
