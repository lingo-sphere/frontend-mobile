// Lấy audio hội thoại từ media hoặc tạo giọng đọc từ nội dung lượt AI qua API hiện có.
import { z } from 'zod'
import { api } from '@/services/api.client'
import { resolveAudioUrl } from '@/lib/media.utils'
import type { DialogueTurn } from '@/features/practice/types/speaking'

const mediaSchema = z.object({ storage_key: z.string().min(1) })
const generatedAudioSchema = z.object({ url: z.string().min(1) })

export async function resolveDialogueAudio(
  turn: DialogueTurn,
  generate = false,
): Promise<string> {
  if (!generate && turn.prompt_audio_id) {
    const source = turn.prompt_audio_id.trim()
    if (!/^[a-f\d]{24}$/i.test(source)) return resolveAudioUrl(source)
    try {
      const media = await api.get(
        `/media/files/${source}`,
        undefined,
        mediaSchema,
      )
      const parsed = mediaSchema.parse(media)
      return resolveAudioUrl(parsed.storage_key)
    } catch {
      return resolveDialogueAudio(turn, true)
    }
  }
  if (!turn.text_en.trim())
    throw new Error('Dialogue turn has no speech content')
  const response = await api.post(
    '/media/practice/audio/generate',
    { text: turn.text_en, category: 'speaking' },
    generatedAudioSchema,
  )
  return resolveAudioUrl(generatedAudioSchema.parse(response).url)
}
