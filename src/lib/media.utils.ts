// Tiện ích xử lý và chuẩn hóa URL media (Audio, Video, Image) cho Mobile.

import { Platform } from 'react-native'
import { File, Paths } from 'expo-file-system'
import { API_CONFIG } from '@/config/api.config'

const LOCAL_OR_INLINE_URI_RE = /^(data:|file:\/\/|content:\/\/|blob:)/i
const AUDIO_URI_RE = /(^data:audio\/|\.(mp3|wav|m4a|ogg|webm|aac|opus)(\?.*)?$)/i
const IMAGE_URI_RE = /(^data:image\/|\.(png|jpe?g|webp|gif|svg|bmp|avif)(\?.*)?$)/i

const EXTENSION_BY_AUDIO_MIME: Record<string, string> = {
  'audio/mp4': 'm4a',
  'audio/m4a': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/wave': 'wav',
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/opus': 'ogg',
}

function hashString(input: string): string {
  let hash = 0x811c9dc5
  const step = Math.max(1, Math.floor(input.length / 2048))
  for (let i = 0; i < input.length; i += step) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return `${(hash >>> 0).toString(16)}_${input.length}`
}

export function isAudioUrl(urlOrPath?: string | null): boolean {
  if (!urlOrPath || typeof urlOrPath !== 'string') return false
  return AUDIO_URI_RE.test(urlOrPath.trim())
}

export function isImageUrl(urlOrPath?: string | null): boolean {
  if (!urlOrPath || typeof urlOrPath !== 'string') return false
  return IMAGE_URI_RE.test(urlOrPath.trim())
}

const EXTERNAL_TRUSTED_HOSTS = [
  'images.unsplash.com',
  'lh3.googleusercontent.com',
  'avatars.githubusercontent.com',
  'res.cloudinary.com',
  'dict.youdao.com',
]

export function isExternalStorageUrl(urlOrPath?: string | null): boolean {
  if (!urlOrPath || typeof urlOrPath !== 'string') return false
  const trimmed = urlOrPath.trim()
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) return false

  try {
    const parsed = new URL(trimmed)
    const host = parsed.hostname.toLowerCase()
    if (host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0') {
      return false
    }
    return EXTERNAL_TRUSTED_HOSTS.some((trusted) => host.includes(trusted))
  } catch {
    return false
  }
}

export function normalizeToRelativePath(urlOrPath?: string | null): string {
  if (!urlOrPath || typeof urlOrPath !== 'string') return ''
  const trimmed = urlOrPath.trim()
  if (!trimmed) return ''

  if (isExternalStorageUrl(trimmed)) {
    return trimmed
  }

  let raw = trimmed
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed)
      raw = parsed.pathname
    } catch {
      raw = trimmed
    }
  }

  try {
    raw = decodeURIComponent(raw)
  } catch {
    raw = raw
  }

  let cleaned = raw.replace(/^\/+/, '')
  cleaned = cleaned.replace(/^(api\/)?media\/stream\//i, '')
  cleaned = cleaned.replace(/^lingosphere-media\//i, '')
  cleaned = cleaned.replace(/^\/+/, '')

  return cleaned
}

export function resolveMediaUrl(urlOrPath?: string | null): string {
  if (!urlOrPath || typeof urlOrPath !== 'string') return ''
  const trimmed = urlOrPath.trim()
  if (!trimmed) return ''

  if (LOCAL_OR_INLINE_URI_RE.test(trimmed)) {
    return trimmed
  }

  if (isExternalStorageUrl(trimmed)) {
    return trimmed
  }

  const cleanKey = normalizeToRelativePath(trimmed)
  if (!cleanKey) return ''

  const base = (API_CONFIG.BASE_URL ?? '').replace(/\/+$/, '')
  const encodedKey = cleanKey
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')
  return `${base}/media/stream/${encodedKey}`
}

export const resolveAudioUrl = resolveMediaUrl

/**
 * Chuyển đổi `data:audio/...;base64,...` sang file tạm trong cache trên iOS/Android
 * để `expo-audio` phát lại ổn định; giữ nguyên trên Web và URL thông thường.
 */
export async function preparePlayableAudioUri(rawUri?: string | null): Promise<string> {
  if (!rawUri || typeof rawUri !== 'string') return ''
  const trimmed = rawUri.trim()
  if (!trimmed) return ''

  if (!trimmed.toLowerCase().startsWith('data:audio/')) {
    return resolveMediaUrl(trimmed)
  }

  if (Platform.OS === 'web') {
    return trimmed
  }

  const match = trimmed.match(/^data:([^;,]+)(?:;[^,]*)*;base64,(.+)$/i)
  if (!match) return trimmed

  const mime = match[1].toLowerCase().trim()
  const base64Payload = match[2].replace(/\s+/g, '')
  if (!base64Payload) return trimmed

  const ext = EXTENSION_BY_AUDIO_MIME[mime] || 'm4a'
  const fileName = `exam-review-${hashString(base64Payload)}.${ext}`

  try {
    const targetFile = new File(Paths.cache, fileName)
    if (!targetFile.exists) {
      targetFile.create({ intermediates: true, overwrite: true })
      await targetFile.write(base64Payload, { encoding: 'base64' })
    }
    return targetFile.uri
  } catch {
    return trimmed
  }
}

export function buildPronunciationAudioUrl(word: string, accent: 'us' | 'uk' = 'us'): string {
  const cleanWord = word.trim()
  if (!cleanWord) return ''
  const voiceType = accent === 'uk' ? 1 : 2
  return `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(cleanWord)}&type=${voiceType}`
}
