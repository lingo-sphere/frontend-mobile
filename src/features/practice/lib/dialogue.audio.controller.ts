// Điều phối phát audio theo URI và hủy yêu cầu cũ khi dừng hoặc rời màn hình.
interface AudioDriver {
  pause: () => void
  replace: (source: { uri: string }) => void
  play: () => void
}

export function createDialogueAudioController(
  driver: AudioDriver,
  preparePlayback: () => Promise<void>,
) {
  let revision = 0
  function stop() {
    revision += 1
    try {
      driver.pause()
    } catch {
      return
    }
  }
  async function play(uri: string): Promise<boolean> {
    const request = ++revision
    try {
      driver.pause()
      await preparePlayback()
      if (request !== revision) return false
      driver.replace({ uri })
      driver.play()
      return true
    } catch (error) {
      if (request !== revision) return false
      throw error
    }
  }
  return { play, stop }
}
