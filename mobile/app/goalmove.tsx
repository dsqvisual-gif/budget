import React, { useState } from 'react';
import { View, ScrollView, TextInput, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../src/store';
import { T, Btn, Chip, SheetHead } from '../src/ui';
import { calc, sym, today, uid } from '../src/core';
import { F } from '../src/theme';

export default function GoalMove() {
  const { id, dir } = useLocalSearchParams<{ id: string; dir: string }>(); const { S, c, theme, commit } = useStore(); const ins = useSafeAreaInsets();
  const g = S?.goals.find(x => x.id === id); const d = dir === '-1' ? -1 : 1;
  const [amt, setAmt] = useState(''); const [wid, setWid] = useState(c?.activeW()[0]?.id || ''); const [err, setErr] = useState('');
  if (!g || !c) return null; const w = c.W(wid);
  const save = () => { const a = calc(amt); if (!(a > 0)) return setErr('Введите сумму'); const date = today();
    commit(s => { const gg = s.goals.find(x => x.id === g.id)!; const ga = w ? c.conv(a, w.currency, gg.currency) : a; const e = { id: uid(), date, amount: d * Math.round(ga * 100) / 100, txId: null as string | null };
      if (w) { const t = { id: uid(), ts: Date.now(), type: 'goal' as const, ref: gg.id, dir: -d, date, amount: a, wallet: w.id, note: '' }; s.txs.push(t); e.txId = t.id } gg.log.push(e) }, { undo: true, toast: d > 0 ? 'Цель пополнена' : 'Снято с цели' });
    router.back() };
  return <View style={{ flex: 1, backgroundColor: theme.panel }}>
    <SheetHead title={(d > 0 ? 'Пополнить: ' : 'Снять: ') + g.name} />
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, gap: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, borderBottomWidth: 2, borderColor: theme.line }}><TextInput value={amt} onChangeText={setAmt} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={theme.mute} style={{ flex: 1, minWidth: 0, width: '100%', fontFamily: F.b, fontSize: 40, color: theme.ink, padding: 0 }} /><Text style={{ fontFamily: F.s, fontSize: 26, color: theme.mute }}>{sym(w?.currency || g.currency)}</Text></View>
      <View style={{ gap: 8 }}><T v="label">{d > 0 ? 'Списать со счёта' : 'Вернуть на счёт'}</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{c.activeW().map(x => <Chip key={x.id} title={x.name} on={wid === x.id} onPress={() => setWid(x.id)} />)}<Chip title="Не отражать на счетах" on={!wid} onPress={() => setWid('')} /></View></View>
      {err ? <T v="b" c={theme.bad}>{err}</T> : null}
    </ScrollView>
    <View style={{ padding: 20, paddingBottom: ins.bottom + 12 }}><Btn kind="pri" title={d > 0 ? 'Пополнить' : 'Снять'} onPress={save} /></View>
  </View>;
}
