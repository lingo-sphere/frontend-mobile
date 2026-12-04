// Play the original media attached to a saved course question.
import { useEffect } from 'react'
import { Image, Text, TouchableOpacity, View } from 'react-native'
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import { useWritingImage } from '@/features/practice/hooks/use.writing.image'

export function CourseReviewMedia({
  imageUrl,
  audioUrl,
}: {
  imageUrl?: string
  audioUrl?: string
}) {
  const image = useWritingImage(imageUrl, Boolean(imageUrl))
  const audio = useWritingImage(audioUrl, Boolean(audioUrl))
  const player = useAudioPlayer(audio.data ? { uri: audio.data } : null, {
    updateInterval: 250,
  })
  const status = useAudioPlayerStatus(player)

  useEffect(
    () => () => {
      player.pause()
    },
    [player],
  )

  if (!imageUrl && !audioUrl) return null

  return (
    <View className="gap-2 mb-2.5">
      {image.data ? (
        <Image
          accessibilityLabel="Hình minh họa câu hỏi"
          source={{ uri: image.data }}
          resizeMode="contain"
          style={{ width: '100%', height: 170, borderRadius: 12 }}
        />
      ) : null}
      {audioUrl ? (
        <TouchableOpacity
          disabled={!status.isLoaded}
          onPress={() => (status.playing ? player.pause() : player.play())}
          className="bg-primarySoft border border-primary/25 rounded-xl py-2.5 px-3 items-center"
          activeOpacity={0.8}
        >
          <Text className="text-xs font-bold text-primary">
            {!status.isLoaded
              ? 'Đang tải audio...'
              : status.playing
              ? 'Tạm dừng đoạn nghe'
              : 'Nghe lại audio câu hỏi'}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  )
}
