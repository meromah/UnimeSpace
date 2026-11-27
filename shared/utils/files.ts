/** Builds a direct, guest-accessible download/display URL for a file hash returned by the API. */
export function fileUrl(hash: string | null | undefined, apiBase: string): string | null {
  if (!hash) return null
  return `${apiBase}/files/${hash}`
}
