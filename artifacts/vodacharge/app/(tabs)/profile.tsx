import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { getAccessToken, getSeamlessAndMsisdn } from '@/services/api';

function SectionTitle({ label }: { label: string }) {
  const c = useColors();
  return (
    <Text style={[styles.sectionTitle, { color: c.textMuted }]}>{label}</Text>
  );
}

function InfoRow({ icon, label, value, onPress, danger, badge }: {
  icon: string; label: string; value?: string;
  onPress?: () => void; danger?: boolean; badge?: string;
}) {
  const c = useColors();
  const Wrap = onPress ? TouchableOpacity : View;
  return (
    <Wrap
      style={[styles.row, { backgroundColor: c.card, borderColor: c.border }]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={[styles.rowIcon, { backgroundColor: danger ? 'rgba(227,6,19,0.12)' : 'rgba(255,255,255,0.06)' }]}>
        <Ionicons name={icon as any} size={17} color={danger ? c.primary : c.textSecondary} />
      </View>
      <Text style={[styles.rowLabel, { color: danger ? c.primary : c.text }]}>{label}</Text>
      {badge && (
        <View style={[styles.badge, { backgroundColor: 'rgba(0,230,118,0.12)', borderColor: 'rgba(0,230,118,0.25)' }]}>
          <Text style={{ fontSize: 10, color: c.success, fontWeight: '800' }}>{badge}</Text>
        </View>
      )}
      {value && <Text style={[styles.rowValue, { color: c.textMuted }]}>{value}</Text>}
      {onPress && <Ionicons name="chevron-back" size={15} color={c.textMuted} />}
    </Wrap>
  );
}

// Single account card shown in the accounts list
function AccountCard({
  msisdn, isActive, onSwitch, onRemove, switchLoading,
}: {
  msisdn: string; isActive: boolean; switchLoading: boolean;
  onSwitch: () => void; onRemove: () => void;
}) {
  const c = useColors();
  return (
    <View style={[
      styles.accountCard,
      {
        backgroundColor: isActive ? 'rgba(227,6,19,0.08)' : 'rgba(255,255,255,0.04)',
        borderColor: isActive ? 'rgba(227,6,19,0.35)' : 'rgba(255,255,255,0.08)',
      },
    ]}>
      {/* SIM icon */}
      <View style={[styles.simIcon, { backgroundColor: isActive ? 'rgba(227,6,19,0.15)' : 'rgba(255,255,255,0.07)' }]}>
        <Ionicons name="phone-portrait-outline" size={18} color={isActive ? c.primary : c.textSecondary} />
      </View>

      {/* Number + status */}
      <View style={{ flex: 1 }}>
        <Text style={[styles.accountNumber, { color: isActive ? c.text : c.textSecondary }]}>{msisdn}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 }}>
          <View style={[styles.dot, { backgroundColor: isActive ? c.primary : c.textMuted }]} />
          <Text style={[styles.accountStatus, { color: isActive ? c.primary : c.textMuted }]}>
            {isActive ? 'الشريحة النشطة' : 'فودافون مصر'}
          </Text>
        </View>
      </View>

      {/* Actions */}
      {isActive ? (
        <View style={[styles.activeBadge, { backgroundColor: 'rgba(227,6,19,0.12)', borderColor: 'rgba(227,6,19,0.25)' }]}>
          <Ionicons name="checkmark-circle" size={12} color={c.primary} />
          <Text style={{ fontSize: 11, color: c.primary, fontWeight: '800' }}>نشط</Text>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity
            onPress={onSwitch}
            style={[styles.switchBtn, { backgroundColor: 'rgba(227,6,19,0.1)', borderColor: 'rgba(227,6,19,0.25)' }]}
          >
            {switchLoading
              ? <ActivityIndicator size="small" color={c.primary} />
              : <Text style={{ fontSize: 12, color: c.primary, fontWeight: '800' }}>تفعيل</Text>}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onRemove}
            style={[styles.removeBtn, { backgroundColor: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.1)' }]}
          >
            <Ionicons name="trash-outline" size={14} color={c.textMuted} />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

export default function ProfileScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { loggedIn, msisdn, balance, transactions, savedAccounts, logout, addAccount, switchAccount, removeAccount } = useApp();
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const [addingAccount, setAddingAccount] = useState(false);
  const [addError, setAddError] = useState('');
  const [switchingMsisdn, setSwitchingMsisdn] = useState<string | null>(null);

  const okTotal = transactions.filter((t) => t.status === 'ok').reduce((a, b) => a + b.amount, 0);
  const okCount = transactions.filter((t) => t.status === 'ok').length;
  const failCount = transactions.filter((t) => t.status === 'fail').length;

  const handleLogout = () => {
    Alert.alert('تسجيل الخروج', 'سيتم مسح جميع الحسابات المحفوظة', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'تأكيد', style: 'destructive',
        onPress: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          logout();
        },
      },
    ]);
  };

  // Add a new SIM via Seamless
  const handleAddAccount = async () => {
    setAddingAccount(true);
    setAddError('');
    try {
      const { seamlessToken, msisdn: newMsisdn } = await getSeamlessAndMsisdn();
      const token = await getAccessToken(seamlessToken);
      await addAccount(newMsisdn, token);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'فشل تسجيل الشريحة';
      setAddError(msg);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setAddingAccount(false);
    }
  };

  // Switch to a saved account via Seamless (re-authenticate)
  const handleSwitch = async (targetMsisdn: string) => {
    setSwitchingMsisdn(targetMsisdn);
    setAddError('');
    try {
      const { seamlessToken, msisdn: detectedMsisdn } = await getSeamlessAndMsisdn();
      if (detectedMsisdn !== targetMsisdn) {
        setAddError(`الشبكة الحالية للرقم ${detectedMsisdn}، ليس ${targetMsisdn}`);
        setSwitchingMsisdn(null);
        return;
      }
      const token = await getAccessToken(seamlessToken);
      await switchAccount(targetMsisdn, token);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'فشل التبديل';
      setAddError(msg);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setSwitchingMsisdn(null);
    }
  };

  const handleRemove = (m: string) => {
    Alert.alert('حذف الحساب', `هل تريد حذف ${m}؟`, [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'حذف', style: 'destructive',
        onPress: () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); removeAccount(m); },
      },
    ]);
  };

  return (
    <View style={[styles.root, { backgroundColor: c.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 14, backgroundColor: c.topBar }]}>
        <View style={styles.brand}>
          <View style={[styles.brandIcon, { backgroundColor: c.primary }]}>
            <Ionicons name="person" size={16} color="#fff" />
          </View>
          <Text style={styles.brandName}>البروفايل</Text>
        </View>
        {loggedIn && (
          <View style={[styles.connBadge, { backgroundColor: 'rgba(0,230,118,0.1)', borderColor: 'rgba(0,230,118,0.22)' }]}>
            <View style={[styles.dot, { backgroundColor: c.success }]} />
            <Text style={{ fontSize: 11, color: c.success, fontWeight: '700' }}>متصل</Text>
          </View>
        )}
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: Platform.OS === 'web' ? 120 : 100, gap: 10 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Avatar card ── */}
        <View style={[styles.avatarCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={[styles.avatarWrap]}>
            <View style={[styles.avatar, { backgroundColor: c.primary }]}>
              <Ionicons name={loggedIn ? 'person' : 'person-outline'} size={28} color="#fff" />
            </View>
            {loggedIn && (
              <View style={[styles.avatarDot, { backgroundColor: c.success, borderColor: c.background }]} />
            )}
          </View>
          <View style={{ alignItems: 'center', gap: 5 }}>
            <Text style={[styles.phone, { color: c.text }]}>
              {loggedIn && msisdn ? msisdn : 'غير مسجّل'}
            </Text>
            <View style={[
              styles.loginBadge,
              {
                backgroundColor: loggedIn ? 'rgba(0,230,118,0.08)' : 'rgba(255,255,255,0.05)',
                borderColor: loggedIn ? 'rgba(0,230,118,0.22)' : 'rgba(255,255,255,0.1)',
              },
            ]}>
              <Ionicons
                name={loggedIn ? 'checkmark-circle' : 'close-circle'}
                size={11} color={loggedIn ? c.success : c.textMuted}
              />
              <Text style={[styles.loginBadgeText, { color: loggedIn ? c.success : c.textMuted }]}>
                {loggedIn ? 'متصل بفودافون' : 'غير مسجّل'}
              </Text>
            </View>
          </View>
        </View>

        {/* ── Stats ── */}
        {loggedIn && (
          <View style={[styles.statsCard, { backgroundColor: c.card, borderColor: c.border }]}>
            {[
              { val: transactions.length.toString(), lbl: 'عمليات', color: c.text },
              { val: okCount.toString(), lbl: 'ناجحة', color: c.success },
              { val: failCount.toString(), lbl: 'فاشلة', color: c.primary },
              { val: `${okTotal}ج`, lbl: 'محوّل', color: c.gold },
            ].map((s, i, arr) => (
              <React.Fragment key={s.lbl}>
                <View style={styles.statItem}>
                  <Text style={[styles.statVal, { color: s.color }]}>{s.val}</Text>
                  <Text style={[styles.statLbl, { color: c.textMuted }]}>{s.lbl}</Text>
                </View>
                {i < arr.length - 1 && <View style={[styles.statDiv, { backgroundColor: c.border }]} />}
              </React.Fragment>
            ))}
          </View>
        )}

        {/* ── Accounts / SIM management ── */}
        <SectionTitle label="إدارة الشرائح" />

        <View style={[styles.accountsContainer, { backgroundColor: c.card, borderColor: c.border }]}>
          {/* Header */}
          <View style={[styles.accountsHeader, { borderBottomColor: c.border }]}>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.accountsTitle, { color: c.text }]}>شرائح فودافون</Text>
              <Text style={[styles.accountsSub, { color: c.textMuted }]}>
                {savedAccounts.length === 0 ? 'لا توجد شرائح محفوظة' : `${savedAccounts.length} شريحة محفوظة`}
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleAddAccount}
              disabled={addingAccount}
              style={[styles.addBtn, { backgroundColor: 'rgba(227,6,19,0.1)', borderColor: 'rgba(227,6,19,0.3)' }]}
            >
              {addingAccount
                ? <ActivityIndicator size="small" color={c.primary} />
                : <>
                    <Ionicons name="add" size={16} color={c.primary} />
                    <Text style={{ fontSize: 12, color: c.primary, fontWeight: '800' }}>إضافة</Text>
                  </>}
            </TouchableOpacity>
          </View>

          {/* Error */}
          {addError ? (
            <View style={[styles.addErrorBox, { backgroundColor: 'rgba(227,6,19,0.07)', borderColor: 'rgba(227,6,19,0.2)' }]}>
              <Ionicons name="alert-circle" size={13} color={c.primary} />
              <Text style={[styles.addErrorText, { color: c.primary }]}>{addError}</Text>
            </View>
          ) : null}

          {/* Accounts list */}
          <View style={{ padding: 12, gap: 10 }}>
            {savedAccounts.length === 0 && !loggedIn ? (
              <View style={styles.emptyAccounts}>
                <Ionicons name="phone-portrait-outline" size={32} color={c.textMuted} />
                <Text style={[styles.emptyText, { color: c.textMuted }]}>
                  اضغط "إضافة" وأنت على داتا فودافون لتسجيل شريحتك
                </Text>
              </View>
            ) : (
              <>
                {/* Show current account even if not in savedAccounts yet */}
                {loggedIn && msisdn && !savedAccounts.find((a) => a.msisdn === msisdn) && (
                  <AccountCard
                    key={msisdn}
                    msisdn={msisdn}
                    isActive
                    switchLoading={false}
                    onSwitch={() => {}}
                    onRemove={() => handleRemove(msisdn)}
                  />
                )}
                {savedAccounts.map((acc) => (
                  <AccountCard
                    key={acc.msisdn}
                    msisdn={acc.msisdn}
                    isActive={acc.msisdn === msisdn}
                    switchLoading={switchingMsisdn === acc.msisdn}
                    onSwitch={() => handleSwitch(acc.msisdn)}
                    onRemove={() => handleRemove(acc.msisdn)}
                  />
                ))}
              </>
            )}
          </View>

          {/* Info hint */}
          <View style={[styles.simHint, { borderTopColor: c.border, backgroundColor: 'rgba(255,179,0,0.04)' }]}>
            <Ionicons name="information-circle-outline" size={13} color={c.gold} />
            <Text style={[styles.simHintText, { color: c.textMuted }]}>
              لتبديل الشريحة: ضع الشريحة المطلوبة وافتح داتا فودافون ثم اضغط "تفعيل"
            </Text>
          </View>
        </View>

        {/* ── Account info ── */}
        <SectionTitle label="معلومات الحساب" />
        <InfoRow icon="call-outline" label="الرقم النشط" value={msisdn ?? '—'} />
        {balance !== null && (
          <InfoRow icon="wallet-outline" label="الرصيد" value={`${balance} ج`} />
        )}

        {/* ── App ── */}
        <SectionTitle label="التطبيق" />
        <InfoRow icon="information-circle-outline" label="الإصدار" value="1.0.0" />
        <InfoRow icon="shield-checkmark-outline" label="الأمان" value="TLS مشفّر" />
        <InfoRow icon="cellular-outline" label="المصادقة" value="Seamless" badge="تلقائي" />

        {/* ── Logout ── */}
        {loggedIn && (
          <>
            <SectionTitle label="الحساب" />
            <InfoRow icon="log-out-outline" label="تسجيل الخروج الكامل" danger onPress={handleLogout} />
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
  connBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    borderRadius: 100, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 5,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },

  // Avatar
  avatarCard: {
    borderRadius: 20, borderWidth: 1, padding: 24,
    flexDirection: 'row', alignItems: 'center', gap: 18,
  },
  avatarWrap: { position: 'relative' },
  avatar: {
    width: 64, height: 64, borderRadius: 32,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#E30613', shadowOpacity: 0.5, shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
  avatarDot: {
    position: 'absolute', bottom: 2, right: 2,
    width: 14, height: 14, borderRadius: 7, borderWidth: 2,
  },
  phone: { fontSize: 18, fontWeight: '900', letterSpacing: 0.5 },
  loginBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    borderRadius: 100, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1,
  },
  loginBadgeText: { fontSize: 11, fontWeight: '700' },

  // Stats
  statsCard: {
    borderRadius: 18, borderWidth: 1, padding: 16,
    flexDirection: 'row', alignItems: 'center',
  },
  statItem: { flex: 1, alignItems: 'center', gap: 3 },
  statVal: { fontSize: 18, fontWeight: '900' },
  statLbl: { fontSize: 10, fontWeight: '600' },
  statDiv: { width: 1, height: 32 },

  // Accounts
  accountsContainer: { borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  accountsHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: 14, borderBottomWidth: 1,
  },
  accountsTitle: { fontSize: 14, fontWeight: '800' },
  accountsSub: { fontSize: 11, marginTop: 2 },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8,
  },
  addErrorBox: {
    flexDirection: 'row', gap: 6, alignItems: 'center',
    marginHorizontal: 12, borderRadius: 10, borderWidth: 1, padding: 9,
  },
  addErrorText: { fontSize: 11, fontWeight: '700', flex: 1, textAlign: 'right' },
  emptyAccounts: { alignItems: 'center', gap: 10, paddingVertical: 20 },
  emptyText: { fontSize: 12, textAlign: 'center', lineHeight: 18 },

  accountCard: {
    borderRadius: 14, borderWidth: 1, padding: 12,
    flexDirection: 'row', alignItems: 'center', gap: 10,
  },
  simIcon: {
    width: 40, height: 40, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  accountNumber: { fontSize: 14, fontWeight: '800', letterSpacing: 0.3 },
  accountStatus: { fontSize: 10, fontWeight: '600' },
  activeBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderRadius: 100, borderWidth: 1, paddingHorizontal: 9, paddingVertical: 5,
  },
  switchBtn: {
    borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6,
    minWidth: 52, alignItems: 'center',
  },
  removeBtn: {
    borderRadius: 10, borderWidth: 1, width: 32, height: 32,
    alignItems: 'center', justifyContent: 'center',
  },
  simHint: {
    flexDirection: 'row', gap: 7, alignItems: 'flex-start',
    padding: 12, borderTopWidth: 1,
  },
  simHintText: { fontSize: 11, flex: 1, textAlign: 'right', lineHeight: 16 },

  // Info rows
  sectionTitle: {
    fontSize: 11, fontWeight: '700', textAlign: 'right',
    paddingHorizontal: 4, marginTop: 4,
  },
  row: {
    borderRadius: 14, borderWidth: 1, padding: 14,
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  rowIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { flex: 1, fontSize: 14, fontWeight: '700', textAlign: 'right' },
  rowValue: { fontSize: 12, fontWeight: '600' },
  badge: {
    borderRadius: 6, borderWidth: 1,
    paddingHorizontal: 6, paddingVertical: 3,
  },
});
