import i18n from '@/i18n/i18n.config'
import english from '@/i18n/listening.en.json'

i18n.addResourceBundle(
  'vi',
  'listening',
  Object.fromEntries(Object.keys(english).map((key) => [key, key])),
  true,
  true,
)

i18n.addResourceBundle('en', 'listening', english, true, true)

/** Vietnamese source text is also the fallback for existing VI screens. */
export function listeningText(source: string, values: Record<string, unknown> = {}): string {
  return i18n.t(source, {
    ...values,
    ns: 'listening',
    keySeparator: false,
    nsSeparator: false,
    defaultValue: source,
  }) as string
}
