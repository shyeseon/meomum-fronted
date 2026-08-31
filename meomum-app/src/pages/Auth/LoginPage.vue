<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore.js'
import { ApiError } from '@/api/http.js'
import { redirectToKakaoLogin } from '@/utils/kakao.js'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const keepLoggedIn = ref(true)
const errorMessage = ref('')
const submitting = ref(false)

const canSubmit = computed(() => email.value.trim() !== '' && password.value !== '' && !submitting.value)

async function submit() {
  if (!canSubmit.value) return

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
    errorMessage.value = '이메일 형식을 확인해주세요.'
    return
  }

  errorMessage.value = ''
  submitting.value = true
  try {
    await authStore.login(email.value.trim(), password.value)
    router.push({ name: 'home' })
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '로그인에 실패했어요. 잠시 후 다시 시도해주세요.'
  } finally {
    submitting.value = false
  }
}

function loginWithKakao() {
  // 로그인 후 원래 가려던 경로가 있으면 카카오 왕복(state)에 실어 보내고, 콜백에서 그대로 돌려받는다.
  const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : ''
  redirectToKakaoLogin(redirect ? encodeURIComponent(redirect) : '')
}
</script>

<template>
  <main class="login-page">
    <button class="login-page__back" @click="router.back()" aria-label="뒤로가기">‹</button>

    <div class="login-page__logo">
      <span class="login-page__logo-icon">🌿</span>
      <span class="login-page__logo-text">머뭄</span>
    </div>

    <h1 class="login-page__title">다시 만나서<br>반가워요</h1>
    <p class="login-page__desc">
      기다리고 있던 회복의 기록들이<br>
      그대로 남아 있어요.
    </p>

    <form class="login-page__form" @submit.prevent="submit">
      <div class="login-page__field">
        <label class="login-page__label" for="login-email">이메일</label>
        <input
          id="login-email"
          v-model="email"
          type="email"
          class="login-page__input"
          placeholder="이메일을 입력해주세요"
          autocomplete="email"
        />
      </div>

      <div class="login-page__field">
        <label class="login-page__label" for="login-password">비밀번호</label>
        <div class="login-page__password-wrap">
          <input
            id="login-password"
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            class="login-page__input"
            placeholder="비밀번호를 입력해주세요"
            autocomplete="current-password"
          />
          <button
            type="button"
            class="login-page__toggle-visibility"
            @click="showPassword = !showPassword"
            :aria-label="showPassword ? '비밀번호 숨기기' : '비밀번호 보기'"
          >
            {{ showPassword ? '🙈' : '👁' }}
          </button>
        </div>
      </div>

      <p v-if="errorMessage" class="login-page__error">{{ errorMessage }}</p>

      <div class="login-page__row">
        <label class="login-page__checkbox">
          <input type="checkbox" v-model="keepLoggedIn" class="sr-only" />
          <span class="login-page__checkbox-box" :class="{ 'login-page__checkbox-box--checked': keepLoggedIn }">
            {{ keepLoggedIn ? '✓' : '' }}
          </span>
          로그인 상태 유지
        </label>
        <button type="button" class="login-page__link-muted">비밀번호 찾기</button>
      </div>

      <button type="submit" class="btn-primary login-page__submit" :disabled="!canSubmit">
        로그인
      </button>
    </form>

    <div class="login-page__divider">
      <span class="login-page__divider-line"></span>
      <span class="login-page__divider-text">또는</span>
      <span class="login-page__divider-line"></span>
    </div>

    <button class="btn-outline login-page__kakao" @click="loginWithKakao">
      <span>💬</span> 카카오로 계속하기
    </button>

    <p class="login-page__signup-cta">
      아직 계정이 없으신가요?
      <button class="login-page__link" @click="router.push({ name: 'signup' })">회원가입</button>
    </p>

    <div class="login-page__notice">
      <span class="login-page__notice-icon">🔒</span>
      <p class="login-page__notice-text">
        머뭄의 모든 기록은 <strong>기본 비공개</strong>예요.<br>
        사진은 기기에만 저장되고 서버로 전송되지 않아요.
      </p>
    </div>
  </main>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  padding: var(--spacing-lg) var(--page-padding) var(--spacing-2xl);
}

.login-page__back {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-full);
  background-color: var(--color-surface-alt);
  font-size: 22px;
  color: var(--color-text-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: var(--spacing-lg);
}

.login-page__logo {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin-bottom: var(--spacing-xl);
}

.login-page__logo-icon {
  width: 44px;
  height: 44px;
  border-radius: var(--radius-full);
  background-color: var(--color-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
}

.login-page__logo-text {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
}

.login-page__title {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  line-height: 1.35;
  margin-bottom: var(--spacing-md);
}

.login-page__desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  line-height: 1.6;
  margin-bottom: var(--spacing-xl);
}

.login-page__form {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
}

.login-page__field {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.login-page__label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
}

.login-page__input {
  width: 100%;
  padding: 14px var(--spacing-md);
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-base);
  background-color: var(--color-surface);
}

.login-page__input:focus {
  border-color: var(--color-primary);
  outline: none;
}

.login-page__password-wrap {
  position: relative;
}

.login-page__toggle-visibility {
  position: absolute;
  right: var(--spacing-md);
  top: 50%;
  transform: translateY(-50%);
  font-size: 16px;
}

.login-page__error {
  font-size: var(--font-size-xs);
  color: var(--color-error);
  margin-top: calc(var(--spacing-sm) * -1);
}

.login-page__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.login-page__checkbox {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.login-page__checkbox-box {
  width: 20px;
  height: 20px;
  border-radius: var(--radius-sm);
  border: 1.5px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #fff;
}

.login-page__checkbox-box--checked {
  background-color: var(--color-primary);
  border-color: var(--color-primary);
}

.login-page__link-muted {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  text-decoration: underline;
}

.login-page__submit {
  margin-top: var(--spacing-sm);
}

.login-page__submit:disabled {
  opacity: 0.5;
}

.login-page__divider {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  margin: var(--spacing-xl) 0;
}

.login-page__divider-line {
  flex: 1;
  height: 1px;
  background-color: var(--color-border-light);
}

.login-page__divider-text {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.login-page__kakao {
  border-color: var(--color-border);
  color: var(--color-text-primary);
  margin-bottom: var(--spacing-xl);
}

.login-page__signup-cta {
  text-align: center;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-bottom: var(--spacing-xl);
}

.login-page__link {
  color: var(--color-primary);
  font-weight: var(--font-weight-bold);
  text-decoration: underline;
}

.login-page__notice {
  display: flex;
  gap: var(--spacing-sm);
  background-color: var(--color-primary-subtle);
  border-radius: var(--radius-md);
  padding: var(--spacing-md);
}

.login-page__notice-icon {
  font-size: 16px;
}

.login-page__notice-text {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  line-height: 1.7;
}

.login-page__notice-text strong {
  color: var(--color-primary);
  font-weight: var(--font-weight-bold);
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
