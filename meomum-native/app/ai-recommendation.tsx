// Vue 버전 pages/AIRecommendation/AIRecommendationPage.vue 포팅.
import { useEffect, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { getRecommendations } from '../lib/api/recommendations'
import { getCurrentWellnessType } from '../lib/api/wellness'
import { createTripFromProgram } from '../lib/api/trips'
import { ApiError } from '../lib/http'
import { Button } from '../components/Button'
import { colors, fontSize, fontWeight, radius, spacing } from '../theme/tokens'

const WELLNESS_TYPE_LABEL: Record<string, { icon: string; name: string; description: string }> = {
  FOREST: { icon: '🌲', name: '숲에 머무는 사람', description: '자연과 고요함에서 에너지를 얻는 유형' },
  WATER: { icon: '💧', name: '물가에서 쉬는 사람', description: '물과 흐름 곁에서 마음이 편안해지는 유형' },
  INNER: { icon: '🧘', name: '내면에 집중하는 사람', description: '고요히 나에게 집중할 때 회복되는 유형' },
  ACTIVITY: { icon: '⚡', name: '움직이며 회복하는 사람', description: '활동적인 경험을 통해 에너지를 얻는 유형' },
}

const AXIS_LABEL = [
  { key: 'scoreForest', label: '숲' },
  { key: 'scoreWater', label: '물' },
  { key: 'scoreInner', label: '내면' },
  { key: 'scoreActivity', label: '활동' },
]

export default function AIRecommendationScreen() {
  const router = useRouter()
  const [wellnessResult, setWellnessResult] = useState<any>(null)
  const [recommendations, setRecommendations] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [needsTest, setNeedsTest] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [addingId, setAddingId] = useState<string | null>(null)

  const typeInfo = wellnessResult ? WELLNESS_TYPE_LABEL[wellnessResult.wellnessType] || WELLNESS_TYPE_LABEL.FOREST : WELLNESS_TYPE_LABEL.FOREST

  async function load() {
    setLoading(true)
    setErrorMessage('')
    setNeedsTest(false)
    try {
      const [result, recs] = await Promise.all([getCurrentWellnessType(), getRecommendations(10)])
      setWellnessResult(result)
      setRecommendations(recs as any[])
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        setNeedsTest(true)
      } else {
        setErrorMessage('추천 결과를 불러오지 못했어요.')
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function addToTrip(rec: any) {
    if (!rec.programId || addingId) return
    setAddingId(rec.facilityId)
    try {
      const trip = await createTripFromProgram(rec.programId)
      router.push({ pathname: '/trip-plan', params: { tripId: trip.tripId } })
    } catch (error) {
      setErrorMessage(error instanceof ApiError ? error.message : '일정에 담지 못했어요.')
    } finally {
      setAddingId(null)
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <Pressable
          style={styles.back}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
          accessibilityLabel="뒤로가기"
        >
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.state}>불러오는 중...</Text>
      </SafeAreaView>
    )
  }

  if (needsTest) {
    return (
      <SafeAreaView style={styles.container}>
        <Pressable
          style={styles.back}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
          accessibilityLabel="뒤로가기"
        >
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <View style={{ padding: spacing.xl, alignItems: 'center', gap: spacing.md }}>
          <Text style={styles.state}>웰니스 유형 검사를 먼저 진행해주세요.</Text>
          <Button
            title="검사하러 가기"
            onPress={() => router.push('/wellness-test')}
            style={{ width: 'auto', paddingHorizontal: spacing.xl }}
          />
        </View>
      </SafeAreaView>
    )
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

        <View style={styles.badge}>
          <Text style={styles.badgeText}>🌿 추천 결과</Text>
        </View>
        <Text style={styles.title}>당신에게 맞는 웰니스 코스</Text>
        <Text style={styles.subtitle}>웰니스 유형 검사 결과를 바탕으로 찾은 프로그램이에요.</Text>

        <View style={styles.typeCard}>
          <Text style={{ fontSize: 32 }}>{typeInfo.icon}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.typeName}>{typeInfo.name}</Text>
            <Text style={styles.typeDesc}>{typeInfo.description}</Text>
          </View>
        </View>

        {wellnessResult && (
          <View style={styles.scoreSection}>
            {AXIS_LABEL.map((axis) => (
              <View key={axis.key} style={styles.scoreBarItem}>
                <Text style={styles.scoreBarLabel}>{axis.label}</Text>
                <View style={styles.progressBar}>
                  <View style={[styles.progressFill, { width: `${Number(wellnessResult[axis.key] || 0)}%` }]} />
                </View>
                <Text style={styles.scoreBarValue}>{wellnessResult[axis.key]}</Text>
              </View>
            ))}
          </View>
        )}
        {wellnessResult?.disclaimer ? <Text style={styles.disclaimer}>{wellnessResult.disclaimer}</Text> : null}

        {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

        <View style={styles.recommendations}>
          <Text style={styles.sectionLabel}>RECOMMENDATIONS</Text>
          <Text style={styles.sectionTitle}>추천 웰니스 시설</Text>

          <View style={{ gap: spacing.md }}>
            {recommendations.map((rec) => (
              <View key={rec.facilityId} style={styles.recCard}>
                <View style={styles.recTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.recName}>{rec.facilityName}</Text>
                    <Text style={styles.recLocation}>📍 {rec.baseAddr}</Text>
                    {rec.programName ? (
                      <Text style={styles.recPrice}>
                        {rec.programName} · {rec.priceText || '가격 문의'}
                      </Text>
                    ) : null}
                  </View>
                  <View style={styles.recMatch}>
                    <Text style={styles.recMatchText}>{rec.matchPercent}%</Text>
                    <Text style={styles.recMatchSmall}>매칭</Text>
                  </View>
                </View>
                <View style={styles.recActions}>
                  <Pressable style={styles.detailBtn} onPress={() => router.push({ pathname: '/facilities/[facilityId]', params: { facilityId: rec.facilityId } })}>
                    <Text style={styles.detailBtnText}>자세히 보기</Text>
                  </Pressable>
                  {rec.programId ? (
                    <Pressable
                      style={[styles.addBtn, addingId === rec.facilityId && styles.addBtnDisabled]}
                      disabled={addingId === rec.facilityId}
                      onPress={() => addToTrip(rec)}
                    >
                      <Text style={styles.addBtnText}>+ 일정 추가</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ))}
            {!recommendations.length && <Text style={styles.state}>아직 추천할 시설이 없어요.</Text>}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing['2xl'] },
  state: { textAlign: 'center', color: colors.textSecondary, paddingVertical: spacing.xl },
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
  badge: { alignSelf: 'flex-start', backgroundColor: colors.accent, borderRadius: radius.full, paddingVertical: 6, paddingHorizontal: 14, marginBottom: spacing.lg },
  badgeText: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: '#6b4c00' },
  title: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, marginBottom: spacing.xs, color: colors.textPrimary },
  subtitle: { fontSize: fontSize.sm, color: colors.textSecondary, marginBottom: spacing.lg },
  typeCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.primaryDark, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.lg },
  typeName: { fontSize: fontSize.base, fontWeight: fontWeight.bold, color: '#fff', marginBottom: 4 },
  typeDesc: { fontSize: fontSize.sm, color: 'rgba(255,255,255,0.75)' },
  scoreSection: { gap: spacing.sm, backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm },
  scoreBarItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  scoreBarLabel: { width: 40, fontSize: fontSize.xs, color: colors.textSecondary },
  progressBar: { flex: 1, height: 6, backgroundColor: colors.border, borderRadius: radius.full, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: radius.full },
  scoreBarValue: { width: 28, fontSize: fontSize.xs, color: colors.textMuted, textAlign: 'right' },
  disclaimer: { fontSize: fontSize.xs, color: colors.textMuted, marginBottom: spacing.lg },
  error: { fontSize: fontSize.sm, color: colors.error, marginBottom: spacing.md },
  recommendations: { gap: spacing.xs },
  sectionLabel: { fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: colors.textMuted, letterSpacing: 1 },
  sectionTitle: { fontSize: fontSize.md, fontWeight: fontWeight.bold, marginBottom: spacing.md, color: colors.textPrimary },
  recCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderLight, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  recTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  recName: { fontSize: fontSize.base, fontWeight: fontWeight.bold, color: colors.textPrimary, marginBottom: 4 },
  recLocation: { fontSize: fontSize.sm, color: colors.textSecondary },
  recPrice: { fontSize: fontSize.sm, color: colors.textMuted, marginTop: 2 },
  recMatch: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: spacing.xs, paddingHorizontal: spacing.sm, alignItems: 'center' },
  recMatchText: { fontSize: fontSize.base, fontWeight: fontWeight.bold, color: '#fff' },
  recMatchSmall: { fontSize: fontSize.xs, color: '#fff' },
  recActions: { flexDirection: 'row', gap: spacing.sm },
  detailBtn: { flex: 1, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.full, paddingVertical: 8, alignItems: 'center' },
  detailBtnText: { fontSize: fontSize.sm, color: colors.textSecondary },
  addBtn: { flex: 1, backgroundColor: colors.primary, borderRadius: radius.full, paddingVertical: 8, alignItems: 'center' },
  addBtnDisabled: { opacity: 0.6 },
  addBtnText: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: '#fff' },
})
