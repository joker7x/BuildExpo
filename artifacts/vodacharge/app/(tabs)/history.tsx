import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { FlatList, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { Transaction } from '@/store/storage';

function formatDate(ts: number) {
  const d = new Date(ts);
  return d.toLocaleDateString('ar-EG', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function TxRow({ tx }: { tx: Transaction }) {
  const c = useColors();
  const statusMap = {
    ok: { color: c.success, icon: 'checkmark-circle' as const, label: 'ناجحة' },
    fail: { color: c.primary, icon: 'close-circle' as const, label: 'فشلت' },
    pend: { color: c.gold, icon: 'time' as const, label: 'معلقة' },
  };
  const st = statusMap[tx.status];
  return (
    <View style={[styles.row, { backgroundColor: c.card, borderColor: c.border }]}>
      <View style={styles.rowLeft}>
        <Ionicons name={st.icon} size={20} color={st.color} />
        <View>
          <Text style={[styles.rowStatus, { color: st.color }]}>{st.label}</Text>
          <Text style={[styles.rowDate, { color: c.textMuted }]}>{formatDate(tx.date)}</Text>
        </View>
      </View>
      <View style={styles.rowRight}>
        <Text style={[styles.rowName, { color: c.text }]}>{(tx as any).lbl ?? tx.productName}</Text>
        <Text style={[styles.rowReceiver, { color: c.textSecondary }]}>← {tx.receiver}</Text>
        <Text style={[styles.rowAmount, { color: tx.status === 'ok' ? c.success : c.textSecondary }]}>
          {tx.amount} ج
        </Text>
      </View>
    </View>
  );
}

export default function HistoryScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { transactions } = useApp();
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const total = transactions.filter((t) => t.status === 'ok').reduce((a, b) => a + b.amount, 0);
  const okCount = transactions.filter((t) => t.status === 'ok').length;

  return (
    <View style={[styles.root, { backgroundColor: c.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 14, backgroundColor: c.topBar }]}>
        <View style={styles.brand}>
          <View style={[styles.brandIcon, { backgroundColor: c.primary }]}>
            <Ionicons name="time" size={16} color="#fff" />
          </View>
          <Text style={styles.brandName}>سجل العمليات</Text>
        </View>
        <Text style={[styles.count, { color: c.textMuted }]}>{transactions.length} عملية</Text>
      </View>

      {transactions.length > 0 && (
        <View style={[styles.statsRow, { backgroundColor: c.surface }]}>
          <View style={styles.statItem}>
            <Text style={[styles.statVal, { color: c.success }]}>{okCount}</Text>
            <Text style={[styles.statLbl, { color: c.textMuted }]}>ناجحة</Text>
          </View>
          <View style={[styles.statDiv, { backgroundColor: c.border }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statVal, { color: c.text }]}>{total} ج</Text>
            <Text style={[styles.statLbl, { color: c.textMuted }]}>إجمالي</Text>
          </View>
          <View style={[styles.statDiv, { backgroundColor: c.border }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statVal, { color: c.primary }]}>{transactions.filter((t) => t.status === 'fail').length}</Text>
            <Text style={[styles.statLbl, { color: c.textMuted }]}>فشلت</Text>
          </View>
        </View>
      )}

      <FlatList
        data={transactions}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <TxRow tx={item} />}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: Platform.OS === 'web' ? 120 : 100,
          gap: 10,
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={52} color={c.textMuted} />
            <Text style={[styles.emptyTitle, { color: c.textMuted }]}>لا توجد عمليات</Text>
            <Text style={[styles.emptySub, { color: c.textMuted }]}>ستظهر عملياتك هنا بعد الشحن</Text>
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
  brandIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  brandName: { fontSize: 17, fontWeight: '900', color: '#fff' },
  count: { fontSize: 13, fontWeight: '600' },
  statsRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 14, paddingHorizontal: 20,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  statItem: { flex: 1, alignItems: 'center', gap: 4 },
  statVal: { fontSize: 18, fontWeight: '900' },
  statLbl: { fontSize: 11, fontWeight: '600' },
  statDiv: { width: 1, height: 32 },
  row: {
    borderRadius: 16, borderWidth: 1, padding: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowRight: { alignItems: 'flex-end', gap: 3 },
  rowName: { fontSize: 14, fontWeight: '700', textAlign: 'right' },
  rowReceiver: { fontSize: 12, textAlign: 'right' },
  rowAmount: { fontSize: 16, fontWeight: '900' },
  rowStatus: { fontSize: 12, fontWeight: '700' },
  rowDate: { fontSize: 10, marginTop: 2 },
  empty: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyTitle: { fontSize: 16, fontWeight: '800' },
  emptySub: { fontSize: 13 },
});
