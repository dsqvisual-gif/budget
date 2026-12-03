import React, { useState } from 'react';
import { View, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../src/store';
import { T, Btn, Seg, Chip, Field, SheetHead } from '../src/ui';
import { calc, uid, CUR, today, addMonths, dShort, Debt } from '../src/core';

export default function DebtForm() {
  const { id } = useLocalSearchParams<{ id?: string }>(); const { S, c, theme, commit } = useStore(); const ins = useSafeAreaInsets();
  const d = id ? S?.debts.find(x => x.id === id) : undefined;
  const [kind, setKind] = useState<'lent' | 'borrowed'>(d?.kind || 'lent'); const [person, setPerson] = useState(d?.person || ''); const [amount, setAmount] = useState(d ? String(d.amount) : '');
  const [cur, setCur] = useState(d?.currency || S?.settings.base || 'KZT'); const [wallet, setWallet] = useState(''); const [date, setDate] = useState(d?.date || today()); const [due, setDue] = useState(d?.due || '');
  const [note, setNote] = useState(d?.note || ''); const [err, setErr] = useState(''); if (!S || !c) return null;
  const save = () => { if (!person.trim()) return setErr('Укажите, кто'); const a = calc(amount); if (!(a > 0)) return setErr('Укажите сумму');
    commit(s => { if (d) { const x = s.debts.find(q => q.id === d.id)!; Object.assign(x, { person: person.trim(), amount: a, due, note: note.trim() }); const t = x.txId && s.txs.find(q => q.id === x.txId); if (t) t.amount = a; return }
      const w = c.W(wallet); const nd: Debt = { id: uid(), kind, person: person.trim(), amount: a, currency: w ? w.currency : cur, date, due, note: note.trim(), payments: [], closed: false, txId: null };
      if (w) { const t = { id: uid(), ts: Date.now(), type: 'debt' as const, ref: nd.id, dir: kind === 'lent' ? -1 : 1, date, amount: a, wallet: w.id, note: '' }; s.txs.push(t); nd.txId = t.id } s.debts.push(nd) }, { undo: true, toast: 'Долг сохранён' });
    router.back() };
  const del = () => Alert.alert('Удалить долг?', 'Связанные операции по счетам тоже удалятся.', [{ text: 'Отмена', style: 'cancel' }, { text: 'Удалить', style: 'destructive', onPress: () => { commit(s => { s.txs = s.txs.filter(t => !(t.type === 'debt' && t.ref === d!.id)); s.debts = s.debts.filter(x => x.id !== d!.id) }, { undo: true, toast: 'Долг удалён' }); router.back() } }]);
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: theme.panel }}>
    <SheetHead title={d ? 'Долг' : 'Новый долг'} />
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, gap: 18, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
      {!d ? <Seg full items={[['lent', 'Я дал в долг'], ['borrowed', 'Я взял в долг']]} value={kind} onChange={v => setKind(v as any)} /> : null}
      <Field label="Кто" value={person} onChangeText={setPerson} placeholder="Имя" maxLength={40} />
      <Field label="Сумма" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0" />
      {!d ? <View style={{ gap: 8 }}><T v="label">Отразить на счёте</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}><Chip title="Не отражать" on={!wallet} onPress={() => setWallet('')} />{c.activeW().map(w => <Chip key={w.id} title={w.name} on={wallet === w.id} onPress={() => setWallet(w.id)} />)}</View>
        <T v="tiny">Если выбрать счёт, сумма спишется с него (или зачислится, если вы заняли).</T></View> : null}
      {!d && !wallet ? <View style={{ gap: 8 }}><T v="label">Валюта</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{[...new Set([S.settings.base, 'KZT', 'USD', 'EUR', 'RUB'])].map(x => <Chip key={x} title={`${x} ${CUR[x]}`} on={cur === x} onPress={() => setCur(x)} />)}</View></View> : null}
      <View style={{ gap: 8 }}><T v="label">Вернуть до</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{[['Без срока', ''], ['Через месяц', addMonths(today(), 1)], ['Через 3 месяца', addMonths(today(), 3)]].map(([l, v]) => <Chip key={l} title={l} on={due === v} onPress={() => setDue(v)} />)}</View>{due ? <T v="small">{dShort(due)}</T> : null}</View>
      <Field label="Комментарий" value={note} onChangeText={setNote} maxLength={120} />
      {err ? <T v="b" c={theme.bad}>{err}</T> : null}
    </ScrollView>
    <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 12, paddingBottom: ins.bottom + 12, borderTopWidth: 1, borderColor: theme.line }}>
      {d ? <><Btn kind="danger" icon="trash" onPress={del} />{!d.closed ? <Btn title="Закрыть" onPress={() => { commit(s => { s.debts.find(x => x.id === d.id)!.closed = true }, { undo: true, toast: 'Долг закрыт' }); router.back() }} /> : null}</> : null}
      <Btn kind="pri" flex title="Сохранить" onPress={save} />
    </View>
  </KeyboardAvoidingView>;
}
