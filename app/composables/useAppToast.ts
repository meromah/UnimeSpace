// React-style toasts (port of Toast.jsx). Pages ported from the React app use
// this instead of Nuxt UI's useToast(); <AppToaster> in the layouts renders them.
export type AppToastType = 'success' | 'info' | 'error'
export type AppToastMessage = string | { text: string, strong?: boolean }[]

export interface AppToast {
  id: number
  message: AppToastMessage
  type: AppToastType
  time: number
}

let nextId = 0

export function useAppToast() {
  const toasts = useState<AppToast[]>('app-toasts', () => [])

  function remove(id: number) {
    toasts.value = toasts.value.filter(t => t.id !== id)
  }

  /** Shows a toast; `time` is how long it stays, in ms (React default 4000). */
  function show(message: AppToastMessage, type: AppToastType = 'success', time = 4000) {
    const id = ++nextId
    toasts.value = [...toasts.value, { id, message, type, time }]
    return id
  }

  return { toasts, show, remove }
}
