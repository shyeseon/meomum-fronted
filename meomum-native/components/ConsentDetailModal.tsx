// Vue 버전(components/common/ConsentDetailModal.vue)의 RN 포팅.
// 개인정보 수집 전 고지 모달 — 회원가입 동의 항목의 "보기"를 눌렀을 때 뜬다.
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors, fontSize, fontWeight, radius, spacing } from '../theme/tokens'
import type { ConsentDisclosure } from '../lib/consentDisclosures'

export function ConsentDetailModal({ disclosure, onClose }: { disclosure: ConsentDisclosure | null; onClose: () => void }) {
  return (
    <Modal visible={!!disclosure} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheetWrap} onPress={(e) => e.stopPropagation()}>
          <SafeAreaView edges={['bottom']} style={styles.sheet}>
            {disclosure ? (
              <>
                <View style={styles.header}>
                  <Text style={styles.title}>{disclosure.title}</Text>
                  <Pressable onPress={onClose} accessibilityLabel="닫기" hitSlop={8}>
                    <Text style={styles.close}>✕</Text>
                  </Pressable>
                </View>

                <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
                  <View style={styles.section}>
                    <Text style={styles.label}>수집 목적</Text>
                    <Text style={styles.text}>{disclosure.purpose}</Text>
                  </View>

                  <View style={styles.section}>
                    <Text style={styles.label}>수집 항목</Text>
                    {disclosure.items.map((item) => (
                      <Text key={item.name} style={styles.listItem}>
                        · <Text style={{ fontWeight: fontWeight.bold }}>{item.name}</Text>
                        {item.note ? ` — ${item.note}` : ''}
                      </Text>
                    ))}
                  </View>

                  <View style={styles.section}>
                    <Text style={styles.label}>보유 및 이용 기간</Text>
                    <Text style={styles.text}>{disclosure.retention}</Text>
                  </View>

                  <View style={styles.section}>
                    <Text style={styles.label}>수집 근거</Text>
                    <Text style={styles.text}>{disclosure.basis}</Text>
                  </View>

                  <View style={styles.notice}>
                    <Text style={styles.noticeText}>
                      <Text style={{ fontWeight: fontWeight.bold }}>
                        귀하는 위 개인정보 수집·이용에 동의하지 않으실 권리가 있습니다.
                      </Text>
                      {'\n'}
                      {disclosure.refusalNote}
                    </Text>
                  </View>
                </ScrollView>

                <Pressable style={styles.confirmBtn} onPress={onClose}>
                  <Text style={styles.confirmBtnText}>확인했어요</Text>
                </Pressable>
              </>
            ) : null}
          </SafeAreaView>
        </Pressable>
      </Pressable>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheetWrap: { maxHeight: '82%' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: colors.textPrimary },
  close: { fontSize: 18, color: colors.textMuted, padding: spacing.xs },
  body: { flexGrow: 0 },
  bodyContent: { gap: spacing.md, paddingBottom: spacing.sm },
  section: { gap: 4 },
  label: { fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: colors.primary },
  text: { fontSize: fontSize.sm, color: colors.textSecondary, lineHeight: 22 },
  listItem: { fontSize: fontSize.sm, color: colors.textSecondary, lineHeight: 22 },
  notice: { backgroundColor: colors.primarySubtle, borderRadius: radius.md, padding: spacing.md },
  noticeText: { fontSize: fontSize.xs, color: colors.textSecondary, lineHeight: 20 },
  confirmBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  confirmBtnText: { color: '#fff', fontSize: fontSize.sm, fontWeight: fontWeight.bold },
})
