// Phát sự kiện âm thanh phản hồi bài tập, tách biệt audio bài học và phát âm thủ công.
export type LearningSoundEffect = 'correct' | 'incorrect'
const listeners = new Set<(effect: LearningSoundEffect) => void>()
export function playLearningSoundEffect(effect: LearningSoundEffect) {
  listeners.forEach((listener) => listener(effect))
}
export function subscribeLearningSoundEffects(
  listener: (effect: LearningSoundEffect) => void,
) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
