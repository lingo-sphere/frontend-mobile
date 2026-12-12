/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { resolve } = require('node:path')
const ts = require('typescript')

function runtime(file, exportName, args, mocks = {}, storage = new Map(), drafts = new Map()) {
  const cells = [], effects = [], intervals = new Map(), timeouts = new Map(), listeners = new Map()
  let cursor = 0, dirty = true, result, nextId = 1, now = Date.parse('2026-12-12T10:00:10Z')
  const same = (a, b) => a && b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]))
  const hooks = {
    useState(initial) {
      const index = cursor++
      if (!cells[index]) cells[index] = { value: typeof initial === 'function' ? initial() : initial }
      return [cells[index].value, update => {
        const next = typeof update === 'function' ? update(cells[index].value) : update
        if (!Object.is(cells[index].value, next)) { cells[index].value = next; dirty = true }
      }]
    },
    useLayoutEffect(fn, deps) { return hooks.useEffect(fn, deps) },
    useRef(initial) { const i = cursor++; return cells[i] ||= { current: initial } },
    useMemo(fn, deps) { const i = cursor++; if (!cells[i] || !same(cells[i].deps, deps)) cells[i] = { value: fn(), deps }; return cells[i].value },
    useCallback(fn, deps) { return hooks.useMemo(() => fn, deps) },
    useEffect(fn, deps) {
      const i = cursor++
      if (!cells[i] || !same(cells[i].deps, deps)) {
        const previous = cells[i]; cells[i] = { deps }
        effects.push(() => { previous?.cleanup?.(); cells[i].cleanup = fn() })
      }
    },
    useSyncExternalStore(subscribe, getSnapshot) {
      const [, notify] = hooks.useState(0)
      hooks.useEffect(() => subscribe(() => notify(n => n + 1)), [subscribe])
      return getSnapshot()
    },
  }
  const queryClient = { invalidateQueries: async () => {} }
  const authState = { user: { user_id: 'learner' } }
  const userStore = selector => selector(authState)
  userStore.getState = () => authState
  const browser = {
    addEventListener: (type, callback) => { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(callback) },
    removeEventListener: (type, callback) => listeners.get(type)?.delete(callback),
    dispatchEvent: event => listeners.get(event.type)?.forEach(fn => fn(event)),
  }
  const storageApi = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) }
  const bindings = { react: hooks, '@tanstack/react-query': { useQueryClient: () => queryClient },
    '@/features/auth/store/auth.store': { useAuthStore: userStore },
    '@/features/progress/utils/refresh.after.activity': { refreshAfterActivity() {} },
    '@/features/practice/lib/skill.draft': { readSkillDraft: async key => structuredClone(drafts.get(key)), writeSkillDraft: async (key, value) => drafts.set(key, structuredClone(value)) },
    '@/features/practice/keys/practice.keys': { practiceKeys: { all: ['practice'], mistakes: () => [], mistakesDue: () => [] } },
    '@/features/progress/keys/progress.keys': { progressKeys: { all: ['progress'] } },
    'react-native': { AppState: { addEventListener: (name, fn) => { browser.addEventListener(name, fn); return { remove: () => browser.removeEventListener(name, fn) } } } },
    'react-i18next': { useTranslation: () => ({ t: value => value }) },
    '@/features/practice/lib/reading.text': { readingText: value => value },
    '@/features/practice/lib/listening.text': { listeningText: value => value },
    '@/lib/learning.sound.effects': { playLearningSoundEffect() {} }, ...mocks }
  const environment = { window: browser, localStorage: storageApi, sessionStorage: storageApi,
    Date: class extends Date { static now() { return now } },
    setInterval: fn => { const id = nextId++; intervals.set(id, fn); return id }, clearInterval: id => intervals.delete(id),
    setTimeout: fn => { const id = nextId++; timeouts.set(id, fn); return id }, clearTimeout: id => timeouts.delete(id),
  }
  for (const name of ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout']) browser[name] = environment[name]
  function load(path) {
    const code = ts.transpileModule(readFileSync(resolve(__dirname, '../src', path), 'utf8'), {
      fileName: path,
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    }).outputText
    const loaded = { exports: {} }
    new Function('module', 'exports', 'require', ...Object.keys(environment), code)(loaded, loaded.exports,
      name => bindings[name] || require(name), ...Object.values(environment))
    return loaded.exports
  }
  bindings['@/features/practice/lib/listening.policy'] = load('features/practice/lib/listening.policy.ts')
  bindings['../lib/assessment.lifecycle'] = load('features/courses/lib/assessment.lifecycle.ts')
  const component = load(file)[exportName]
  const flush = async () => {
    for (let i = 0; i < 12; i++) {
      if (dirty) { dirty = false; cursor = 0; result = component(...args); effects.splice(0).forEach(fn => fn()) }
      await new Promise(resolve => setImmediate(resolve))
    }
    assert.equal(dirty, false, 'effects and external-store updates must settle')
  }
  return { flush, get result() { return result }, storage, drafts,
    appState(status) { listeners.get('change')?.forEach(fn => fn(status)) },
    async rerender() { dirty = true; await flush() },
    async advance(seconds) { now += seconds * 1000; const due = [...timeouts.values()]; timeouts.clear(); intervals.forEach(fn => fn()); due.forEach(fn => fn()); await flush() },
    unmount() { cells.forEach(cell => cell?.cleanup?.()); intervals.clear(); timeouts.clear() },
  }
}
const deferred = () => { let resolve, reject; const promise = new Promise((ok, fail) => { resolve = ok; reject = fail }); return { promise, resolve, reject } }

function loadPlain(path) {
  const code = ts.transpileModule(readFileSync(resolve(__dirname, '../src', path), 'utf8'), {
    fileName: path, compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText
  const loaded = { exports: {} }
  new Function('module', 'exports', 'require', code)(loaded, loaded.exports, require)
  return loaded.exports
}

test('course and Exam countdowns stay frozen when reopened or the app returns from background', async () => {
  let expires = 0
  const args = ['2026-12-12T10:30:00Z', false, () => { expires++ }, '2026-12-12T10:07:00Z']
  const view = runtime('features/courses/hooks/use.assessment.countdown.ts', 'useAssessmentCountdown', args)
  await view.flush(); assert.equal(view.result, 1380)
  await view.advance(3600); view.appState('active'); await view.flush()
  assert.equal(view.result, 1380); assert.equal(expires, 0); view.unmount()
})

test('a temporarily paused countdown resumes its original deadline and auto-submits only once', async () => {
  let expires = 0
  const args = ['2026-12-12T10:00:30Z', true, () => { expires++ }]
  const view = runtime('features/courses/hooks/use.assessment.countdown.ts', 'useAssessmentCountdown', args)
  await view.flush(); await view.advance(5); assert.equal(view.result, 15)
  args[1] = false; await view.rerender(); await view.advance(60)
  view.appState('active'); await view.flush(); assert.equal(view.result, 15); assert.equal(expires, 0)
  args[1] = true; await view.rerender(); assert.equal(view.result, 0); assert.equal(expires, 1)
  view.appState('active'); await view.advance(5); assert.equal(expires, 1); view.unmount()
})

test('teacher downgrades change academic results while keeping only this learner\'s previously unlocked chapters open', () => {
  const { isChapterLocked, isChapterPassed } = loadPlain('features/courses/lib/course.test.lock.ts')
  const chapters = [{ id: 'one', challenge_questions: [{}] }, { id: 'two', challenge_questions: [{}] }, { id: 'three' }]
  const progress = [{ module_id: 'one', status: 'IN_PROGRESS', challenge_taken: true, challenge_score: 30,
    next_chapter_unlocked_at: '2026-12-12T10:00:00Z' }, { module_id: 'two', status: 'IN_PROGRESS' }, { module_id: 'three', status: 'LOCKED' }]
  assert.equal(isChapterPassed(chapters[0], 0, progress), false)
  assert.equal(isChapterLocked(chapters, 1, progress, true), false)
  assert.equal(isChapterLocked(chapters, 2, progress, true), true)
  assert.equal(isChapterLocked(chapters, 1, [{ module_id: 'one', challenge_score: 30 }, { module_id: 'two', status: 'LOCKED' }], true), true)
  assert.equal(isChapterLocked(chapters, 1, progress, true, new Set(), { is_locked: true, locked_module_id: 'two' }), true)
})

test('legacy course handoffs stay in the AI flow and valid zero grades are complete', () => {
  const { skillStatusLabel, courseGradingNotice, areRequiredAssessmentSkillsGraded } = loadPlain('features/courses/lib/assessment.lifecycle.ts')
  for (const status of ['WAITING_TEACHER', 'REVIEW_REQUIRED', 'GRADING_FAILED']) {
    assert.match(skillStatusLabel(status, true), /AI/)
    assert.match(courseGradingNotice({ status, grading_error: 'AI đã chuyển giáo viên sau 5 phút' }, true), /AI đang chấm hoặc thử lại/)
  }
  assert.equal(areRequiredAssessmentSkillsGraded({ speaking: 'Speak' }, [{ skill: 'SPEAKING', status: 'AI_GRADED', final_score: 0 }]), true)
  assert.match(skillStatusLabel('TEACHER_GRADING', true), /Giáo viên/)
})

test('grade-adjustment notifications open the course and incomplete Exam scores never become final results', () => {
  const { resolveNotificationRoute } = loadPlain('features/notifications/lib/notification.route.ts')
  assert.equal(resolveNotificationRoute({ notification_type: 'COURSE_GRADE_ADJUSTED', source_id: 'submission', data: { course_id: 'course' } }), '/course/course')
  const { isSavedExamResultFinal } = loadPlain('features/toeic/lib/exam.submission.ts')
  assert.equal(isSavedExamResultFinal({ total_scaled_score: 0, attempt: { status: 'IN_PROGRESS', is_submitting: true } }), false)
  assert.equal(isSavedExamResultFinal({ status: 'IN_PROGRESS', total_scaled_score: 0 }), false)
  assert.equal(isSavedExamResultFinal({ status: 'SUBMITTED', total_scaled_score: 0 }), true)
  assert.equal(isSavedExamResultFinal({ attempt: { status: 'SUBMITTED', total_scaled_score: 500 } }), true)
})

test('Writing draft persistence retains the exact pending request and elapsed time for retries', async () => {
  const { WritingDraftStore } = loadPlain('features/practice/lib/writing.mobile.ts')
  const storage = new Map()
  const nativeStorage = { getItem: async key => storage.get(key) || null, setItem: async (key, value) => storage.set(key, value), removeItem: async key => storage.delete(key) }
  const store = new WritingDraftStore(nativeStorage, 'writing:learner:exercise')
  await store.save({ content: 'My essay', elapsed_seconds: 47, submission_pending: true, request_id: 'request', updated_at: '' })
  const reopened = await new WritingDraftStore(nativeStorage, 'writing:learner:exercise').load()
  assert.equal(reopened.elapsed_seconds, 47); assert.equal(reopened.submission_pending, true); assert.equal(reopened.request_id, 'request')
  assert.equal(await new WritingDraftStore(nativeStorage, 'writing:other:exercise').load(), null)
})

for (const kind of ['part1', 'part2', 'part3', 'part4', 'dictation']) {
  test(`Listening ${kind} freezes submission time through slow responses, retry, and reopening`, async () => {
    const response = deferred(), storage = new Map()
    const session = { id: 'session', kind, totalSeconds: 60, groups: [{ questions: [{ key: 'q' }], hasListened: true, blanks: [] }] }
    let progress = { revision: 0, answers: { q: 'A' }, current_index: 0, elapsed_seconds: 10, group_elapsed: { 0: 10 }, audio_position: 0, playback_speed: 1, status: 'OPEN' }
    let reply = response.promise
    const service = { get: async () => session, progress: async () => progress,
      save: async (kind, id, payload) => {
        assert.equal('submission_pending' in payload, false)
        progress = { ...payload, revision: payload.revision + 1 }; return progress
      }, submit: async (kind, id, answers, elapsed) => { assert.equal(elapsed, 15); assert.deepEqual(answers, { q: 'A' }); return reply } }
    const make = () => runtime('features/practice/hooks/use.listening.lifecycle.ts', 'useListeningLifecycle', [kind, 'session'], {
      '@/features/practice/services/listening.lifecycle.service': { listeningLifecycleService: service },
    }, storage, storage)
    let view = make(); await view.flush(); await view.advance(5)
    assert.equal(view.result.elapsedSeconds, 15)
    const pending = view.result.submit(); await view.flush(); await view.advance(60)
    assert.equal(view.result.elapsedSeconds, 15)
    response.reject(new Error('Response lost')); await pending; await view.flush(); await view.advance(60)
    assert.equal(view.result.elapsedSeconds, 15)
    view.unmount(); view = make(); await view.flush(); await view.advance(60)
    assert.equal(view.result.elapsedSeconds, 15)
    view.result.update({ answers: { q: 'B' } }); await view.flush()
    assert.deepEqual(view.result.draft.answers, { q: 'A' })
    reply = { score_percent: 100, correct_count: 1, total_time_seconds: 15 }
    await view.result.submit(); await view.flush(); await view.advance(60)
    assert.equal(view.result.result.total_time_seconds, 15)
    assert.equal(view.result.elapsedSeconds, 15)
    view.unmount()
  })
}

test('Reading freezes pending time and restores that time when the same submission is reopened', async () => {
  const response = deferred(), drafts = new Map()
  const session = { session_id: 'session', revision: 0, started_at: '2026-12-12T10:00:00Z', server_now: '2026-12-12T10:00:10Z', deadline_at: null, answers: {} }
  const passage = { _id: 'passage', questions: [{ _id: 'q1' }] }
  const make = () => runtime('features/practice/hooks/use.reading.session.ts', 'useReadingSession', [passage, session], {
    '@/features/practice/services/reading.practice.service': { readingPracticeService: { submitAttempt: () => response.promise } },
  }, new Map(), drafts)
  let view = make(); await view.flush(); await view.advance(5)
  assert.equal(view.result.elapsedTime, 15)
  const pending = view.result.submit(); await view.flush(); await view.advance(60)
  assert.equal(view.result.elapsedTime, 15)
  response.reject(new Error('No response')); await pending; await view.flush()
  view.unmount(); view = make(); await view.flush(); await view.advance(60)
  assert.equal(view.result.pending, true)
  assert.equal(view.result.elapsedTime, 15)
  view.unmount()
})

test('Grammar pauses while checking an answer and while its final submission is pending', async () => {
  const check = deferred(), submission = deferred()
  const session = { session_id: 'session', revision: 0, answers: { 0: 'answer' }, checked: {}, total_questions: 1, time_spent_seconds: 10 }
  const view = runtime('features/practice/hooks/use.grammar.session.ts', 'useGrammarSession', [session, 'learner'], {
    '@/features/practice/services/grammar.practice.service': { grammarPracticeService: {
      saveDraft: async () => ({ revision: 1 }), submitAnswer: () => check.promise, submitSession: () => submission.promise,
    } },
  })
  await view.flush(); await view.advance(1); assert.equal(view.result.seconds, 11)
  const checking = view.result.check(); await view.flush(); await view.advance(1)
  assert.equal(view.result.seconds, 11)
  check.resolve({ is_correct: true, user_answer: 'answer', revision: 1 }); await checking; await view.flush(); await view.advance(1)
  assert.equal(view.result.seconds, 12)
  const pending = view.result.submit(); await view.flush(); await view.advance(1)
  assert.equal(view.result.seconds, 12)
  submission.reject(new Error('No response')); await pending; await view.flush(); await view.advance(1)
  assert.equal(view.result.seconds, 12)
  view.unmount()
})

