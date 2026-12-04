/** Port of React's handleDownload: fetch the file and save it under its real
 * filename. Falls back to opening the URL when the fetch is refused. */
export async function downloadFile(file: { hash: string, filename?: string }, apiBase: string) {
  const url = fileUrl(file.hash, apiBase)
  if (!url) return
  try {
    const response = await fetch(url, { credentials: 'include' })
    if (!response.ok) throw new Error('Failed to download')
    const objectUrl = URL.createObjectURL(await response.blob())
    const link = document.createElement('a')
    link.href = objectUrl
    link.download = file.filename ?? ''
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(objectUrl)
  } catch {
    window.open(url, '_blank', 'noopener')
  }
}
