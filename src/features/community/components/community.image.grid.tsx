// Component hiển thị lưới ảnh thông minh 1 đến 4 ảnh cho tin nhắn chat cộng đồng
import { View, TouchableOpacity, GestureResponderEvent } from 'react-native'
import { Image as ExpoImage } from 'expo-image'
import { resolveMediaUrl } from '@/lib/media.utils'

export interface CommunityImageGridProps {
  attachments: string[]
  onPressImage: (index: number) => void
  onLongPress?: (e: GestureResponderEvent) => void
}

export function CommunityImageGrid({
  attachments,
  onPressImage,
  onLongPress,
}: CommunityImageGridProps) {
  if (!attachments || attachments.length === 0) return null

  const count = attachments.length

  if (count === 1) {
    return (
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => onPressImage(0)}
        onLongPress={onLongPress}
        delayLongPress={280}
        className="overflow-hidden rounded-2xl border border-black/5 bg-surfaceSubtle shadow-xs"
      >
        <ExpoImage
          source={{ uri: resolveMediaUrl(attachments[0]) }}
          style={{ width: 240, height: 180 }}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={150}
        />
      </TouchableOpacity>
    )
  }

  if (count === 2) {
    return (
      <View className="flex-row gap-1.5 overflow-hidden rounded-2xl w-64">
        {attachments.slice(0, 2).map((url, idx) => (
          <TouchableOpacity
            key={idx}
            activeOpacity={0.9}
            onPress={() => onPressImage(idx)}
            onLongPress={onLongPress}
            delayLongPress={280}
            className="overflow-hidden rounded-xl bg-surfaceSubtle flex-1"
          >
            <ExpoImage
              source={{ uri: resolveMediaUrl(url) }}
              style={{ width: '100%', height: 144 }}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={150}
            />
          </TouchableOpacity>
        ))}
      </View>
    )
  }

  if (count === 3) {
    return (
      <View className="flex-row gap-1.5 overflow-hidden rounded-2xl w-64">
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => onPressImage(0)}
          onLongPress={onLongPress}
          delayLongPress={280}
          className="overflow-hidden rounded-xl bg-surfaceSubtle flex-1"
        >
          <ExpoImage
            source={{ uri: resolveMediaUrl(attachments[0]) }}
            style={{ width: '100%', height: 176 }}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={150}
          />
        </TouchableOpacity>

        <View className="flex-1 gap-1.5">
          {attachments.slice(1, 3).map((url, idx) => (
            <TouchableOpacity
              key={idx + 1}
              activeOpacity={0.9}
              onPress={() => onPressImage(idx + 1)}
              onLongPress={onLongPress}
              delayLongPress={280}
              className="overflow-hidden rounded-xl bg-surfaceSubtle flex-1"
            >
              <ExpoImage
                source={{ uri: resolveMediaUrl(url) }}
                style={{ width: '100%', height: 85 }}
                contentFit="cover"
                cachePolicy="memory-disk"
                transition={150}
              />
            </TouchableOpacity>
          ))}
        </View>
      </View>
    )
  }

  return (
    <View className="flex-col gap-1.5 overflow-hidden rounded-2xl w-64">
      <View className="flex-row gap-1.5">
        {attachments.slice(0, 2).map((url, idx) => (
          <TouchableOpacity
            key={idx}
            activeOpacity={0.9}
            onPress={() => onPressImage(idx)}
            onLongPress={onLongPress}
            delayLongPress={280}
            className="overflow-hidden rounded-xl bg-surfaceSubtle flex-1"
          >
            <ExpoImage
              source={{ uri: resolveMediaUrl(url) }}
              style={{ width: '100%', height: 112 }}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={150}
            />
          </TouchableOpacity>
        ))}
      </View>

      <View className="flex-row gap-1.5">
        {attachments.slice(2, 4).map((url, idx) => (
          <TouchableOpacity
            key={idx + 2}
            activeOpacity={0.9}
            onPress={() => onPressImage(idx + 2)}
            onLongPress={onLongPress}
            delayLongPress={280}
            className="overflow-hidden rounded-xl bg-surfaceSubtle flex-1"
          >
            <ExpoImage
              source={{ uri: resolveMediaUrl(url) }}
              style={{ width: '100%', height: 112 }}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={150}
            />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  )
}
