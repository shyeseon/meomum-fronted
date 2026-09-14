// Vue 버전 pages/Auth/SignUpPage.vue 포팅. AGENTS.md 절대 규칙: 필수 동의 4종
// (TERMS·PRIVACY·SENSITIVE_HEALTH·AI_PROCESSING) 없으면 가입 자체를 막는다. SHARE만 선택 동의.
import { useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button } from '../components/Button'
import { TextField } from '../components/TextField'
import { ConsentDetailModal } from '../components/ConsentDetailModal'
import { useAuthStore } from '../lib/store/authStore'
import { ApiError } from '../lib/http'
import { CONSENT_DISCLOSURES } from '../lib/consentDisclosures'
import { colors, fontSize, fontWeight, radius, spacing } from '../theme/tokens'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/

function Checkbox({
  label,
  checked,
  onToggle,
  onViewPress,
}: {
  label: string
  checked: boolean
  onToggle: () => void
  onViewPress?: () => void
}) {
  return (
    <View style={styles.checkboxRow}>
      <Pressable style={styles.checkboxRowMain} onPress={onToggle}>
        <View style={[styles.checkboxBox, checked && styles.checkboxBoxChecked]}>
          {checked ? <Text style={styles.checkboxMark}>✓</Text> : null}
        </View>
        <Text style={styles.checkboxLabel}>{label}</Text>
      </Pressable>
      {onViewPress ? (
        <Pressable onPress={onViewPress} hitSlop={8}>
          <Text style={styles.viewLink}>보기</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

export default function SignUpScreen() {
  const router = useRouter()
  const signup = useAuthStore((s) => s.signup)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [nickname, setNickname] = useState('')

  const [agreeTerms, setAgreeTerms] = useState(false)
  const [agreePrivacy, setAgreePrivacy] = useState(false)
  const [agreeHealth, setAgreeHealth] = useState(false)
  const [agreeAi, setAgreeAi] = useState(false)
  const [agreeShare, setAgreeShare] = useState(false)

  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // "보기"를 누른 동의 항목의 상세 고지(수집목적/항목/보유기간 등)를 모달로 보여준다.
  const [activeConsentKey, setActiveConsentKey] = useState<string | null>(null)
  const activeDisclosure = activeConsentKey ? CONSENT_DISCLOSURES[activeConsentKey] : null

  const isEmailValid = EMAIL_RE.test(email)
  const isPasswordValid = PASSWORD_RE.test(password)
  const isPasswordMatch = passwordConfirm !== '' && password === passwordConfirm
  const isNicknameValid = nickname.trim().length > 0

  const agreeAll = agreeTerms && agreePrivacy && agreeHealth && agreeAi && agreeShare
  function toggleAgreeAll() {
    const next = !agreeAll
    setAgreeTerms(next)
    setAgreePrivacy(next)
    setAgreeHealth(next)
    setAgreeAi(next)
    setAgreeShare(next)
  }

  const canSubmit = useMemo(
    () =>
      isEmailValid &&
      isPasswordValid &&
      isPasswordMatch &&
      isNicknameValid &&
      agreeTerms &&
      agreePrivacy &&
      agreeHealth &&
      agreeAi &&
      !submitting,
    [isEmailValid, isPasswordValid, isPasswordMatch, isNicknameValid, agreeTerms, agreePrivacy, agreeHealth, agreeAi, submitting],
  )

  async function submit() {
    if (!canSubmit) return
    setErrorMessage('')
    setSubmitting(true)
    try {
      await signup({ email: email.trim(), password, nickname: nickname.trim(), agreeShare })
      router.replace('/(tabs)')
    } catch (error) {
      setErrorMessage(error instanceof ApiError ? error.message : '회원가입에 실패했어요. 잠시 후 다시 시도해주세요.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Pressable style={styles.back} onPress={() => router.back()} accessibilityLabel="뒤로가기">
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <Text style={styles.headerTitle}>회원가입</Text>
        </View>

        <View style={styles.progressBar}>
          <View style={styles.progressFill} />
        </View>
        <Text style={styles.step}>1 / 2 · 계정 만들기</Text>

        <Text style={styles.title}>머뭄에서{'\n'}회복을 기록해볼까요?</Text>
        <Text style={styles.desc}>가입 후 웰니스 유형 분석까지 3분이면 충분해요.</Text>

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
            placeholder="영문+숫자 포함 8자 이상"
            secureTextEntry
            autoComplete="password-new"
          />
          <TextField
            label="비밀번호 확인"
            value={passwordConfirm}
            onChangeText={setPasswordConfirm}
            placeholder="비밀번호를 한 번 더 입력해주세요"
            secureTextEntry
          />
          <TextField label="닉네임" value={nickname} onChangeText={setNickname} placeholder="닉네임을 입력해주세요" />

          <View style={styles.consents}>
            <Checkbox label="전체 동의" checked={agreeAll} onToggle={toggleAgreeAll} />
            <View style={styles.divider} />
            <Checkbox
              label="[필수] 이용약관 동의"
              checked={agreeTerms}
              onToggle={() => setAgreeTerms((v) => !v)}
              onViewPress={() => setActiveConsentKey('TERMS')}
            />
            <Checkbox
              label="[필수] 개인정보 수집·이용 동의"
              checked={agreePrivacy}
              onToggle={() => setAgreePrivacy((v) => !v)}
              onViewPress={() => setActiveConsentKey('PRIVACY')}
            />
            <Checkbox
              label="[필수] 민감정보(건강) 처리 동의"
              checked={agreeHealth}
              onToggle={() => setAgreeHealth((v) => !v)}
              onViewPress={() => setActiveConsentKey('SENSITIVE_HEALTH')}
            />
            <Checkbox
              label="[필수] AI 분석 처리 동의"
              checked={agreeAi}
              onToggle={() => setAgreeAi((v) => !v)}
              onViewPress={() => setActiveConsentKey('AI_PROCESSING')}
            />
            <Checkbox
              label="[선택] 익명 기록 공유 동의"
              checked={agreeShare}
              onToggle={() => setAgreeShare((v) => !v)}
              onViewPress={() => setActiveConsentKey('SHARE')}
            />
            <Text style={styles.consentFootnote}>
              각 항목의 수집 목적·항목·보유기간은 "보기"에서 확인할 수 있어요. 동의를 거부하실 권리가 있으며, [필수] 항목에
              동의하지 않으시면 회원가입이 불가해요. [선택] 항목은 동의하지 않아도 가입에 제한이 없어요.
            </Text>
          </View>

          {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

          <Button title="다음" onPress={submit} disabled={!canSubmit} loading={submitting} />
        </View>
      </ScrollView>

      <ConsentDetailModal disclosure={activeDisclosure} onClose={() => setActiveConsentKey(null)} />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing['2xl'] },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.lg },
  back: { width: 40, height: 40, borderRadius: radius.full, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 22, color: colors.textPrimary },
  headerTitle: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: colors.textPrimary },
  progressBar: { height: 6, backgroundColor: colors.border, borderRadius: radius.full, overflow: 'hidden', marginBottom: spacing.sm },
  progressFill: { width: '50%', height: '100%', backgroundColor: colors.primary, borderRadius: radius.full },
  step: { fontSize: fontSize.xs, color: colors.textMuted, marginBottom: spacing.xl },
  title: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, lineHeight: 30, marginBottom: spacing.sm, color: colors.textPrimary },
  desc: { fontSize: fontSize.sm, color: colors.textMuted, marginBottom: spacing.xl },
  form: { gap: spacing.lg },
  consents: { gap: spacing.sm, backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: spacing.md },
  divider: { height: 1, backgroundColor: colors.borderLight, marginVertical: spacing.xs },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.xs },
  checkboxRowMain: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 },
  checkboxBox: { width: 20, height: 20, borderRadius: radius.sm, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  checkboxBoxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkboxMark: { color: '#fff', fontSize: 12, fontWeight: fontWeight.bold },
  checkboxLabel: { fontSize: fontSize.sm, color: colors.textSecondary },
  viewLink: { fontSize: fontSize.xs, color: colors.textMuted, textDecorationLine: 'underline' },
  consentFootnote: {
    fontSize: 11,
    color: colors.textMuted,
    lineHeight: 16,
    paddingTop: spacing.sm,
    marginTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  error: { fontSize: fontSize.xs, color: colors.error },
})
