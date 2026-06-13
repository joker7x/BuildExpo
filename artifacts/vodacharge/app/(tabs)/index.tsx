import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React from 'react';
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { Transaction } from '@/store/storage';

function formatDate(ts: number) {
  const d = new Date(ts);
  return d.toLocaleDateString('ar-EG', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function StatusBadge({ status }: { status: Transaction['status'] }) {
  const c = useColors();
  const map = {
    ok: { bg: 'rgba(0,230,118,0.12)', color: c.success, label: 'ناجحة' },
    fail: { bg: 'rgba(255,26,42,0.12)', color: c.primary, label: 'فشلت' },
    pend: { bg: 'rgba(255,179,0,0.12)', color: c.gold, label: 'معلقة' },
  };
  const s = map[status];
  return (
    <View style={[styles.badge, { backgroundColor: s.bg }]}>
      <Text style={[styles.badgeText, { color: s.color }]}>{s.label}</Text>
    </View>
  );
}

function TxCard({ tx }: { tx: Transaction }) {
  const c = useColors();
  return (
    <View style={[styles.txCard, { backgroundColor: c.card, borderColor: c.border }]}>
      <View style={[styles.txIcon, { backgroundColor: tx.type === 'fakka' ? 'rgba(227,6,19,0.15)' : 'rgba(255,179,0,0.15)' }]}>
        <Ionicons name={tx.type === 'fakka' ? 'flash' : 'card'} size={18} color={tx.type === 'fakka' ? c.primary : c.gold} />
      </View>
      <View style={styles.txInfo}>
        <Text style={[styles.txName, { color: c.text }]} numberOfLines={1}>{tx.lbl ?? tx.productName}</Text>
        <Text style={[styles.txSub, { color: c.textMuted }]}>{tx.receiver} · {formatDate(tx.date)}</Text>
      </View>
      <View style={styles.txRight}>
        <Text style={[styles.txAmount, { color: tx.status === 'ok' ? c.success : c.textSecondary }]}>
          {tx.amount} ج
        </Text>
        <StatusBadge status={tx.status} />
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { loggedIn, balance, transactions } = useApp();
  const recent = transactions.slice(0, 5);

  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  return (
    <View style={[styles.root, { backgroundColor: c.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 14, backgroundColor: c.topBar }]}>
        <View style={styles.brand}>
          <View style={[styles.brandIcon, { backgroundColor: c.primary }]}>
            <Ionicons name="flash" size={16} color="#fff" />
          </View>
          <Text style={styles.brandName}>
            Voda<Text style={{ color: c.primary }}>Charge</Text>
          </Text>
        </View>
        {loggedIn && balance !== null && (
          <View style={[styles.balBadge, { backgroundColor: 'rgba(0,230,118,0.1)', borderColor: 'rgba(0,230,118,0.2)' }]}>
            <Ionicons name="wallet" size={12} color={c.success} />
            <Text style={[styles.balText, { color: c.success }]}>{balance} ج</Text>
          </View>
        )}
      </View>

      <FlatList
        data={recent}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? 120 : 100, paddingHorizontal: 16 }}
        ListHeaderComponent={
          <>
            {/* Hero Card */}
            <View style={[styles.heroCard, { backgroundColor: 'rgba(227,6,19,0.08)', borderColor: 'rgba(227,6,19,0.25)' }]}>
              <Text style={[styles.heroLabel, { color: c.textMuted }]}>رصيد فودافون كاش</Text>
              <Text style={[styles.heroBalance, { color: c.text }]}>
                {loggedIn && balance !== null ? `${balance}` : '—'}
                <Text style={[styles.heroUnit, { color: c.textSecondary }]}> ج</Text>
              </Text>
              <Text style={[styles.heroSub, { color: c.textMuted }]}>
                {loggedIn ? 'رصيد فودافون كاش الحالي' : 'سجّل الدخول لعرض رصيدك'}
              </Text>
              <View style={styles.heroBadges}>
                <View style={[styles.heroBadge, { backgroundColor: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.1)' }]}>
                  <Ionicons name="lock-closed" size={10} color={c.textSecondary} />
                  <Text style={[styles.heroBadgeText, { color: c.textSecondary }]}>مشفّر</Text>
                </View>
                <View style={[styles.heroBadge, { backgroundColor: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.1)' }]}>
                  <Ionicons name="download" size={10} color={c.textSecondary} />
                  <Text style={[styles.heroBadgeText, { color: c.textSecondary }]}>مباشر</Text>
                </View>
                <View style={[styles.heroBadge, { backgroundColor: loggedIn ? 'rgba(0,230,118,0.1)' : 'rgba(255,255,255,0.06)', borderColor: loggedIn ? 'rgba(0,230,118,0.2)' : 'rgba(255,255,255,0.1)' }]}>
                  <Ionicons name={loggedIn ? 'checkmark-circle' : 'alert-circle'} size={10} color={loggedIn ? c.success : c.textSecondary} />
                  <Text style={[styles.heroBadgeText, { color: loggedIn ? c.success : c.textSecondary }]}>{loggedIn ? 'متصل' : 'غير متصل'}</Text>
                </View>
              </View>
            </View>

            {/* Quick Access */}
            <Text style={[styles.sectionTitle, { color: c.textSecondary }]}>وصول سريع</Text>
            <View style={styles.quickGrid}>
              <TouchableOpacity
                style={[styles.quickCard, { backgroundColor: c.card, borderColor: c.border }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push('/(tabs)/charge');
                }}
                activeOpacity={0.75}
              >
                <View style={[styles.quickIcon, { backgroundColor: 'rgba(227,6,19,0.18)' }]}>
                  <Ionicons name="flash" size={22} color={c.primary} />
                </View>
                <Text style={[styles.quickName, { color: c.text }]}>شحن فكة</Text>
                <Text style={[styles.quickSub, { color: c.textMuted }]}>Fakka & Mared</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.quickCard, { backgroundColor: c.card, borderColor: c.border }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push('/(tabs)/history');
                }}
                activeOpacity={0.75}
              >
                <View style={[styles.quickIcon, { backgroundColor: 'rgba(21,101,192,0.18)' }]}>
                  <Ionicons name="time" size={22} color="#1E88E5" />
                </View>
                <Text style={[styles.quickName, { color: c.text }]}>السجل</Text>
                <Text style={[styles.quickSub, { color: c.textMuted }]}>آخر العمليات</Text>
              </TouchableOpacity>
            </View>

            {recent.length > 0 && (
              <Text style={[styles.sectionTitle, { color: c.textSecondary }]}>آخر المعاملات</Text>
            )}
          </>
        }
        renderItem={({ item }) => <TxCard tx={item} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={44} color={c.textMuted} />
            <Text style={[styles.emptyText, { color: c.textMuted }]}>لا توجد معاملات بعد</Text>
            <Text style={[styles.emptySub, { color: c.textMuted }]}>ابدأ بشحن فكة أو ماريد</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 18, paddingBottom: 14,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIcon: {
    width: 34, height: 34, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#E30613', shadowOpacity: 0.45, shadowRadius: 8, shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  brandName: { fontSize: 18, fontWeight: '900', color: '#fff', letterSpacing: -0.3 },
  balBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    borderRadius: 100, paddingHorizontal: 12, paddingVertical: 5,
    borderWidth: 1,
  },
  balText: { fontSize: 12, fontWeight: '800' },
  heroCard: {
    borderRadius: 20, borderWidth: 1, padding: 20, marginTop: 18, marginBottom: 14,
  },
  heroLabel: { fontSize: 12, fontWeight: '700', textAlign: 'right' },
  heroBalance: { fontSize: 48, fontWeight: '900', textAlign: 'right', marginTop: 4 },
  heroUnit: { fontSize: 20, fontWeight: '700' },
  heroSub: { fontSize: 12, textAlign: 'right', marginTop: 4 },
  heroBadges: { flexDirection: 'row', gap: 8, marginTop: 14, justifyContent: 'flex-end' },
  heroBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderRadius: 100, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1,
  },
  heroBadgeText: { fontSize: 10, fontWeight: '700' },
  sectionTitle: { fontSize: 13, fontWeight: '700', marginBottom: 10, textAlign: 'right' },
  quickGrid: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  quickCard: {
    flex: 1, borderRadius: 18, borderWidth: 1, padding: 16, alignItems: 'flex-end',
  },
  quickIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  quickName: { fontSize: 14, fontWeight: '800', textAlign: 'right' },
  quickSub: { fontSize: 11, textAlign: 'right', marginTop: 3 },
  txCard: {
    borderRadius: 16, borderWidth: 1, padding: 14, marginBottom: 10,
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  txIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  txInfo: { flex: 1, alignItems: 'flex-end' },
  txName: { fontSize: 14, fontWeight: '700', textAlign: 'right' },
  txSub: { fontSize: 11, textAlign: 'right', marginTop: 3 },
  txRight: { alignItems: 'flex-end', gap: 5 },
  txAmount: { fontSize: 15, fontWeight: '800' },
  badge: { borderRadius: 100, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontSize: 10, fontWeight: '700' },
  empty: { alignItems: 'center', paddingTop: 40, gap: 10 },
  emptyText: { fontSize: 15, fontWeight: '700' },
  emptySub: { fontSize: 12 },
});
