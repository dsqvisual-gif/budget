import React, { useState } from 'react';
import { View, ScrollView, TextInput, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../src/store';
import { T, Btn, Chip, SheetHead } from '../src/ui';
import { calc, sym, today, uid, fmt, debtLeft } from '../src/core';
import { F } from '../src/theme';

export default function DebtPay() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { S, c, theme, commit } = useStore(); const ins = useSafeAreaInsets();
  const d = S?.debts.find(x => x.id === id); const ws = c && d ? c.activeW().filter(w => w.currency === d.currency) : [];
  const [amt, setAmt] = useState(d ? String(debtLeft(d)) : ''); const [wid, setWid] = useState(ws[0]?.id || ''); const [err, setErr] = useState('');
  if (!d || !c) return null;
  const save = () => { const a = calc(amt); if (!(a > 0)) return setErr('Введите сумму'); const w = c.W(wid), date = today(); let closed = false;
    commit(s => { const dd = s.debts.find(x => x.id === d.id)!; const p = { id: uid(), date, amount: a, wallet: w?.id || null, txId: null as string | null };
      if (w) { const t = { id: uid(), ts: Date.now(), type: 'debt' as const, ref: dd.id, dir: dd.kind === 'lent' ? 1 : -1, date, amount: a, wallet: w.id, note: 'погашение' }; s.txs.push(t); p.txId = t.id }
      dd.payments.push(p); if (debtLeft(dd) <= 0) { dd.closed = true; closed = true } }, { undo: true, toast: 'Погашение записано' });
    router.back() };
  return <View style={{ flex: 1, backgroundColor: theme.panel }}>
    <SheetHead title={d.kind === 'lent' ? 'Мне вернули' : 'Я вернул'} />
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, gap: 18 }}>
      <T v="small">{d.person} · осталось {fmt(debtLeft(d), d.currency)}</T>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, borderBottomWidth: 2, borderColor: theme.line }}><TextInput value={amt} onChangeText={setAmt} keyboardType="decimal-pad" style={{ flex: 1, minWidth: 0, width: '100%', fontFamily: F.b, fontSize: 40, color: theme.ink, padding: 0 }} /><Text style={{ fontFamily: F.s, fontSize: 26, color: theme.mute }}>{sym(d.currency)}</Text></View>
      <View style={{ gap: 8 }}><T v="label">{d.kind === 'lent' ? 'Зачислить на счёт' : 'Списать со счёта'}</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{ws.map(w => <Chip key={w.id} title={w.name} on={wid === w.id} onPress={() => setWid(w.id)} />)}<Chip title="Не отражать" on={!wid} onPress={() => setWid('')} /></View></View>
      {err ? <T v="b" c={theme.bad}>{err}</T> : null}
    </ScrollView>
    <View style={{ padding: 20, paddingBottom: ins.bottom + 12 }}><Btn kind="pri" title="Записать" onPress={save} /></View>
  </View>;
}
