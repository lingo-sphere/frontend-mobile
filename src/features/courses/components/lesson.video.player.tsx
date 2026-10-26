// Trình phát video bài giảng tùy biến hiện đại với thanh điều khiển cảm ứng, tua nhanh, tốc độ và giao diện học tập chuyên sâu
import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import {
  View,
  type ViewInstance,
  Text,
  TouchableOpacity,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  PanResponder,
} from 'react-native'
import { VideoView, type VideoPlayer } from 'expo-video'
import { useEvent, useEventListener } from 'expo'
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Maximize2,
  Volume2,
  VolumeX,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Sparkles,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useTranslation } from 'react-i18next'

export interface LessonVideoPlayerProps {
  player: VideoPlayer
  videoUrl?: string
  lessonTitle?: string
  lessonNumber?: number
  totalLessons?: number
  fallbackDuration?: number
  isFreePreview?: boolean
  hasNextLesson?: boolean
  onNextLesson?: () => void
  onProgress?: (progressPercent: number, currentTime: number) => void
  onComplete?: () => void
}

function formatTime(seconds: number): string {
  if (!seconds || isNaN(seconds) || seconds < 0) return '00:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  const hours = Math.floor(mins / 60)
  if (hours > 0) {
    const remMins = mins % 60
    return `${hours}:${remMins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

const SPEED_OPTIONS = [1.0, 1.25, 1.5, 1.75, 2.0, 0.75]

export function LessonVideoPlayer({
  player,
  videoUrl,
  lessonTitle,
  lessonNumber,
  totalLessons,
  fallbackDuration = 0,
  isFreePreview = false,
  hasNextLesson = false,
  onNextLesson,
  onProgress,
  onComplete,
}: LessonVideoPlayerProps) {
  const { t } = useTranslation()
  const videoViewRef = useRef<VideoView>(null)
  const [showControls, setShowControls] = useState(true)
  const [hasEnded, setHasEnded] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [seekFeedback, setSeekFeedback] = useState<{ type: 'rewind' | 'forward'; id: number } | null>(null)
  const [containerWidth, setContainerWidth] = useState(0)
  const [barWidth, setBarWidth] = useState(1)

  const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastTapRef = useRef<{ time: number; x: number }>({ time: 0, x: 0 })
  const barPageXRef = useRef(0)
  const barMeasureRef = useRef<ViewInstance>(null)
  const playingEvent = useEvent(player, 'playingChange', { isPlaying: player.playing })
  const isPlaying = playingEvent?.isPlaying ?? player.playing

  const statusEvent = useEvent(player, 'statusChange', { status: player.status })
  const status = statusEvent?.status ?? player.status

  const rateEvent = useEvent(player, 'playbackRateChange', { playbackRate: player.playbackRate || 1.0 })
  const playbackRate = rateEvent?.playbackRate ?? (player.playbackRate || 1.0)

  const [internalCurrentTime, setInternalCurrentTime] = useState(player.currentTime || 0)
  const [internalDuration, setInternalDuration] = useState(player.duration || fallbackDuration || 0)
  const [isScrubbing, setIsScrubbing] = useState(false)
  const [scrubPosition, setScrubPosition] = useState(0)

  const isScrubbingRef = useRef(false)
  const barWidthRef = useRef(1)
  const durationRef = useRef(internalDuration)

  useEffect(() => {
    player.timeUpdateEventInterval = 0.25
  }, [player])

  useEventListener(player, 'timeUpdate', (payload) => {
    if (!isScrubbingRef.current && typeof payload.currentTime === 'number') {
      setInternalCurrentTime(payload.currentTime)
    }
  })

  useEventListener(player, 'sourceLoad', (payload) => {
    if (payload?.duration && payload.duration > 0) {
      setInternalDuration(payload.duration)
      durationRef.current = payload.duration
    }
  })

  useEventListener(player, 'statusChange', () => {
    if (player.duration && player.duration > 0) {
      setInternalDuration(player.duration)
      durationRef.current = player.duration
    }
  })

  useEffect(() => {
    if (fallbackDuration > 0 && internalDuration <= 0) {
      setInternalDuration(fallbackDuration)
      durationRef.current = fallbackDuration
    }
  }, [fallbackDuration, internalDuration])

  useEffect(() => {
    if (!isPlaying) return
    const interval = setInterval(() => {
      if (!isScrubbingRef.current && typeof player.currentTime === 'number') {
        setInternalCurrentTime(player.currentTime)
      }
      if (player.duration && player.duration > 0 && player.duration !== internalDuration) {
        setInternalDuration(player.duration)
        durationRef.current = player.duration
      }
    }, 250)
    return () => clearInterval(interval)
  }, [isPlaying, player, internalDuration])

  const duration = internalDuration > 0 ? internalDuration : (fallbackDuration > 0 ? fallbackDuration : 0)
  durationRef.current = duration
  barWidthRef.current = barWidth

  const displayTime = isScrubbing ? scrubPosition : internalCurrentTime
  const progressRatio = duration > 0 ? Math.max(0, Math.min(1, displayTime / duration)) : 0

  useEffect(() => {
    if (duration > 0 && internalCurrentTime > 0) {
      const pct = Math.round((internalCurrentTime / duration) * 100)
      onProgress?.(pct, internalCurrentTime)
      if (pct >= 95 && !hasEnded) {
        onComplete?.()
      }
    }
  }, [internalCurrentTime, duration, hasEnded, onComplete, onProgress])

  useEventListener(player, 'playToEnd', () => {
    setHasEnded(true)
    setShowControls(true)
    onComplete?.()
  })

  const resetControlsTimeout = useCallback(() => {
    setShowControls(true)
    if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current)
    if (isPlaying) {
      hideTimeoutRef.current = setTimeout(() => {
        setShowControls(false)
      }, 4000)
    }
  }, [isPlaying])

  useEffect(() => {
    if (!isPlaying) {
      setShowControls(true)
      if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current)
    } else {
      resetControlsTimeout()
    }
    return () => {
      if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current)
    }
  }, [isPlaying, resetControlsTimeout])

  const handleTogglePlay = () => {
    if (hasEnded) {
      setHasEnded(false)
      player.replay()
      player.play()
      return
    }
    if (isPlaying) {
      player.pause()
    } else {
      player.play()
    }
    resetControlsTimeout()
  }

  const triggerFeedback = (type: 'rewind' | 'forward') => {
    setSeekFeedback({ type, id: Date.now() })
    setTimeout(() => {
      setSeekFeedback(null)
    }, 600)
  }

  const handleRewind10 = () => {
    player.seekBy(-10)
    setInternalCurrentTime((prev) => Math.max(0, prev - 10))
    triggerFeedback('rewind')
    resetControlsTimeout()
  }

  const handleForward10 = () => {
    player.seekBy(10)
    setInternalCurrentTime((prev) => Math.min(duration, prev + 10))
    triggerFeedback('forward')
    resetControlsTimeout()
  }

  const handleCycleSpeed = () => {
    const currentIdx = SPEED_OPTIONS.indexOf(playbackRate)
    const nextIdx = currentIdx >= 0 ? (currentIdx + 1) % SPEED_OPTIONS.length : 0
    player.playbackRate = SPEED_OPTIONS[nextIdx]
    resetControlsTimeout()
  }

  const handleToggleMute = () => {
    const nextMuted = !isMuted
    player.muted = nextMuted
    setIsMuted(nextMuted)
    resetControlsTimeout()
  }

  const handleToggleFullscreen = async () => {
    try {
      await videoViewRef.current?.enterFullscreen()
    } catch {}
  }

  const handleTapScreen = (x: number) => {
    const now = Date.now()
    const DOUBLE_TAP_DELAY = 300

    if (now - lastTapRef.current.time < DOUBLE_TAP_DELAY) {
      if (containerWidth > 0) {
        if (x < containerWidth * 0.38) {
          handleRewind10()
        } else if (x > containerWidth * 0.62) {
          handleForward10()
        } else {
          handleTogglePlay()
        }
      }
      lastTapRef.current = { time: 0, x: 0 }
    } else {
      lastTapRef.current = { time: now, x }
      setShowControls((prev) => {
        const next = !prev
        if (next) {
          resetControlsTimeout()
        }
        return next
      })
    }
  }

  const handleReplayVideo = () => {
    setHasEnded(false)
    player.replay()
    player.play()
    resetControlsTimeout()
  }

  const updateScrubFromEvent = useCallback((pageX: number, locationX?: number) => {
    const d = durationRef.current
    const bw = barWidthRef.current
    if (d <= 0 || bw <= 0) return

    let elementOriginX = barPageXRef.current
    if (typeof locationX === 'number' && locationX >= 0) {
      elementOriginX = pageX - locationX
      barPageXRef.current = elementOriginX
    }

    const relX = pageX - elementOriginX
    const ratio = Math.max(0, Math.min(1, relX / bw))
    const target = ratio * d
    setScrubPosition(target)
    setInternalCurrentTime(target)
  }, [])

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          isScrubbingRef.current = true
          setIsScrubbing(true)
          updateScrubFromEvent(evt.nativeEvent.pageX, evt.nativeEvent.locationX)
          resetControlsTimeout()
        },
        onPanResponderMove: (evt) => {
          updateScrubFromEvent(evt.nativeEvent.pageX)
          resetControlsTimeout()
        },
        onPanResponderRelease: (evt) => {
          const d = durationRef.current
          const bw = barWidthRef.current
          if (d > 0 && bw > 0) {
            const relX = evt.nativeEvent.pageX - barPageXRef.current
            const ratio = Math.max(0, Math.min(1, relX / bw))
            const seekTime = ratio * d
            player.currentTime = seekTime
            setInternalCurrentTime(seekTime)
          }
          isScrubbingRef.current = false
          setIsScrubbing(false)
          resetControlsTimeout()
        },
        onPanResponderTerminate: () => {
          isScrubbingRef.current = false
          setIsScrubbing(false)
        },
      }),
    [player, updateScrubFromEvent, resetControlsTimeout]
  )

  if (!videoUrl) {
    return (
      <View className="w-full aspect-video bg-slate-950 justify-center items-center px-6 border-b border-slate-800">
        <View className="w-14 h-14 rounded-2xl bg-white/10 items-center justify-center mb-3 border border-white/15">
          <BookOpen size={26} color={theme.colors.primary} />
        </View>
        <Text className="text-white text-xs font-bold text-center">
          {t('courses.theoryLessonTopic')}
        </Text>
        <Text className="text-white/60 text-[11px] mt-1 text-center max-w-[280px]">
          {lessonTitle || t('courses.defaultLessonContent')}
        </Text>
      </View>
    )
  }

  const isBuffering = status === 'loading' && !isPlaying

  return (
    <View
      className="relative w-full aspect-video bg-black overflow-hidden justify-center items-center"
      onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
    >
      <VideoView
        ref={videoViewRef}
        style={StyleSheet.absoluteFill}
        player={player}
        nativeControls={false}
        surfaceType="textureView"
        contentFit="contain"
        allowsPictureInPicture
      />

      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={(e) => handleTapScreen(e.nativeEvent.locationX)}
      />

      {isBuffering && !showControls ? (
        <View pointerEvents="none" className="absolute z-10 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : null}

      {seekFeedback ? (
        <View
          pointerEvents="none"
          className={`absolute z-30 top-1/2 -translate-y-1/2 ${
            seekFeedback.type === 'rewind' ? 'left-8' : 'right-8'
          } bg-black/80 px-4 py-2 rounded-2xl border border-white/20 items-center flex-row gap-1.5 shadow-xl`}
        >
          {seekFeedback.type === 'rewind' ? (
            <>
              <RotateCcw size={16} color={theme.colors.primary} />
              <Text className="text-white text-xs font-extrabold">-10s</Text>
            </>
          ) : (
            <>
              <Text className="text-white text-xs font-extrabold">+10s</Text>
              <RotateCw size={16} color={theme.colors.primary} />
            </>
          )}
        </View>
      ) : null}

      {hasEnded ? (
        <View
          pointerEvents="box-none"
          className="absolute inset-0 bg-black/85 justify-center items-center p-5 z-40"
        >
          <View className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-400/40 items-center justify-center mb-2.5 shadow-md">
            <CheckCircle2 size={26} color={theme.colors.primary} />
          </View>
          <Text className="text-white text-sm font-black mb-1">{t('courses.lectureCompleted')}</Text>
          <Text className="text-white/70 text-[11px] text-center mb-4 max-w-[260px]" numberOfLines={1}>
            {lessonTitle || t('courses.lessonCompletedDefault')}
          </Text>

          <View className="flex-row items-center gap-3">
            <TouchableOpacity
              className="flex-row items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/15 border border-white/25 active:scale-95"
              onPress={handleReplayVideo}
              activeOpacity={0.8}
            >
              <RotateCcw size={15} color="#ffffff" />
              <Text className="text-white text-xs font-bold">{t('courses.reviewLesson')}</Text>
            </TouchableOpacity>

            {hasNextLesson && onNextLesson ? (
              <TouchableOpacity
                className="flex-row items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 shadow-md active:scale-95"
                onPress={onNextLesson}
                activeOpacity={0.85}
              >
                <Text className="text-white text-xs font-black">{t('courses.nextLesson')}</Text>
                <ChevronRight size={16} color="#ffffff" />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      ) : null}

      {showControls && !hasEnded ? (
        <View pointerEvents="box-none" style={StyleSheet.absoluteFill} className="z-20 bg-black/45 justify-between p-3.5">
          <View pointerEvents="box-none" className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <View className="flex-row items-center gap-1.5 bg-black/60 px-3 py-1 rounded-full border border-white/15">
                <View className={`w-2 h-2 rounded-full ${isPlaying ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                <Text className="text-white text-[11px] font-extrabold">
                  {lessonNumber && totalLessons ? t('courses.lessonProgress', { current: lessonNumber, total: totalLessons }) : t('courses.lessonLabel')}
                </Text>
              </View>
              {isFreePreview ? (
                <View className="flex-row items-center gap-1 bg-emerald-500/80 px-2.5 py-0.5 rounded-full border border-emerald-300/30">
                  <Sparkles size={10} color="#ffffff" />
                  <Text className="text-white text-[10px] font-bold">{t('courses.trialLesson')}</Text>
                </View>
              ) : null}
            </View>

            <View className="flex-row items-center gap-1.5">
              <TouchableOpacity
                className="px-2.5 py-1 rounded-full bg-black/60 border border-white/20 active:scale-95"
                onPress={handleCycleSpeed}
                activeOpacity={0.75}
              >
                <Text className="text-white text-[11px] font-black">{playbackRate}x</Text>
              </TouchableOpacity>

              <TouchableOpacity
                className="w-8 h-8 rounded-full bg-black/60 border border-white/20 items-center justify-center active:scale-95"
                onPress={handleToggleMute}
                activeOpacity={0.75}
              >
                {isMuted ? (
                  <VolumeX size={15} color={theme.colors.error} />
                ) : (
                  <Volume2 size={15} color="#ffffff" />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                className="w-8 h-8 rounded-full bg-black/60 border border-white/20 items-center justify-center active:scale-95"
                onPress={handleToggleFullscreen}
                activeOpacity={0.75}
              >
                <Maximize2 size={15} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </View>

          <View pointerEvents="box-none" className="flex-row items-center justify-center gap-6 my-auto">
            <TouchableOpacity
              className="w-11 h-11 rounded-full bg-black/55 border border-white/25 items-center justify-center active:scale-90 shadow-md"
              onPress={handleRewind10}
              activeOpacity={0.8}
            >
              <RotateCcw size={19} color="#ffffff" />
              <Text className="text-[9px] font-extrabold text-white/90 mt-[-2px]">10s</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="w-14 h-14 rounded-full bg-white items-center justify-center shadow-xl active:scale-95 border-2 border-white/80"
              onPress={handleTogglePlay}
              activeOpacity={0.9}
            >
              {isBuffering ? (
                <ActivityIndicator size="small" color={theme.colors.primary} />
              ) : isPlaying ? (
                <Pause size={24} color={theme.colors.primary} />
              ) : (
                <Play size={24} color={theme.colors.primary} style={{ marginLeft: 3 }} />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              className="w-11 h-11 rounded-full bg-black/55 border border-white/25 items-center justify-center active:scale-90 shadow-md"
              onPress={handleForward10}
              activeOpacity={0.8}
            >
              <RotateCw size={19} color="#ffffff" />
              <Text className="text-[9px] font-extrabold text-white/90 mt-[-2px]">10s</Text>
            </TouchableOpacity>
          </View>

          <View pointerEvents="box-none" className="w-full">
            <View className="flex-row items-center justify-between mb-1.5 px-0.5">
              <Text className="text-white text-[11px] font-extrabold tracking-wide">
                {formatTime(displayTime)}
              </Text>
              <Text className="text-white/70 text-[11px] font-semibold tracking-wide">
                {formatTime(duration)}
              </Text>
            </View>

            <View
              ref={barMeasureRef}
              collapsable={false}
              {...panResponder.panHandlers}
              className="h-10 justify-center w-full"
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width
                if (w > 0) {
                  setBarWidth(w)
                  barWidthRef.current = w
                }
                barMeasureRef.current?.measureInWindow((x: number, _y: number, width: number) => {
                  if (x !== undefined && !isNaN(x)) barPageXRef.current = x
                  if (width > 0) {
                    setBarWidth(width)
                    barWidthRef.current = width
                  }
                })
              }}
            >
              <View className="h-2 w-full bg-white/25 rounded-full overflow-hidden relative">
                <View
                  className="absolute left-0 top-0 bottom-0 bg-primary rounded-full"
                  style={{ width: `${Math.round(progressRatio * 100)}%` }}
                />
              </View>
              <View
                className="absolute w-4 h-4 rounded-full bg-white border-2 border-primary shadow-md"
                style={{
                  left: Math.max(0, Math.min(barWidth - 16, barWidth * progressRatio - 8)),
                }}
              />
            </View>
          </View>
        </View>
      ) : null}

      {!showControls && !hasEnded && duration > 0 ? (
        <View pointerEvents="none" className="absolute bottom-0 left-0 right-0 h-1 bg-black/40 z-20">
          <View
            className="h-full bg-primary"
            style={{ width: `${Math.round(progressRatio * 100)}%` }}
          />
        </View>
      ) : null}
    </View>
  )
}
