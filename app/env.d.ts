/// <reference types="vite/client" />

/** QA hooks are compiled in (dev and `build:qa`); false in the production build, where they are removed (vite.config.ts). */
declare const __QA__: boolean

interface ImportMetaEnv {
  /** Contact form endpoint (O14), e.g. a Formspree URL. Unset: the form can't be sent. */
  readonly VITE_CONTACT_ENDPOINT?: string
  /** Umami Cloud website ID (lib/analytics.ts). Unset: no analytics script, no events. */
  readonly VITE_UMAMI_WEBSITE_ID?: string
}
