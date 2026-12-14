// Component Modal chọn ảnh đa phương tiện phong cách Zalo hỗ trợ cử chỉ vuốt đóng và animation mượt mà
import { useState, useEffect, useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  useWindowDimensions,
  Animated,
  PanResponder,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Image as ExpoImage } from 'expo-image'
import * as MediaLibrary from 'expo-media-library/legacy'
import * as ImagePicker from 'expo-image-picker'
import {
  X,
  Camera,
  Send,
  ChevronDown,
  Check,
  Maximize2,
  Minimize2,
} from 'lucide-react-native'
import { showToast } from '@/components/ui/feedback/feedback.service'

const MAX_SELECTION_DEFAULT = 4
const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024
const PAGE_SIZE = 36

let memoryPhotosCache: SelectedPhoto[] = []
let memoryEndCursor: string | undefined = undefined
let memoryHasNextPage = true

export interface SelectedPhoto {
  id: string
  uri: string
  filename: string
  fileSize?: number
  mimeType?: string
}

export interface ZaloImagePickerModalProps {
  visible: boolean
  onClose: () => void
  onSend: (photos: SelectedPhoto[], isHd: boolean) => void
  maxSelection?: number
  isUploading?: boolean
  title?: string
  confirmLabel?: string
  showHdToggle?: boolean
  maxFileSizeBytes?: number
  sizeLimitErrorMessage?: string
}

function inferImageMimeType(filename: string): string {
  const lower = filename.toLowerCase()
  if (lower.endsWith('.png')) return 'image/png'
  if (lower.endsWith('.webp')) return 'image/webp'
  if (lower.endsWith('.gif')) return 'image/gif'
  return 'image/jpeg'
}

export function ZaloImagePickerModal({
  visible,
  onClose,
  onSend,
  maxSelection = MAX_SELECTION_DEFAULT,
  isUploading = false,
  title,
  confirmLabel,
  showHdToggle = true,
  maxFileSizeBytes = MAX_FILE_SIZE_BYTES,
  sizeLimitErrorMessage,
}: ZaloImagePickerModalProps) {
  const { t } = useTranslation()
  const insets = useSafeAreaInsets()
  const { width: windowWidth, height: windowHeight } = useWindowDimensions()
  const itemSize = useMemo(() => Math.floor((windowWidth - 8) / 3), [windowWidth])

  const [photos, setPhotos] = useState<SelectedPhoto[]>(() => memoryPhotosCache)
  const [selectedPhotos, setSelectedPhotos] = useState<SelectedPhoto[]>([])
  const [isLoadingPhotos, setIsLoadingPhotos] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [hasPermission, setHasPermission] = useState<boolean | null>(null)
  const [isHd, setIsHd] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [endCursor, setEndCursor] = useState<string | undefined>(memoryEndCursor)
  const [hasNextPage, setHasNextPage] = useState(memoryHasNextPage)
  const [isClosing, setIsClosing] = useState(false)

  const [panY] = useState(() => new Animated.Value(windowHeight))

  const isSingleMode = maxSelection === 1
  const isMaxReached = selectedPhotos.length >= maxSelection

  const handleClose = useCallback(() => {
    if (isClosing) return
    setIsClosing(true)
    Animated.timing(panY, {
      toValue: windowHeight,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setIsClosing(false)
      onClose()
    })
  }, [isClosing, panY, windowHeight, onClose])

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gestureState) => gestureState.dy > 5,
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dy > 0) {
            panY.setValue(gestureState.dy)
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          if (gestureState.dy > 120 || gestureState.vy > 0.7) {
            setIsClosing(true)
            Animated.timing(panY, {
              toValue: windowHeight,
              duration: 180,
              useNativeDriver: true,
            }).start(() => {
              setIsClosing(false)
              onClose()
            })
          } else {
            Animated.spring(panY, {
              toValue: 0,
              damping: 22,
              stiffness: 220,
              useNativeDriver: true,
            }).start()
          }
        },
      }),
    [panY, windowHeight, onClose],
  )

  const fetchAssetsBatch = useCallback(
    async (cursor?: string, isInitial: boolean = false) => {
      try {
        let perm = await MediaLibrary.getPermissionsAsync()
        if (!perm.granted) {
          perm = await MediaLibrary.requestPermissionsAsync()
        }
        setHasPermission(perm.granted)

        if (!perm.granted) {
          setIsLoadingPhotos(false)
          setIsLoadingMore(false)
          return
        }

        const result = await MediaLibrary.getAssetsAsync({
          first: PAGE_SIZE,
          after: cursor,
          mediaType: [MediaLibrary.MediaType.photo],
          sortBy: [[MediaLibrary.SortBy.creationTime, false]],
        })

        const formattedPhotos: SelectedPhoto[] = result.assets.map((asset) => {
          const filename = asset.filename || `photo_${asset.id}.jpg`
          return {
            id: asset.id,
            uri: asset.uri,
            filename,
            fileSize: (asset as { fileSize?: number }).fileSize,
            mimeType: inferImageMimeType(filename),
          }
        })

        if (isInitial) {
          memoryPhotosCache = formattedPhotos
          memoryEndCursor = result.endCursor
          memoryHasNextPage = result.hasNextPage
          setPhotos(formattedPhotos)
        } else {
          memoryPhotosCache = [...memoryPhotosCache, ...formattedPhotos]
          memoryEndCursor = result.endCursor
          memoryHasNextPage = result.hasNextPage
          setPhotos((prev) => [...prev, ...formattedPhotos])
        }

        setEndCursor(result.endCursor)
        setHasNextPage(result.hasNextPage)
      } catch {
        setHasPermission(false)
      } finally {
        setIsLoadingPhotos(false)
        setIsLoadingMore(false)
      }
    },
    [],
  )

  const loadInitialPhotos = useCallback(async () => {
    if (memoryPhotosCache.length === 0) {
      setIsLoadingPhotos(true)
    }
    await fetchAssetsBatch(undefined, true)
  }, [fetchAssetsBatch])

  useEffect(() => {
    if (visible) {
      setIsClosing(false)
      setSelectedPhotos([])
      setIsFullscreen(false)
      panY.setValue(windowHeight)
      Animated.spring(panY, {
        toValue: 0,
        damping: 24,
        mass: 0.8,
        stiffness: 220,
        useNativeDriver: true,
      }).start()
      loadInitialPhotos()
    }
  }, [visible, windowHeight, panY, loadInitialPhotos])

  const handleLoadMore = () => {
    if (!hasNextPage || isLoadingMore || isLoadingPhotos || !endCursor) return
    setIsLoadingMore(true)
    fetchAssetsBatch(endCursor, false)
  }

  const handleToggleSelect = async (photo: SelectedPhoto) => {
    const existingIndex = selectedPhotos.findIndex((p) => p.id === photo.id)

    if (existingIndex >= 0) {
      setSelectedPhotos((prev) => prev.filter((p) => p.id !== photo.id))
      return
    }

    if (!isSingleMode && selectedPhotos.length >= maxSelection) {
      showToast({
        type: 'warning',
        title: t('communityExtra.limitReachedTitle'),
        message: t('communityExtra.limitReachedMsg', { max: maxSelection }),
      })
      return
    }

    let resolvedUri = photo.uri
    let assetSize = photo.fileSize

    try {
      const info = await MediaLibrary.getAssetInfoAsync(photo.id)
      if (info.localUri) {
        resolvedUri = info.localUri
      }
      const rawSize = (info as { fileSize?: number })?.fileSize
      if (rawSize) {
        assetSize = rawSize
      }
    } catch {
      resolvedUri = photo.uri
    }

    if (assetSize && assetSize > maxFileSizeBytes) {
      showToast({
        type: 'error',
        title: t('communityExtra.sizeLimitTitle'),
        message: sizeLimitErrorMessage || t('communityExtra.sizeLimitMsg'),
      })
      return
    }

    const updatedPhoto: SelectedPhoto = {
      ...photo,
      uri: resolvedUri,
      fileSize: assetSize,
      mimeType: photo.mimeType || inferImageMimeType(photo.filename),
    }

    setSelectedPhotos((prev) => (isSingleMode ? [updatedPhoto] : [...prev, updatedPhoto]))
  }

  const handleLaunchCamera = async () => {
    if (!isSingleMode && isMaxReached) {
      showToast({
        type: 'warning',
        title: t('communityExtra.limitReachedTitle'),
        message: t('communityExtra.limitReachedCameraMsg', { max: maxSelection }),
      })
      return
    }

    try {
      const cameraPermission = await ImagePicker.requestCameraPermissionsAsync()
      if (!cameraPermission.granted) {
        showToast({
          type: 'warning',
          title: t('communityExtra.cameraPermissionTitle'),
          message: t('communityExtra.cameraPermissionMsg'),
        })
        return
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: isSingleMode,
        aspect: isSingleMode ? [1, 1] : undefined,
        quality: isHd ? 0.92 : 0.75,
      })

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0]
        if (asset.fileSize && asset.fileSize > maxFileSizeBytes) {
          showToast({
            type: 'error',
            title: t('communityExtra.sizeLimitTitle'),
            message: sizeLimitErrorMessage || t('communityExtra.capturedPhotoTooLarge'),
          })
          return
        }

        const filename = asset.fileName || `capture_${Date.now()}.jpg`
        const newPhoto: SelectedPhoto = {
          id: `camera_${Date.now()}`,
          uri: asset.uri,
          filename,
          fileSize: asset.fileSize,
          mimeType: asset.mimeType || inferImageMimeType(filename),
        }

        memoryPhotosCache = [newPhoto, ...memoryPhotosCache]
        setPhotos((prev) => [newPhoto, ...prev])
        setSelectedPhotos((prev) => {
          if (isSingleMode) {
            return [newPhoto]
          }
          if (prev.length < maxSelection) {
            return [...prev, newPhoto]
          }
          return prev
        })
      }
    } catch (err: unknown) {
      showToast({
        type: 'error',
        title: t('communityExtra.cameraErrorTitle'),
        message: err instanceof Error ? err.message : t('communityExtra.cameraErrorMsg'),
      })
    }
  }

  const handleConfirmSend = () => {
    if (selectedPhotos.length === 0 || isUploading) return
    onSend(selectedPhotos, isHd)
    handleClose()
  }

  if (!visible) return null

  const modalHeight = isFullscreen ? windowHeight : Math.round(windowHeight * 0.75)

  return (
    <Modal
      visible={visible}
      transparent statusBarTranslucent
      animationType="none"
      onRequestClose={handleClose}
    >
      <View className="flex-1 justify-end">
        <Animated.View
          style={{
            opacity: panY.interpolate({
              inputRange: [0, windowHeight],
              outputRange: [1, 0],
              extrapolate: 'clamp',
            }),
          }}
          className="absolute inset-0 bg-black/45"
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={handleClose}
            className="flex-1"
          />
        </Animated.View>

        <Animated.View
          style={{
            height: modalHeight,
            transform: [{ translateY: panY }],
          }}
          className="w-full bg-white rounded-t-3xl overflow-hidden flex-col shadow-2xl border-t border-slate-200"
        >
          <View {...panResponder.panHandlers} className="bg-white">
            {!isFullscreen && (
              <View className="items-center pt-2.5 pb-1 bg-white">
                <View className="w-12 h-1.5 rounded-full bg-slate-300" />
              </View>
            )}

            <View
              style={{
                paddingTop: isFullscreen ? Math.max(insets.top, 14) : 6,
              }}
              className="flex-row items-center justify-between px-4 pb-3 bg-white border-b border-slate-100"
            >
              <TouchableOpacity
                onPress={handleClose}
                className="w-8 h-8 rounded-full bg-slate-100 items-center justify-center active:bg-slate-200"
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <X size={18} color="#334155" />
              </TouchableOpacity>

              <View className="items-center">
                <View className="flex-row items-center gap-1">
                  <Text className="text-sm font-bold text-slate-900 tracking-wide">
                    {title || t('communityExtra.recentPhotos')}
                  </Text>
                  <ChevronDown size={14} color="#334155" />
                </View>
                <View className="mt-1">
                  {isSingleMode ? (
                    <View
                      className={`px-2.5 py-0.5 rounded-full border ${
                        selectedPhotos.length > 0
                          ? 'bg-blue-50 border-blue-200'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <Text
                        className={`text-[10px] font-bold ${
                          selectedPhotos.length > 0 ? 'text-[#0084ff]' : 'text-slate-500'
                        }`}
                      >
                        {selectedPhotos.length > 0
                          ? t('modals.avatarSelectedHint')
                          : t('modals.chooseOneAvatarHint')}
                      </Text>
                    </View>
                  ) : isMaxReached ? (
                    <View className="bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-300">
                      <Text className="text-[10px] font-bold text-amber-800">
                        {t('communityExtra.selectedMaxPhotos', { count: selectedPhotos.length, max: maxSelection })}
                      </Text>
                    </View>
                  ) : (
                    <View className="bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                      <Text className="text-[10px] font-bold text-[#0084ff]">
                        {t('communityExtra.selectedPhotosCount', { count: selectedPhotos.length, max: maxSelection })}
                      </Text>
                    </View>
                  )}
                </View>
              </View>

              <TouchableOpacity
                onPress={() => setIsFullscreen(!isFullscreen)}
                className="w-8 h-8 rounded-full bg-slate-100 items-center justify-center active:bg-slate-200"
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                {isFullscreen ? (
                  <Minimize2 size={16} color="#334155" />
                ) : (
                  <Maximize2 size={16} color="#334155" />
                )}
              </TouchableOpacity>
            </View>

            {!isSingleMode && isMaxReached && (
              <View className="bg-amber-50 px-4 py-1.5 border-b border-amber-200 flex-row items-center justify-center">
                <Text className="text-[11px] font-medium text-amber-800">
                  {t('communityExtra.maxFourPhotosHint')}
                </Text>
              </View>
            )}
          </View>

          <View className="flex-1 bg-white">
            {isLoadingPhotos && photos.length === 0 ? (
              <View className="flex-1 items-center justify-center">
                <ActivityIndicator size="large" color="#0084ff" />
                <Text className="text-xs text-slate-500 mt-3 font-medium">{t('communityExtra.loadingPhotoLibrary')}</Text>
              </View>
            ) : hasPermission === false ? (
              <View className="flex-1 items-center justify-center p-6 bg-white">
                <Camera size={44} color="#94a3b8" />
                <Text className="text-sm font-bold text-slate-900 mt-3 text-center">
                  {t('communityExtra.needGalleryPermission')}
                </Text>
                <Text className="text-xs text-slate-500 mt-1.5 text-center leading-relaxed">
                  {t('communityExtra.galleryPermissionDesc')}
                </Text>
                <TouchableOpacity
                  onPress={loadInitialPhotos}
                  className="mt-4 bg-[#0084ff] px-5 py-2.5 rounded-full shadow-sm active:opacity-90"
                  activeOpacity={0.8}
                >
                  <Text className="text-xs font-bold text-white">{t('communityExtra.retryPermission')}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <FlatList
                data={['CAMERA_TRIGGER', ...photos]}
                keyExtractor={(item, index) => (typeof item === 'string' ? item : item.id || String(index))}
                numColumns={3}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                  paddingBottom: 90 + insets.bottom,
                }}
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.4}
                ListFooterComponent={
                  isLoadingMore ? (
                    <View className="py-3 items-center justify-center">
                      <ActivityIndicator size="small" color="#0084ff" />
                    </View>
                  ) : undefined
                }
                renderItem={({ item }) => {
                  if (item === 'CAMERA_TRIGGER') {
                    const isCameraDimmed = !isSingleMode && isMaxReached
                    return (
                      <TouchableOpacity
                        onPress={handleLaunchCamera}
                        style={{ width: itemSize, height: itemSize }}
                        className={`m-[1.5px] bg-slate-100 items-center justify-center border border-slate-200/80 active:opacity-80 relative ${
                          isCameraDimmed ? 'opacity-40' : 'opacity-100'
                        }`}
                        activeOpacity={0.7}
                      >
                        <View className="w-12 h-12 rounded-full bg-white items-center justify-center mb-1.5 shadow-xs border border-slate-200/50">
                          <Camera size={24} color={isCameraDimmed ? '#94a3b8' : '#1e293b'} />
                        </View>
                        <Text className="text-xs font-bold text-slate-800 tracking-tight">{t('communityExtra.takePhoto')}</Text>
                        {isCameraDimmed && (
                          <View className="absolute inset-0 bg-white/40" />
                        )}
                      </TouchableOpacity>
                    )
                  }

                  const photo = item as SelectedPhoto
                  const selectedIndex = selectedPhotos.findIndex((p) => p.id === photo.id)
                  const isSelected = selectedIndex >= 0
                  const isDimmed = !isSingleMode && isMaxReached && !isSelected

                  return (
                    <TouchableOpacity
                      onPress={() => handleToggleSelect(photo)}
                      style={{ width: itemSize, height: itemSize }}
                      className={`m-[1.5px] relative bg-slate-100 overflow-hidden ${
                        isDimmed ? 'opacity-40' : 'opacity-100'
                      }`}
                      activeOpacity={isDimmed ? 0.95 : 0.85}
                    >
                      <ExpoImage
                        source={{ uri: photo.uri }}
                        style={{ width: itemSize, height: itemSize }}
                        contentFit="cover"
                        cachePolicy="memory-disk"
                        transition={120}
                      />

                      {isSelected && (
                        <View className="absolute inset-0 bg-[#0084ff]/20 border-2 border-[#0084ff]" />
                      )}

                      {isDimmed && (
                        <View className="absolute inset-0 bg-white/40" />
                      )}

                      <View
                        className={`absolute top-2 right-2 w-6 h-6 rounded-full items-center justify-center border-2 ${
                          isSelected
                            ? 'bg-[#0084ff] border-white shadow-md'
                            : isDimmed
                            ? 'bg-slate-200/60 border-slate-300'
                            : 'bg-white/85 border-slate-400 shadow-sm'
                        }`}
                      >
                        {isSelected ? (
                          isSingleMode ? (
                            <Check size={12} color="#ffffff" strokeWidth={3} />
                          ) : (
                            <Text className="text-xs font-black text-white">{selectedIndex + 1}</Text>
                          )
                        ) : null}
                      </View>
                    </TouchableOpacity>
                  )
                }}
              />
            )}
          </View>

          <View
            style={{ paddingBottom: Math.max(insets.bottom, 12) }}
            className="px-4 py-3 bg-white border-t border-slate-100 flex-row items-center justify-between shadow-lg"
          >
            {showHdToggle ? (
              <TouchableOpacity
                onPress={() => setIsHd(!isHd)}
                className={`flex-row items-center gap-1.5 px-3 py-1.5 rounded-full border ${
                  isHd ? 'bg-blue-50 border-[#0084ff]' : 'bg-slate-100 border-slate-200'
                }`}
                activeOpacity={0.75}
              >
                <View
                  className={`w-3.5 h-3.5 rounded-full items-center justify-center ${
                    isHd ? 'bg-[#0084ff]' : 'border border-slate-400'
                  }`}
                >
                  {isHd && <Check size={10} color="#ffffff" strokeWidth={3} />}
                </View>
                <Text className={`text-xs font-bold ${isHd ? 'text-[#0084ff]' : 'text-slate-600'}`}>
                  HD
                </Text>
              </TouchableOpacity>
            ) : (
              <View className="flex-row items-center gap-2 flex-1 mr-3">
                {selectedPhotos[0] ? (
                  <ExpoImage
                    source={{ uri: selectedPhotos[0].uri }}
                    style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, borderColor: '#0084ff' }}
                    contentFit="cover"
                  />
                ) : null}
                <Text className="text-xs font-semibold text-slate-500 flex-1" numberOfLines={1}>
                  {selectedPhotos[0]
                    ? t('modals.avatarSelectedHint')
                    : t('modals.chooseOneAvatarHint')}
                </Text>
              </View>
            )}

            <TouchableOpacity
              onPress={handleConfirmSend}
              disabled={selectedPhotos.length === 0 || isUploading}
              className={`flex-row items-center gap-2 px-5 py-2.5 rounded-full shadow-md ${
                selectedPhotos.length > 0 && !isUploading
                  ? 'bg-[#0084ff] active:opacity-90'
                  : 'bg-slate-100 opacity-60'
              }`}
              activeOpacity={0.85}
            >
              {isUploading ? (
                <>
                  <ActivityIndicator size="small" color="#ffffff" />
                  <Text className="text-xs font-bold text-white">{t('common.loading')}</Text>
                </>
              ) : (
                <>
                  <Text
                    className={`text-xs font-black ${
                      selectedPhotos.length > 0 ? 'text-white' : 'text-slate-400'
                    }`}
                  >
                    {confirmLabel
                      ? confirmLabel
                      : `${t('communityExtra.sendWithCount')}${selectedPhotos.length > 0 ? ` (${selectedPhotos.length})` : ''}`}
                  </Text>
                  {confirmLabel ? (
                    <Check
                      size={15}
                      color={selectedPhotos.length > 0 ? '#ffffff' : '#94a3b8'}
                      strokeWidth={2.5}
                    />
                  ) : (
                    <Send
                      size={15}
                      color={selectedPhotos.length > 0 ? '#ffffff' : '#94a3b8'}
                    />
                  )}
                </>
              )}
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  )
}
