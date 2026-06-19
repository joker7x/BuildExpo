import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import {
  ActivityIndicator,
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

function BigButton({ label, onPress, loading, disabled, variant = 'red', icon }: {
  label: string; onPress: () => void; loading?: boolean; disabled?: boolean;
  variant?: 'red' | 'ghost' | 'dark'; icon?: string;
}) {
  const c = useColors();
  const bg = variant === 'red'
    ? (disabled ? 'rgba(227,6,19,0.35)' : c.primary)
    : variant === 'dark'
    ? 'rgba(255,255,255,0.05)'
    : c.card;
  const border = variant === 'ghost' ? c.border : variant === 'dark' ? 'rgba(255,255,255,0.1)' : 'transparent';

  return (
    <TouchableOpacity
      style={[styles.btn, { backgroundColor: bg, borderWidth: 1, borderColor: border }, disabled && { opacity: 0.5 }]}
      onPress={() => { if (!disabled && !loading) { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); onPress(); } }}
      activeOpacity={0.78}
      disabled={disabled || loading}
    >
      {loading
        ? <ActivityIndicator color="#fff" size="small" />
        : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {icon && <Ionicons name={icon as any} size={18} color={variant === 'red' ? '#fff' : c.textSecondary} />}
            <Text style={[styles.btnText, { color: variant === 'red' ? '#fff' : c.textSecondary }]}>{label}</Text>
          </View>}
    </TouchableOpacity>
  );
}

function SectionLabel({ num, title, sub, done }: { num: string; title: string; sub: string; done?: boolean }) {
  const c = useColors();
  return (
    <View style={[styles.sectionLabel, { borderBottomColor: c.border }]}>
      <View style={[styles.numBadge, { backgroundColor: done ? c.success : c.primary }]}>
        {done
          ? <Ionicons name="checkmark" size={13} color="#fff" />
          : <Text style={styles.numText}>{num}</Text>}
      </View>
      <View style={{ flex: 1, alignItems: 'flex-end' }}>
        <Text style={[styles.sectionTitle, { color: c.text }]}>{title}</Text>
        <Text style={[styles.sectionSub, { color: c.textMuted }]}>{sub}</Text>
      </View>
    </View>
  );
}

// Product card for the grid
function ProductCard({ p, selected, onPress, accent }: {
  p: ProductItem; selected: boolean; onPress: () => void; accent: string;
}) {
  const c = useColors();
  // derive display type from the product ID — same way the Python script names them
  const isNew = p.id.includes('New');
  const isMared = p.id.startsWith('Mared');
  const subType = isMared
    ? (p.id.includes('Minuts') ? 'دقائق' : p.id.includes('Flexs') ? 'فليكس' : 'سوشيال')
    : (isNew ? 'وحدات جديدة' : 'وحدات عادية');

  return (
    <TouchableOpacity
      onPress={() => { Haptics.selectionAsync(); onPress(); }}
      activeOpacity={0.75}
      style={[
        styles.prodCard,
        {
          backgroundColor: selected ? `${accent}18` : 'rgba(255,255,255,0.04)',
          borderColor: selected ? accent : isNew ? 'rgba(0,230,118,0.2)' : 'rgba(255,255,255,0.08)',
          borderWidth: selected ? 2 : isNew ? 1 : 1,
        },
      ]}
    >
      {/* Selected checkmark */}
      {selected && (
        <View style={[styles.checkBadge, { backgroundColor: accent }]}>
          <Ionicons name="checkmark" size={10} color="#fff" />
        </View>
      )}

      {/* NEW badge — top-left, green pill */}
      {isNew && !selected && (
        <View style={[styles.newBadge, { backgroundColor: '#00E676', borderColor: '#00E676' }]}>
          <Text style={{ fontSize: 7, color: '#000', fontWeight: '900', letterSpacing: 0.3 }}>NEW</Text>
        </View>
      )}

      {/* Price */}
      <Text style={[styles.prodAmount, { color: selected ? accent : isNew ? '#00E676' : c.text }]}>
        {p.tag}
      </Text>

      {/* Type label */}
      <Text style={[styles.prodSub, { color: isNew ? 'rgba(0,230,118,0.7)' : c.textMuted }]} numberOfLines={1}>
        {subType}
      </Text>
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
  const [sendingStep, setSendingStep] = useState('');

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const botPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const accent = prodType === 'fakka' ? c.primary : c.gold;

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
    if (!receiver.trim() || !receiver.startsWith('01') || receiver.length !== 11 || !/^\d+$/.test(receiver)) {
      setError('الرقم يجب أن يكون 11 رقم ويبدأ بـ 01'); return;
    }
    if (!pin.trim() || pin.length !== 6 || !/^\d+$/.test(pin)) {
      setError('PIN فودافون كاش يجب أن يكون 6 أرقام بالضبط'); return;
    }
    if (!selectedProd) return;
    const msisdnSender = localMsisdn ?? msisdn;
    if (!msisdnSender) { setError('يجب تسجيل الدخول أولاً'); setStep('init'); return; }
    setError('');
    setSendingStep('تجديد التوكن...');
    setStep('sending');
    setLoading(true);
    try {
      // تجديد التوكن مباشرةً قبل الطلب (نفس ما يفعله السكريبت)
      const { seamlessToken } = await getSeamlessAndMsisdn();
      const freshToken = await getAccessToken(seamlessToken);
      setLocalToken(freshToken);
      setSendingStep('إرسال الطلب...');
      const result = await sendProductOrder(freshToken, msisdnSender, receiver, pin, selectedProd.id);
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
      setResultMsg(`تم شحن ${selectedProd.lbl} بنجاح للرقم ${receiver}\n\n${result.rawText}`);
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
      // Show full error including raw API response for debugging
      setResultMsg(e instanceof Error ? e.message : String(e));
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
        <Text style={[styles.headerSub, { color: c.textMuted }]}>شحن فكة وماريد</Text>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: botPad + 110, gap: 14 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >

        {/* ── DONE ── */}
        {step === 'done' && (
          <View style={[styles.resultCard, {
            backgroundColor: resultOk ? 'rgba(0,230,118,0.07)' : 'rgba(227,6,19,0.07)',
            borderColor: resultOk ? 'rgba(0,230,118,0.25)' : 'rgba(227,6,19,0.25)',
          }]}>
            <View style={[styles.resultIconWrap, { backgroundColor: resultOk ? 'rgba(0,230,118,0.15)' : 'rgba(227,6,19,0.15)' }]}>
              <Ionicons name={resultOk ? 'checkmark-circle' : 'close-circle'} size={52} color={resultOk ? c.success : c.primary} />
            </View>
            <Text style={[styles.resultTitle, { color: resultOk ? c.success : c.primary }]}>
              {resultOk ? 'تمت العملية بنجاح ✓' : 'فشلت العملية'}
            </Text>
            {/* Raw API response — full debug output */}
            <View style={[styles.rawBox, { backgroundColor: 'rgba(0,0,0,0.4)', borderColor: 'rgba(255,255,255,0.1)' }]}>
              <Text style={styles.rawLabel}>رد Vodafone API:</Text>
              <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled>
                <Text selectable style={[styles.rawText, { color: c.textSecondary }]}>{resultMsg}</Text>
              </ScrollView>
            </View>
            <BigButton label="عملية جديدة" onPress={reset} icon="refresh" />
          </View>
        )}

        {/* ── SENDING ── */}
        {step === 'sending' && (
          <View style={styles.sending}>
            <View style={[styles.sendingRing, { borderColor: c.primary }]}>
              <ActivityIndicator size="large" color={c.primary} />
            </View>
            <Text style={[styles.sendingText, { color: c.text }]}>{sendingStep || 'جاري المعالجة...'}</Text>
            <Text style={[styles.sendingSub, { color: c.textMuted }]}>يرجى الانتظار ولا تغلق التطبيق</Text>
            {/* Step indicators */}
            <View style={{ gap: 8, marginTop: 8 }}>
              {[
                { lbl: 'تجديد التوكن', done: sendingStep === 'إرسال الطلب...' || sendingStep === '' },
                { lbl: 'إرسال الطلب', done: false },
              ].map((s) => (
                <View key={s.lbl} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  {s.done
                    ? <Ionicons name="checkmark-circle" size={16} color={c.success} />
                    : <ActivityIndicator size="small" color={c.primary} />}
                  <Text style={[styles.sendingSub, { color: s.done ? c.success : c.text }]}>{s.lbl}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ── INIT ── */}
        {(step === 'init' || step === 'login') && (
          <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
            <SectionLabel num="١" title="تسجيل الدخول" sub="عبر Seamless فودافون" />
            <View style={styles.cardBody}>
              <View style={[styles.infoBox, { backgroundColor: 'rgba(255,179,0,0.07)', borderColor: 'rgba(255,179,0,0.18)' }]}>
                <Ionicons name="cellular-outline" size={15} color={c.gold} />
                <Text style={[styles.infoText, { color: c.gold }]}>
                  يجب الاتصال بداتا فودافون لتسجيل الدخول التلقائي
                </Text>
              </View>
              {error ? (
                <View style={[styles.errorBox, { backgroundColor: 'rgba(227,6,19,0.08)', borderColor: 'rgba(227,6,19,0.2)' }]}>
                  <Ionicons name="alert-circle" size={14} color={c.primary} />
                  <Text style={[styles.errorText, { color: c.primary }]}>{error}</Text>
                </View>
              ) : null}
              <BigButton label="تسجيل الدخول تلقائياً" onPress={doLogin} loading={loading} icon="flash" />
            </View>
          </View>
        )}

        {/* ── TYPE SELECTION ── */}
        {(step === 'type' || step === 'product' || step === 'form') && (
          <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
            <SectionLabel
              num="١" title="نوع الشحن" sub="اختر فكة أو ماريد"
              done={step === 'product' || step === 'form'}
            />
            <View style={[styles.cardBody, { flexDirection: 'row', gap: 10 }]}>
              {(['fakka', 'mared'] as ProdType[]).map((t) => {
                const isActive = prodType === t;
                const col = t === 'fakka' ? c.primary : c.gold;
                const icon = t === 'fakka' ? 'flash' : 'card-outline';
                return (
                  <TouchableOpacity
                    key={t}
                    style={[
                      styles.typeCard,
                      {
                        flex: 1,
                        backgroundColor: isActive ? `${col}12` : 'rgba(255,255,255,0.04)',
                        borderColor: isActive ? `${col}60` : 'rgba(255,255,255,0.08)',
                        borderWidth: isActive ? 1.5 : 1,
                      },
                    ]}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setProdType(t);
                      setSelectedProd(null);
                      if (step === 'form') setStep('product');
                      else if (step === 'type') setStep('product');
                    }}
                    activeOpacity={0.75}
                  >
                    <View style={[styles.typeIconWrap, { backgroundColor: `${col}18` }]}>
                      <Ionicons name={icon as any} size={22} color={col} />
                    </View>
                    <Text style={[styles.typeName, { color: isActive ? col : c.text }]}>
                      {t === 'fakka' ? 'فكة' : 'ماريد'}
                    </Text>
                    <Text style={[styles.typeSub, { color: c.textMuted }]}>
                      {t === 'fakka' ? 'وحدات عادية وجديدة' : 'شراء باقات ماريد'}
                    </Text>
                    {isActive && (
                      <View style={[styles.typeCheck, { backgroundColor: col }]}>
                        <Ionicons name="checkmark" size={10} color="#fff" />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* ── PRODUCT GRID ── */}
        {(step === 'product' || step === 'form') && (
          <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
            <SectionLabel
              num="٢"
              title={prodType === 'fakka' ? 'كروت الفكة' : 'كروت ماريد'}
              sub={`${products[prodType].length} كارت متاح`}
              done={step === 'form'}
            />
            <View style={styles.cardBody}>
              {/* Tab header showing type */}
              <View style={[styles.prodTypeHeader, { backgroundColor: `${accent}10`, borderColor: `${accent}25` }]}>
                <Ionicons name={prodType === 'fakka' ? 'flash' : 'card-outline'} size={14} color={accent} />
                <Text style={{ color: accent, fontSize: 12, fontWeight: '700' }}>
                  {prodType === 'fakka' ? 'كروت الفكة — وحدات الاتصال' : 'كروت ماريد — باقات البيانات'}
                </Text>
              </View>

              {/* 3-column grid */}
              <View style={styles.prodGrid}>
                {products[prodType].map((p) => (
                  <ProductCard
                    key={p.id}
                    p={p}
                    selected={selectedProd?.id === p.id}
                    accent={accent}
                    onPress={() => { setSelectedProd(p); setStep('form'); }}
                  />
                ))}
              </View>
            </View>
          </View>
        )}

        {/* ── FORM ── */}
        {step === 'form' && selectedProd && (
          <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
            <SectionLabel num="٣" title="بيانات الإرسال" sub={`${selectedProd.lbl}`} />
            <View style={styles.cardBody}>
              {/* Selected product summary */}
              <View style={[styles.selectedSummary, { backgroundColor: `${accent}0F`, borderColor: `${accent}30` }]}>
                <View style={[styles.selectedIcon, { backgroundColor: `${accent}20` }]}>
                  <Ionicons name={prodType === 'fakka' ? 'flash' : 'card-outline'} size={18} color={accent} />
                </View>
                <View style={{ flex: 1, alignItems: 'flex-end' }}>
                  <Text style={[styles.selectedName, { color: c.text }]}>{selectedProd.lbl}</Text>
                  <Text style={[styles.selectedPrice, { color: accent }]}>{selectedProd.price} جنيه</Text>
                </View>
                <TouchableOpacity
                  onPress={() => setStep('product')}
                  style={[styles.changeBtn, { backgroundColor: 'rgba(255,255,255,0.07)', borderColor: 'rgba(255,255,255,0.12)' }]}
                >
                  <Text style={[styles.changeBtnText, { color: c.textSecondary }]}>تغيير</Text>
                </TouchableOpacity>
              </View>

              {/* Receiver */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: c.textSecondary }]}>رقم المستلم</Text>
                <View style={[styles.inputWrap, { backgroundColor: 'rgba(255,255,255,0.05)', borderColor: receiver.length === 11 ? 'rgba(0,230,118,0.4)' : c.border }]}>
                  <Ionicons name="call-outline" size={16} color={c.textMuted} />
                  <TextInput
                    style={[styles.input, { color: c.text }]}
                    placeholder="01XXXXXXXXX"
                    placeholderTextColor={c.textMuted}
                    keyboardType="phone-pad"
                    value={receiver}
                    onChangeText={setReceiver}
                    maxLength={11}
                    textAlign="right"
                  />
                  {receiver.length === 11 && <Ionicons name="checkmark-circle" size={16} color={c.success} />}
                </View>
              </View>

              {/* PIN */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: c.textSecondary }]}>PIN فودافون كاش (6 أرقام)</Text>
                <View style={[styles.inputWrap, {
                  backgroundColor: 'rgba(255,255,255,0.05)',
                  borderColor: pin.length === 6 ? 'rgba(0,230,118,0.4)' : c.border,
                }]}>
                  <Ionicons name="lock-closed-outline" size={16} color={c.textMuted} />
                  <TextInput
                    style={[styles.input, { color: c.text, letterSpacing: 4 }]}
                    placeholder="••••••"
                    placeholderTextColor={c.textMuted}
                    keyboardType="number-pad"
                    secureTextEntry
                    value={pin}
                    onChangeText={setPin}
                    maxLength={6}
                    textAlign="right"
                  />
                  {pin.length === 6 && <Ionicons name="checkmark-circle" size={16} color={c.success} />}
                </View>
              </View>

              {error ? (
                <View style={[styles.errorBox, { backgroundColor: 'rgba(227,6,19,0.08)', borderColor: 'rgba(227,6,19,0.2)', marginBottom: 12 }]}>
                  <Ionicons name="alert-circle" size={14} color={c.primary} />
                  <Text style={[styles.errorText, { color: c.primary }]}>{error}</Text>
                </View>
              ) : null}

              <BigButton
                label={`إرسال ${selectedProd.tag} ← ${receiver || '...'}`}
                onPress={doSend}
                disabled={receiver.length !== 11 || pin.length !== 6}
                icon="send"
              />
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
  brandIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  brandName: { fontSize: 18, fontWeight: '900', color: '#fff' },
  headerSub: { fontSize: 13, fontWeight: '600' },
  card: { borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  cardBody: { padding: 14 },
  sectionLabel: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 14, paddingVertical: 13, borderBottomWidth: 1,
  },
  numBadge: {
    width: 30, height: 30, borderRadius: 9,
    alignItems: 'center', justifyContent: 'center',
  },
  numText: { fontSize: 12, fontWeight: '900', color: '#fff' },
  sectionTitle: { fontSize: 14, fontWeight: '800' },
  sectionSub: { fontSize: 11, marginTop: 1 },

  // Type selection
  typeCard: {
    borderRadius: 16, padding: 14,
    alignItems: 'center', gap: 6, position: 'relative',
  },
  typeIconWrap: {
    width: 46, height: 46, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center', marginBottom: 2,
  },
  typeName: { fontSize: 16, fontWeight: '900' },
  typeSub: { fontSize: 10, textAlign: 'center' },
  typeCheck: {
    position: 'absolute', top: 8, left: 8,
    width: 18, height: 18, borderRadius: 9,
    alignItems: 'center', justifyContent: 'center',
  },

  // Product grid
  prodTypeHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderRadius: 10, borderWidth: 1, padding: 9, marginBottom: 12,
  },
  prodGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8,
  },
  prodCard: {
    width: '31%', borderRadius: 14, padding: 12,
    alignItems: 'center', justifyContent: 'center',
    gap: 4, position: 'relative', minHeight: 72,
  },
  prodAmount: { fontSize: 16, fontWeight: '900', textAlign: 'center' },
  prodSub: { fontSize: 9, textAlign: 'center' },
  checkBadge: {
    position: 'absolute', top: 6, right: 6,
    width: 16, height: 16, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
  },
  newBadge: {
    position: 'absolute', top: 6, left: 6,
    borderRadius: 4, borderWidth: 1, paddingHorizontal: 3, paddingVertical: 1,
  },

  // Form
  selectedSummary: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderRadius: 13, borderWidth: 1, padding: 12, marginBottom: 16,
  },
  selectedIcon: {
    width: 40, height: 40, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  selectedName: { fontSize: 13, fontWeight: '800' },
  selectedPrice: { fontSize: 18, fontWeight: '900' },
  changeBtn: {
    borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6,
  },
  changeBtnText: { fontSize: 12, fontWeight: '700' },
  field: { marginBottom: 13 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 7, textAlign: 'right' },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderRadius: 13, borderWidth: 1, paddingHorizontal: 14, height: 50,
  },
  input: { flex: 1, fontSize: 15, fontWeight: '600' },

  // Misc
  infoBox: {
    flexDirection: 'row', gap: 8, alignItems: 'flex-start',
    borderRadius: 12, borderWidth: 1, padding: 11, marginBottom: 14,
  },
  infoText: { fontSize: 12, flex: 1, lineHeight: 18, textAlign: 'right' },
  errorBox: {
    flexDirection: 'row', gap: 8, alignItems: 'center',
    borderRadius: 10, borderWidth: 1, padding: 10,
  },
  errorText: { fontSize: 12, fontWeight: '700', flex: 1, textAlign: 'right' },
  btn: {
    borderRadius: 14, height: 52, alignItems: 'center', justifyContent: 'center',
    shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4,
  },
  btnText: { fontSize: 15, fontWeight: '800' },
  resultCard: {
    borderRadius: 22, borderWidth: 1, padding: 30,
    alignItems: 'center', gap: 14, marginTop: 10,
  },
  resultIconWrap: {
    width: 90, height: 90, borderRadius: 45,
    alignItems: 'center', justifyContent: 'center',
  },
  resultTitle: { fontSize: 19, fontWeight: '900' },
  resultMsg: { fontSize: 14, textAlign: 'center', lineHeight: 22 },
  sending: { alignItems: 'center', paddingTop: 90, gap: 16 },
  sendingRing: {
    width: 80, height: 80, borderRadius: 40, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center',
  },
  sendingText: { fontSize: 17, fontWeight: '800' },
  sendingSub: { fontSize: 13 },
  rawBox: {
    width: '100%', borderRadius: 12, borderWidth: 1, padding: 12,
  },
  rawLabel: { fontSize: 10, color: '#666', fontWeight: '700', marginBottom: 6, textAlign: 'right' },
  rawText: { fontSize: 11, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', lineHeight: 17 },
});
