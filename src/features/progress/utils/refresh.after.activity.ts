import type { QueryClient } from '@tanstack/react-query'

/** Refresh immediately and after the completion event reaches downstream services. */
export function refreshAfterActivity(client: QueryClient) {
  const refresh = () => {
    for (const key of [
      ['progress'], ['user', 'gamification'], ['user', 'daily-activities'],
      ['user', 'daily-goals'], ['user', 'achievements'], ['notifications'],
      ['practice', 'mistakes'], ['courses'], ['enrollments'],
    ]) void client.invalidateQueries({ queryKey: key })
  }
  refresh()
  setTimeout(refresh, 2000)
}
