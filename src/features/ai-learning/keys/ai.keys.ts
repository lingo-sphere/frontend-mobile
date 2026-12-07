// Quản lý Query Key cho các truy vấn Gia sư AI và Hạn ngạch (Quota)
export const aiKeys = {
  all: ['ai'] as const,
  quota: () => [...aiKeys.all, 'quota'] as const,
  translations: () => [...aiKeys.all, 'translations'] as const,
}
