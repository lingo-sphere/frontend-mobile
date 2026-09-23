// Cấu hình điều hướng ngăn xếp Stack cho toàn bộ phân hệ xác thực đăng nhập và đăng ký
import { Stack } from 'expo-router'

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    />
  )
}
