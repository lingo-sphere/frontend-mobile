// Văn bản giao diện dùng chính câu tiếng Việt làm key (namespace 'ui'); bản tiếng Anh nằm trong ui.en.json.
import { useTranslation } from 'react-i18next'
import i18n from '@/i18n/i18n.config'
import english from '@/i18n/ui.en.json'

const UI_NS = 'ui'

i18n.addResourceBundle(
  'vi',
  UI_NS,
  Object.fromEntries(Object.keys(english).map((key) => [key, key])),
  true,
  true,
)
i18n.addResourceBundle('en', UI_NS, english, true, true)

/** Dịch một câu giao diện; khi thiếu bản dịch sẽ hiển thị câu tiếng Việt gốc. */
export function tUi(source: string, values: Record<string, unknown> = {}): string {
  return i18n.t(source, {
    ...values,
    ns: UI_NS,
    keySeparator: false,
    nsSeparator: false,
    defaultValue: source,
  }) as string
}

/** Đăng ký component với namespace 'ui' để tự render lại khi đổi ngôn ngữ. */
export function useUiLanguage() {
  return useTranslation(UI_NS)
}

/** Locale định dạng ngày giờ/số theo ngôn ngữ giao diện hiện tại. */
export function uiLocale(): 'vi-VN' | 'en-US' {
  return (i18n.language || 'vi').toLowerCase().startsWith('en') ? 'en-US' : 'vi-VN'
}
