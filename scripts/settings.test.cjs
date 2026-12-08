// Kiểm thử store và luồng cập nhật/phát âm với transport cô lập, không gọi API hoặc thiết bị thật.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')
const root = path.resolve(__dirname, '..')
const deferred = () => {
  let resolve, reject
  const promise = new Promise((yes, no) => { resolve = yes; reject = no })
  return { promise, resolve, reject }
}
const tick = () => new Promise((resolve) => setImmediate(resolve))
function load(file, dependencies = {}, globals = {}) {
  const module = { exports: {} }
  const code = ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  vm.runInNewContext(code, { module, exports: module.exports, setTimeout, clearTimeout,
    require: (name) => {
      if (!(name in dependencies)) throw new Error(`Unexpected dependency ${name}`)
      return dependencies[name]
    }, ...globals })
  return module.exports
}
const mapping = load('src/features/user/lib/user.settings.ts')
const values = {
  dailyGoal: 20, studyReminder: true, soundEffects: true, autoPlayAudio: true,
  pushEnabled: true, emailEnabled: true, examNotification: true, allNotificationsEnabled: true,
  reminderTime: '20:00', reminderDays: ['T2'], reminderTimezone: 'Asia/Ho_Chi_Minh',
}
function controller(transport = {}) {
  const scheduled = new Map()
  let id = 0
  const { SettingsController } = load('src/features/user/store/settings.controller.ts', {}, {
    setTimeout: (callback) => { scheduled.set(++id, callback); return id },
    clearTimeout: (key) => scheduled.delete(key),
  })
  const api = { load: async () => ({ ...values }), save: async () => ({}), ...transport }
  const store = new SettingsController(api)
  store.setAccount('account-a')
  return { store, flush: async () => { const work = [...scheduled.values()]; scheduled.clear(); work.forEach((fn) => fn()); await tick() } }
}

test('all standard and legacy custom goals round-trip without rounding', () => {
  for (const dailyGoal of [10, 20, 25, 30, 45, 60]) {
    const dto = { ...mapping.settingsToServer({ ...values, dailyGoal }), all_notifications_enabled: true }
    assert.equal(mapping.settingsFromServer(dto).dailyGoal, dailyGoal)
  }
})

test('unknown/malformed server data is not presented as saved defaults', () => {
  assert.throws(() => mapping.settingsFromServer({}), /Invalid daily goal/)
  assert.throws(() => mapping.settingsFromServer({ study_duration_minutes: 20 }), /Invalid setting/)
})

test('initial API failure leaves an explicit error and no fake saved configuration', async () => {
  const { store } = controller({ load: async () => { throw Error('offline') } })
  await store.load()
  assert.equal(store.getSnapshot().status, 'error')
  assert.equal(store.getSnapshot().data, null)
})

test('late GET from the previous account cannot overwrite the next account', async () => {
  const first = deferred(), second = deferred()
  let calls = 0
  const { store } = controller({ load: () => ++calls === 1 ? first.promise : second.promise })
  const old = store.load()
  store.setAccount('account-b')
  const current = store.load()
  second.resolve({ ...values, dailyGoal: 45 }); await current
  first.resolve({ ...values, dailyGoal: 10 }); await old
  assert.equal(store.getSnapshot().userId, 'account-b')
  assert.equal(store.getSnapshot().data.dailyGoal, 45)
})

test('rapid independent changes are merged into one save without losing a field', async () => {
  const calls = []
  const { store, flush } = controller({ save: async (patch) => { calls.push(patch) } })
  await store.load()
  store.update({ examNotification: false }); store.update({ autoPlayAudio: false }); store.update({ dailyGoal: 45 })
  await flush()
  assert.equal(calls.length, 1)
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0])), { examNotification: false, autoPlayAudio: false, dailyGoal: 45 })
  assert.equal(store.getSnapshot().saving, false)
})

test('PUT requests are serialized; the latest pending choice stays visible', async () => {
  const first = deferred(), second = deferred(), calls = []
  const { store, flush } = controller({ save: (patch) => { calls.push(patch); return calls.length === 1 ? first.promise : second.promise } })
  await store.load(); store.update({ dailyGoal: 30 }); await flush()
  store.update({ dailyGoal: 45 })
  assert.equal(calls.length, 1)
  assert.equal(store.getSnapshot().data.dailyGoal, 45)
  first.resolve({}); await tick()
  assert.equal(calls.length, 2)
  assert.equal(store.getSnapshot().data.dailyGoal, 45)
  second.resolve({}); await tick()
  assert.equal(store.getSnapshot().saving, false)
})

test('failed save requires reconciliation, retry restores actual server configuration', async () => {
  const { store, flush } = controller({ save: async () => { throw Error('offline') } })
  await store.load(); store.update({ dailyGoal: 45 }); await flush()
  assert.equal(store.getSnapshot().status, 'error')
  assert.equal(store.getSnapshot().data.dailyGoal, 20)
  await store.load()
  assert.equal(store.getSnapshot().status, 'ready')
  assert.equal(store.getSnapshot().data.dailyGoal, 20)
})

test('account switch discards unsent changes and ignores old PUT completion', async () => {
  const pending = deferred()
  const { store, flush } = controller({ save: () => pending.promise })
  await store.load(); store.update({ dailyGoal: 45 }); await flush()
  store.update({ soundEffects: false }); store.setAccount('account-b'); await store.load()
  pending.resolve({}); await tick(); await flush()
  assert.equal(store.getSnapshot().data.dailyGoal, 20)
  assert.equal(store.getSnapshot().data.soundEffects, true)
})

class MockApiRequestError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

function updateHarness({ native, ota = { status: 'up-to-date' } }) {
  const effects = [], toasts = [], otaPrompts = []
  let nativeCalls = 0, otaCalls = 0
  const i18n = { language: 'vi', t: (key) => key }
  const exports = load('src/components/ui/feedback/app.update.modal.tsx', {
    react: { useState: (value) => [typeof value === 'function' ? value() : value, () => {}], useEffect: (fn) => effects.push(fn), useSyncExternalStore: () => false },
    'react-native': { Platform: { OS: 'ios' }, Animated: { Value: class {} }, StyleSheet: { create: (value) => value } },
    'react-native-safe-area-context': { SafeAreaView: () => null },
    'react/jsx-runtime': {}, 'lucide-react-native': {},
    'react-i18next': { useTranslation: () => ({ t: i18n.t, i18n }) },
    '@/contexts/theme.context': { useTheme: () => ({ colors: {} }) },
    '@/lib/app.version': { getAppVersion: () => ({ version: '1.0.1' }) },
    '@/services/api.client': {
      ApiRequestError: MockApiRequestError,
      getErrorStatus: (error) => (error && typeof error.status === 'number' ? error.status : error?.response?.status),
    },
    axios: { isAxiosError: (error) => error?.isAxiosError === true },
    '@/services/system.service': { systemService: { getMobileAppVersion: async () => { nativeCalls++; return native() } } },
    '@/lib/version.utils': { isUpdateAvailable: (a, b) => a !== b, isMandatoryUpdate: () => false },
    '@/components/ui/feedback/feedback.service': { showToast: (value) => toasts.push(value) },
    '@/components/ui/feedback/ota.update.checker': {
      checkOtaUpdateManual: async () => { otaCalls++; return ota },
      promptOtaRestart: () => { otaPrompts.push('restart') },
    },
  })
  exports.AppUpdateModal(); effects[1]()
  return { ...exports, toasts, otaPrompts, calls: () => ({ nativeCalls, otaCalls }) }
}

test('native API failure never becomes latest-version success and skips OTA', async () => {
  const h = updateHarness({ native: () => { throw Error('API failure') } })
  await h.triggerManualUpdateCheck()
  assert.equal(h.toasts[0].type, 'error')
  assert.equal(h.toasts[0].title, 'systemSettings.versionApiError')
  assert.equal(h.calls().otaCalls, 0)
})

test('ApiRequestError 403 and network errors map to updateDenied and updateNetworkError', async () => {
  const denied = updateHarness({ native: () => { throw new MockApiRequestError('Forbidden', 403) } })
  await denied.triggerManualUpdateCheck()
  assert.equal(denied.toasts[0].title, 'systemSettings.updateDenied')

  const offline = updateHarness({ native: () => { throw new MockApiRequestError('Offline', undefined) } })
  await offline.triggerManualUpdateCheck()
  assert.equal(offline.toasts[0].title, 'systemSettings.updateNetworkError')
})

test('manual OTA check with downloaded update prompts restart instead of passive toast', async () => {
  const h = updateHarness({ native: () => ({ latest_version: '1.0.1', min_version: '1.0.1' }), ota: { status: 'downloaded' } })
  await h.triggerManualUpdateCheck()
  assert.equal(h.otaPrompts.length, 1)
  assert.equal(h.toasts.length, 0)
})

test('background refresh offline keeps ready state and confirmed settings intact', async () => {
  let calls = 0
  const { store } = controller({
    load: async () => {
      calls++
      if (calls === 1) return { ...values, dailyGoal: 30 }
      throw new Error('Offline')
    },
  })
  await store.load()
  assert.equal(store.getSnapshot().status, 'ready')
  await store.load({ background: true })
  assert.equal(store.getSnapshot().status, 'ready')
  assert.equal(store.getSnapshot().data.dailyGoal, 30)
})

test('unsupported and failed OTA checks never become latest-version success', async () => {
  for (const ota of [{ status: 'unsupported' }, { status: 'error', error: Error('OTA offline') }]) {
    const h = updateHarness({ native: () => ({ latest_version: '1.0.1', min_version: '1.0.1' }), ota })
    await h.triggerManualUpdateCheck()
    assert.notEqual(h.toasts[0].type, 'success')
  }
})

test('rapid update button presses share one native and OTA check', async () => {
  const result = deferred()
  const h = updateHarness({ native: () => result.promise })
  const work = [h.triggerManualUpdateCheck(), h.triggerManualUpdateCheck(), h.triggerManualUpdateCheck()]
  assert.equal(h.calls().nativeCalls, 1)
  result.resolve({ latest_version: '1.0.1', min_version: '1.0.1' }); await Promise.all(work)
  assert.equal(h.calls().otaCalls, 1)
  assert.equal(h.toasts[0].type, 'success')
})

function audioHarness() {
  const head = deferred(), effects = [], calls = []
  const player = { pause: () => calls.push('pause'), play: () => calls.push('play'), replace: () => calls.push('replace'), seekTo: async () => {} }
  const hook = load('src/lib/audio.playback.ts', {
    react: { useRef: (current) => ({ current }), useCallback: (fn) => fn, useEffect: (fn) => effects.push(fn) },
    'react-native': { Platform: { OS: 'web' } },
    'expo-audio': { useAudioPlayer: () => player, useAudioPlayerStatus: () => ({}) },
    '@/lib/media.utils': { resolveAudioUrl: (url) => url, buildPronunciationAudioUrl: (word) => `https://example.invalid/${word}` },
  }, { fetch: () => head.promise })
  return { audio: hook.useImperativeAudioPlayer(), head, calls }
}

test('autoplay off blocks pronunciation while the manual pronunciation button still works', async () => {
  const { audio, calls } = audioHarness()
  assert.equal(await audio.playPronunciation({ word: 'test', shouldPlay: () => false }), false)
  assert.equal(calls.includes('play'), false)
  assert.equal(await audio.playPronunciation({ word: 'test' }), true)
  assert.equal(calls.filter((value) => value === 'play').length, 1)
})

test('stopping pending pronunciation cancels late HEAD/audio resolution', async () => {
  const { audio, head, calls } = audioHarness()
  const pending = audio.playPronunciation({ word: 'test', audioUrl: 'https://example.invalid/pending.wav' })
  audio.stop(); head.resolve({ ok: true }); await pending
  assert.equal(calls.includes('play'), false)
})

function pushHarness({ granted = false, supported = true, token } = {}) {
  let account = 'account-a', permission = granted ? 'granted' : 'denied'
  const registrations = [], permissions = [], removals = []
  const h = load('src/features/notifications/store/push.registration.ts', {
    react: { useSyncExternalStore: (_subscribe, snapshot) => snapshot() },
    'react-native': { Platform: { OS: 'android', Version: 35 } },
    'expo-constants': { __esModule: true, default: { executionEnvironment: supported ? 'standalone' : 'storeClient', expoConfig: { extra: { eas: { projectId: 'test-project' } } } } },
    'expo-device': { isDevice: true }, 'expo-crypto': { randomUUID: () => 'isolated-device' },
    'expo-notifications': {
      getPermissionsAsync: async () => ({ status: permission, canAskAgain: true }),
      requestPermissionsAsync: async () => { permissions.push('requested'); return { status: permission, canAskAgain: true } },
      getExpoPushTokenAsync: async () => token ? token() : { data: 'isolated-token' },
    },
    '@/lib/storage': { storage: { get: async () => 'isolated-device', set: async () => {} } },
    '@/features/auth/store/auth.store': { useAuthStore: { getState: () => ({ user: { user_id: account }, isAuthenticated: true }) } },
    '@/features/notifications/services/notification.service': { notificationService: {
      registerDevice: async (payload) => { registrations.push(payload); return true },
      unregisterDevice: async (id) => { removals.push(id); return true },
    } },
    '@/features/user/store/settings.store': { settingsStore: { getSnapshot: () => ({ userId: account, status: 'ready', saving: false, data: values }) } },
    '@/lib/app.version': { getAppVersion: () => ({ version: '1.0.1' }) },
  })
  return { ...h, registrations, permissions, removals, setAccount: (value) => { account = value }, setPermission: (value) => { permission = value } }
}

test('push permission denial is visible and passive sync does not repeatedly prompt', async () => {
  const h = pushHarness()
  await h.syncPushRegistration()
  assert.equal(h.permissions.length, 0)
  assert.equal(h.registrations.length, 0)
  assert.equal(h.usePushRegistration().permission, 'denied')
  await h.syncPushRegistration(true)
  assert.equal(h.permissions.length, 1)
  assert.equal(h.usePushRegistration().status, 'disabled')
})

test('push rechecks OS permission and unregisters after permission is revoked', async () => {
  const h = pushHarness({ granted: true })
  await h.syncPushRegistration()
  assert.equal(h.registrations.length, 1)
  h.setPermission('denied'); await h.syncPushRegistration()
  assert.equal(h.removals.length, 1)
  assert.equal(h.usePushRegistration().status, 'disabled')
})

test('pending token registration cannot attach the old account to the next session', async () => {
  const token = deferred()
  const h = pushHarness({ granted: true, token: () => token.promise })
  const pending = h.syncPushRegistration(); await tick()
  h.setAccount('account-b'); h.syncPushRegistration()
  token.resolve({ data: 'isolated-token' }); await pending
  assert.equal(h.registrations.length, 1)
  assert.equal(h.registrations[0].expected_user_id, 'account-b')
})

test('Expo Go is reported as unsupported rather than push registered', async () => {
  const h = pushHarness({ supported: false, granted: true })
  await h.syncPushRegistration(true)
  assert.equal(h.registrations.length, 0)
  assert.equal(h.usePushRegistration().permission, 'unsupported')
})

test('effects obey their own toggle and stop in background without using the learning audio player', () => {
  const bus = load('src/lib/learning.sound.effects.ts')
  const effects = [], settingsListeners = [], events = []
  let enabled = false, active = 'active', background
  const player = { pause: () => events.push('pause'), play: () => events.push('play'), replace: () => events.push('replace'), seekTo: async () => { events.push('seekTo') } }
  const h = load('src/components/ui/feedback/learning.sound.effects.tsx', {
    react: { useEffect: (fn) => effects.push(fn), useRef: (current) => ({ current }) },
    'react-native': { AppState: { get currentState() { return active }, addEventListener: (_name, callback) => { background = callback; return { remove: () => {} } } } },
    'expo-audio': { useAudioPlayer: () => player, useAudioPlayerStatus: () => ({ isLoaded: true }) },
    '@/features/user/store/settings.store': { settingsStore: {
      getSnapshot: () => ({ status: 'ready', data: { soundEffects: enabled } }),
      subscribe: (fn) => { settingsListeners.push(fn); return () => {} },
    } },
    '@/lib/learning.sound.effects': bus,
    '@/assets/audio/answer.correct.wav': 1, '@/assets/audio/answer.incorrect.wav': 2,
  })
  h.LearningSoundEffects(); effects[0](); const cleanup = effects[1]()
  bus.playLearningSoundEffect('correct'); assert.equal(events.length, 0)
  enabled = true; bus.playLearningSoundEffect('correct'); effects[2]()
  assert.equal(events.filter((value) => value === 'play').length, 1)
  bus.playLearningSoundEffect('correct')
  assert.equal(events.filter((value) => value === 'play').length, 2)
  assert.equal(events.filter((value) => value === 'seekTo').length >= 1, true)
  enabled = false; settingsListeners.forEach((fn) => fn()); assert.equal(events.at(-1), 'pause')
  active = 'background'; background(active); bus.playLearningSoundEffect('incorrect')
  assert.equal(events.filter((value) => value === 'play').length, 2)
  cleanup()
})
