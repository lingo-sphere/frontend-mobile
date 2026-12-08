// Đồng bộ cấu hình theo tài khoản, gộp thay đổi và tuần tự hóa lưu để loại bỏ phản hồi cũ.
import type { SettingsUiState } from '@/features/user/lib/user.settings'

export interface SettingsSnapshot {
  userId: string | null
  data: SettingsUiState | null
  status: 'idle' | 'loading' | 'ready' | 'error'
  saving: boolean
  refreshing: boolean
  error: string | null
}

export class SettingsController {
  private snapshot: SettingsSnapshot = {
    userId: null,
    data: null,
    status: 'idle',
    saving: false,
    refreshing: false,
    error: null,
  }
  private listeners = new Set<() => void>()
  private generation = 0
  private revision = 0
  private pending: Partial<SettingsUiState> = {}
  private confirmed: SettingsUiState | null = null
  private timer: ReturnType<typeof setTimeout> | null = null
  private loading: Promise<void> | null = null

  constructor(
    private readonly transport: {
      load: () => Promise<SettingsUiState>
      save: (patch: Partial<SettingsUiState>) => Promise<unknown>
      onSaved?: (patch: Partial<SettingsUiState>) => void
    },
  ) {}

  getSnapshot = () => this.snapshot
  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }
  private publish(patch: Partial<SettingsSnapshot>) {
    this.snapshot = { ...this.snapshot, ...patch }
    this.listeners.forEach((listener) => listener())
  }

  setAccount = (userId: string | null) => {
    if (userId === this.snapshot.userId) return
    this.generation++
    this.revision++
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
    this.pending = {}
    this.confirmed = null
    this.loading = null
    this.publish({
      userId,
      data: null,
      status: 'idle',
      saving: false,
      refreshing: false,
      error: null,
    })
  }

  load = (options?: { background?: boolean }): Promise<void> => {
    if (!this.snapshot.userId || this.snapshot.saving) return Promise.resolve()
    if (this.loading) return this.loading
    const isBackground = Boolean(options?.background && this.confirmed !== null)
    const generation = this.generation
    const revision = this.revision
    if (isBackground) {
      this.publish({ refreshing: true })
    } else {
      this.publish({ status: 'loading', error: null })
    }
    const task = this.transport
      .load()
      .then((data) => {
        if (generation !== this.generation || revision !== this.revision) return
        this.confirmed = data
        this.publish({ data, status: 'ready', refreshing: false, error: null })
      })
      .catch((error: unknown) => {
        if (generation === this.generation && revision === this.revision) {
          if (isBackground && this.confirmed) {
            this.publish({ refreshing: false })
            return
          }
          this.publish({
            status: 'error',
            refreshing: false,
            error:
              error instanceof Error ? error.message : 'Settings unavailable',
          })
        }
      })
      .finally(() => {
        if (generation === this.generation) this.loading = null
      })
    this.loading = task
    return task
  }

  update = (patch: Partial<SettingsUiState>) => {
    if (!this.snapshot.data || this.snapshot.status !== 'ready') return
    this.revision++
    this.pending = { ...this.pending, ...patch }
    const wasSaving = this.snapshot.saving
    this.publish({
      data: { ...this.snapshot.data, ...patch },
      saving: true,
      error: null,
    })
    if (!wasSaving)
      this.timer = setTimeout(() => {
        this.timer = null
        void this.flush(this.generation)
      }, 180)
  }

  flushPending = () => {
    if (!this.timer) return
    clearTimeout(this.timer)
    this.timer = null
    void this.flush(this.generation)
  }

  private async flush(generation: number): Promise<void> {
    while (
      generation === this.generation &&
      Object.keys(this.pending).length > 0
    ) {
      const patch = this.pending
      this.pending = {}
      try {
        await this.transport.save(patch)
        if (generation !== this.generation) return
        if (this.confirmed) this.confirmed = { ...this.confirmed, ...patch }
        this.transport.onSaved?.(patch)
        this.publish({
          data: this.confirmed ? { ...this.confirmed, ...this.pending } : null,
        })
      } catch (error: unknown) {
        if (generation !== this.generation) return
        this.pending = {}
        this.publish({
          data: this.confirmed,
          status: 'error',
          saving: false,
          error: error instanceof Error ? error.message : 'Settings not saved',
        })
        return
      }
    }
    if (generation === this.generation) this.publish({ saving: false })
  }
}
