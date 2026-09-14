// Vue 버전 pages/Auth/LoginPage.vue 포팅.
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button } from '../components/Button'
import { TextField } from '../components/TextField'
import { useAuthStore } from '../lib/store/authStore'
import { ApiError } from '../lib/http'
import { loginWithKakaoNative } from '../lib/kakao'
import { colors, fontSize, fontWeight, radius, spacing } from '../theme/tokens'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function LoginScreen() {
  const router = useRouter()
  const login = useAuthStore((s) => s.login)
  const loginWithKakao = useAuthStore((s) => s.loginWithKakao)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [kakaoLoading, setKakaoLoading] = useState(false)

  const canSubmit = email.trim() !== '' && password !== '' && !submitting

  async function submit() {
    if (!canSubmit) return
    if (!EMAIL_RE.test(email)) {
      setErrorMessage('이메일 형식을 확인해주세요.')
      return
    }
    setErrorMessage('')
    setSubmitting(true)
    try {
      await login(email.trim(), password)
      router.replace('/(tabs)')
    } catch (error) {
      setErrorMessage(error instanceof ApiError ? error.message : '로그인에 실패했어요. 잠시 후 다시 시도해주세요.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleKakaoLogin() {
    setKakaoLoading(true)
    setErrorMessage('')
    try {
      const accessToken = await loginWithKakaoNative()
      if (!accessToken) return // 사용자가 취소함
      await loginWithKakao(accessToken)
      router.replace('/(tabs)')
    } catch (error) {
      setErrorMessage(error instanceof ApiError ? error.message : '카카오 로그인에 실패했어요.')
    } finally {
      setKakaoLoading(false)
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Pressable style={styles.back} onPress={() => router.back()} accessibilityLabel="뒤로가기">
          <Text style={styles.backText}>‹</Text>
        </Pressable>

        <View style={styles.logo}>
          <View style={styles.logoIcon}>
            <Text style={{ fontSize: 22 }}>🌿</Text>
          </View>
          <Text style={styles.logoText}>머뭄</Text>
        </View>

        <Text style={styles.title}>다시 만나서{'\n'}반가워요</Text>
        <Text style={styles.desc}>기다리고 있던 회복의 기록들이{'\n'}그대로 남아 있어요.</Text>

        <View style={styles.form}>
          <TextField
            label="이메일"
            value={email}
            onChangeText={setEmail}
            placeholder="이메일을 입력해주세요"
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />
          <TextField
            label="비밀번호"
            value={password}
            onChangeText={setPassword}
            placeholder="비밀번호를 입력해주세요"
            secureTextEntry
            autoComplete="current-password"
          />

          {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

          <Button title="로그인" onPress={submit} disabled={!canSubmit} loading={submitting} />
        </View>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>또는</Text>
          <View style={styles.dividerLine} />
        </View>

        <Button
          title="💬 카카오로 계속하기"
          variant="outline"
          onPress={handleKakaoLogin}
          loading={kakaoLoading}
          style={styles.kakaoButton}
        />

        <View style={styles.signupCta}>
          <Text style={styles.signupCtaText}>아직 계정이 없으신가요? </Text>
          <Pressable onPress={() => router.push('/signup')}>
            <Text style={styles.link}>회원가입</Text>
          </Pressable>
        </View>

        <View style={styles.notice}>
          <Text style={{ fontSize: 16 }}>🔒</Text>
          <Text style={styles.noticeText}>
            머뭄의 모든 기록은 <Text style={{ fontWeight: fontWeight.bold, color: colors.primary }}>기본 비공개</Text>예요.{'\n'}
            사진은 기기에만 저장되고 서버로 전송되지 않아요.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing['2xl'] },
  back: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  backText: { fontSize: 22, color: colors.textPrimary },
  logo: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xl },
  logoIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.textPrimary },
  title: { fontSize: fontSize['2xl'], fontWeight: fontWeight.bold, lineHeight: 34, marginBottom: spacing.md, color: colors.textPrimary },
  desc: { fontSize: fontSize.sm, color: colors.textMuted, lineHeight: 22, marginBottom: spacing.xl },
  form: { gap: spacing.lg },
  error: { fontSize: fontSize.xs, color: colors.error },
  divider: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginVertical: spacing.xl },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.borderLight },
  dividerText: { fontSize: fontSize.xs, color: colors.textMuted },
  kakaoButton: { marginBottom: spacing.xl },
  signupCta: { flexDirection: 'row', justifyContent: 'center', marginBottom: spacing.xl },
  signupCtaText: { fontSize: fontSize.sm, color: colors.textSecondary },
  link: { fontSize: fontSize.sm, color: colors.primary, fontWeight: fontWeight.bold, textDecorationLine: 'underline' },
  notice: { flexDirection: 'row', gap: spacing.sm, backgroundColor: colors.primarySubtle, borderRadius: radius.md, padding: spacing.md },
  noticeText: { flex: 1, fontSize: fontSize.xs, color: colors.textSecondary, lineHeight: 18 },
})
