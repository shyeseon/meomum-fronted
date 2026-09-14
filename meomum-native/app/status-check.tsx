// Vue 버전 pages/StatusCheck/StatusCheckPage.vue 포팅.
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import Slider from '@react-native-community/slider'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { indicators } from '../lib/statusCheckData'
import { recordCourse, recordTrip } from '../lib/api/records'
import { ApiError } from '../lib/http'
import { Button } from '../components/Button'
import { colors, fontSize, fontWeight, radius, spacing } from '../theme/tokens'

function getScoreLabel(score: number) {
  if (score >= 75) return '좋음'
  if (score >= 50) return '보통'
  if (score >= 25) return '낮음'
  return '매우 낮음'
}

export default function StatusCheckScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ tripId?: string; itineraryItemId?: string; tab?: string }>()
  const tripId = params.tripId ?? null
  const itineraryItemId = params.itineraryItemId ?? null

  const [activeTab, setActiveTab] = useState<'before' | 'after'>(params.tab === 'after' ? 'after' : 'before')
  const [scores, setScores] = useState<Record<string, number>>(
    Object.fromEntries(indicators.map((ind) => [ind.id, ind.defaultValue])),
  )
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function submit() {
    if (submitting) return
    if (!tripId) {
      setErrorMessage('연결된 여행 일정이 없어요. 일정 화면에서 다시 시도해주세요.')
      return
    }

    const payload = {
      recordPhase: activeTab === 'before' ? 'BEFORE' : 'AFTER',
      scoreBodyRelaxation: scores.body,
      scoreMentalCalm: scores.mind,
      scoreVitality: scores.energy,
      scoreRecoverySense: scores.refresh,
    }

    setSubmitting(true)
    setErrorMessage('')
    try {
      if (itineraryItemId) {
        await recordCourse(tripId, itineraryItemId, payload)
      } else {
        await recordTrip(tripId, payload)
      }
      router.push('/ai-recommendation')
    } catch (error) {
      setErrorMessage(error instanceof ApiError ? error.message : '기록을 저장하지 못했어요.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable
          style={styles.back}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
          accessibilityLabel="뒤로가기"
        >
          <Text style={styles.backText}>‹</Text>
        </Pressable>

        <Text style={styles.title}>지금 나의 상태는?</Text>
        <Text style={styles.desc}>4가지 지표로 현재 웰니스 상태를 기록해요.</Text>

        <View style={styles.tabs}>
          <Pressable style={[styles.tab, activeTab === 'before' && styles.tabActive]} onPress={() => setActiveTab('before')}>
            <Text style={[styles.tabText, activeTab === 'before' && styles.tabTextActive]}>여행 전 설문</Text>
          </Pressable>
          <Pressable style={[styles.tab, activeTab === 'after' && styles.tabActive]} onPress={() => setActiveTab('after')}>
            <Text style={[styles.tabText, activeTab === 'after' && styles.tabTextActive]}>여행 후 설문</Text>
          </Pressable>
        </View>

        <View style={styles.sliders}>
          {indicators.map((indicator) => (
            <View key={indicator.id} style={styles.sliderItem}>
              <View style={styles.sliderHeader}>
                <Text style={styles.sliderIcon}>{indicator.icon}</Text>
                <View style={{ flex: 1 }}>
                  <View style={styles.sliderTitleRow}>
                    <Text style={styles.sliderLabel}>{indicator.label}</Text>
                    <Text style={styles.sliderScore}>{scores[indicator.id]}</Text>
                  </View>
                  <Text style={styles.sliderDesc}>{indicator.description}</Text>
                </View>
              </View>

              <Slider
                minimumValue={0}
                maximumValue={100}
                step={1}
                value={scores[indicator.id]}
                minimumTrackTintColor={colors.primary}
                maximumTrackTintColor={colors.border}
                thumbTintColor={colors.primary}
                onValueChange={(value) => setScores((prev) => ({ ...prev, [indicator.id]: value }))}
              />

              <View style={styles.sliderLabels}>
                <Text style={styles.sliderLabelText}>{indicator.minLabel}</Text>
                <Text style={styles.sliderLabelText}>{getScoreLabel(scores[indicator.id])}</Text>
                <Text style={styles.sliderLabelText}>{indicator.maxLabel}</Text>
              </View>
            </View>
          ))}
        </View>

        {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

        <Button
          title={submitting ? '저장하는 중...' : 'AI 분석 결과 보기 →'}
          onPress={submit}
          disabled={submitting}
          loading={submitting}
        />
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
  title: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.textPrimary, marginBottom: spacing.xs },
  desc: { fontSize: fontSize.sm, color: colors.textSecondary, marginBottom: spacing.lg },
  tabs: { flexDirection: 'row', backgroundColor: colors.surfaceAlt, borderRadius: radius.full, padding: 4, marginBottom: spacing.xl },
  tab: { flex: 1, paddingVertical: 9, borderRadius: radius.full, alignItems: 'center' },
  tabActive: { backgroundColor: colors.surface },
  tabText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium, color: colors.textSecondary },
  tabTextActive: { color: colors.primary, fontWeight: fontWeight.semibold },
  sliders: { gap: spacing.xl, marginBottom: spacing.xl },
  sliderItem: { gap: spacing.sm },
  sliderHeader: { flexDirection: 'row', gap: spacing.sm },
  sliderIcon: { fontSize: 22, marginTop: 2 },
  sliderTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  sliderLabel: { fontSize: fontSize.base, fontWeight: fontWeight.semibold, color: colors.textPrimary },
  sliderScore: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.primary },
  sliderDesc: { fontSize: fontSize.xs, color: colors.textMuted },
  sliderLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  sliderLabelText: { fontSize: fontSize.xs, color: colors.textMuted },
  error: { fontSize: fontSize.sm, color: colors.error, marginBottom: spacing.sm },
})
