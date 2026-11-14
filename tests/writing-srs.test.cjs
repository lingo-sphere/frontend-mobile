const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  ts = require('typescript')
function load(relative, stubs = {}) {
  const filename = path.resolve(__dirname, '../src', relative),
    exports = {}
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText
  vm.runInNewContext(
    source,
    {
      exports,
      Date,
      Promise,
      console,
      require: (name) => name in stubs ? stubs[name] : name.startsWith('.')
        ? load(path.relative(path.resolve(__dirname, '../src'), path.resolve(path.dirname(filename), name + '.ts')), stubs)
        : require(name),
    },
    { filename },
  )
  return exports
}
const types = load('features/practice/types/writing-practice.ts')
const helpers = load('features/practice/lib/writing-mobile.ts')
const schema = load('features/practice/types/writing-srs.ts')
const ID = '111111111111111111111111',
  date = new Date().toISOString()
const raw = (extra = {}) => ({
  _id: ID,
  user_id: 'learner',
  exercise_id: ID,
  content: 'She goes.',
  word_count: 2,
  status: 'COMPLETED',
  overall_score: 75,
  grading_version: 'writing-v2',
  grading_standard: 'TOEIC',
  raw_score: 3,
  max_score: 4,
  ai_evaluation: {
    criteria_scores: {},
    grammar_errors: [],
    actionable_tips: ['Use a specific time.'],
  },
  ...extra,
})

test('v4 submissions preserve a real task-gated zero and remain available to Writing statistics', () => {
  const input = raw({ grading_version: 'writing-v4', grading_standard: 'PRACTICAL', raw_score: 0, max_score: 100, overall_score: 0,
    ai_evaluation: { task_assessment: { outcome: 'OFF_TOPIC', reason: 'Bài không thực hiện nhiệm vụ.' }, score_policy: { pre_policy_score: 66, final_score: 0, applied_cap: 0 } } })
  const row = types.completedWritingSubmission(input)
  assert.equal(row.overall_score, 0)
  assert.equal(row.ai_evaluation.task_assessment.outcome, 'OFF_TOPIC')
  assert.equal(helpers.writingStats([row]).average_score, 0)
  assert.equal(helpers.writingScoreLabel(row), '0/100')
})
test('submission mapping preserves native score, SRS metadata, real zero, N/A and missing diagnostics', () => {
  const row = types.mapBackendToSubmission(
    raw({
      naturalness_score: 0,
      register_score: null,
      writing_srs_version: 1,
      writing_srs_summary: [{ outcome: 'APPLIED', credited: false }],
    }),
  )
  assert.equal(helpers.writingScoreLabel(row), '3/4')
  assert.equal(row.naturalness_score, 0)
  assert.equal(row.register_score, null)
  assert.equal(row.coherence_score, undefined)
  assert.equal(row.writing_srs_version, 1)
  assert.deepEqual(
    JSON.parse(JSON.stringify(row.ai_evaluation.improvement_tips)),
    ['Use a specific time.'],
  )
})
test('task mapping keeps zero limits, source email, standard and checklist', () => {
  const row = types.mapBackendToWritingExercise({
    _id: ID,
    title: 'Email',
    exercise_type: 'WRITE_EMAIL',
    grading_standard: 'TOEIC',
    source_text: 'Original email',
    task_requirements: ['Confirm time.'],
    min_words: 0,
    max_words: 0,
  })
  assert.equal(row.min_words, 0)
  assert.equal(row.max_words, 0)
  assert.equal(row.source_text, 'Original email')
  assert.equal(row.incoming_email.body, 'Original email')
  assert.equal(row.grading_standard, 'TOEIC')
  assert.equal(row.task_requirements[0], 'Confirm time.')
})
for (const patch of [
  { status: 'FAILED' },
  { overall_score: undefined },
  { raw_score: 5 },
  { max_score: 100 },
  { _id: 'local_1' },
  { ai_evaluation: null },
  { grading_standard: 'UNKNOWN' },
])
  test(`invalid completion ${JSON.stringify(
    patch,
  )} cannot become a local grade`, () => {
    assert.throws(() => types.completedWritingSubmission(raw(patch)))
  })
test('valid zero is accepted without inventing a fallback result', () => {
  assert.equal(
    types.completedWritingSubmission(raw({ overall_score: 0, raw_score: 0 }))
      .raw_score,
    0,
  )
})
test('recent statistics exclude TOEIC and legacy scores; absent skills remain null', () => {
  const old = types.mapBackendToSubmission(
      raw({ grading_version: undefined, overall_score: 95 }),
    ),
    toeic = types.mapBackendToSubmission(raw()),
    practice = types.mapBackendToSubmission(
      raw({
        grading_standard: 'PRACTICAL',
        raw_score: 50,
        max_score: 100,
        overall_score: 50,
        grammatical_accuracy_score: 0,
        register_score: null,
      }),
    )
  const stats = helpers.writingStats([old, toeic, practice])
  assert.equal(stats.average_score, 50)
  assert.equal(stats.average_grammar_accuracy, 0)
  assert.equal(stats.score_breakdown.register, null)
  assert.equal(helpers.writingStats([toeic]).average_score, null)
})
test('route IDs reject arrays and malformed values', () => {
  assert.equal(helpers.routeId(ID), ID)
  for (const input of [[ID], '../../id', '', undefined])
    assert.equal(helpers.routeId(input), null)
})
test('SRS response validation rejects fake empty lists and malformed sessions', () => {
  assert.equal(schema.writingSrsListSchema.safeParse([]).success, false)
  assert.equal(
    schema.writingSrsListSchema.safeParse({
      items: [],
      total: 0,
      page: 1,
      limit: 12,
      summary: { total: 0, due: 0, stable: 0, paused: 0 },
      contexts: [],
      pending_submissions: 0,
    }).success,
    true,
  )
  assert.equal(
    schema.writingReviewSessionSchema.safeParse({
      _id: ID,
      exercise_id: ID,
      mode: 'TRANSFER',
      assisted: false,
      expires_at: date,
      targets: [],
    }).success,
    false,
  )
  assert.equal(
    schema.writingReviewSessionSchema.safeParse({
      _id: ID,
      exercise_id: ID,
      mode: 'TRANSFER',
      assisted: true,
      can_submit: false,
      expires_at: date,
      targets: [],
    }).success,
    true,
  )
})
test('draft writes serialize and cannot resurrect content after successful submission', async () => {
  const entries = new Map(),
    calls = []
  let release
  const gate = new Promise((resolve) => {
    release = resolve
  })
  let first = true
  const storage = {
    getItem: async (key) => entries.get(key) || null,
    setItem: async (key, value) => {
      calls.push(value)
      if (first) {
        first = false
        await gate
      }
      entries.set(key, value)
    },
    removeItem: async (key) => {
      entries.delete(key)
    },
  }
  const store = new helpers.WritingDraftStore(storage, 'account:review'),
    one = store.save({ content: 'one', elapsed_seconds: 1, updated_at: date }),
    two = store.save({ content: 'two', elapsed_seconds: 2, updated_at: date }),
    clear = store.clear()
  await store.save({ content: 'late', elapsed_seconds: 3, updated_at: date })
  release()
  await Promise.all([one, two, clear])
  assert.equal(entries.size, 0)
  assert.equal(calls.length, 2)
})
test('draft survives reopen with the original idempotency key and elapsed time', async () => {
  const map = new Map(),
    storage = {
      getItem: async (key) => map.get(key) || null,
      setItem: async (key, value) => map.set(key, value),
      removeItem: async (key) => map.delete(key),
    },
    store = new helpers.WritingDraftStore(storage, 'user1:session')
  await store.save({
    content: 'Draft response',
    elapsed_seconds: 42,
    request_id: ID,
    request_content: 'Draft response',
    updated_at: date,
    auto_attempted: true,
  })
  const restored = await new helpers.WritingDraftStore(
    storage,
    'user1:session',
  ).load()
  assert.equal(restored.elapsed_seconds, 42)
  assert.equal(restored.request_id, ID)
  assert.equal(restored.auto_attempted, true)
  assert.equal(
    await new helpers.WritingDraftStore(storage, 'user2:session').load(),
    null,
  )
})
test('storage errors propagate so the UI cannot falsely report a saved draft', async () => {
  const store = new helpers.WritingDraftStore(
    {
      getItem: async () => '{invalid',
      setItem: async () => {
        throw new Error('disk full')
      },
      removeItem: async () => {},
    },
    'key',
  )
  await assert.rejects(() => store.load())
  await assert.rejects(
    () =>
      store.save({
        content: 'Keep on screen',
        elapsed_seconds: 1,
        updated_at: date,
      }),
    /disk full/,
  )
})
test('SRS service uses gateway identity and forwards the server-owned session/hint/pause contract', async () => {
  const calls = []
  const api = {
    get: async (url, params) => {
      calls.push({ url, params })
      return {
        _id: ID,
        exercise_id: ID,
        mode: 'TRANSFER',
        assisted: false,
        can_submit: true,
        expires_at: date,
        targets: [],
      }
    },
    post: async (url, body) => {
      calls.push({ url, body })
      if (url.endsWith('/start'))
        return { review_session_id: ID, exercise_id: ID }
      return {
        _id: ID,
        exercise_id: ID,
        mode: 'TRANSFER',
        assisted: true,
        can_submit: true,
        expires_at: date,
        targets: [],
      }
    },
    patch: async (url, body) => {
      calls.push({ url, body })
      return { success: true }
    },
  }
  const service = load('features/practice/services/writing-srs.service.ts', {
    '@/services/api.client': { api },
    '@/i18n/i18n.config': { default: { language: 'vi' } },
    '../types/writing-srs': schema,
  }).writingSrsService
  await service.start(ID, 'TRANSFER', ID)
  await service.session(ID)
  await service.hint(ID)
  await service.pause(ID, true)
  assert.equal(calls[0].body.mode, 'TRANSFER')
  assert.equal(calls[0].body.user_id, undefined)
  assert.ok(calls[2].url.endsWith('/sessions/' + ID + '/hint'))
  assert.equal(calls[3].body.paused, true)
})

test('Writing detail service rejects unavailable exercises and incomplete result envelopes', async () => {
  let response = []
  const service = load(
    'features/practice/services/writing-practice.service.ts',
    {
      '@/services/api.client': { api: { get: async () => response } },
      '@/i18n/i18n.config': { default: { language: 'vi' } },
      '@/config/api.config': {
        API_CONFIG: {
          ENDPOINTS: {
            PRACTICE: {
              WRITING_BY_ID: (id) => '/writing/' + id,
              WRITING_SUBMISSION_BY_ID: (id) => '/submissions/' + id,
            },
          },
        },
      },
      '../types/writing-practice': types,
    },
  ).writingPracticeService
  await assert.rejects(() => service.getWritingExerciseById(ID))
  response = { _id: ID, exercise_type: 'UNSUPPORTED_TYPE' }
  await assert.rejects(() => service.getWritingExerciseById(ID))
  response = { _id: ID, exercise_type: 'WRITE_EMAIL', title: 'Email' }
  assert.equal((await service.getWritingExerciseById(ID)).id, ID)
  response = raw({ status: 'PROCESSING' })
  await assert.rejects(() => service.getSubmissionById(ID))
  response = raw()
  assert.equal((await service.getSubmissionById(ID)).raw_score, 3)
})
