interface LaravelErrorBody {
  message?: string
  errors?: Record<string, string[]>
}

/** Extracts a human-readable message from an ofetch error thrown by the API client. */
export function apiErrorMessage(error: unknown, fallback = 'Something went wrong.'): string {
  const e = error as { data?: LaravelErrorBody, statusCode?: number, message?: string }
  const firstFieldError = e?.data?.errors && Object.values(e.data.errors)[0]?.[0]
  return firstFieldError || e?.data?.message || fallback
}

/** Per-field validation errors keyed by field name, for wiring into form UI. */
export function apiFieldErrors(error: unknown): Record<string, string> {
  const e = error as { data?: LaravelErrorBody }
  const errors = e?.data?.errors ?? {}
  const out: Record<string, string> = {}
  for (const [field, messages] of Object.entries(errors)) {
    if (messages?.[0]) out[field] = messages[0]
  }
  return out
}
