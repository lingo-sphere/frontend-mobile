import { useEffect, useState } from 'react'
import { Image } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useVideoPlayer, VideoView } from 'expo-video'
import { useWritingImage } from '@/features/practice/hooks/use.writing.image'
import { Loading, Notice, Panel } from '@/features/practice/components/practice.ui'

function VideoAttachment({ url, isVi }: { url: string; isVi: boolean }) {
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
        error={isVi ? 'Không phát được video.' : 'Unable to play video.'}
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
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const media = useWritingImage(id),
    [failed, setFailed] = useState(false),
    [version, setVersion] = useState(0)
  return (
    <Panel>
      {media.error || failed ? (
        <Notice
          error={isVi ? 'Không tải được tệp đính kèm.' : 'Unable to load attachment.'}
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
          <VideoAttachment key={version} url={media.data} isVi={isVi} />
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
        <Notice error={isVi ? 'Tệp đính kèm chưa khả dụng.' : 'Attachment is not available.'} />
      )}
    </Panel>
  )
}
