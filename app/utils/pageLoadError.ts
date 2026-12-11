/**
 * The error page for a page whose data did not load: "not found" only when the
 * API said so, otherwise the real status, so an outage is not shown as a 404.
 */
export function pageLoadError(error: unknown, notFoundMessage: string) {
  const status = (error as { statusCode?: number } | null | undefined)?.statusCode
  // no error and no data: there is nothing to show either
  if (!error || status === 404) {
    return createError({ statusCode: 404, statusMessage: notFoundMessage, fatal: true })
  }
  return createError({
    statusCode: status || 500,
    statusMessage: 'Could not load this page',
    message: apiErrorMessage(error, 'Could not load this page. Please try again.'),
    fatal: true
  })
}
