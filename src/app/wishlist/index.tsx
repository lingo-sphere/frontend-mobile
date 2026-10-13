// Màn hình quản lý danh sách khóa học yêu thích với giao diện cao cấp và hiệu ứng tương tác mượt mà
import React, { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  Heart,
  ShoppingCart,
  Trash2,
  BookOpen,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  User,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useWishlist } from '@/features/cart/hooks/use.wishlist.query'
import { cartService } from '@/features/cart/services/cart.service'
import { resolveMediaUrl } from '@/lib/media.utils'
import { showToast } from '@/components/ui/feedback/feedback.service'
import { AnimatedCartButton } from '@/components/ui/animated.cart.button'

export default function WishlistScreen() {
  const router = useRouter()
  const { t, i18n } = useTranslation()
  const { items, isLoading, isError, refetch, removeFromWishlist, isRemoving } = useWishlist()
  const [isAddingAll, setIsAddingAll] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const onRefresh = async () => {
    setRefreshing(true)
    try {
      await refetch()
    } finally {
      setRefreshing(false)
    }
  }

  const handleAddToCart = async (courseId: string) => {
    try {
      await cartService.addToCart(courseId)
      showToast({
        type: 'success',
        title: t('wishlist.addedToCartTitle', { defaultValue: 'Giỏ hàng' }),
        message: t('courses.addedToCartMessage', { defaultValue: 'Đã thêm khóa học vào giỏ hàng!' }),
      })
    } catch {
      showToast({
        type: 'error',
        message: t('wishlist.addToCartError', { defaultValue: 'Không thể thêm vào giỏ hàng' }),
      })
    }
  }

  const handleAddAllToCart = async () => {
    if (items.length === 0 || isAddingAll) return

    try {
      setIsAddingAll(true)
      for (const item of items) {
        try {
          await cartService.addToCart(item.course_id)
        } catch {}
      }
      showToast({
        type: 'success',
        title: t('wishlist.addedToCartTitle', { defaultValue: 'Giỏ hàng' }),
        message: t('wishlist.addAllSuccess', { defaultValue: 'Đã thêm tất cả khóa học vào giỏ hàng!' }),
      })
    } catch {
      showToast({
        type: 'error',
        message: t('wishlist.addToCartError', { defaultValue: 'Không thể thêm vào giỏ hàng' }),
      })
    } finally {
      setIsAddingAll(false)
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
      showToast({
        type: 'error',
        message: t('wishlist.removeError'),
      })
    }
  }

  const totalEstimatedAmount = items.reduce((sum, item) => sum + (item.price || 0), 0)

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-3.5 border-b border-slate-100 bg-surface shadow-xs">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-2xl items-center justify-center bg-surfaceSubtle border border-slate-200/70"
          activeOpacity={0.7}
        >
          <ArrowLeft size={19} color={theme.colors.textPrimary} />
        </TouchableOpacity>

        <View className="flex-1 ml-3.5">
          <Text className="text-lg font-black text-slate-900 tracking-tight">{t('wishlist.title')}</Text>
          <View className="flex-row items-center gap-1.5 mt-0.5">
            <Heart size={11} color="#ef4444" fill="#ef4444" />
            <Text className="text-xs font-bold text-slate-500">
              {t('wishlist.savedCount', { count: items.length })}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={() => router.push('/cart')}
          className="w-10 h-10 rounded-2xl bg-surfaceSubtle border border-slate-200/70 items-center justify-center shadow-xs"
          activeOpacity={0.7}
          accessibilityLabel={t('cart.title')}
        >
          <ShoppingCart size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-sm font-bold text-slate-500">{t('wishlist.loading')}</Text>
        </View>
      ) : isError ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-16 h-16 rounded-3xl bg-rose-50 border border-rose-200 items-center justify-center mb-4 shadow-xs">
            <Heart size={30} color={theme.colors.error} />
          </View>
          <Text className="text-lg font-black text-slate-900">{t('wishlist.errorTitle')}</Text>
          <Text className="text-xs text-slate-500 text-center mt-2 leading-relaxed max-w-[280px]">
            {t('wishlist.errorDesc')}
          </Text>
          <TouchableOpacity
            className="mt-6 bg-primary px-6 py-2.5 rounded-2xl shadow-xs"
            onPress={() => refetch()}
            activeOpacity={0.8}
          >
            <Text className="text-white text-xs font-black">{t('common.retry')}</Text>
          </TouchableOpacity>
        </View>
      ) : items.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-20 h-20 rounded-3xl bg-rose-50 border border-rose-200 items-center justify-center mb-4 shadow-xs">
            <Heart size={38} color="#ef4444" />
          </View>
          <Text className="text-lg font-black text-slate-900">{t('wishlist.emptyTitle')}</Text>
          <Text className="text-xs text-slate-500 text-center mt-2 leading-relaxed max-w-[280px]">
            {t('wishlist.emptyDesc')}
          </Text>
          <TouchableOpacity
            className="mt-6 bg-primary px-6 py-3 rounded-2xl shadow-xs flex-row items-center gap-2"
            onPress={() => router.push('/(tabs)/courses')}
            activeOpacity={0.85}
          >
            <Sparkles size={16} color="#ffffff" />
            <Text className="text-white text-xs font-black">{t('wishlist.exploreCourses')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View className="flex-1">
          <FlatList
            data={items}
            keyExtractor={(item) => item.course_id}
            contentContainerClassName="p-4 gap-3.5 pb-32"
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[theme.colors.primary]}
              />
            }
            renderItem={({ item }) => (
              <View className="bg-surface rounded-3xl p-4 border border-slate-200/80 shadow-xs gap-3">
                <TouchableOpacity
                  className="flex-row items-start gap-3.5"
                  onPress={() => router.push(`/course/${item.course_id}`)}
                  activeOpacity={0.85}
                >
                  <View className="w-28 h-20 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/60 relative">
                    {item.thumbnail_url ? (
                      <Image
                        source={{ uri: resolveMediaUrl(item.thumbnail_url) }}
                        className="w-full h-full"
                        resizeMode="cover"
                      />
                    ) : (
                      <View className="w-full h-full bg-emerald-50 items-center justify-center">
                        <BookOpen size={28} color={theme.colors.primary} />
                      </View>
                    )}
                  </View>

                  <View className="flex-1 justify-between py-0.5">
                    <Text className="text-sm font-black text-slate-900 leading-snug" numberOfLines={2}>
                      {item.title}
                    </Text>

                    {item.instructor_name ? (
                      <View className="flex-row items-center gap-1 mt-1">
                        <User size={11} color="#64748b" />
                        <Text className="text-xs text-slate-500 font-medium" numberOfLines={1}>
                          {item.instructor_name}
                        </Text>
                      </View>
                    ) : null}

                    <View className="flex-row items-baseline gap-1 mt-2">
                      <Text className="text-base font-black text-emerald-600">
                        {item.price.toLocaleString(i18n.language === 'en' ? 'en-US' : 'vi-VN')} {t('common.currency')}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>

                <View className="flex-row items-center justify-between pt-3 border-t border-slate-100">
                  <View className="flex-row items-center gap-1">
                    <ShieldCheck size={13} color="#059669" />
                    <Text className="text-[11px] font-bold text-slate-500">
                      {t('cart.lifetimeAccess')}
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-2">
                    <AnimatedCartButton
                      onPress={() => handleAddToCart(item.course_id)}
                      size={15}
                    />

                    <TouchableOpacity
                      className="w-9 h-9 rounded-2xl bg-rose-50 border border-rose-200/70 items-center justify-center shadow-xs"
                      onPress={() => handleRemove(item.course_id)}
                      disabled={isRemoving}
                      activeOpacity={0.7}
                      accessibilityLabel={t('wishlist.removeSuccess')}
                    >
                      <Trash2 size={15} color={theme.colors.error} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}
          />

          <View className="absolute bottom-0 left-0 right-0 bg-surface/95 border-t border-slate-200/80 px-5 py-3.5 pb-6 shadow-lg backdrop-blur-md">
            <View className="flex-row items-center justify-between mb-2.5">
              <Text className="text-xs font-bold text-slate-500">{t('wishlist.totalEstimated')}</Text>
              <Text className="text-lg font-black text-slate-900">
                {totalEstimatedAmount.toLocaleString(i18n.language === 'en' ? 'en-US' : 'vi-VN')} {t('common.currency')}
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleAddAllToCart}
              disabled={isAddingAll}
              activeOpacity={0.85}
              className={`flex-row items-center justify-center bg-primary py-3.5 rounded-2xl shadow-sm gap-2 ${
                isAddingAll ? 'opacity-60' : ''
              }`}
            >
              {isAddingAll ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <ShoppingCart size={17} color="#ffffff" />
                  <Text className="text-white text-xs font-black">{t('wishlist.addAllToCart')}</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  )
}
