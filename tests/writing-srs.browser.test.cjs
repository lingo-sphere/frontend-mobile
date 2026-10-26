const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const url = process.env.WRITING_MOBILE_URL
let browser
before(async () => {
  if (!url) return
  const { chromium } = require(process.env.WRITING_PLAYWRIGHT_MODULE ||
    'playwright')
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.WRITING_BROWSER_EXECUTABLE,
  })
})
after(async () => {
  await browser?.close()
})
const USER = {
  user_id: 'learner',
  email: 'writing@example.test',
  role: 'STUDENT',
  full_name: 'Writing learner',
  status: 'ACTIVE',
}
const EX = '111111111111111111111111',
  REVIEW = '222222222222222222222222',
  SUB = '333333333333333333333333'
const target = (index, kind = 'GRAMMAR') => ({
  _id: (index + 10).toString(16).padStart(24, '0'),
  content_id: `GRAMMAR:TARGET_${index}`,
  status: 'PENDING',
  due_at: new Date(Date.now() - 86400000).toISOString(),
  interval_days: 1,
  writing: {
    kind,
    label:
      kind === 'VOCABULARY'
        ? 'Thảo luận công việc'
        : `Hòa hợp chủ ngữ ${index}`,
    label_en: `Subject agreement ${index}`,
    state: 'NEEDS_PRACTICE',
    original: 'She go to work.',
    corrected: 'She goes to work.',
    explanation: 'Chủ ngữ số ít cần động từ phù hợp.',
    error_count: 2,
    applied_count: 0,
    independent_successes: 0,
    last_exercise_title: 'Routine',
    last_submission_id: SUB,
    last_observed_at: new Date().toISOString(),
    context_stats: [
      {
        context_id: EX,
        name: 'Công việc',
        name_en: 'Work',
        errors: 2,
        applications: 0,
        independent_successes: 0,
      },
    ],
  },
})
async function fixture(options = {}) {
  const context = await browser.newContext({
    viewport: { width: 430, height: 900 },
  })
  await context.addInitScript((language) => {
    localStorage.setItem('i18nextLng', language)
  }, options.language || 'vi')
  const page = await context.newPage()
  page.setDefaultTimeout(20000)
  const state = {
    rows: options.empty
      ? []
      : Array.from({ length: 15 }, (_, i) =>
          target(i, i === 1 ? 'VOCABULARY' : 'GRAMMAR'),
        ),
    failList: false,
    failPause: false,
    failSubmit: false,
    failHint: false,
    pending: 0,
    failSync: false,
    expired: false,
    noCandidate: false,
    assisted: false,
    attempts: [],
    calls: [],
    ...options,
  }
  const exercise = {
    _id: EX,
    title: 'New work routine',
    exercise_type: options.picture
      ? 'DESCRIBE_PICTURE'
      : options.toeic
      ? 'WRITE_EMAIL'
      : 'EXPRESS_OPINION',
    prompt_image_id: options.picture ? EX : undefined,
    grading_standard: options.toeic ? 'TOEIC' : 'PRACTICAL',
    cefr_level: 'B1',
    prompt_text: 'Describe her work routine.',
    min_words: 0,
    max_words: 0,
    status: 'PUBLISHED',
  }
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const respond = (route, data) =>
    route.fulfill({ contentType: 'application/json', json: { data } })
  await page.route('**/*', async (route) => {
    const req = route.request(),
      parsed = new URL(req.url()),
      path = parsed.pathname
    if (path.includes('/media/stream/'))
      return route.fulfill({
        status: state.failImage ? 503 : 200,
        contentType: 'image/png',
        body: state.failImage
          ? Buffer.from('Image unavailable')
          : Buffer.from(
              'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
              'base64',
            ),
      })
    if (
      !['fetch', 'xhr'].includes(req.resourceType()) ||
      path.includes('/_next/') ||
      req.headers()['rsc']
    )
      return route.continue()
    let body
    try {
      body = req.postDataJSON()
    } catch {}
    state.calls.push({
      path,
      body,
      method: req.method(),
      params: Object.fromEntries(parsed.searchParams),
    })
    const ok = (data) => respond(route, data),
      fail = (message) =>
        route.fulfill({
          status: 503,
          contentType: 'application/json',
          json: { message },
        })
    if (path.endsWith('/ai/quota'))
      return ok({
        is_premium: false,
        chat: { remaining: 5, limit: 5, used: 0 },
        speaking: { remaining: 5 },
        writing: { remaining: 5 },
      })
    if (path.endsWith('/auth/login'))
      return ok({
        user: USER,
        access_token: 'fixture',
        refresh_token: 'fixture-refresh',
      })
    if (path.endsWith('/auth/me')) return ok(USER)
    if (path.endsWith('/media/files/' + EX))
      return ok({ storage_key: 'practice/writing/fixture.png' })
    if (path.includes('/profile'))
      return ok({ profile: USER, is_premium: false })
    if (path.endsWith('/writing/srs/sync')) {
      if (state.failSync) return fail('Sync unavailable')
      state.pending = 0
      return ok({ processed: 3, remaining: 0, retry_needed: false })
    }
    if (path.endsWith('/writing/srs')) {
      if (state.failList) return fail('Review list unavailable')
      let rows = state.rows
      const p = parsed.searchParams,
        status = p.get('status') || 'DUE'
      if (status === 'DUE')
        rows = rows.filter(
          (row) =>
            row.status === 'PENDING' && new Date(row.due_at) <= new Date(),
        )
      if (status === 'PAUSED')
        rows = rows.filter((row) => row.status === 'PAUSED')
      if (status === 'STABLE')
        rows = rows.filter((row) => row.writing.state === 'STABLE')
      if (p.get('kind'))
        rows = rows.filter((row) => row.writing.kind === p.get('kind'))
      if (p.get('search'))
        rows = rows.filter((row) => row.writing.label.includes(p.get('search')))
      const pageNo = Number(p.get('page') || 1),
        total = rows.length
      return ok({
        items: rows.slice((pageNo - 1) * 12, pageNo * 12),
        total,
        page: pageNo,
        limit: 12,
        summary: {
          total: state.rows.length,
          due: state.rows.filter((row) => row.status === 'PENDING').length,
          stable: 0,
          paused: state.rows.filter((row) => row.status === 'PAUSED').length,
        },
        contexts: state.rows.length
          ? [
              {
                _id: EX,
                name: 'Công việc',
                name_en: 'Work',
                errors: 2,
                applications: 0,
                independent_successes: 0,
              },
            ]
          : [],
        pending_submissions: state.pending,
      })
    }
    if (path.includes('/writing/srs/targets/')) {
      const id = path.split('/targets/')[1].split('/')[0],
        item = state.rows.find((row) => row._id === id)
      if (path.endsWith('/pause')) {
        if (state.failPause) return fail('Pause unavailable')
        item.status = body.paused ? 'PAUSED' : 'PENDING'
        return ok({ success: true })
      }
      if (path.endsWith('/start'))
        return ok({ review_session_id: REVIEW, exercise_id: EX })
      return ok({
        item,
        can_rewrite: !state.noCandidate,
        candidates: state.noCandidate
          ? []
          : [
              {
                id: EX,
                title: 'New work routine',
                exercise_type: 'EXPRESS_OPINION',
                cefr_level: 'B1',
                match: 'CONTEXT',
              },
            ],
        history: [
          {
            submission_id: SUB,
            exercise_id: EX,
            created_at: new Date().toISOString(),
            observations: [
              {
                key: item.content_id,
                outcome: 'ERROR',
                explanation: item.writing.explanation,
                evidence: [item.writing.original],
                credited: false,
                reason: 'ERROR',
              },
            ],
          },
        ],
      })
    }
    if (path.includes('/writing/srs/sessions/')) {
      if (state.expired)
        return route.fulfill({
          status: 404,
          contentType: 'application/json',
          json: { message: 'Lượt ôn đã hết hạn' },
        })
      if (path.endsWith('/hint')) {
        if (state.failHint) return fail('Hint unavailable')
        state.assisted = true
      }
      return ok({
        _id: REVIEW,
        exercise_id: EX,
        mode: 'TRANSFER',
        assisted: state.assisted,
        can_submit: true,
        expires_at: new Date(Date.now() + 86400000).toISOString(),
        targets: [
          {
            id: state.rows[0]._id,
            key: 'GRAMMAR:SUBJECT_VERB_AGREEMENT',
            kind: 'GRAMMAR',
            label: 'Hòa hợp chủ ngữ và động từ',
            label_en: 'Subject–verb agreement',
            ...(state.assisted
              ? {
                  original: 'She go',
                  corrected: 'She goes',
                  explanation: 'Chủ ngữ số ít cần động từ phù hợp.',
                }
              : {}),
          },
        ],
      })
    }
    if (path.endsWith('/writing/submissions/submit')) {
      state.attempts.push(body)
      if (state.failSubmit) return fail('Grading unavailable')
      const scores = Object.fromEntries(
        [
          'task_achievement',
          'grammatical_accuracy',
          'lexical_resource',
          'coherence',
          'naturalness',
          'register',
        ].map((key) => [`${key}_score`, 80]),
      )
      return ok({
        _id: SUB,
        user_id: USER.user_id,
        exercise_id: EX,
        content: body.user_content,
        overall_score: 80,
        raw_score: options.toeic ? 3 : 80,
        max_score: options.toeic ? 4 : 100,
        grading_version: 'writing-v2',
        grading_standard: options.toeic ? 'TOEIC' : 'PRACTICAL',
        status: 'COMPLETED',
        word_count: 5,
        created_at: new Date().toISOString(),
        writing_srs_version: 1,
        writing_srs_summary: [
          {
            key: 'GRAMMAR:SUBJECT_VERB_AGREEMENT',
            outcome: 'APPLIED',
            credited: !state.assisted,
            reason: state.assisted ? 'ASSISTED' : 'INDEPENDENT_TRANSFER',
          },
        ],
        ...scores,
        register_score: null,
        ai_evaluation: {
          score_reason: 'Bài viết rõ.',
          grammar_errors: [],
          improved_version: body.user_content,
        },
      })
    }
    if (path.endsWith('/writing/submissions/my'))
      return ok({ items: [], score_groups: [] })
    if (path.endsWith('/writing/exercises')) return ok([exercise])
    if (path.endsWith(`/writing/exercises/${EX}`)) return ok(exercise)
    if (path.includes('/recommendations')) return ok({ recommendations: [] })
    return ok([])
  })
  const navigate = async (path) => {
    await page.evaluate((path) => {
      history.pushState({}, '', path)
      window.dispatchEvent(new PopStateEvent('popstate'))
    }, path)
  }
  const login = async () => {
    await page.goto(`${url}/login`)
    await page.getByPlaceholder('name@example.com').fill('writing@example.test')
    await page.getByPlaceholder('••••••••').fill('fixture-password')
    await page
      .getByText(options.language === 'en' ? 'Login' : 'Đăng nhập', {
        exact: true,
      })
      .last()
      .click()
    await page.waitForURL(
      (current) => current.pathname === '/' || current.pathname === '/home',
    )
  }
  return {
    context,
    page,
    state,
    errors,
    navigate,
    login,
    open: async () => {
      await login()
      await navigate('/practice/mistakes?section=WRITING')
      await page
        .getByRole('heading', {
          name:
            options.language === 'en'
              ? 'Writing review by error and context'
              : 'Ôn Writing theo lỗi và ngữ cảnh',
          exact: true,
        })
        .waitFor()
    },
  }
}

const browserTest = (name, fn) => test(name, { skip: !url }, fn)
browserTest(
  'mobile picture task resolves media ID and blocks grading until failed image is reloaded',
  async () => {
    const f = await fixture({ picture: true, failImage: true })
    try {
      await f.open()
      await f.page
        .getByRole('button', { name: 'Chi tiết & luyện lại', exact: true })
        .first()
        .click()
      await f.page
        .getByRole('button', { name: 'Viết bài mới', exact: true })
        .click()
      await f.page
        .getByLabel('Nội dung bài viết', { exact: true })
        .fill('A woman is working.')
      await f.page
        .getByRole('button', { name: 'Tải lại ảnh', exact: true })
        .waitFor()
      assert.equal(
        await f.page
          .getByRole('button', { name: 'Nộp bài & chấm điểm', exact: true })
          .isDisabled(),
        true,
      )
      f.state.failImage = false
      await f.page
        .getByRole('button', { name: 'Tải lại ảnh', exact: true })
        .click()
      await f.page.waitForFunction(
        () =>
          document
            .querySelector('[aria-label="Nộp bài & chấm điểm"]')
            ?.getAttribute('aria-disabled') !== 'true',
      )
      assert.equal(
        await f.page
          .getByRole('button', { name: 'Nộp bài & chấm điểm', exact: true })
          .isDisabled(),
        false,
      )
      assert.ok(
        f.state.calls.some((row) => row.path.endsWith('/media/files/' + EX)),
      )
      assert.deepEqual(f.errors, [])
    } finally {
      await f.context.close()
    }
  },
)
browserTest(
  'mobile pause failure is recoverable and missing candidates cannot start a fake review',
  async () => {
    const f = await fixture({ noCandidate: true })
    try {
      await f.open()
      f.state.failPause = true
      await f.page
        .getByRole('button', { name: 'Tạm dừng ôn', exact: true })
        .first()
        .click()
      await f.page
        .getByRole('alert')
        .filter({ hasText: 'Pause unavailable' })
        .waitFor()
      assert.equal(f.state.rows[0].status, 'PENDING')
      f.state.failPause = false
      await f.page
        .getByRole('button', { name: 'Tạm dừng ôn', exact: true })
        .first()
        .click()
      await f.page
        .getByRole('heading', { name: 'Hòa hợp chủ ngữ 0', exact: true })
        .waitFor({ state: 'hidden' })
      await f.page
        .getByRole('button', { name: 'Tạm dừng', exact: true })
        .click()
      await f.page
        .getByRole('button', { name: 'Tiếp tục ôn', exact: true })
        .click()
      await f.page.getByRole('button', { name: 'Đến hạn', exact: true }).click()
      await f.page
        .getByRole('button', { name: 'Chi tiết & luyện lại', exact: true })
        .first()
        .click()
      await f.page
        .getByText('Chưa có bài khác phù hợp trong ngân hàng.', {
          exact: false,
        })
        .waitFor()
      assert.equal(
        await f.page
          .getByRole('button', { name: 'Sửa lại bài gốc', exact: true })
          .isDisabled(),
        true,
      )
      assert.equal(
        await f.page
          .getByRole('button', { name: 'Viết bài mới', exact: true })
          .count(),
        0,
      )
      assert.deepEqual(f.errors, [])
    } finally {
      await f.context.close()
    }
  },
)
browserTest(
  'mobile shows native TOEIC task score and N/A diagnostics',
  async () => {
    const f = await fixture({ toeic: true })
    try {
      await f.open()
      await f.page
        .getByRole('button', { name: 'Chi tiết & luyện lại', exact: true })
        .first()
        .click()
      await f.page
        .getByRole('button', { name: 'Viết bài mới', exact: true })
        .click()
      await f.page
        .getByLabel('Nội dung bài viết', { exact: true })
        .fill('Thank you for your message. I can meet on Monday.')
      await f.page
        .getByRole('button', { name: 'Nộp bài & chấm điểm', exact: true })
        .click()
      await f.page.getByLabel('Điểm bài viết', { exact: true }).waitFor()
      assert.equal(
        await f.page.getByLabel('Điểm bài viết').textContent(),
        '3/4',
      )
      await f.page.getByText('Không áp dụng', { exact: true }).waitFor()
      await f.page
        .getByText('Không phải điểm TOEIC Writing toàn bài thi 0–200.', {
          exact: true,
        })
        .waitFor()
      assert.deepEqual(f.errors, [])
    } finally {
      await f.context.close()
    }
  },
)
browserTest(
  'mobile English notebook and detail fit a narrow viewport',
  async () => {
    const f = await fixture({ language: 'en' })
    try {
      await f.page.setViewportSize({ width: 360, height: 800 })
      await f.open()
      await f.page
        .getByRole('heading', { name: 'Subject agreement 0', exact: true })
        .waitFor()
      await f.page
        .getByRole('button', { name: 'Filter context', exact: true })
        .click()
      await f.page.getByRole('button', { name: 'Work', exact: true }).click()
      await f.page
        .getByRole('heading', { name: 'Choose a context', exact: true })
        .waitFor({ state: 'hidden' })
      await f.page
        .getByRole('button', { name: 'Details & practice', exact: true })
        .first()
        .click()
      await f.page.getByText('Recent evidence', { exact: true }).waitFor()
      await f.page.waitForFunction(() => {
        const close = document.querySelector('[aria-label="Close details"]')
        return close && close.getBoundingClientRect().top < 100
      })
      assert.ok(
        await f.page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      )
      if (process.env.WRITING_MOBILE_SCREENSHOT)
        await f.page.screenshot({
          path: process.env.WRITING_MOBILE_SCREENSHOT,
          fullPage: true,
          animations: 'disabled',
        })
      assert.deepEqual(f.errors, [])
    } finally {
      await f.context.close()
    }
  },
)
browserTest(
  'mobile Writing notebook renders actual targets, context filters and pagination',
  async () => {
    const f = await fixture()
    try {
      await f.open()
      await f.page
        .getByRole('heading', { name: 'Hòa hợp chủ ngữ 0', exact: true })
        .waitFor()
      await f.page.getByRole('button', { name: 'Sau', exact: true }).click()
      await f.page
        .getByRole('heading', { name: 'Hòa hợp chủ ngữ 12', exact: true })
        .waitFor()
      await f.page
        .getByRole('button', { name: 'Từ và cụm từ', exact: true })
        .click()
      await f.page
        .getByRole('heading', { name: 'Thảo luận công việc', exact: true })
        .waitFor()
      assert.ok(f.page.url().includes('w_page=1'))
      await f.page
        .getByRole('button', { name: 'Lọc ngữ cảnh', exact: true })
        .click()
      await f.page
        .getByRole('button', { name: 'Công việc', exact: true })
        .click()
      assert.ok(f.page.url().includes('w_context=' + EX))
      await f.page
        .getByRole('button', { name: 'Chi tiết & luyện lại', exact: true })
        .click()
      await f.page
        .getByText('Lịch sử bằng chứng gần đây', { exact: true })
        .waitFor()
      await f.page
        .getByText('She goes to work.', { exact: false })
        .first()
        .waitFor()
      assert.deepEqual(f.errors, [])
    } finally {
      await f.context.close()
    }
  },
)
browserTest(
  'mobile transfer records hints and preserves failed grades for an idempotent retry',
  async () => {
    const f = await fixture()
    try {
      await f.open()
      await f.page
        .getByRole('button', { name: 'Chi tiết & luyện lại', exact: true })
        .first()
        .click()
      await f.page
        .getByRole('button', { name: 'Viết bài mới', exact: true })
        .click()
      await f.page
        .getByLabel('Nội dung bài viết', { exact: true })
        .fill('She goes to work every day.')
      await f.page
        .getByRole('button', {
          name: 'Xem gợi ý · ghi nhận có hỗ trợ',
          exact: true,
        })
        .click()
      await f.page.getByText('She go → She goes', { exact: true }).waitFor()
      f.state.failSubmit = true
      await f.page
        .getByRole('button', { name: 'Nộp bài & chấm điểm', exact: true })
        .click()
      await f.page
        .getByRole('alert')
        .filter({ hasText: 'Grading unavailable' })
        .waitFor()
      assert.equal(
        await f.page.getByLabel('Nội dung bài viết').inputValue(),
        'She goes to work every day.',
      )
      assert.equal(
        await f.page.getByText('Kết quả Writing', { exact: true }).count(),
        0,
      )
      f.state.failSubmit = false
      await f.page
        .getByRole('button', { name: 'Nộp bài & chấm điểm', exact: true })
        .click()
      await f.page.getByText('Kết quả Writing', { exact: true }).waitFor()
      assert.equal(f.state.attempts.length, 2)
      assert.equal(
        f.state.attempts[0].request_id,
        f.state.attempts[1].request_id,
      )
      assert.equal(f.state.attempts[1].review_session_id, REVIEW)
      assert.equal(f.state.assisted, true)
      assert.deepEqual(f.errors, [])
    } finally {
      await f.context.close()
    }
  },
)
browserTest(
  'mobile device draft survives review exit and reopening',
  async () => {
    const f = await fixture()
    try {
      await f.open()
      await f.navigate('/practice/writing-review?review_session=' + REVIEW)
      await f.page
        .getByLabel('Nội dung bài viết', { exact: true })
        .fill('Keep my real response.')
      await f.page
        .getByRole('button', { name: 'Lưu bản nháp', exact: true })
        .click()
      await f.page
        .getByText('Đã lưu bản nháp trên thiết bị theo tài khoản.', {
          exact: true,
        })
        .waitFor()
      await f.navigate('/practice/mistakes?section=WRITING')
      await f.page
        .getByRole('heading', { name: 'Hòa hợp chủ ngữ 0', exact: true })
        .waitFor()
      await f.navigate('/practice/writing-review?review_session=' + REVIEW)
      await f.page.getByLabel('Nội dung bài viết', { exact: true }).waitFor()
      assert.equal(
        await f.page.getByLabel('Nội dung bài viết').inputValue(),
        'Keep my real response.',
      )
      assert.deepEqual(f.errors, [])
    } finally {
      await f.context.close()
    }
  },
)
browserTest(
  'mobile expired session cannot submit a fabricated grade',
  async () => {
    const f = await fixture({ expired: true })
    try {
      await f.open()
      await f.navigate('/practice/writing-review?review_session=' + REVIEW)
      await f.page
        .getByRole('alert')
        .filter({ hasText: 'Lượt ôn đã hết hạn' })
        .waitFor()
      assert.equal(
        await f.page
          .getByRole('button', { name: 'Nộp bài & chấm điểm', exact: true })
          .count(),
        0,
      )
      assert.equal(f.state.attempts.length, 0)
      assert.deepEqual(f.errors, [])
    } finally {
      await f.context.close()
    }
  },
)
browserTest(
  'mobile list errors, sync failures and empty state stay honest',
  async () => {
    const f = await fixture({ failList: true, pending: 3, failSync: true })
    try {
      await f.open()
      await f.page
        .getByRole('alert')
        .filter({ hasText: 'Review list unavailable' })
        .waitFor()
      f.state.failList = false
      await f.page.getByRole('button', { name: 'Thử lại', exact: true }).click()
      await f.page
        .getByRole('alert')
        .filter({ hasText: 'Sync unavailable' })
        .waitFor()
      f.state.failSync = false
      await f.page
        .getByRole('button', { name: 'Đồng bộ tiếp', exact: true })
        .click()
      await f.page
        .getByRole('button', { name: 'Đồng bộ tiếp', exact: true })
        .waitFor({ state: 'hidden' })
      assert.equal(f.state.attempts.length, 0)
      assert.deepEqual(f.errors, [])
    } finally {
      await f.context.close()
    }
    const empty = await fixture({ empty: true })
    try {
      await empty.open()
      await empty.page
        .getByText('Chưa có lỗi Writing cần theo dõi', { exact: true })
        .waitFor()
      assert.deepEqual(empty.errors, [])
    } finally {
      await empty.context.close()
    }
  },
)
