// Kiểm tra đầu vào đăng nhập/đăng ký phía client (cùng giới hạn với DTO backend, giúp báo lỗi sớm).
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const isValidEmail = (value: string) => EMAIL_PATTERN.test(value.trim())

/** Mã OTP xác thực gồm đúng 6 chữ số. */
export const sanitizeOtp = (value: string) => value.replace(/\D/g, '').slice(0, 6)
