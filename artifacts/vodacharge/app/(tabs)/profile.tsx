import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';

function Row({ icon, label, value, danger, onPress }: {
  icon: string; label: string; value?: string; danger?: boolean; onPress?: () => void;
}) {
  const c = useColors();
  const Wrap = onPress ? TouchableOpacity : View;
  return (
    <Wrap
      style={[styles.row, { backgroundColor: c.card, borderColor: c.border }]}
      onPress={onPress}
      activeOpacity={0.78}
    >
      <View style={[styles.rowIcon, { backgroundColor: danger ? 'rgba(255,26,42,0.12)' : c.muted }]}>
        <Ionicons name={icon as any} size={18} color={danger ? c.primary : c.textSecondary} />
      </View>
      <Text style={[styles.rowLabel, { color: danger ? c.primary : c.text }]}>{label}</Text>
      {value && <Text style={[styles.rowValue, { color: c.textMuted }]}>{value}</Text>}
      {onPress && <Ionicons name="chevron-back" size={16} color={c.textMuted} />}
    </Wrap>
  );
}

export default function ProfileScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { loggedIn, msisdn, balance, transactions, logout } = useApp();
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const okTotal = transactions.filter((t) => t.status === 'ok').reduce((a, b) => a + b.amount, 0);
  const okCount = transactions.filter((t) => t.status === 'ok').length;

  const handleLogout = () => {
    Alert.alert('تسجيل الخروج', 'هل أنت متأكد من تسجيل الخروج؟', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'تأكيد', style: 'destructive',
        onPress: () => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); logout(); },
      },
    ]);
  };

  return (
    <View style={[styles.root, { backgroundColor: c.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 14, backgroundColor: c.topBar }]}>
        <View style={styles.brand}>
          <View style={[styles.brandIcon, { backgroundColor: c.primary }]}>
            <Ionicons name="person" size={16} color="#fff" />
          </View>
          <Text style={styles.brandName}>البروفايل</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: Platform.OS === 'web' ? 120 : 100, gap: 12 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Avatar card */}
        <View style={[styles.avatarCard, { backgroundColor: 'rgba(227,6,19,0.08)', borderColor: 'rgba(227,6,19,0.2)' }]}>
          <View style={[styles.avatar, { backgroundColor: c.primary }]}>
            <Ionicons name={loggedIn ? 'person' : 'person-outline'} size={30} color="#fff" />
          </View>
          <Text style={[styles.phone, { color: c.text }]}>{loggedIn && msisdn ? msisdn : 'غير مسجل'}</Text>
          <View style={[styles.loginBadge, { backgroundColor: loggedIn ? 'rgba(0,230,118,0.12)' : 'rgba(255,255,255,0.07)', borderColor: loggedIn ? 'rgba(0,230,118,0.25)' : 'rgba(255,255,255,0.1)' }]}>
            <Ionicons name={loggedIn ? 'checkmark-circle' : 'close-circle'} size={12} color={loggedIn ? c.success : c.textMuted} />
            <Text style={[styles.loginBadgeText, { color: loggedIn ? c.success : c.textMuted }]}>
              {loggedIn ? 'متصل بفودافون' : 'غير مسجل الدخول'}
            </Text>
          </View>
        </View>

        {/* Stats */}
        {loggedIn && (
          <View style={[styles.statsCard, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={styles.statItem}>
              <Text style={[styles.statVal, { color: c.text }]}>{transactions.length}</Text>
              <Text style={[styles.statLbl, { color: c.textMuted }]}>عمليات</Text>
            </View>
            <View style={[styles.statDiv, { backgroundColor: c.border }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statVal, { color: c.success }]}>{okCount}</Text>
              <Text style={[styles.statLbl, { color: c.textMuted }]}>ناجحة</Text>
            </View>
            <View style={[styles.statDiv, { backgroundColor: c.border }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statVal, { color: c.gold }]}>{okTotal} ج</Text>
              <Text style={[styles.statLbl, { color: c.textMuted }]}>محوّل</Text>
            </View>
          </View>
        )}

        {/* Info section */}
        <Text style={[styles.sectionTitle, { color: c.textMuted }]}>معلومات الحساب</Text>
        <Row icon="call-outline" label="رقم الهاتف" value={msisdn ?? '—'} />
        {balance !== null && <Row icon="wallet-outline" label="الرصيد" value={`${balance} ج`} />}

        <Text style={[styles.sectionTitle, { color: c.textMuted }]}>التطبيق</Text>
        <Row icon="information-circle-outline" label="الإصدار" value="1.0.0" />
        <Row icon="shield-checkmark-outline" label="الأمان" value="TLS مشفّر" />

        {loggedIn && (
          <>
            <Text style={[styles.sectionTitle, { color: c.textMuted }]}>الحساب</Text>
            <Row icon="log-out-outline" label="تسجيل الخروج" danger onPress={handleLogout} />
          </>
        )}
      </ScrollView>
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
  avatarCard: {
    borderRadius: 22, borderWidth: 1, padding: 24, alignItems: 'center', gap: 10,
  },
  avatar: {
    width: 70, height: 70, borderRadius: 35, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#E30613', shadowOpacity: 0.45, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
  phone: { fontSize: 20, fontWeight: '900', letterSpacing: 1 },
  loginBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    borderRadius: 100, paddingHorizontal: 14, paddingVertical: 6, borderWidth: 1,
  },
  loginBadgeText: { fontSize: 12, fontWeight: '700' },
  statsCard: {
    borderRadius: 18, borderWidth: 1, padding: 18,
    flexDirection: 'row', alignItems: 'center',
  },
  statItem: { flex: 1, alignItems: 'center', gap: 4 },
  statVal: { fontSize: 20, fontWeight: '900' },
  statLbl: { fontSize: 11, fontWeight: '600' },
  statDiv: { width: 1, height: 36 },
  sectionTitle: { fontSize: 12, fontWeight: '700', textAlign: 'right', paddingHorizontal: 4, marginTop: 6 },
  row: {
    borderRadius: 14, borderWidth: 1, padding: 15,
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  rowIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { flex: 1, fontSize: 14, fontWeight: '700', textAlign: 'right' },
  rowValue: { fontSize: 13, fontWeight: '600' },
});
