// Types for headers.mjs (imported by react-router.config.ts).
export function inlineScriptHashes(html: string): string[]
export function headersFor(client: string): string
export function writeHeaders(client: string): string
export function parseHeaders(text: string): { pattern: string; set: [string, string][]; detach: string[] }[]
export function headersForPath(rules: ReturnType<typeof parseHeaders>, url: string): Record<string, string>
