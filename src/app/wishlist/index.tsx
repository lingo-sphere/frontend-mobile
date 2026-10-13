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
import { useTranslation } from 'react-i18next'
import { ArrowLeft, Heart, ShoppingBag, Trash2 } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useWishlist } from '@/features/cart/hooks/use.wishlist.query'
import { cartService } from '@/features/cart/services/cart.service'
import { resolveMediaUrl } from '@/lib/media.utils'
import { showToast, showAlert, showConfirm } from '@/components/ui/feedback/feedback.service'

export default function WishlistScreen() {
  const { t, i18n } = useTranslation()
  const { items, isLoading, isError, refetch, removeFromWishlist, isRemoving } = useWishlist()

  const handleAddToCart = async (courseId: string) => {
    try {
      await cartService.addToCart(courseId)
      showConfirm({
        title: t('wishlist.addedToCartTitle'),
        message: t('wishlist.addedToCartMsg'),
        confirmText: t('wishlist.viewCart'),
        cancelText: t('wishlist.continueBrowsing'),
        onConfirm: () => router.push('/cart'),
      })
    } catch {
      showAlert({
        title: t('common.error'),
        message: t('wishlist.addToCartError'),
        type: 'error',
      })
    }
  }

  const handleRemove = async (courseId: string) => {
    try {
      await removeFromWishlist(courseId)
      showToast({
        type: 'info',
        title: t('wishlist.removeSuccess'),
        message: t('wishlist.removeSuccess'),
      })
    } catch {
      showAlert({
        title: t('common.error'),
        message: t('wishlist.removeError'),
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
          <Text className="text-lg font-bold text-textPrimary">{t('wishlist.title')}</Text>
          <Text className="text-xs text-textSecondary font-medium">
            {t('wishlist.savedCount', { count: items.length })}
          </Text>
        </View>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-sm font-medium text-textSecondary">{t('wishlist.loading')}</Text>
        </View>
      ) : isError ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-14 h-14 rounded-2xl bg-error/10 items-center justify-center mb-3">
            <Heart size={28} color={theme.colors.error} />
          </View>
          <Text className="text-base font-bold text-textPrimary">{t('wishlist.errorTitle')}</Text>
          <Text className="text-sm text-textSecondary text-center mt-1.5">{t('wishlist.errorDesc')}</Text>
          <TouchableOpacity
            className="mt-4 bg-primary px-5 py-2.5 rounded-xl shadow-sm"
            onPress={() => refetch()}
            activeOpacity={0.8}
          >
            <Text className="text-white text-sm font-bold">{t('common.retry')}</Text>
          </TouchableOpacity>
        </View>
      ) : items.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-20 h-20 rounded-full bg-primarySoft items-center justify-center mb-4">
            <Heart size={36} color={theme.colors.primary} />
          </View>
          <Text className="text-lg font-bold text-textPrimary">{t('wishlist.emptyTitle')}</Text>
          <Text className="text-sm text-textSecondary text-center mt-2 leading-5">
            {t('wishlist.emptyDesc')}
          </Text>
          <TouchableOpacity
            className="mt-6 bg-primary px-6 py-3.5 rounded-2xl shadow-sm"
            onPress={() => router.push('/(tabs)/courses')}
            activeOpacity={0.8}
          >
            <Text className="text-white text-sm font-bold">{t('wishlist.exploreCourses')}</Text>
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
                  <Text className="text-xs text-textSecondary font-medium">
                    {t('wishlist.instructor')}: {item.instructor_name}
                  </Text>
                ) : null}
                <Text className="text-sm font-black text-primary">
                  {item.price.toLocaleString(i18n.language === 'en' ? 'en-US' : 'vi-VN')} {i18n.language === 'en' ? 'VND' : 'đ'}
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
