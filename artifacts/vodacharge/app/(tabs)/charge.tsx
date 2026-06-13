import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { getAccessToken, getSeamlessAndMsisdn, products, ProductItem, sendProductOrder } from '@/services/api';
import { saveTransaction } from '@/store/storage';

type Step = 'init' | 'login' | 'type' | 'product' | 'form' | 'sending' | 'done';
type ProdType = 'fakka' | 'mared';

function StepHeader({ num, title, sub, done }: { num: string; title: string; sub: string; done?: boolean }) {
  const c = useColors();
  return (
    <View style={[styles.sh, { borderBottomColor: c.border }]}>
      <View style={[styles.sn, { backgroundColor: done ? '#00C853' : c.primary }]}>
        <Text style={styles.snText}>{done ? '✓' : num}</Text>
      </View>
      <View style={{ flex: 1, alignItems: 'flex-end' }}>
        <Text style={[styles.st, { color: c.text }]}>{title}</Text>
        <Text style={[styles.ss, { color: c.textMuted }]}>{sub}</Text>
      </View>
    </View>
  );
}

function BigButton({ label, onPress, loading, disabled, variant = 'red' }: {
  label: string; onPress: () => void; loading?: boolean; disabled?: boolean; variant?: 'red' | 'ghost';
}) {
  const c = useColors();
  const isRed = variant === 'red';
  return (
    <TouchableOpacity
      style={[
        styles.btn,
        isRed
          ? { backgroundColor: disabled ? 'rgba(227,6,19,0.35)' : c.primary }
          : { backgroundColor: c.card, borderWidth: 1, borderColor: c.border },
        disabled && { opacity: 0.55 },
      ]}
      onPress={() => { if (!disabled && !loading) { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); onPress(); } }}
      activeOpacity={0.78}
      disabled={disabled || loading}
    >
      {loading
        ? <ActivityIndicator color="#fff" size="small" />
        : <Text style={[styles.btnText, { color: isRed ? '#fff' : c.textSecondary }]}>{label}</Text>}
    </TouchableOpacity>
  );
}

export default function ChargeScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { loggedIn, msisdn, accessToken: storedToken, login, addTransaction } = useApp();

  const [step, setStep] = useState<Step>(loggedIn ? 'type' : 'init');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [localToken, setLocalToken] = useState<string | null>(storedToken ?? null);
  const [localMsisdn, setLocalMsisdn] = useState<string | null>(msisdn ?? null);
  const [prodType, setProdType] = useState<ProdType>('fakka');
  const [selectedProd, setSelectedProd] = useState<ProductItem | null>(null);
  const [receiver, setReceiver] = useState('');
  const [pin, setPin] = useState('');
  const [resultOk, setResultOk] = useState(false);
  const [resultMsg, setResultMsg] = useState('');

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const botPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const doLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const { seamlessToken, msisdn: m } = await getSeamlessAndMsisdn();
      const token = await getAccessToken(seamlessToken);
      setLocalToken(token);
      setLocalMsisdn(m);
      await login(m, token);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setStep('type');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'فشل تسجيل الدخول');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  const doSend = async () => {
    if (!receiver.trim() || receiver.length < 10) { setError('أدخل رقم المستلم بشكل صحيح'); return; }
    if (!pin.trim() || pin.length < 4) { setError('أدخل الـ PIN بشكل صحيح'); return; }
    if (!selectedProd) return;
    const tok = localToken ?? storedToken;
    const msisdnSender = localMsisdn ?? msisdn;
    if (!tok || !msisdnSender) { setError('يجب تسجيل الدخول أولاً'); setStep('init'); return; }
    setError('');
    setStep('sending');
    setLoading(true);
    try {
      await sendProductOrder(tok, msisdnSender, receiver, pin, selectedProd.id);
      const tx = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 6),
        productName: selectedProd.name,
        lbl: selectedProd.lbl,
        type: prodType,
        date: Date.now(),
        amount: selectedProd.amount,
        receiver,
        status: 'ok' as const,
      };
      await saveTransaction(tx);
      addTransaction(tx);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setResultOk(true);
      setResultMsg(`تم شحن ${selectedProd.lbl} بنجاح للرقم ${receiver}`);
      setStep('done');
    } catch (e: unknown) {
      const tx = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 6),
        productName: selectedProd.name,
        lbl: selectedProd.lbl,
        type: prodType,
        date: Date.now(),
        amount: selectedProd.amount,
        receiver,
        status: 'fail' as const,
      };
      await saveTransaction(tx);
      addTransaction(tx);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setResultOk(false);
      setResultMsg(e instanceof Error ? e.message : 'فشلت العملية');
      setStep('done');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setStep(loggedIn ? 'type' : 'init');
    setSelectedProd(null);
    setReceiver('');
    setPin('');
    setError('');
    setResultMsg('');
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: c.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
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
        <Text style={[styles.headerTitle, { color: c.textSecondary }]}>شحن فكة وماريد</Text>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: botPad + 100 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* DONE state */}
        {step === 'done' && (
          <View style={[styles.resultCard, { backgroundColor: resultOk ? 'rgba(0,230,118,0.08)' : 'rgba(255,26,42,0.08)', borderColor: resultOk ? 'rgba(0,230,118,0.25)' : 'rgba(255,26,42,0.25)' }]}>
            <Ionicons name={resultOk ? 'checkmark-circle' : 'close-circle'} size={56} color={resultOk ? c.success : c.primary} />
            <Text style={[styles.resultTitle, { color: resultOk ? c.success : c.primary }]}>
              {resultOk ? 'تمت العملية بنجاح' : 'فشلت العملية'}
            </Text>
            <Text style={[styles.resultMsg, { color: c.textSecondary }]}>{resultMsg}</Text>
            <BigButton label="عملية جديدة" onPress={reset} />
          </View>
        )}

        {/* SENDING state */}
        {step === 'sending' && (
          <View style={styles.sending}>
            <ActivityIndicator size="large" color={c.primary} />
            <Text style={[styles.sendingText, { color: c.textSecondary }]}>جاري إرسال الطلب...</Text>
          </View>
        )}

        {/* INIT / LOGIN */}
        {(step === 'init' || step === 'login') && (
          <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
            <StepHeader num="١" title="تسجيل الدخول" sub="عبر Seamless فودافون" done={false} />
            <View style={styles.cardBody}>
              <View style={[styles.infoBox, { backgroundColor: 'rgba(255,179,0,0.08)', borderColor: 'rgba(255,179,0,0.2)' }]}>
                <Ionicons name="information-circle" size={16} color={c.gold} />
                <Text style={[styles.infoText, { color: c.gold }]}>
                  يجب أن يكون الهاتف متصلاً بشبكة فودافون للمصادقة التلقائية
                </Text>
              </View>
              {error ? <Text style={[styles.errorText, { color: c.primary }]}>{error}</Text> : null}
              <BigButton label="تسجيل الدخول تلقائياً" onPress={doLogin} loading={loading} />
            </View>
          </View>
        )}

        {/* TYPE SELECTION */}
        {(step === 'type' || step === 'product' || step === 'form') && (
          <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
            <StepHeader num="١" title="نوع المنتج" sub="اختر فكة أو ماريد" done={step === 'product' || step === 'form'} />
            {(step === 'type') && (
              <View style={[styles.cardBody, { gap: 10 }]}>
                {(['fakka', 'mared'] as ProdType[]).map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[
                      styles.typeBtn,
                      {
                        backgroundColor: prodType === t ? 'rgba(227,6,19,0.12)' : c.muted,
                        borderColor: prodType === t ? 'rgba(227,6,19,0.4)' : c.border,
                      },
                    ]}
                    onPress={() => { setProdType(t); setSelectedProd(null); setStep('product'); Haptics.selectionAsync(); }}
                    activeOpacity={0.78}
                  >
                    <Ionicons
                      name={t === 'fakka' ? 'flash' : 'card'}
                      size={20}
                      color={t === 'fakka' ? c.primary : c.gold}
                    />
                    <Text style={[styles.typeName, { color: c.text }]}>{t === 'fakka' ? 'فكة' : 'ماريد'}</Text>
                    <Text style={[styles.typeSub, { color: c.textMuted }]}>
                      {t === 'fakka' ? 'وحدات عادية وجديدة' : 'شراء وحدات ماريد'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}

        {/* PRODUCT SELECTION */}
        {(step === 'product' || step === 'form') && (
          <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
            <StepHeader num="٢" title="اختر المنتج" sub={prodType === 'fakka' ? 'كروت الفكة' : 'كروت ماريد'} done={step === 'form'} />
            <View style={[styles.cardBody, { gap: 8 }]}>
              <View style={styles.prodGrid}>
                {products[prodType].map((p) => (
                  <TouchableOpacity
                    key={p.id}
                    style={[
                      styles.prodChip,
                      {
                        backgroundColor: selectedProd?.id === p.id ? 'rgba(227,6,19,0.15)' : c.muted,
                        borderColor: selectedProd?.id === p.id ? 'rgba(227,6,19,0.5)' : c.border,
                      },
                    ]}
                    onPress={() => { setSelectedProd(p); setStep('form'); Haptics.selectionAsync(); }}
                    activeOpacity={0.78}
                  >
                    <Text style={[styles.prodChipText, { color: selectedProd?.id === p.id ? c.primary : c.text }]}>
                      {p.tag}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        )}

        {/* FORM */}
        {step === 'form' && selectedProd && (
          <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
            <StepHeader num="٣" title="بيانات الإرسال" sub={`${selectedProd.lbl} — ${selectedProd.price} ج`} done={false} />
            <View style={styles.cardBody}>
              <View style={styles.field}>
                <Text style={[styles.label, { color: c.textSecondary }]}>رقم المستلم</Text>
                <TextInput
                  style={[styles.input, { color: c.text, backgroundColor: c.muted, borderColor: c.border }]}
                  placeholder="01XXXXXXXXX"
                  placeholderTextColor={c.textMuted}
                  keyboardType="phone-pad"
                  value={receiver}
                  onChangeText={setReceiver}
                  maxLength={11}
                  textAlign="right"
                />
              </View>
              <View style={styles.field}>
                <Text style={[styles.label, { color: c.textSecondary }]}>الـ PIN (كلمة المرور)</Text>
                <TextInput
                  style={[styles.input, { color: c.text, backgroundColor: c.muted, borderColor: c.border }]}
                  placeholder="••••••"
                  placeholderTextColor={c.textMuted}
                  keyboardType="number-pad"
                  secureTextEntry
                  value={pin}
                  onChangeText={setPin}
                  maxLength={8}
                  textAlign="right"
                />
              </View>
              {error ? <Text style={[styles.errorText, { color: c.primary }]}>{error}</Text> : null}
              <BigButton
                label={`إرسال ${selectedProd.lbl} ← ${receiver || 'المستلم'}`}
                onPress={doSend}
                disabled={!receiver || !pin}
              />
              <BigButton label="تغيير المنتج" onPress={() => setStep('product')} variant="ghost" />
            </View>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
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
  },
  brandName: { fontSize: 18, fontWeight: '900', color: '#fff', letterSpacing: -0.3 },
  headerTitle: { fontSize: 13, fontWeight: '700' },
  card: { borderRadius: 20, borderWidth: 1, marginBottom: 14, overflow: 'hidden' },
  cardBody: { padding: 16 },
  sh: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15, borderBottomWidth: 1 },
  sn: {
    width: 32, height: 32, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
    shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4,
  },
  snText: { fontSize: 13, fontWeight: '900', color: '#fff' },
  st: { fontSize: 14, fontWeight: '800' },
  ss: { fontSize: 11, marginTop: 1 },
  infoBox: {
    flexDirection: 'row', gap: 8, alignItems: 'flex-start',
    borderRadius: 12, borderWidth: 1, padding: 12, marginBottom: 14,
  },
  infoText: { fontSize: 12, flex: 1, lineHeight: 18, textAlign: 'right' },
  errorText: { fontSize: 13, fontWeight: '700', textAlign: 'center', marginBottom: 10 },
  btn: {
    borderRadius: 14, height: 50, alignItems: 'center', justifyContent: 'center',
    marginBottom: 8,
    shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4,
  },
  btnText: { fontSize: 15, fontWeight: '800' },
  typeBtn: {
    borderRadius: 16, borderWidth: 1, padding: 16,
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  typeName: { fontSize: 15, fontWeight: '800', flex: 1, textAlign: 'right' },
  typeSub: { fontSize: 11, textAlign: 'right' },
  prodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  prodChip: {
    borderRadius: 100, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 8,
  },
  prodChipText: { fontSize: 13, fontWeight: '800' },
  field: { marginBottom: 14 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 8, textAlign: 'right' },
  input: {
    borderRadius: 12, borderWidth: 1, height: 48, paddingHorizontal: 14,
    fontSize: 15, fontWeight: '600',
  },
  resultCard: {
    borderRadius: 22, borderWidth: 1, padding: 32,
    alignItems: 'center', gap: 14, marginTop: 20,
  },
  resultTitle: { fontSize: 20, fontWeight: '900' },
  resultMsg: { fontSize: 14, textAlign: 'center', lineHeight: 22 },
  sending: { alignItems: 'center', paddingTop: 80, gap: 20 },
  sendingText: { fontSize: 16, fontWeight: '700' },
});
