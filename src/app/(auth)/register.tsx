// Màn hình chuyển tiếp đăng ký học viên sang giao diện xác thực tab thống nhất
import { Redirect } from 'expo-router'

export default function RegisterScreen() {
  return <Redirect href={{ pathname: '/(auth)/login', params: { tab: 'register' } }} />
}
