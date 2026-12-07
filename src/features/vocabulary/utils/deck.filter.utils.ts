// Tiện ích lọc theo người tạo và sắp xếp theo ngày tạo cho bộ thẻ từ vựng trên ứng dụng di động
import type { Deck } from '@/features/vocabulary/schemas/vocabulary.schema'

export type DeckDateSortOrder = 'NEWEST' | 'OLDEST'
export type MyDeckCreatorFilter = 'ALL' | 'MINE' | 'COMMUNITY' | 'SYSTEM'
export type CommunityDeckCreatorFilter = 'ALL' | 'MINE' | 'OTHERS'

export const FREE_MAX_OWNED_DECKS = 2
export const FREE_MAX_SAVED_DECKS = 3

export function isVocabularyVipUser(
  user?: { is_premium?: boolean | null; role?: string | null } | null,
): boolean {
  if (!user) return false
  const role = String(user.role || '').toUpperCase()
  return Boolean(
    user.is_premium ||
      ['ADMIN', 'SUPER_ADMIN', 'TEACHER', 'STAFF', 'CONTENT_CREATOR'].includes(role),
  )
}

export function extractDeckQuotaError(
  err: unknown,
): { code?: string; message?: string } | null {
  const errObj = err as {
    code?: string
    message?: string
    response?: { data?: { code?: string; message?: string | string[] } }
  }
  const code = errObj?.code || errObj?.response?.data?.code
  if (code === 'FREE_DECK_CREATE_LIMIT' || code === 'FREE_DECK_SAVE_LIMIT') {
    const rawMsg = errObj?.response?.data?.message ?? errObj?.message
    const msg = Array.isArray(rawMsg) ? rawMsg[0] : rawMsg
    return { code, message: msg }
  }
  return null
}

function getObjectIdTimestampMs(id?: string): number {
  if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) return 0
  return parseInt(id.slice(0, 8), 16) * 1000
}

export function getDeckCreatedTimestamp(deck: Deck): number {
  const rawDate = deck.created_at || deck.enrolled_at || deck.updated_at
  if (rawDate) {
    const parsed = Date.parse(rawDate)
    if (!Number.isNaN(parsed)) return parsed
  }
  return getObjectIdTimestampMs(deck._id || deck.id)
}

export function formatDeckCreatedDate(deck: Deck, isVietnamese: boolean): string | null {
  const ts = getDeckCreatedTimestamp(deck)
  if (!ts) return null
  return new Date(ts).toLocaleDateString(isVietnamese ? 'vi-VN' : 'en-US', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

export function isDeckOwnedByUser(deck: Deck, currentUserId?: string): boolean {
  if (!currentUserId) return false
  return Boolean(deck.creator_id && String(deck.creator_id) === currentUserId)
}

export function formatDeckTitleNoOrphan(title: string): string {
  const normalized = title.replace(/\s+/g, ' ').trim()
  const words = normalized.split(' ')
  if (words.length < 3) return normalized

  const lastTwoLength = words[words.length - 2].length + words[words.length - 1].length + 1
  if (lastTwoLength > 15) return normalized

  return `${words.slice(0, -2).join(' ')} ${words[words.length - 2]}\u00A0${words[words.length - 1]}`
}

export function sortDecksByCreatedAt(decks: Deck[], sortOrder: DeckDateSortOrder): Deck[] {
  return [...decks].sort((a, b) => {
    const diff = getDeckCreatedTimestamp(a) - getDeckCreatedTimestamp(b)
    return sortOrder === 'NEWEST' ? -diff : diff
  })
}

export function filterAndSortMyDecks(
  decks: Deck[],
  options: {
    creatorFilter: MyDeckCreatorFilter
    sortOrder: DeckDateSortOrder
    currentUserId?: string
  },
): Deck[] {
  const { creatorFilter, sortOrder, currentUserId } = options
  const filtered = decks.filter((deck) => {
    if (creatorFilter === 'ALL') return true
    const owned = isDeckOwnedByUser(deck, currentUserId)
    if (creatorFilter === 'MINE') return owned
    if (creatorFilter === 'SYSTEM') return deck.creator_type === 'SYSTEM'
    return (
      !owned &&
      (deck.creator_type === 'USER' || deck.creator_type === 'COMMUNITY_ORPHAN')
    )
  })
  return sortDecksByCreatedAt(filtered, sortOrder)
}

export function filterAndSortCommunityDecks(
  decks: Deck[],
  options: {
    creatorFilter: CommunityDeckCreatorFilter
    sortOrder: DeckDateSortOrder
    currentUserId?: string
  },
): Deck[] {
  const { creatorFilter, sortOrder, currentUserId } = options
  const filtered = decks.filter((deck) => {
    if (creatorFilter === 'ALL') return true
    const owned = isDeckOwnedByUser(deck, currentUserId)
    if (creatorFilter === 'MINE') return owned
    return !owned
  })
  return sortDecksByCreatedAt(filtered, sortOrder)
}
