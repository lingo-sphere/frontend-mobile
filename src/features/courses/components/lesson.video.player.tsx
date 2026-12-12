// Trình phát video bài giảng tùy biến hỗ trợ phóng to/thu nhỏ toàn màn hình ổn định trên iOS và Android.
import { useState, useRef, useEffect, useLayoutEffect, useCallback, useMemo } from 'react'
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
  Minimize2,
  Volume2,
  VolumeX,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Sparkles,
} from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'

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

function updateVideoPlayerState(
  target: VideoPlayer,
  patch: Partial<Pick<VideoPlayer, 'timeUpdateEventInterval' | 'playbackRate' | 'muted' | 'currentTime'>>,
) {
  Object.assign(target, patch)
}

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
  const { colors } = useTheme()
  const videoViewRef = useRef<VideoView>(null)
  const [showControls, setShowControls] = useState(true)
  const [hasEnded, setHasEnded] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [seekFeedback, setSeekFeedback] = useState<{ type: 'rewind' | 'forward'; id: number } | null>(null)
  const [containerWidth, setContainerWidth] = useState(0)
  const [barWidth, setBarWidth] = useState(1)

  const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const seekFeedbackTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const fullscreenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const fullscreenGuardTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const enteredNativeFullscreenRef = useRef(false)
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
    updateVideoPlayerState(player, { timeUpdateEventInterval: 0.25 })
  }, [player])

  useEffect(() => {
    return () => {
      if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current)
      if (seekFeedbackTimeoutRef.current) clearTimeout(seekFeedbackTimeoutRef.current)
      if (fullscreenTimerRef.current) clearTimeout(fullscreenTimerRef.current)
      if (fullscreenGuardTimerRef.current) clearTimeout(fullscreenGuardTimerRef.current)
    }
  }, [])

  useEventListener(player, 'timeUpdate', (payload) => {
    if (!isScrubbingRef.current && typeof payload.currentTime === 'number') {
      setInternalCurrentTime(payload.currentTime)
    }
  })

  useEventListener(player, 'sourceLoad', (payload) => {
    setHasEnded(false)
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

  const duration = internalDuration > 0 ? internalDuration : fallbackDuration > 0 ? fallbackDuration : 0

  useLayoutEffect(() => {
    durationRef.current = duration
    barWidthRef.current = barWidth
  }, [duration, barWidth])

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
      }, 3600)
    }
  }, [isPlaying])

  useEffect(() => {
    if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current)
    if (!isPlaying) return
    hideTimeoutRef.current = setTimeout(() => {
      setShowControls(false)
    }, 3600)
    return () => {
      if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current)
    }
  }, [isPlaying])

  const handleTogglePlay = () => {
    if (hasEnded) {
      setHasEnded(false)
      player.replay()
      player.play()
      resetControlsTimeout()
      return
    }
    if (isPlaying) {
      player.pause()
      setShowControls(true)
      if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current)
    } else {
      player.play()
      resetControlsTimeout()
    }
  }

  const triggerFeedback = (type: 'rewind' | 'forward') => {
    setSeekFeedback({ type, id: Date.now() })
    if (seekFeedbackTimeoutRef.current) clearTimeout(seekFeedbackTimeoutRef.current)
    seekFeedbackTimeoutRef.current = setTimeout(() => {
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
    updateVideoPlayerState(player, { playbackRate: SPEED_OPTIONS[nextIdx] })
    resetControlsTimeout()
  }

  const handleToggleMute = () => {
    const nextMuted = !isMuted
    updateVideoPlayerState(player, { muted: nextMuted })
    setIsMuted(nextMuted)
    resetControlsTimeout()
  }

  const handleFullscreenEnter = useCallback(() => {
    enteredNativeFullscreenRef.current = true
    if (fullscreenGuardTimerRef.current) {
      clearTimeout(fullscreenGuardTimerRef.current)
      fullscreenGuardTimerRef.current = null
    }
    setIsFullscreen(true)
  }, [])

  const handleFullscreenExit = useCallback(() => {
    enteredNativeFullscreenRef.current = false
    if (fullscreenTimerRef.current) {
      clearTimeout(fullscreenTimerRef.current)
      fullscreenTimerRef.current = null
    }
    if (fullscreenGuardTimerRef.current) {
      clearTimeout(fullscreenGuardTimerRef.current)
      fullscreenGuardTimerRef.current = null
    }
    setIsFullscreen(false)
    setShowControls(true)
  }, [])

  const handleToggleFullscreen = useCallback(() => {
    if (fullscreenTimerRef.current) {
      clearTimeout(fullscreenTimerRef.current)
      fullscreenTimerRef.current = null
    }
    if (fullscreenGuardTimerRef.current) {
      clearTimeout(fullscreenGuardTimerRef.current)
      fullscreenGuardTimerRef.current = null
    }

    if (isFullscreen) {
      enteredNativeFullscreenRef.current = false
      void videoViewRef.current?.exitFullscreen().catch(() => undefined)
      setIsFullscreen(false)
      setShowControls(true)
      return
    }

    enteredNativeFullscreenRef.current = false
    setIsFullscreen(true)
    fullscreenTimerRef.current = setTimeout(() => {
      fullscreenTimerRef.current = null
      void videoViewRef.current
        ?.enterFullscreen()
        .catch(() => {
          setIsFullscreen(false)
          setShowControls(true)
        })
    }, 60)

    fullscreenGuardTimerRef.current = setTimeout(() => {
      fullscreenGuardTimerRef.current = null
      if (!enteredNativeFullscreenRef.current) {
        setIsFullscreen(false)
        setShowControls(true)
      }
    }, 1200)
  }, [isFullscreen])

  const handleTapScreen = (x: number) => {
    const now = Date.now()
    const doubleTapDelay = 300

    if (now - lastTapRef.current.time < doubleTapDelay) {
      if (containerWidth > 0) {
        if (x < containerWidth * 0.36) {
          handleRewind10()
        } else if (x > containerWidth * 0.64) {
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

  const handleScrubGrant = useCallback(
    (pageX: number, locationX?: number) => {
      isScrubbingRef.current = true
      setIsScrubbing(true)
      updateScrubFromEvent(pageX, locationX)
      resetControlsTimeout()
    },
    [resetControlsTimeout, updateScrubFromEvent],
  )

  const handleScrubMove = useCallback(
    (pageX: number) => {
      updateScrubFromEvent(pageX)
      resetControlsTimeout()
    },
    [resetControlsTimeout, updateScrubFromEvent],
  )

  const handleScrubRelease = useCallback(
    (pageX: number) => {
      const d = durationRef.current
      const bw = barWidthRef.current
      if (d > 0 && bw > 0) {
        const relX = pageX - barPageXRef.current
        const ratio = Math.max(0, Math.min(1, relX / bw))
        const seekTime = ratio * d
        updateVideoPlayerState(player, { currentTime: seekTime })
        setInternalCurrentTime(seekTime)
      }
      isScrubbingRef.current = false
      setIsScrubbing(false)
      resetControlsTimeout()
    },
    [player, resetControlsTimeout],
  )

  const handleScrubTerminate = useCallback(() => {
    isScrubbingRef.current = false
    setIsScrubbing(false)
  }, [])

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          handleScrubGrant(evt.nativeEvent.pageX, evt.nativeEvent.locationX)
        },
        onPanResponderMove: (evt) => {
          handleScrubMove(evt.nativeEvent.pageX)
        },
        onPanResponderRelease: (evt) => {
          handleScrubRelease(evt.nativeEvent.pageX)
        },
        onPanResponderTerminate: () => {
          handleScrubTerminate()
        },
      }),
    [handleScrubGrant, handleScrubMove, handleScrubRelease, handleScrubTerminate],
  )

  if (!videoUrl) {
    return (
      <View className="w-full aspect-video bg-slate-950 justify-center items-center px-6">
        <View className="w-14 h-14 rounded-2xl bg-indigo-500/20 items-center justify-center mb-3 border border-indigo-400/30">
          <BookOpen size={24} color="#A5B4FC" />
        </View>
        <Text className="text-white text-xs font-extrabold text-center">
          {t('courses.theoryLessonTopic')}
        </Text>
        <Text className="text-slate-300/80 text-[11px] mt-1 text-center max-w-[280px] leading-4">
          {lessonTitle || t('courses.defaultLessonContent')}
        </Text>
      </View>
    )
  }

  const isBuffering = status === 'loading' && !isPlaying
  const thumbLeft = Math.max(0, Math.min(barWidth - 16, barWidth * progressRatio - 8))
  const controlsVisible = !isFullscreen && showControls && !hasEnded

  return (
    <View
      className="relative w-full aspect-video bg-black overflow-hidden justify-center items-center"
      onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
    >
      <VideoView
        ref={videoViewRef}
        style={StyleSheet.absoluteFill}
        player={player}
        nativeControls={isFullscreen}
        surfaceType="textureView"
        contentFit="contain"
        allowsPictureInPicture
        allowsVideoFrameAnalysis={false}
        fullscreenOptions={{
          enable: true,
          orientation: 'default',
          autoExitOnRotate: false,
        }}
        onFullscreenEnter={handleFullscreenEnter}
        onFullscreenExit={handleFullscreenExit}
      />

      {!isFullscreen ? (
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={(e) => handleTapScreen(e.nativeEvent.locationX)}
        />
      ) : null}

      {!isFullscreen && isBuffering && !showControls ? (
        <View pointerEvents="none" className="absolute z-10 items-center justify-center">
          <View className="w-12 h-12 rounded-full bg-black/65 items-center justify-center border border-white/15">
            <ActivityIndicator size="small" color="#FFFFFF" />
          </View>
        </View>
      ) : null}

      {!isFullscreen && seekFeedback ? (
        <View
          pointerEvents="none"
          className={`absolute z-30 top-1/2 -translate-y-1/2 ${
            seekFeedback.type === 'rewind' ? 'left-7' : 'right-7'
          } bg-slate-950/85 px-3.5 py-2 rounded-full border border-white/20 items-center flex-row gap-1.5`}
        >
          {seekFeedback.type === 'rewind' ? (
            <>
              <RotateCcw size={15} color="#A5B4FC" />
              <Text className="text-white text-xs font-extrabold">-10s</Text>
            </>
          ) : (
            <>
              <Text className="text-white text-xs font-extrabold">+10s</Text>
              <RotateCw size={15} color="#A5B4FC" />
            </>
          )}
        </View>
      ) : null}

      {!isFullscreen && hasEnded ? (
        <View
          pointerEvents="box-none"
          className="absolute inset-0 bg-slate-950/88 justify-center items-center px-6 z-40"
        >
          <View className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-400/45 items-center justify-center mb-2.5">
            <CheckCircle2 size={24} color="#34D399" />
          </View>
          <Text className="text-white text-sm font-black mb-1">{t('courses.lectureCompleted')}</Text>
          <Text className="text-slate-300 text-[11px] text-center mb-4 max-w-[260px]" numberOfLines={1}>
            {lessonTitle || t('courses.lessonCompletedDefault')}
          </Text>

          <View className="flex-row items-center gap-2.5">
            <TouchableOpacity
              className="flex-row items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/15 border border-white/25"
              onPress={handleReplayVideo}
              activeOpacity={0.8}
            >
              <RotateCcw size={14} color="#FFFFFF" />
              <Text className="text-white text-xs font-bold">{t('courses.reviewLesson')}</Text>
            </TouchableOpacity>

            {hasNextLesson && onNextLesson ? (
              <TouchableOpacity
                className="flex-row items-center gap-1 px-4 py-2.5 rounded-full bg-primary"
                onPress={onNextLesson}
                activeOpacity={0.85}
              >
                <Text className="text-white text-xs font-extrabold">{t('courses.nextLesson')}</Text>
                <ChevronRight size={15} color="#FFFFFF" />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      ) : null}

      {controlsVisible ? (
        <View
          pointerEvents="box-none"
          style={StyleSheet.absoluteFill}
          className="z-20 bg-black/38 justify-between px-3.5 py-3"
        >
          <View pointerEvents="box-none" className="flex-row items-center justify-between gap-2">
            <View className="flex-row items-center gap-1.5">
              <View className="flex-row items-center gap-1.5 bg-slate-950/65 px-2.5 py-1 rounded-full border border-white/15">
                <View className={`w-1.5 h-1.5 rounded-full ${isPlaying ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                <Text className="text-white text-[10.5px] font-extrabold tracking-wide">
                  {lessonNumber && totalLessons
                    ? t('courses.lessonProgress', { current: lessonNumber, total: totalLessons })
                    : t('courses.lessonLabel')}
                </Text>
              </View>
              {isFreePreview ? (
                <View className="flex-row items-center gap-1 bg-emerald-500/90 px-2.5 py-1 rounded-full">
                  <Sparkles size={10} color="#FFFFFF" />
                  <Text className="text-white text-[10px] font-extrabold">{t('courses.trialLesson')}</Text>
                </View>
              ) : null}
            </View>

            <View className="flex-row items-center gap-1.5">
              <TouchableOpacity
                accessibilityRole="button"
                className="h-8 px-2.5 rounded-full bg-slate-950/65 border border-white/20 items-center justify-center"
                onPress={handleCycleSpeed}
                activeOpacity={0.75}
              >
                <Text className="text-white text-[11px] font-extrabold">{playbackRate}x</Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                className="w-8 h-8 rounded-full bg-slate-950/65 border border-white/20 items-center justify-center"
                onPress={handleToggleMute}
                activeOpacity={0.75}
              >
                {isMuted ? (
                  <VolumeX size={15} color="#FCA5A5" />
                ) : (
                  <Volume2 size={15} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            </View>
          </View>

          <View pointerEvents="box-none" className="flex-row items-center justify-center gap-7">
            <TouchableOpacity
              accessibilityRole="button"
              className="w-11 h-11 rounded-full bg-slate-950/60 border border-white/20 items-center justify-center"
              onPress={handleRewind10}
              activeOpacity={0.75}
            >
              <RotateCcw size={17} color="#FFFFFF" />
              <Text className="text-[8.5px] font-black text-white/95 -mt-0.5">10</Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              className="w-14 h-14 rounded-full bg-white items-center justify-center"
              style={{
                shadowColor: '#000000',
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.35,
                shadowRadius: 12,
                elevation: 6,
              }}
              onPress={handleTogglePlay}
              activeOpacity={0.88}
            >
              {isBuffering ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : isPlaying ? (
                <Pause size={24} color={colors.primary} fill={colors.primary} />
              ) : (
                <Play size={24} color={colors.primary} fill={colors.primary} style={{ marginLeft: 3 }} />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              className="w-11 h-11 rounded-full bg-slate-950/60 border border-white/20 items-center justify-center"
              onPress={handleForward10}
              activeOpacity={0.75}
            >
              <RotateCw size={17} color="#FFFFFF" />
              <Text className="text-[8.5px] font-black text-white/95 -mt-0.5">10</Text>
            </TouchableOpacity>
          </View>

          <View pointerEvents="box-none" className="w-full">
            <View className="flex-row items-center justify-between mb-1">
              <View className="flex-row items-center gap-1 bg-slate-950/55 px-2 py-0.5 rounded-md">
                <Text
                  className="text-white text-[11px] font-extrabold"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {formatTime(displayTime)}
                </Text>
                <Text className="text-white/50 text-[10px] font-bold">/</Text>
                <Text
                  className="text-white/80 text-[11px] font-semibold"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {formatTime(duration)}
                </Text>
              </View>

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isFullscreen ? t('common.close') : t('examUi.expand')}
                className="w-8 h-8 rounded-full bg-slate-950/65 border border-white/20 items-center justify-center"
                onPress={handleToggleFullscreen}
                activeOpacity={0.75}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                {isFullscreen ? (
                  <Minimize2 size={14} color="#FFFFFF" />
                ) : (
                  <Maximize2 size={14} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            </View>

            <View
              ref={barMeasureRef}
              collapsable={false}
              {...panResponder.panHandlers}
              className="h-7 justify-center w-full"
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
              <View
                className={`w-full bg-white/30 rounded-full overflow-hidden relative ${
                  isScrubbing ? 'h-2' : 'h-1.5'
                }`}
              >
                <View
                  className="absolute left-0 top-0 bottom-0 bg-primary rounded-full"
                  style={{ width: `${Math.round(progressRatio * 100)}%` }}
                />
              </View>
              <View
                className="absolute w-4 h-4 rounded-full bg-white border-2 border-primary"
                style={{
                  left: thumbLeft,
                  transform: [{ scale: isScrubbing ? 1.2 : 1 }],
                }}
              />
            </View>
          </View>
        </View>
      ) : null}

      {!isFullscreen && !showControls && !hasEnded && duration > 0 ? (
        <View pointerEvents="none" className="absolute bottom-0 left-0 right-0 h-1 bg-white/20 z-20">
          <View
            className="h-full bg-primary"
            style={{ width: `${Math.round(progressRatio * 100)}%` }}
          />
        </View>
      ) : null}
    </View>
  )
}
