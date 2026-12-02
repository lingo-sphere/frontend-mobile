// Quản lý trạng thái hiển thị của hai nút nổi AI và Chat cộng đồng trên ứng dụng di động
import { useSyncExternalStore } from 'react'

export interface FloatingActionsState {
  isAiVisible: boolean
  isCommunityVisible: boolean
  hideAi: () => void
  hideCommunity: () => void
  restoreAll: () => void
}

const listeners = new Set<() => void>()

const notify = () => {
  listeners.forEach((listener) => listener())
}

let state: FloatingActionsState = {
  isAiVisible: true,
  isCommunityVisible: true,
  hideAi: () => {
    if (!state.isAiVisible) return
    state = { ...state, isAiVisible: false }
    notify()
  },
  hideCommunity: () => {
    if (!state.isCommunityVisible) return
    state = { ...state, isCommunityVisible: false }
    notify()
  },
  restoreAll: () => {
    if (state.isAiVisible && state.isCommunityVisible) return
    state = { ...state, isAiVisible: true, isCommunityVisible: true }
    notify()
  },
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const getState = () => state

interface FloatingActionsStoreHook {
  (): FloatingActionsState
  <U>(selector: (current: FloatingActionsState) => U): U
  getState: () => FloatingActionsState
}

function useFloatingActionsStoreBase(): FloatingActionsState
function useFloatingActionsStoreBase<U>(selector: (current: FloatingActionsState) => U): U
function useFloatingActionsStoreBase<U>(selector?: (current: FloatingActionsState) => U) {
  return useSyncExternalStore(
    subscribe,
    () => (selector ? selector(state) : state),
    () => (selector ? selector(state) : state),
  )
}

export const useFloatingActionsStore: FloatingActionsStoreHook = Object.assign(
  useFloatingActionsStoreBase,
  { getState },
)
