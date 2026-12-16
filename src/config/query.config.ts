// Khởi tạo và cấu hình QueryClient của TanStack Query cho ứng dụng di động
import { AppState, Platform, type AppStateStatus } from 'react-native'
import { QueryClient, focusManager } from '@tanstack/react-query'

let focusListenerAttached = false

function attachAppStateFocusListener() {
  if (focusListenerAttached || Platform.OS === 'web') return
  focusListenerAttached = true
  focusManager.setFocused(AppState.currentState === 'active')
  AppState.addEventListener('change', (status: AppStateStatus) => {
    focusManager.setFocused(status === 'active')
  })
}

export function makeQueryClient(): QueryClient {
  attachAppStateFocusListener()
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        gcTime: 10 * 60 * 1000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  })
}

let mobileQueryClient: QueryClient | undefined = undefined

export function getQueryClient(): QueryClient {
  if (!mobileQueryClient) {
    mobileQueryClient = makeQueryClient()
  }
  return mobileQueryClient
}
