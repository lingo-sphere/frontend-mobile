// Dịch vụ truy vấn cấu hình và thông tin hệ thống từ API Gateway cho ứng dụng di động
import { Platform } from 'react-native'
import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import type { AppVersionInfo } from '@/types/api.types'

export const systemService = {
  async getMobileAppVersion(platform?: string): Promise<AppVersionInfo> {
    const targetPlatform = platform || Platform.OS
    return api.get<AppVersionInfo>(API_CONFIG.ENDPOINTS.SYSTEM.APP_VERSION, {
      platform: targetPlatform,
    })
  },
}
