import React, { useState } from 'react';
import { View, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../src/store';
import { T, Btn, Seg, Chip, Field, SheetHead } from '../src/ui';
import { calc, fmt, uid, today, iso, addMonths, dShort, plural, annuity, planCat, Plan } from '../src/core';

const CHIPS = ['Kaspi Red', 'Kaspi Рассрочка', 'Kaspi Кредит на покупки', 'Halyk', 'Home Credit'];

export default function PlanForm() {
  const { id } = useLocalSearchParams<{ id?: string }>(); const { S, c, theme, commit } = useStore(); const ins = useSafeAreaInsets();
  const p = id ? S?.plans.find(x => x.id === id) : undefined; const ws = c ? c.activeW() : [];
  const nextMonth = iso(new Date(new Date().getFullYear(), new Date().getMonth() + 1, Math.min(new Date().getDate(), 28)));
  const [mode, setMode] = useState(p ? 'new' : 'run');
  const [name, setName] = useState(p?.name || ''); const [wallet, setWallet] = useState(p?.wallet || ws[0]?.id || '');
  const [rMonthly, setRMonthly] = useState(''); const [rNext, setRNext] = useState(nextMonth); const [rLeft, setRLeft] = useState(''); const [rAll, setRAll] = useState(''); const [rLeftSum, setRLeftSum] = useState('');
  const [total, setTotal] = useState(p ? String(p.total) : ''); const [months, setMonths] = useState(p ? String(p.months) : '12'); const [rate, setRate] = useState('0');
  const [monthly, setMonthly] = useState(p ? String(p.monthly) : ''); const [manual, setManual] = useState(!!p); const [start, setStart] = useState(p?.start || nextMonth); const [err, setErr] = useState('');
  if (!S || !c) return null;
  const w = c.W(wallet); const cur = w?.currency || c.B;
  const t = calc(total), m = parseInt(months) || 0, rt = calc(rate) || 0;
  const autoMo = !manual && t > 0 && m > 0 ? Math.ceil(annuity(t, m, rt)) : calc(monthly);
  const mo = manual ? calc(monthly) : autoMo;
  let summary = '';
  if (mode === 'run' && !p) { const a = calc(rMonthly), l = parseInt(rLeft) || 0, all = Math.max(l, parseInt(rAll) || 0), ls = calc(rLeftSum) || a * l; summary = a > 0 && l > 0 ? `Осталось ${l} ${plural(l, 'платёж', 'платежа', 'платежей')} по ${fmt(a, cur)} · остаток ${fmt(ls, cur)} · последний ${dShort(addMonths(rNext, l - 1))}${all > l ? ` · ${all - l} уже оплачено` : ''}` : 'Введите ежемесячный платёж и сколько платежей осталось.' }
  else summary = t > 0 && m > 0 && mo > 0 ? `${m} ${plural(m, 'платёж', 'платежа', 'платежей')} по ${fmt(mo, cur)}, последний ${dShort(addMonths(start, m - 1))}${rt > 0 ? ` · переплата ${fmt(mo * m - t, cur)}` : ''}` : 'Укажите сумму и срок — посчитаем платёж и график.';

  const save = () => {
    setErr(''); if (!name.trim()) return setErr('Укажите, что куплено');
    if (mode === 'run' && !p) {
      const a = calc(rMonthly), l = parseInt(rLeft) || 0; if (!(a > 0)) return setErr('Укажите ежемесячный платёж'); if (!(l > 0 && l <= 360)) return setErr('Укажите, сколько платежей осталось');
      const all = Math.max(l, parseInt(rAll) || 0), done = all - l, ls = calc(rLeftSum) || a * l, st = addMonths(rNext, -done);
      commit(s => { const np: Plan = { id: uid(), name: name.trim(), months: all, monthly: a, total: Math.round((a * done + ls) * 100) / 100, start: st, wallet: w?.id || null, currency: cur, payments: [], closed: false, cat: planCat(s) }; for (let i = 0; i < done; i++) np.payments.push({ n: i, date: addMonths(st, i), amount: a, txId: null }); s.plans.push(np) }, { undo: true, toast: 'Рассрочка добавлена' });
      return router.back();
    }
    if (!(m > 0 && m <= 360)) return setErr('Срок — от 1 до 360 месяцев'); if (!(t > 0) && !(mo > 0)) return setErr('Укажите сумму или ежемесячный платёж');
    const monthlyF = mo > 0 ? mo : Math.ceil(annuity(t, m, rt)); const tot = rt > 0 ? monthlyF * m : (t > 0 ? t : monthlyF * m);
    commit(s => { let pp = p ? s.plans.find(x => x.id === p.id) : undefined; if (!pp) { pp = { id: uid(), payments: [], closed: false, cat: planCat(s) } as any; s.plans.push(pp!) }
      Object.assign(pp!, { name: name.trim(), months: m, monthly: monthlyF, total: tot, start, wallet: w?.id || null, currency: cur }); pp!.payments = pp!.payments.filter(x => x.n < m); pp!.closed = pp!.payments.length >= m }, { undo: true, toast: p ? 'Рассрочка сохранена' : 'Рассрочка добавлена' });
    router.back();
  };
  const del = () => Alert.alert(`Удалить «${p!.name}»?`, 'График будет удалён. Уже сделанные платежи останутся в операциях как расходы.', [{ text: 'Отмена', style: 'cancel' }, { text: 'Удалить', style: 'destructive', onPress: () => { commit(s => { s.txs.forEach(x => { if (x.inst === p!.id) delete x.inst }); s.plans = s.plans.filter(x => x.id !== p!.id) }, { undo: true, toast: 'Рассрочка удалена' }); router.back() } }]);
  const DateRow = ({ label, value, set }: { label: string; value: string; set: (v: string) => void }) => <View style={{ gap: 6 }}><T v="label">{label}</T><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Btn small icon="left" onPress={() => set(addMonths(value, -1))} /><T v="b" style={{ flex: 1, textAlign: 'center' }}>{dShort(value)}</T><Btn small icon="right" onPress={() => set(addMonths(value, 1))} /></View>
    <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>{[1, 5, 10, 15, 20, 25].map(d => <Chip key={d} title={String(d)} on={+value.slice(8) === d} onPress={() => set(value.slice(0, 8) + String(d).padStart(2, '0'))} />)}<T v="tiny" style={{ alignSelf: 'center' }}>число месяца</T></View></View>;

  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: theme.panel }}>
    <SheetHead title={p ? 'Рассрочка' : 'Новая рассрочка'} />
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
      {!p ? <Seg full items={[['run', 'Уже плачу'], ['new', 'Новая покупка']]} value={mode} onChange={setMode} /> : null}
      {mode === 'run' && !p ? <View style={{ backgroundColor: theme.soft, borderRadius: 12, padding: 12 }}><T v="small" c={theme.ink}>Откройте Kaspi.kz → «Мой Банк» → нужная рассрочка и перепишите оттуда ежемесячный платёж, дату следующего платежа и сколько платежей осталось.</T></View> : null}
      <View style={{ gap: 8 }}><Field label="Что куплено и где" value={name} onChangeText={setName} placeholder="Например: iPhone · Kaspi Red" maxLength={60} />
        {!p ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{CHIPS.map(ch => <Chip key={ch} title={ch} onPress={() => setName(v => v.trim() && !v.includes(ch) ? v.trim() + ' · ' + ch : (v.trim() || ch))} />)}</View> : null}</View>
      {mode === 'run' && !p ? <>
        <View style={{ flexDirection: 'row', gap: 10 }}><Field style={{ flex: 1 }} label="Ежемесячный платёж" value={rMonthly} onChangeText={setRMonthly} keyboardType="decimal-pad" placeholder="0" /><Field style={{ flex: 1 }} label="Осталось платежей" value={rLeft} onChangeText={setRLeft} keyboardType="number-pad" placeholder="Например, 9" /></View>
        <DateRow label="Дата следующего платежа" value={rNext} set={setRNext} />
        <View style={{ flexDirection: 'row', gap: 10 }}><Field style={{ flex: 1 }} label="Всего платежей (необяз.)" value={rAll} onChangeText={setRAll} keyboardType="number-pad" placeholder="Например, 12" /><Field style={{ flex: 1 }} label="Остаток долга (необяз.)" value={rLeftSum} onChangeText={setRLeftSum} keyboardType="decimal-pad" placeholder="Посчитается сам" /></View>
      </> : <>
        <View style={{ flexDirection: 'row', gap: 10 }}><Field style={{ flex: 1 }} label="Сумма покупки" value={total} onChangeText={setTotal} keyboardType="decimal-pad" placeholder="0" /><Field style={{ flex: 1 }} label="Срок, месяцев" value={months} onChangeText={setMonths} keyboardType="number-pad" /></View>
        <View style={{ flexDirection: 'row', gap: 6 }}>{[3, 6, 12, 24].map(x => <Chip key={x} title={`${x} мес`} on={m === x} onPress={() => setMonths(String(x))} />)}</View>
        {!p ? <Field label="Ставка, % годовых (0 — без переплаты)" value={rate} onChangeText={setRate} keyboardType="decimal-pad" /> : null}
        <Field label="Ежемесячный платёж" value={manual ? monthly : (autoMo ? String(autoMo) : '')} onChangeText={v => { setManual(!!v); setMonthly(v) }} keyboardType="decimal-pad" placeholder="Посчитается сам" />
        <DateRow label="Дата первого платежа" value={start} set={setStart} />
      </>}
      <View style={{ gap: 6 }}><T v="label">Платить со счёта</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{ws.map(x => <Chip key={x.id} title={`${x.name} · ${x.currency}`} on={wallet === x.id} onPress={() => setWallet(x.id)} />)}</View></View>
      <View style={{ backgroundColor: theme.soft, borderRadius: 12, padding: 12 }}><T v="small" c={theme.ink}>{summary}</T></View>
      {err ? <T v="b" c={theme.bad}>{err}</T> : null}
    </ScrollView>
    <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 12, paddingBottom: ins.bottom + 12, borderTopWidth: 1, borderColor: theme.line }}>
      {p ? <Btn kind="danger" icon="trash" title="Удалить" onPress={del} /> : null}<Btn kind="pri" flex title="Сохранить" onPress={save} />
    </View>
  </KeyboardAvoidingView>;
}
