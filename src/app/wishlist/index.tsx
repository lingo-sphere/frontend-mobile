// Màn hình quản lý danh sách khóa học yêu thích trên ứng dụng di động
import React from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { ArrowLeft, Heart, ShoppingBag, Trash2 } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useWishlist } from '@/features/cart/hooks/use.wishlist.query'
import { cartService } from '@/features/cart/services/cart.service'

export default function WishlistScreen() {
  const { items, isLoading, isError, refetch, removeFromWishlist, isRemoving } = useWishlist()

  const handleAddToCart = async (courseId: string) => {
    try {
      await cartService.addToCart(courseId)
      Alert.alert('Thành công', 'Đã thêm khóa học vào giỏ hàng!', [
        { text: 'Tiếp tục xem', style: 'cancel' },
        { text: 'Xem giỏ hàng', onPress: () => router.push('/cart') },
      ])
    } catch {
      Alert.alert('Lỗi', 'Không thể thêm khóa học vào giỏ hàng.')
    }
  }

  const handleRemove = async (courseId: string) => {
    try {
      await removeFromWishlist(courseId)
    } catch {
      Alert.alert('Lỗi', 'Không thể xóa khóa học khỏi danh sách yêu thích.')
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      <View className="flex-row items-center px-4 py-3 border-b border-[#e2e8f0] bg-white">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full items-center justify-center"
          activeOpacity={0.7}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-2">
          <Text className="text-lg font-bold text-[#0f172a]">Khóa học yêu thích</Text>
          <Text className="text-xs text-[#94a3b8] mt-0.5">{items.length} khóa học</Text>
        </View>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-sm text-[#64748b]">Đang tải danh sách yêu thích...</Text>
        </View>
      ) : isError ? (
        <View className="flex-1 items-center justify-center px-8">
          <Text className="text-base font-bold text-[#0f172a]">Không thể tải danh sách</Text>
          <Text className="text-sm text-[#64748b] text-center mt-2">Đã xảy ra lỗi khi đồng bộ dữ liệu.</Text>
          <TouchableOpacity
            className="mt-4 bg-[#059669] px-5 py-2.5 rounded-xl"
            onPress={() => refetch()}
            activeOpacity={0.8}
          >
            <Text className="text-white text-sm font-bold">Thử lại</Text>
          </TouchableOpacity>
        </View>
      ) : items.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Heart size={54} color={theme.colors.textTertiary} />
          <Text className="text-lg font-bold text-[#0f172a] mt-4">Chưa có khóa học yêu thích</Text>
          <Text className="text-sm text-[#64748b] text-center mt-2 leading-5">
            Lưu lại các khóa học bạn quan tâm để dễ dàng theo dõi và đăng ký sau.
          </Text>
          <TouchableOpacity
            className="mt-5 bg-[#059669] px-5 py-3 rounded-xl"
            onPress={() => router.push('/(tabs)/courses')}
            activeOpacity={0.8}
          >
            <Text className="text-white text-sm font-bold">Khám phá khóa học ngay</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.course_id}
          contentContainerClassName="p-4 gap-3"
          renderItem={({ item }) => (
            <TouchableOpacity
              className="flex-row items-center bg-white rounded-2xl p-3 border border-[#e2e8f0] gap-3"
              onPress={() => router.push(`/course/${item.course_id}`)}
              activeOpacity={0.8}
            >
              {item.thumbnail_url ? (
                <Image source={{ uri: item.thumbnail_url }} className="w-20 h-[60px] rounded-lg" />
              ) : (
                <View className="w-20 h-[60px] rounded-lg bg-[#f1f5f9] items-center justify-center">
                  <Heart size={24} color={theme.colors.textTertiary} />
                </View>
              )}

              <View className="flex-1 gap-1">
                <Text className="text-sm font-bold text-[#0f172a]" numberOfLines={2}>
                  {item.title}
                </Text>
                {item.instructor_name ? (
                  <Text className="text-xs text-[#94a3b8]">Giảng viên: {item.instructor_name}</Text>
                ) : null}
                <Text className="text-sm font-extrabold text-[#059669]">
                  {item.price.toLocaleString('vi-VN')} đ
                </Text>
              </View>

              <View className="flex-row items-center gap-1">
                <TouchableOpacity
                  className="p-2 rounded-lg bg-[#ecfdf5]"
                  onPress={() => handleAddToCart(item.course_id)}
                  activeOpacity={0.7}
                >
                  <ShoppingBag size={18} color="#059669" />
                </TouchableOpacity>

                <TouchableOpacity
                  className="p-2"
                  onPress={() => handleRemove(item.course_id)}
                  disabled={isRemoving}
                  activeOpacity={0.7}
                >
                  <Trash2 size={18} color={theme.colors.error} />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  )
}
