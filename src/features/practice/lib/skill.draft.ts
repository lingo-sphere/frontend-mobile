import AsyncStorage from '@react-native-async-storage/async-storage'

// Serialize writes per account/session, including removal after a successful submit.
const queues = new Map<string, Promise<unknown>>()
export async function readSkillDraft<T>(key: string): Promise<T | undefined> {
  await queues.get(key)?.catch(() => undefined)
  const raw = await AsyncStorage.getItem(`skill-draft:${key}`)
  return raw ? (JSON.parse(raw) as T) : undefined
}
export function writeSkillDraft<T>(
  key: string,
  value: T | undefined,
): Promise<void> {
  const serialized = value === undefined ? undefined : JSON.stringify(value)
  const operation = (queues.get(key) || Promise.resolve())
    .catch(() => undefined)
    .then(() =>
      serialized === undefined
        ? AsyncStorage.removeItem(`skill-draft:${key}`)
        : AsyncStorage.setItem(`skill-draft:${key}`, serialized),
    )
  queues.set(key, operation)
  void operation
    .finally(() => {
      if (queues.get(key) === operation) queues.delete(key)
    })
    .catch(() => undefined)
  return operation
}
