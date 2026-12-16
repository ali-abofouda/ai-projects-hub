<script setup lang="ts">
import { ref, computed, watch } from 'vue'

export interface Flashcard {
  q: string
  a: string
}

type CardStatus = 'known' | 'review'

const props = defineProps<{
  title?: string
  cards: Flashcard[]
}>()

const order = ref<number[]>(props.cards.map((_, idx) => idx))
const revealed = ref<Record<number, boolean>>({})
const statusMap = ref<Record<number, CardStatus>>({})

watch(
  () => props.cards,
  (nextCards) => {
    order.value = nextCards.map((_, idx) => idx)
    revealed.value = {}
    statusMap.value = {}
  }
)

const orderedCards = computed(() =>
  order.value
    .filter((origIdx) => origIdx >= 0 && origIdx < props.cards.length)
    .map((origIdx) => ({ origIdx, card: props.cards[origIdx] }))
)

const allRevealed = computed(
  () => props.cards.length > 0 && props.cards.every((_, idx) => !!revealed.value[idx])
)

const knownCount = computed(
  () => Object.values(statusMap.value).filter((s) => s === 'known').length
)

const reviewCount = computed(
  () => Object.values(statusMap.value).filter((s) => s === 'review').length
)

const masteryPercent = computed(() =>
  props.cards.length > 0 ? Math.round((knownCount.value / props.cards.length) * 100) : 0
)

function toggle(origIdx: number) {
  revealed.value[origIdx] = !revealed.value[origIdx]
}

function toggleAll() {
  const next = !allRevealed.value
  const updated: Record<number, boolean> = {}
  props.cards.forEach((_, idx) => {
    updated[idx] = next
  })
  revealed.value = updated
}

function shuffleCards() {
  const nextOrder = [...order.value]
  for (let i = nextOrder.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[nextOrder[i], nextOrder[j]] = [nextOrder[j], nextOrder[i]]
  }
  order.value = nextOrder
  revealed.value = {}
}

function setStatus(origIdx: number, status: CardStatus) {
  if (statusMap.value[origIdx] === status) {
    const copy = { ...statusMap.value }
    delete copy[origIdx]
    statusMap.value = copy
    return
  }
  statusMap.value = { ...statusMap.value, [origIdx]: status }
}

function resetQuiz() {
  order.value = props.cards.map((_, idx) => idx)
  revealed.value = {}
  statusMap.value = {}
}
</script>

<template>
  <div class="aie-flashcards" dir="rtl">
    <div class="aie-flashcards-header">
      <div class="aie-flashcards-title-wrap">
        <svg class="aie-header-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M7 10h10M7 14h6" />
        </svg>
        <h4 class="aie-header-title">{{ props.title || 'مراجعة سريعة — اختبر فهمك للمفاهيم' }}</h4>
      </div>

      <div class="aie-header-actions">
        <span v-if="knownCount > 0 || reviewCount > 0" class="aie-score-pill">
          متقن: {{ knownCount }} / {{ props.cards.length }}
        </span>
        <button type="button" class="aie-action-btn" @click="shuffleCards" title="خلط ترتيب البطاقات">
          خلط
        </button>
        <button type="button" class="aie-action-btn" @click="toggleAll">
          {{ allRevealed ? 'إخفاء الكل' : 'إظهار الكل' }}
        </button>
        <button
          v-if="knownCount > 0 || reviewCount > 0 || allRevealed"
          type="button"
          class="aie-action-btn"
          @click="resetQuiz"
          title="إعادة الاختبار"
        >
          إعادة
        </button>
      </div>
    </div>

    <div v-if="knownCount > 0 || reviewCount > 0" class="aie-quiz-progress-track">
      <div class="aie-quiz-progress-fill" :style="{ width: masteryPercent + '%' }" />
    </div>

    <div class="aie-cards-list">
      <div
        v-for="({ origIdx, card }, displayIdx) in orderedCards"
        :key="origIdx"
        class="aie-card"
        :class="{
          'is-open': revealed[origIdx],
          'is-known': statusMap[origIdx] === 'known',
          'is-review': statusMap[origIdx] === 'review'
        }"
        @click="toggle(origIdx)"
      >
        <div class="aie-card-q">
          <span class="aie-card-q-text">
            <span class="aie-q-num">{{ displayIdx + 1 }}</span>
            <span>{{ card.q }}</span>
          </span>
          <span class="aie-card-toggle">
            {{ revealed[origIdx] ? 'إخفاء الإجابة' : 'إظهار الإجابة' }}
          </span>
        </div>

        <div v-if="revealed[origIdx]" class="aie-card-a" @click.stop>
          <p class="aie-card-a-body">{{ card.a }}</p>
          <div class="aie-grade-row">
            <span class="aie-grade-label">تقييمك الذاتي:</span>
            <button
              type="button"
              class="aie-grade-btn aie-grade-known"
              :class="{ active: statusMap[origIdx] === 'known' }"
              @click="setStatus(origIdx, 'known')"
            >
              عرفتها
            </button>
            <button
              type="button"
              class="aie-grade-btn aie-grade-review"
              :class="{ active: statusMap[origIdx] === 'review' }"
              @click="setStatus(origIdx, 'review')"
            >
              تحتاج مراجعة
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.aie-flashcards {
  margin: 28px 0;
  padding: 18px 20px;
  border-radius: 16px;
  background: var(--vp-c-bg-elv);
  border: 1px solid var(--vp-c-divider);
  box-shadow: 0 6px 24px -8px rgba(0, 0, 0, 0.08);
}

.aie-flashcards-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 14px;
}

.aie-flashcards-title-wrap {
  display: flex;
  align-items: center;
  gap: 9px;
}

.aie-header-svg {
  width: 20px;
  height: 20px;
  color: var(--vp-c-brand-1);
  flex-shrink: 0;
}

.aie-header-title {
  margin: 0 !important;
  font-size: 1.06rem !important;
  font-weight: 700 !important;
  color: var(--vp-c-brand-1) !important;
}

.aie-header-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.aie-score-pill {
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  font-size: 0.78rem;
  font-weight: 700;
}

.aie-action-btn {
  padding: 4px 11px;
  border-radius: 999px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.16s ease;
}

.aie-action-btn:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

.aie-quiz-progress-track {
  width: 100%;
  height: 4px;
  border-radius: 999px;
  background: var(--vp-c-bg-soft);
  margin-bottom: 14px;
  overflow: hidden;
}

.aie-quiz-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--vp-c-brand-1), var(--vp-c-brand-2));
  transition: width 0.25s ease;
}

.aie-cards-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.aie-card {
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  padding: 13px 16px;
  cursor: pointer;
  transition: all 0.18s ease;
}

.aie-card:hover {
  border-color: var(--vp-c-brand-1);
  transform: translateY(-1px);
}

.aie-card.is-open {
  border-color: var(--vp-c-brand-2);
  background: var(--vp-c-bg-elv);
}

.aie-card.is-known {
  border-right: 4px solid var(--vp-c-brand-1);
}

.aie-card.is-review {
  border-right: 4px solid #f59e0b;
}

.aie-card-q {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.aie-card-q-text {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 600;
  font-size: 0.95rem;
  color: var(--vp-c-text-1);
  line-height: 1.6;
}

.aie-q-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  font-size: 0.8rem;
  font-weight: 700;
  flex-shrink: 0;
}

.aie-card-toggle {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--vp-c-brand-1);
  white-space: nowrap;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--vp-c-brand-soft);
  border: 1px solid rgba(16, 185, 129, 0.24);
}

.aie-card-a {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px dashed var(--vp-c-divider);
  cursor: default;
}

.aie-card-a-body {
  margin: 0;
  font-size: 0.94rem;
  color: var(--vp-c-text-2);
  line-height: 1.85;
}

.aie-grade-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
}

.aie-grade-label {
  font-size: 0.78rem;
  color: var(--vp-c-text-3);
  font-weight: 600;
}

.aie-grade-btn {
  padding: 3px 11px;
  border-radius: 8px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}

.aie-grade-known:hover,
.aie-grade-known.active {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}

.aie-grade-review:hover,
.aie-grade-review.active {
  border-color: #f59e0b;
  background: rgba(245, 158, 11, 0.12);
  color: #d97706;
}

.dark .aie-grade-review.active {
  color: #fbbf24;
}

@media (max-width: 640px) {
  .aie-flashcards {
    padding: 14px;
  }
  .aie-card-q {
    flex-wrap: wrap;
    gap: 10px;
  }
}
</style>
