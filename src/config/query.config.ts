// Khởi tạo và cấu hình QueryClient của TanStack Query cho ứng dụng di động
import { QueryClient } from '@tanstack/react-query'

export function makeQueryClient(): QueryClient {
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
