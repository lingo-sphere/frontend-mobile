import { useEffect, useState } from 'react'
import { Image } from 'react-native'
import { useVideoPlayer, VideoView } from 'expo-video'
import { useWritingImage } from '@/features/practice/hooks/use-writing-image'
import { Loading, Notice, Panel } from '@/features/practice/components/practice-ui'

function VideoAttachment({ url }: { url: string }) {
  const player = useVideoPlayer(url),
    [error, setError] = useState(false)
  useEffect(() => {
    const sub = player.addListener('statusChange', (event) =>
      setError(event.status === 'error'),
    )
    return () => sub.remove()
  }, [player])
  if (error)
    return (
      <Notice
        error="Không phát được video."
        onRetry={() => {
          setError(false)
          void player.replaceAsync(url).catch(() => setError(true))
        }}
      />
    )
  return (
    <VideoView
      player={player}
      style={{ width: '100%', height: 240 }}
      nativeControls
      fullscreenOptions={{ enable: true }}
    />
  )
}
export function PracticeAttachment({
  id,
  kind,
  title,
}: {
  id: string
  kind?: string
  title: string
}) {
  const media = useWritingImage(id),
    [failed, setFailed] = useState(false),
    [version, setVersion] = useState(0)
  return (
    <Panel>
      {media.error || failed ? (
        <Notice
          error="Không tải được tệp đính kèm."
          onRetry={() => {
            setFailed(false)
            setVersion((n) => n + 1)
            void media.refetch()
          }}
        />
      ) : media.isPending ? (
        <Loading />
      ) : media.data ? (
        kind === 'VIDEO' ? (
          <VideoAttachment key={version} url={media.data} />
        ) : (
          <Image
            key={version}
            accessibilityLabel={title}
            source={{ uri: media.data }}
            resizeMode="contain"
            style={{ width: '100%', height: 240 }}
            onError={() => setFailed(true)}
          />
        )
      ) : (
        <Notice error="Tệp đính kèm chưa khả dụng." />
      )}
    </Panel>
  )
}
