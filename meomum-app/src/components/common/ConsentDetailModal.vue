<script setup>
// 개인정보 수집 전 고지 모달 — 회원가입 동의 항목의 "보기"를 눌렀을 때 뜬다.
// 행자부 가이드라인 예시(수집목적/수집항목/보유기간/거부권리·불이익)를 그대로 화면에 표시한다.
defineProps({
  disclosure: { type: Object, required: true },
})
const emit = defineEmits(['close'])
</script>

<template>
  <div class="consent-modal" @click.self="emit('close')">
    <div class="consent-modal__sheet" role="dialog" aria-modal="true">
      <header class="consent-modal__header">
        <h3 class="consent-modal__title">{{ disclosure.title }}</h3>
        <button type="button" class="consent-modal__close" @click="emit('close')" aria-label="닫기">✕</button>
      </header>

      <div class="consent-modal__body">
        <section class="consent-modal__section">
          <h4 class="consent-modal__label">수집 목적</h4>
          <p class="consent-modal__text">{{ disclosure.purpose }}</p>
        </section>

        <section class="consent-modal__section">
          <h4 class="consent-modal__label">수집 항목</h4>
          <ul class="consent-modal__list">
            <li v-for="item in disclosure.items" :key="item.name">
              <strong>{{ item.name }}</strong>
              <span v-if="item.note"> — {{ item.note }}</span>
            </li>
          </ul>
        </section>

        <section class="consent-modal__section">
          <h4 class="consent-modal__label">보유 및 이용 기간</h4>
          <p class="consent-modal__text">{{ disclosure.retention }}</p>
        </section>

        <section class="consent-modal__section">
          <h4 class="consent-modal__label">수집 근거</h4>
          <p class="consent-modal__text">{{ disclosure.basis }}</p>
        </section>

        <section class="consent-modal__notice">
          <p>
            <strong>귀하는 위 개인정보 수집·이용에 동의하지 않으실 권리가 있습니다.</strong><br />
            {{ disclosure.refusalNote }}
          </p>
        </section>
      </div>

      <button type="button" class="btn-primary consent-modal__confirm" @click="emit('close')">확인했어요</button>
    </div>
  </div>
</template>

<style scoped>
.consent-modal {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background-color: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.consent-modal__sheet {
  width: 100%;
  max-width: 480px;
  max-height: 82vh;
  background-color: var(--color-surface);
  border-radius: var(--radius-lg) var(--radius-lg) 0 0;
  padding: var(--spacing-lg);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.consent-modal__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.consent-modal__title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
}

.consent-modal__close {
  font-size: 18px;
  color: var(--color-text-muted);
  width: 32px;
  height: 32px;
}

.consent-modal__body {
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.consent-modal__section {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.consent-modal__label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
  color: var(--color-primary);
}

.consent-modal__text {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: 1.6;
}

.consent-modal__list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: 1.6;
  padding-left: var(--spacing-md);
  list-style: disc;
}

.consent-modal__notice {
  background-color: var(--color-primary-subtle);
  border-radius: var(--radius-md);
  padding: var(--spacing-md);
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  line-height: 1.7;
}

.consent-modal__confirm {
  flex-shrink: 0;
}
</style>
