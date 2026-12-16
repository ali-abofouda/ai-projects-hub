import { ref } from 'vue'

export interface BookmarkItem {
  path: string
  title: string
  section: string
  savedAt: number
}

const STORAGE_KEY = 'aie-bookmarks-v1'
const bookmarks = ref<BookmarkItem[]>([])
let initialized = false

function loadBookmarks() {
  if (initialized || typeof window === 'undefined') return
  initialized = true
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        bookmarks.value = parsed
      }
    }
  } catch {
    bookmarks.value = []
  }
}

function persistBookmarks() {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bookmarks.value))
  } catch {
    // ignore storage quota errors
  }
}

export function useBookmarks() {
  loadBookmarks()

  function isBookmarked(path: string): boolean {
    return bookmarks.value.some((item) => item.path === path)
  }

  function toggleBookmark(item: Omit<BookmarkItem, 'savedAt'>) {
    loadBookmarks()
    const exists = bookmarks.value.some((b) => b.path === item.path)
    if (exists) {
      bookmarks.value = bookmarks.value.filter((b) => b.path !== item.path)
    } else {
      bookmarks.value = [{ ...item, savedAt: Date.now() }, ...bookmarks.value].slice(0, 12)
    }
    persistBookmarks()
  }

  function removeBookmark(path: string) {
    loadBookmarks()
    bookmarks.value = bookmarks.value.filter((b) => b.path !== path)
    persistBookmarks()
  }

  return {
    bookmarks,
    isBookmarked,
    toggleBookmark,
    removeBookmark,
  }
}
