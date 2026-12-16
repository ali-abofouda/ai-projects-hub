<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { useData, useRoute } from 'vitepress'
import { useBookmarks } from '../composables/useBookmarks'

const { frontmatter, page } = useData()
const route = useRoute()
const { isBookmarked, toggleBookmark } = useBookmarks()

const fontScale = ref(1)
const focusMode = ref(false)
const showBackToTop = ref(false)
const readingTimeMinutes = ref(0)
const totalWords = ref(0)

const STORAGE_FONT = 'aie-font-scale-v1'
const STORAGE_FOCUS = 'aie-focus-mode-v1'

const SECTION_NAMES: Record<string, string> = {
  glossary: 'المعجم التقني',
  'project-deep-dives': 'الدروس المستفادة',
  'ai-ml-system-design': 'Classical ML & Coding',
  'hr-and-behavioral': 'HR & STAR Bank',
  'project-docs': 'توثيق المشاريع',
  'rag-mastery': 'RAG Mastery',
  'agentic-systems-lab': 'Agentic Systems Lab',
  'fine-tuning-lab': 'Fine-Tuning Lab',
  'book-notes': 'كتاب AI Engineering',
  'new-terms-inbox': 'صندوق المصطلحات',
}

const breadcrumbs = computed(() => {
  const cleanPath = route.path.replace(/^\/|\/$/g, '')
  if (!cleanPath) return []
  const parts = cleanPath.split('/')
  const firstKey = parts[0]
  const sectionLabel = SECTION_NAMES[firstKey] || firstKey
  const items = [{ label: 'الرئيسية', link: '/' }]
  if (parts.length > 1 || cleanPath !== firstKey) {
    items.push({ label: sectionLabel, link: `/${firstKey}/` })
  }
  const pageTitle = page.value.title || sectionLabel
  items.push({ label: pageTitle, link: '' })
  return items
})

const currentSectionLabel = computed(() => {
  const firstKey = route.path.replace(/^\/|\/$/g, '').split('/')[0]
  return SECTION_NAMES[firstKey] || 'المعرفة'
})

const bookmarked = computed(() => isBookmarked(route.path))

function handleBookmark() {
  toggleBookmark({
    path: route.path,
    title: page.value.title || route.path,
    section: currentSectionLabel.value,
  })
}

function applyFontScale(val: number) {
  if (typeof document === 'undefined') return
  document.documentElement.style.setProperty('--aie-doc-font-scale', String(val))
}

function applyFocusMode(enabled: boolean) {
  if (typeof document === 'undefined') return
  document.documentElement.classList.toggle('aie-focus-mode', enabled)
}

function changeFont(delta: number) {
  const next = Math.min(1.3, Math.max(0.85, +(fontScale.value + delta).toFixed(2)))
  fontScale.value = next
  applyFontScale(next)
  try {
    window.localStorage.setItem(STORAGE_FONT, String(next))
  } catch {
    // ignore
  }
}

function resetFont() {
  fontScale.value = 1
  applyFontScale(1)
  try {
    window.localStorage.setItem(STORAGE_FONT, '1')
  } catch {
    // ignore
  }
}

function toggleFocus() {
  focusMode.value = !focusMode.value
  applyFocusMode(focusMode.value)
  try {
    window.localStorage.setItem(STORAGE_FOCUS, focusMode.value ? '1' : '0')
  } catch {
    // ignore
  }
}

function scrollToTop() {
  if (typeof window === 'undefined') return
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function onScroll() {
  if (typeof window === 'undefined') return
  showBackToTop.value = window.scrollY > 360
}

function calculateReadingStats() {
  if (typeof document === 'undefined') return
  const docEl = document.querySelector('.vp-doc')
  if (!docEl) {
    readingTimeMinutes.value = 0
    totalWords.value = 0
    return
  }
  const text = docEl.textContent || ''
  const words = text.trim().split(/\s+/).filter(Boolean).length
  totalWords.value = words
  readingTimeMinutes.value = Math.max(1, Math.ceil(words / 160))
}

watch(
  () => route.path,
  () => {
    nextTick(() => {
      setTimeout(calculateReadingStats, 100)
    })
  }
)

onMounted(() => {
  try {
    const savedFont = window.localStorage.getItem(STORAGE_FONT)
    if (savedFont) {
      const parsed = parseFloat(savedFont)
      if (!Number.isNaN(parsed) && parsed >= 0.85 && parsed <= 1.3) {
        fontScale.value = parsed
        applyFontScale(parsed)
      }
    }
    const savedFocus = window.localStorage.getItem(STORAGE_FOCUS)
    if (savedFocus === '1') {
      focusMode.value = true
      applyFocusMode(true)
    }
  } catch {
    // ignore
  }

  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })

  nextTick(() => {
    setTimeout(calculateReadingStats, 150)
  })
})

onUnmounted(() => {
  if (typeof window === 'undefined') return
  window.removeEventListener('scroll', onScroll)
})
</script>

<template>
  <div v-if="frontmatter.layout !== 'home' && frontmatter.layout !== 'page'" class="aie-reader-shell" dir="rtl">
    <nav v-if="breadcrumbs.length > 0" class="aie-breadcrumbs" aria-label="مسار الصفحة">
      <template v-for="(crumb, idx) in breadcrumbs" :key="idx">
        <span v-if="idx > 0" class="aie-crumb-sep">/</span>
        <a v-if="crumb.link" :href="crumb.link" class="aie-crumb-link">{{ crumb.label }}</a>
        <span v-else class="aie-crumb-current">{{ crumb.label }}</span>
      </template>
    </nav>

    <div class="aie-reader-toolbar">
      <div v-if="totalWords > 0" class="aie-reading-stats">
        <span class="aie-stat-item">
          <svg class="aie-stat-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
          <span>~{{ readingTimeMinutes }} دقيقة قراءة</span>
        </span>
        <span class="aie-stat-divider">/</span>
        <span class="aie-stat-item">
          <svg class="aie-stat-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h10" />
          </svg>
          <span>{{ totalWords.toLocaleString('en-US') }} كلمة</span>
        </span>
      </div>

      <div class="aie-controls-group">
        <div class="aie-font-box">
          <span class="aie-box-label">الخط</span>
          <button type="button" class="aie-tool-btn" @click="changeFont(-0.08)" title="تصغير الخط">A-</button>
          <button type="button" class="aie-tool-btn aie-font-val" @click="resetFont" title="إعادة ضبط حجم الخط">
            {{ Math.round(fontScale * 100) }}%
          </button>
          <button type="button" class="aie-tool-btn" @click="changeFont(0.08)" title="تكبير الخط">A+</button>
        </div>

        <button
          type="button"
          class="aie-tool-btn aie-pill-btn"
          :class="{ active: bookmarked }"
          @click="handleBookmark"
          title="حفظ الصفحة في قائمة المراجعة السريعة بالرئيسية"
        >
          <svg class="aie-stat-svg" viewBox="0 0 24 24" :fill="bookmarked ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
          </svg>
          <span>{{ bookmarked ? 'محفوظة' : 'حفظ' }}</span>
        </button>

        <button
          type="button"
          class="aie-tool-btn aie-pill-btn"
          :class="{ active: focusMode }"
          @click="toggleFocus"
          title="إخفاء القوائم الجانبية لتوفير مساحة قراءة هادئة"
        >
          <svg class="aie-stat-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path v-if="focusMode" d="M5 13l4 4L19 7" />
            <template v-else>
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <path d="M9 4v16" />
            </template>
          </svg>
          <span>{{ focusMode ? 'إنهاء التركيز' : 'وضع التركيز' }}</span>
        </button>
      </div>
    </div>
  </div>

  <Teleport to="body">
    <button
      v-if="showBackToTop && frontmatter.layout !== 'home' && frontmatter.layout !== 'page'"
      type="button"
      class="aie-back-top"
      @click="scrollToTop"
      title="العودة للأعلى"
    >
      <svg class="aie-stat-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
        <path d="M12 19V5M5 12l7-7 7 7" />
      </svg>
      <span>للأعلى</span>
    </button>
  </Teleport>
</template>

<style scoped>
.aie-reader-shell {
  margin-bottom: 20px;
}

.aie-breadcrumbs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: 0.78rem;
  color: var(--vp-c-text-3);
  margin-bottom: 10px;
}

.aie-crumb-sep {
  color: var(--vp-c-divider);
}

.aie-crumb-link {
  color: var(--vp-c-text-2);
  text-decoration: none;
  transition: color 0.15s ease;
}

.aie-crumb-link:hover {
  color: var(--vp-c-brand-1);
}

.aie-crumb-current {
  color: var(--vp-c-brand-1);
  font-weight: 600;
}

.aie-reader-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 14px;
  padding: 8px 14px;
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
}

.aie-reading-stats {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--vp-c-text-2);
}

.aie-stat-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.aie-stat-svg {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
  color: var(--vp-c-brand-1);
}

.aie-pill-btn.active .aie-stat-svg {
  color: #ffffff;
}

.aie-stat-divider {
  color: var(--vp-c-border);
  font-weight: 700;
}

.aie-controls-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
}

.aie-font-box {
  display: flex;
  align-items: center;
  gap: 2px;
  background: var(--vp-c-bg-elv);
  padding: 2px 5px;
  border-radius: 9px;
  border: 1px solid var(--vp-c-divider);
}

.aie-box-label {
  font-size: 0.74rem;
  font-weight: 600;
  color: var(--vp-c-text-3);
  margin-left: 4px;
  margin-right: 2px;
}

.aie-tool-btn {
  padding: 4px 8px;
  border-radius: 7px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--vp-c-text-1);
  font-size: 0.79rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.16s ease;
  line-height: 1.35;
}

.aie-font-val {
  min-width: 40px;
  text-align: center;
  font-family: var(--vp-font-family-mono);
  font-size: 0.75rem;
  color: var(--vp-c-text-2);
}

.aie-tool-btn:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

.aie-pill-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 11px;
  border-radius: 9px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-elv);
  font-size: 0.8rem;
}

.aie-pill-btn.active {
  background: var(--vp-c-brand-3);
  border-color: var(--vp-c-brand-3);
  color: #ffffff;
}

.aie-back-top {
  position: fixed;
  bottom: 24px;
  left: 24px;
  z-index: 90;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: 999px;
  background: var(--vp-c-brand-3);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.14);
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.22);
  transition: transform 0.18s ease, background-color 0.18s ease;
}

.aie-back-top .aie-stat-svg {
  color: #ffffff;
}

.aie-back-top:hover {
  transform: translateY(-2px);
  background: var(--vp-c-brand-1);
}

@media (max-width: 768px) {
  .aie-reader-toolbar {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
  .aie-controls-group {
    justify-content: space-between;
  }
  .aie-back-top {
    bottom: 18px;
    left: 16px;
  }
}
</style>
