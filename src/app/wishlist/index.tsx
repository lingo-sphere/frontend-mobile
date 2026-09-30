// Màn hình quản lý danh sách khóa học yêu thích trên ứng dụng di động
import React from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { ArrowLeft, Heart, ShoppingBag, Trash2 } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useWishlist } from '@/features/cart/hooks/use.wishlist.query'
import { cartService } from '@/features/cart/services/cart.service'
import { resolveMediaUrl } from '@/lib/media.utils'
import { showToast, showAlert, showConfirm } from '@/components/ui/feedback/feedback.service'

export default function WishlistScreen() {
  const { items, isLoading, isError, refetch, removeFromWishlist, isRemoving } = useWishlist()

  const handleAddToCart = async (courseId: string) => {
    try {
      await cartService.addToCart(courseId)
      showConfirm({
        title: 'Thành công',
        message: 'Đã thêm khóa học vào giỏ hàng!',
        confirmText: 'Xem giỏ hàng',
        cancelText: 'Tiếp tục xem',
        onConfirm: () => router.push('/cart'),
      })
    } catch {
      showAlert({
        title: 'Lỗi',
        message: 'Không thể thêm khóa học vào giỏ hàng.',
        type: 'error',
      })
    }
  }

  const handleRemove = async (courseId: string) => {
    try {
      await removeFromWishlist(courseId)
      showToast({
        type: 'info',
        title: 'Đã xóa',
        message: 'Đã xóa khóa học khỏi danh sách yêu thích.',
      })
    } catch {
      showAlert({
        title: 'Lỗi',
        message: 'Không thể xóa khóa học khỏi danh sách yêu thích.',
        type: 'error',
      })
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-3.5 border-b border-primary/10 bg-surface">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full items-center justify-center bg-surfaceSubtle border border-primary/10"
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-3">
          <Text className="text-lg font-bold text-textPrimary">Khóa học yêu thích</Text>
          <Text className="text-xs text-textSecondary font-medium">{items.length} khóa học đã lưu</Text>
        </View>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-sm font-medium text-textSecondary">Đang tải danh sách yêu thích...</Text>
        </View>
      ) : isError ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-14 h-14 rounded-2xl bg-error/10 items-center justify-center mb-3">
            <Heart size={28} color={theme.colors.error} />
          </View>
          <Text className="text-base font-bold text-textPrimary">Không thể tải danh sách</Text>
          <Text className="text-sm text-textSecondary text-center mt-1.5">Đã xảy ra lỗi khi đồng bộ dữ liệu.</Text>
          <TouchableOpacity
            className="mt-4 bg-primary px-5 py-2.5 rounded-xl shadow-sm"
            onPress={() => refetch()}
            activeOpacity={0.8}
          >
            <Text className="text-white text-sm font-bold">Thử lại</Text>
          </TouchableOpacity>
        </View>
      ) : items.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-20 h-20 rounded-full bg-primarySoft items-center justify-center mb-4">
            <Heart size={36} color={theme.colors.primary} />
          </View>
          <Text className="text-lg font-bold text-textPrimary">Chưa có khóa học yêu thích</Text>
          <Text className="text-sm text-textSecondary text-center mt-2 leading-5">
            Lưu lại các khóa học bạn quan tâm để dễ dàng theo dõi và đăng ký sau.
          </Text>
          <TouchableOpacity
            className="mt-6 bg-primary px-6 py-3.5 rounded-2xl shadow-sm"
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
              className="flex-row items-center bg-surface rounded-2xl p-3.5 border border-primary/10 shadow-sm gap-3"
              onPress={() => router.push(`/course/${item.course_id}`)}
              activeOpacity={0.8}
            >
              {item.thumbnail_url ? (
                <Image source={{ uri: resolveMediaUrl(item.thumbnail_url) }} className="w-20 h-16 rounded-xl" />
              ) : (
                <View className="w-20 h-16 rounded-xl bg-primarySoft items-center justify-center">
                  <Heart size={24} color={theme.colors.primary} />
                </View>
              )}

              <View className="flex-1 gap-1">
                <Text className="text-sm font-bold text-textPrimary leading-snug" numberOfLines={2}>
                  {item.title}
                </Text>
                {item.instructor_name ? (
                  <Text className="text-xs text-textSecondary font-medium">Giảng viên: {item.instructor_name}</Text>
                ) : null}
                <Text className="text-sm font-black text-primary">
                  {item.price.toLocaleString('vi-VN')} đ
                </Text>
              </View>

              <View className="flex-row items-center gap-1.5">
                <TouchableOpacity
                  className="w-9 h-9 rounded-xl bg-primarySoft items-center justify-center"
                  onPress={() => handleAddToCart(item.course_id)}
                  activeOpacity={0.7}
                >
                  <ShoppingBag size={18} color={theme.colors.primary} />
                </TouchableOpacity>

                <TouchableOpacity
                  className="w-9 h-9 rounded-xl bg-error/10 items-center justify-center"
                  onPress={() => handleRemove(item.course_id)}
                  disabled={isRemoving}
                  activeOpacity={0.7}
                >
                  <Trash2 size={16} color={theme.colors.error} />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  )
}
