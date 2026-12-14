// Component Modal phóng to xem ảnh toàn màn hình cho tin nhắn chat cộng đồng
import { useState, useEffect } from 'react'
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  FlatList,
  useWindowDimensions,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Image as ExpoImage } from 'expo-image'
import { X } from 'lucide-react-native'
import { resolveMediaUrl } from '@/lib/media.utils'

export interface CommunityImageViewerModalProps {
  visible: boolean
  images: string[]
  initialIndex?: number
  onClose: () => void
}

export function CommunityImageViewerModal({
  visible,
  images,
  initialIndex = 0,
  onClose,
}: CommunityImageViewerModalProps) {
  const insets = useSafeAreaInsets()
  const { width: windowWidth, height: windowHeight } = useWindowDimensions()
  const [currentIndex, setCurrentIndex] = useState(initialIndex)

  useEffect(() => {
    if (visible) {
      setCurrentIndex(initialIndex)
    }
  }, [visible, initialIndex])

  if (!visible || images.length === 0) return null

  return (
    <Modal
      visible={visible}
      transparent statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black">
        <View
          style={{ paddingTop: Math.max(insets.top, 16) }}
          className="flex-row items-center justify-between px-5 pb-3 z-20 bg-black/60"
        >
          <TouchableOpacity
            onPress={onClose}
            className="w-10 h-10 rounded-full bg-white/15 items-center justify-center border border-white/10"
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <X size={20} color="#ffffff" />
          </TouchableOpacity>

          <View className="bg-white/15 px-3.5 py-1.5 rounded-full border border-white/10">
            <Text className="text-xs font-bold text-white tracking-widest">
              {currentIndex + 1} / {images.length}
            </Text>
          </View>

          <View className="w-10" />
        </View>

        <FlatList
          data={images}
          horizontal
          pagingEnabled
          initialScrollIndex={Math.min(initialIndex, images.length - 1)}
          getItemLayout={(_, index) => ({
            length: windowWidth,
            offset: windowWidth * index,
            index,
          })}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => {
            const newIndex = Math.round(e.nativeEvent.contentOffset.x / windowWidth)
            setCurrentIndex(newIndex)
          }}
          keyExtractor={(_, idx) => String(idx)}
          renderItem={({ item }) => (
            <View
              style={{ width: windowWidth, height: windowHeight - insets.top - insets.bottom - 60 }}
              className="items-center justify-center p-2"
            >
              <ExpoImage
                source={{ uri: resolveMediaUrl(item) }}
                style={{ width: windowWidth, height: '100%' }}
                contentFit="contain"
                cachePolicy="memory-disk"
                transition={150}
              />
            </View>
          )}
        />
      </View>
    </Modal>
  )
}
