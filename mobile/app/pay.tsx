import React, { useState } from 'react';
import { View, ScrollView, TextInput, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../src/store';
import { T, Btn, Chip, SheetHead } from '../src/ui';
import { calc, sym, today, uid, dShort, planCat, Tx } from '../src/core';
import { F } from '../src/theme';

export default function Pay() {
  const { id, n } = useLocalSearchParams<{ id: string; n: string }>(); const { S, c, theme, commit } = useStore(); const ins = useSafeAreaInsets();
  const p = S?.plans.find(x => x.id === id); const idx = +(n || 0); const x = p && c ? c.schedule(p)[idx] : undefined;
  const ws = c && p ? c.activeW().filter(w => w.currency === p.currency) : [];
  const [amt, setAmt] = useState(x ? String(x.amount) : ''); const [wid, setWid] = useState<string>(p?.wallet && ws.some(w => w.id === p.wallet) ? p.wallet : ws[0]?.id || ''); const [err, setErr] = useState('');
  if (!p || !x || !c) return null;
  const save = () => {
    const a = calc(amt); if (!(a > 0)) return setErr('Введите сумму'); const w = c.W(wid); const date = today(); let done = false;
    commit(s => {
      const pp = s.plans.find(q => q.id === p.id)!; const pay = { n: idx, date, amount: a, txId: null as string | null };
      if (w) { const cat = s.categories.some(q => q.id === pp.cat) ? pp.cat! : planCat(s); pp.cat = cat; const t: Tx = { id: uid(), ts: Date.now(), type: 'expense', date, amount: a, wallet: w.id, cat, sub: null, note: `${pp.name} · платёж ${idx + 1}/${pp.months}`, inst: pp.id, base: c.conv(a, w.currency, s.settings.base) }; s.txs.push(t); pay.txId = t.id }
      pp.payments = pp.payments.filter(q => q.n !== idx); pp.payments.push(pay); pp.closed = pp.payments.length >= pp.months; done = pp.closed;
    }, { undo: true, toast: `Платёж ${idx + 1} оплачен` });
    router.back();
  };
  return <View style={{ flex: 1, backgroundColor: theme.panel }}>
    <SheetHead title="Оплата рассрочки" />
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, gap: 16 }}>
      <T v="small">{p.name} · платёж {idx + 1} из {p.months} · срок {dShort(x.due)}</T>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, borderBottomWidth: 2, borderColor: theme.line }}><TextInput value={amt} onChangeText={setAmt} keyboardType="decimal-pad" style={{ flex: 1, minWidth: 0, width: '100%', fontFamily: F.b, fontSize: 40, color: theme.ink, padding: 0 }} /><Text style={{ fontFamily: F.s, fontSize: 26, color: theme.mute }}>{sym(p.currency)}</Text></View>
      <View style={{ gap: 6 }}><T v="label">Списать со счёта</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{ws.map(w => <Chip key={w.id} title={w.name} on={wid === w.id} onPress={() => setWid(w.id)} />)}<Chip title="Не списывать" on={!wid} onPress={() => setWid('')} /></View>
        <T v="tiny">«Не списывать» — если оплатили раньше или не из этого приложения.</T></View>
      {err ? <T v="b" c={theme.bad}>{err}</T> : null}
    </ScrollView>
    <View style={{ padding: 20, paddingBottom: ins.bottom + 12 }}><Btn kind="pri" icon="check" title="Отметить оплаченным" onPress={save} /></View>
  </View>;
}
