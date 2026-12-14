import { tUi } from '@/i18n/ui.text'
// Chuyển file ghi âm trên máy thành dữ liệu gửi Backend; lỗi đọc file phải báo, không gửi audio rỗng.

const MIME_BY_EXTENSION: Record<string, string> = {
  m4a: 'audio/mp4',
  mp4: 'audio/mp4',
  aac: 'audio/aac',
  wav: 'audio/wav',
  webm: 'audio/webm',
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  opus: 'audio/opus',
}

export function audioMimeFromUri(uri: string): string {
  const extension = uri.split('?')[0].split('.').pop()?.toLowerCase() || ''
  return MIME_BY_EXTENSION[extension] || 'audio/mp4'
}

export async function audioFromUri(uri: string): Promise<{ audio_data: string; mime_type: string }> {
  const mime_type = audioMimeFromUri(uri)
  try {
    const response = await fetch(uri)
    const blob = await response.blob()
    const audio_data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error ?? new Error('read failed'))
      reader.readAsDataURL(blob)
    })
    const base64 = audio_data.split(',')[1] || ''
    if (!base64) throw new Error('empty audio')
    return { audio_data: `data:${mime_type};base64,${base64}`, mime_type }
  } catch {
    throw new Error(tUi('Không đọc được bản ghi âm. Bản thu chưa được gửi.'))
  }
}
