<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore.js'
import { KAKAO_REDIRECT_URI } from '@/utils/kakao.js'
import { ApiError } from '@/api/http.js'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const errorMessage = ref('')

onMounted(async () => {
  // 사용자가 카카오 동의 화면에서 취소했거나 콘솔 설정이 잘못된 경우 code 대신 error가 실려온다.
  if (route.query.error) {
    errorMessage.value = '카카오 로그인이 취소됐어요.'
    return
  }
  const code = route.query.code
  if (!code) {
    errorMessage.value = '잘못된 접근이에요.'
    return
  }

  try {
    await authStore.loginWithKakao(code, KAKAO_REDIRECT_URI)
    // 로그인 페이지로 오기 전 원래 가려던 경로가 있으면 state에 실어 보냈다 — 있으면 거기로, 없으면 홈으로.
    const redirectTo = typeof route.query.state === 'string' ? decodeURIComponent(route.query.state) : ''
    router.replace(redirectTo && redirectTo.startsWith('/') ? redirectTo : { name: 'home' })
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : '카카오 로그인에 실패했어요.'
  }
})
</script>

<template>
  <div class="kakao-callback-page">
    <template v-if="errorMessage">
      <p class="kakao-callback-page__error">{{ errorMessage }}</p>
      <button class="kakao-callback-page__retry-btn" @click="router.replace({ name: 'login' })">
        로그인 화면으로 돌아가기
      </button>
    </template>
    <p v-else class="kakao-callback-page__loading">카카오 로그인 처리 중...</p>
  </div>
</template>

<style scoped>
.kakao-callback-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-md);
  padding: var(--page-padding);
  text-align: center;
}

.kakao-callback-page__loading {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.kakao-callback-page__error {
  font-size: var(--font-size-sm);
  color: var(--color-error);
}

.kakao-callback-page__retry-btn {
  background-color: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-full);
  padding: 10px 20px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
}
</style>
