// Port of RelativeTime.jsx from the original React app.
const pad = (n: number) => n.toString().padStart(2, '0')

export function formatRelativeTime(date: string | Date | null | undefined, now = new Date()): string {
  if (!date) return ''
  const target = new Date(date)
  const diffMins = Math.floor((now.getTime() - target.getTime()) / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const diffDays = Math.round((startOf(now) - startOf(target)) / 86400000)
  const timeStr = `${pad(target.getHours())}:${pad(target.getMinutes())}`
  const dayMonth = `${pad(target.getDate())} ${target.toLocaleString('en-US', { month: 'short' })}`

  if (diffMins < 1) return 'just now'
  if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`
  if (diffDays < 1) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
  if (diffDays === 1) return `Yesterday ${timeStr}`
  if (diffDays < 7) return `${target.toLocaleDateString('en-US', { weekday: 'long' })} ${timeStr}`
  if (diffDays > 365) return `${timeStr}, ${dayMonth} ${target.getFullYear()}`
  return `${timeStr}, ${dayMonth}`
}
