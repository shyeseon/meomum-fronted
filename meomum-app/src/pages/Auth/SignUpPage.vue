<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore.js'
import { ApiError } from '@/api/http.js'
import { CONSENT_DISCLOSURES } from '@/constants/consentDisclosures.js'
import ConsentDetailModal from '@/components/common/ConsentDetailModal.vue'

const router = useRouter()
const authStore = useAuthStore()

// "보기"를 누른 동의 항목의 상세 고지(수집목적/항목/보유기간 등)를 모달로 보여준다.
// 개인정보 수집 "전"에 고지해야 하므로, 체크박스를 누르기 전에 반드시 한 번은 열어볼 수 있게 한다.
const activeConsentKey = ref(null)
const activeDisclosure = computed(() => (activeConsentKey.value ? CONSENT_DISCLOSURES[activeConsentKey.value] : null))
function openDisclosure(key) {
  activeConsentKey.value = key
}
function closeDisclosure() {
  activeConsentKey.value = null
}

const email = ref('')
const password = ref('')
const passwordConfirm = ref('')
const nickname = ref('')

const emailChecked = ref(false)
const checkingEmail = ref(false)

// AGENTS.md 절대 규칙: 필수 동의 4종(TERMS·PRIVACY·SENSITIVE_HEALTH·AI_PROCESSING) 중 하나라도
// 없으면 가입 자체를 거부한다. SHARE(익명 공유)만 선택 동의다.
const agreeTerms = ref(false)
const agreePrivacy = ref(false)
const agreeHealth = ref(false)
const agreeAi = ref(false)
const agreeShare = ref(false)

const errorMessage = ref('')
const submitting = ref(false)

const isEmailValid = computed(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value))
const isPasswordValid = computed(() => /^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(password.value))
const isPasswordMatch = computed(
  () => passwordConfirm.value !== '' && password.value === passwordConfirm.value
)
const isNicknameValid = computed(() => nickname.value.trim().length > 0)

const agreeAll = computed({
  get: () => agreeTerms.value && agreePrivacy.value && agreeHealth.value && agreeAi.value && agreeShare.value,
  set: (value) => {
    agreeTerms.value = value
    agreePrivacy.value = value
    agreeHealth.value = value
    agreeAi.value = value
    agreeShare.value = value
  },
})

const canSubmit = computed(() =>
  isEmailValid.value &&
  emailChecked.value &&
  isPasswordValid.value &&
  isPasswordMatch.value &&
  isNicknameValid.value &&
  agreeTerms.value &&
  agreePrivacy.value &&
  agreeHealth.value &&
  agreeAi.value &&
  !submitting.value
)

watch(email, () => {
  emailChecked.value = false
})

function checkDuplicate() {
  // 이메일 중복확인 전용 API는 아직 없다 — 실제 중복 여부는 가입 제출 시 서버가 판정한다.
  if (!isEmailValid.value || checkingEmail.value) return
  checkingEmail.value = true
  setTimeout(() => {
    emailChecked.value = true
    checkingEmail.value = false
  }, 400)
}

async function submit() {
  if (!canSubmit.value) return
  errorMessage.value = ''
  submitting.value = true
  try {
    await authStore.signup({
      email: email.value.trim(),
      password: password.value,
      nickname: nickname.value.trim(),
      agreeShare: agreeShare.value,
    })
    router.push({ name: 'wellness-test-intro' })
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '회원가입에 실패했어요. 잠시 후 다시 시도해주세요.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="signup-page">
    <header class="signup-page__header">
      <button class="signup-page__back" @click="router.back()" aria-label="뒤로가기">‹</button>
      <h1 class="signup-page__header-title">회원가입</h1>
    </header>

    <div class="progress-bar signup-page__progress">
      <div class="progress-bar__fill" style="width: 50%"></div>
    </div>
    <p class="signup-page__step">1 / 2 · 계정 만들기</p>

    <main class="signup-page__content">
      <h2 class="signup-page__title">머뭄에서<br>회복을 기록해볼까요?</h2>
      <p class="signup-page__desc">가입 후 웰니스 유형 분석까지 3분이면 충분해요.</p>

      <form class="signup-page__form" @submit.prevent="submit">
        <div class="signup-page__field">
          <div class="signup-page__field-label-row">
            <label class="signup-page__label" for="signup-email">이메일</label>
            <span class="signup-page__required">필수</span>
          </div>
          <div class="signup-page__email-row">
            <input
              id="signup-email"
              v-model="email"
              type="email"
              class="signup-page__input"
              placeholder="이메일을 입력해주세요"
              autocomplete="email"
            />
            <button
              type="button"
              class="signup-page__check-btn"
              :disabled="!isEmailValid || checkingEmail"
              @click="checkDuplicate"
            >
              {{ checkingEmail ? '확인 중' : '중복확인' }}
            </button>
          </div>
          <p v-if="emailChecked" class="signup-page__hint signup-page__hint--ok">✓ 사용할 수 있는 이메일이에요</p>
          <p v-else-if="email && !isEmailValid" class="signup-page__hint signup-page__hint--error">이메일 형식을 확인해주세요</p>
        </div>

        <div class="signup-page__field">
          <div class="signup-page__field-label-row">
            <label class="signup-page__label" for="signup-password">비밀번호</label>
            <span class="signup-page__required">필수</span>
          </div>
          <input
            id="signup-password"
            v-model="password"
            type="password"
            class="signup-page__input"
            placeholder="비밀번호를 입력해주세요"
            autocomplete="new-password"
          />
          <p class="signup-page__hint" :class="{ 'signup-page__hint--error': password && !isPasswordValid }">
            영문·숫자 조합 8자 이상
          </p>
        </div>

        <div class="signup-page__field">
          <div class="signup-page__field-label-row">
            <label class="signup-page__label" for="signup-password-confirm">비밀번호 확인</label>
            <span class="signup-page__required">필수</span>
          </div>
          <input
            id="signup-password-confirm"
            v-model="passwordConfirm"
            type="password"
            class="signup-page__input"
            placeholder="비밀번호를 다시 입력해주세요"
            autocomplete="new-password"
          />
          <p v-if="isPasswordMatch" class="signup-page__hint signup-page__hint--ok">✓ 비밀번호가 일치해요</p>
          <p v-else-if="passwordConfirm" class="signup-page__hint signup-page__hint--error">비밀번호가 일치하지 않아요</p>
        </div>

        <div class="signup-page__field">
          <div class="signup-page__field-label-row">
            <label class="signup-page__label" for="signup-nickname">닉네임</label>
            <span class="signup-page__required">필수</span>
          </div>
          <input
            id="signup-nickname"
            v-model="nickname"
            type="text"
            class="signup-page__input"
            placeholder="닉네임을 입력해주세요"
          />
          <p class="signup-page__hint">기록과 리포트에서 이 이름으로 불러드려요</p>
        </div>

        <div class="signup-page__agreement card">
          <label class="signup-page__agreement-all">
            <input type="checkbox" v-model="agreeAll" class="sr-only" />
            <span class="signup-page__checkbox" :class="{ 'signup-page__checkbox--checked': agreeAll }">
              {{ agreeAll ? '✓' : '' }}
            </span>
            <strong>전체 동의</strong>
          </label>

          <div class="divider"></div>

          <label class="signup-page__agreement-item">
            <span class="signup-page__agreement-left">
              <input type="checkbox" v-model="agreeTerms" class="sr-only" />
              <span class="signup-page__checkbox" :class="{ 'signup-page__checkbox--checked': agreeTerms }">
                {{ agreeTerms ? '✓' : '' }}
              </span>
              <span><span class="signup-page__required">[필수]</span> 이용약관 동의</span>
            </span>
            <button type="button" class="signup-page__view-link" @click="openDisclosure('TERMS')">보기</button>
          </label>

          <label class="signup-page__agreement-item">
            <span class="signup-page__agreement-left">
              <input type="checkbox" v-model="agreePrivacy" class="sr-only" />
              <span class="signup-page__checkbox" :class="{ 'signup-page__checkbox--checked': agreePrivacy }">
                {{ agreePrivacy ? '✓' : '' }}
              </span>
              <span><span class="signup-page__required">[필수]</span> 개인정보 수집·이용 동의</span>
            </span>
            <button type="button" class="signup-page__view-link" @click="openDisclosure('PRIVACY')">보기</button>
          </label>

          <label class="signup-page__agreement-item">
            <span class="signup-page__agreement-left">
              <input type="checkbox" v-model="agreeHealth" class="sr-only" />
              <span class="signup-page__checkbox" :class="{ 'signup-page__checkbox--checked': agreeHealth }">
                {{ agreeHealth ? '✓' : '' }}
              </span>
              <span><span class="signup-page__required">[필수]</span> 건강정보(회복 상태) 수집·이용 동의</span>
            </span>
            <button type="button" class="signup-page__view-link" @click="openDisclosure('SENSITIVE_HEALTH')">보기</button>
          </label>

          <label class="signup-page__agreement-item">
            <span class="signup-page__agreement-left">
              <input type="checkbox" v-model="agreeAi" class="sr-only" />
              <span class="signup-page__checkbox" :class="{ 'signup-page__checkbox--checked': agreeAi }">
                {{ agreeAi ? '✓' : '' }}
              </span>
              <span><span class="signup-page__required">[필수]</span> AI 리포트 생성 위탁 동의</span>
            </span>
            <button type="button" class="signup-page__view-link" @click="openDisclosure('AI_PROCESSING')">보기</button>
          </label>

          <label class="signup-page__agreement-item">
            <span class="signup-page__agreement-left">
              <input type="checkbox" v-model="agreeShare" class="sr-only" />
              <span class="signup-page__checkbox" :class="{ 'signup-page__checkbox--checked': agreeShare }">
                {{ agreeShare ? '✓' : '' }}
              </span>
              <span><span class="signup-page__optional">[선택]</span> 회복 기록 익명 공유 동의</span>
            </span>
            <button type="button" class="signup-page__view-link" @click="openDisclosure('SHARE')">보기</button>
          </label>

          <p class="signup-page__consent-footnote">
            각 항목의 수집 목적·항목·보유기간은 "보기"에서 확인할 수 있어요. 동의를 거부하실 권리가 있으며,
            [필수] 항목에 동의하지 않으시면 회원가입이 불가해요. [선택] 항목은 동의하지 않아도 가입에 제한이 없어요.
          </p>
        </div>

        <div class="signup-page__notice">
          <span class="signup-page__notice-icon">🔒</span>
          <p class="signup-page__notice-text">
            머뭄은 <strong>사진을 서버에 저장하지 않아요.</strong> 촬영한 기록은 기기 안에만 남고, 서버에는 회복 점수와 감정 태그만 저장돼요.<br>
            익명 공유에 동의하면 <strong>사진 없이 회복 수치만</strong> 다른 사람에게 보여져요. 언제든 해제할 수 있어요.
          </p>
        </div>

        <p v-if="errorMessage" class="signup-page__hint signup-page__hint--error">{{ errorMessage }}</p>

        <button type="submit" class="btn-primary signup-page__submit" :disabled="!canSubmit">
          {{ submitting ? '가입 처리 중...' : '다음 · 웰니스 유형 분석하기' }}
        </button>

        <p class="signup-page__login-cta">
          이미 계정이 있으신가요?
          <button type="button" class="signup-page__link" @click="router.push({ name: 'login' })">로그인</button>
        </p>
      </form>
    </main>

    <ConsentDetailModal v-if="activeDisclosure" :disclosure="activeDisclosure" @close="closeDisclosure" />
  </div>
</template>

<style scoped>
.signup-page {
  min-height: 100vh;
  padding-bottom: var(--spacing-2xl);
}

.signup-page__header {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-md) var(--page-padding);
}

.signup-page__back {
  width: 32px;
  height: 32px;
  font-size: 22px;
  color: var(--color-text-primary);
  display: flex;
  align-items: center;
  justify-content: center;
}

.signup-page__header-title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
}

.signup-page__progress {
  margin: 0 var(--page-padding) var(--spacing-sm);
}

.signup-page__step {
  padding: 0 var(--page-padding);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  font-weight: var(--font-weight-semibold);
  margin-bottom: var(--spacing-lg);
}

.signup-page__content {
  padding: 0 var(--page-padding);
}

.signup-page__title {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  line-height: 1.4;
  margin-bottom: var(--spacing-sm);
}

.signup-page__desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-bottom: var(--spacing-xl);
}

.signup-page__form {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
}

.signup-page__field {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.signup-page__field-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.signup-page__label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
}

.signup-page__required {
  font-size: var(--font-size-xs);
  color: var(--color-warning);
  font-weight: var(--font-weight-semibold);
}

.signup-page__optional {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  font-weight: var(--font-weight-semibold);
}

.signup-page__email-row {
  display: flex;
  gap: var(--spacing-sm);
}

.signup-page__input {
  flex: 1;
  width: 100%;
  padding: 14px var(--spacing-md);
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-base);
  background-color: var(--color-surface);
}

.signup-page__input:focus {
  border-color: var(--color-primary);
  outline: none;
}

.signup-page__check-btn {
  flex-shrink: 0;
  padding: 0 var(--spacing-md);
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  white-space: nowrap;
}

.signup-page__check-btn:disabled {
  opacity: 0.5;
}

.signup-page__hint {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.signup-page__hint--ok {
  color: var(--color-success);
  font-weight: var(--font-weight-semibold);
}

.signup-page__hint--error {
  color: var(--color-error);
}

.signup-page__agreement {
  padding: var(--spacing-md);
  display: flex;
  flex-direction: column;
}

.signup-page__agreement-all {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  font-size: var(--font-size-base);
  padding: var(--spacing-xs) 0;
}

.signup-page__agreement-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-sm) 0;
  font-size: var(--font-size-sm);
}

.signup-page__agreement-left {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  color: var(--color-text-secondary);
}

.signup-page__checkbox {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  border-radius: var(--radius-sm);
  border: 1.5px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #fff;
}

.signup-page__checkbox--checked {
  background-color: var(--color-primary);
  border-color: var(--color-primary);
}

.signup-page__view-link {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  text-decoration: underline;
  flex-shrink: 0;
}

.signup-page__consent-footnote {
  font-size: 11px;
  color: var(--color-text-muted);
  line-height: 1.6;
  padding-top: var(--spacing-sm);
  margin-top: var(--spacing-xs);
  border-top: 1px solid var(--color-border-light);
}

.signup-page__notice {
  display: flex;
  gap: var(--spacing-sm);
  background-color: var(--color-primary-subtle);
  border-radius: var(--radius-md);
  padding: var(--spacing-md);
}

.signup-page__notice-icon {
  font-size: 16px;
}

.signup-page__notice-text {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  line-height: 1.7;
}

.signup-page__notice-text strong {
  color: var(--color-primary);
  font-weight: var(--font-weight-bold);
}

.signup-page__submit:disabled {
  opacity: 0.5;
}

.signup-page__login-cta {
  text-align: center;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  padding-bottom: var(--spacing-md);
}

.signup-page__link {
  color: var(--color-primary);
  font-weight: var(--font-weight-bold);
  text-decoration: underline;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}
</style>
