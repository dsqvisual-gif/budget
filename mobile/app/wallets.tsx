import React from 'react';
import { View, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../src/store';
import { T, Card, Btn, IconBtn, IcBox, KV } from '../src/ui';
import { fmt, WTYPES, mRange, inR } from '../src/core';

export default function Wallets() {
  const { c, S, theme, ui } = useStore(); const ins = useSafeAreaInsets(); if (!c || !S) return null;
  const bal = c.balances(); const act = c.activeW(), arc = S.wallets.filter(w => w.archived); const r = mRange(ui.y, ui.m);
  const card = (w: typeof act[0]) => { let i = 0, o = 0; S.txs.forEach(t => { if (!inR(t, r)) return; if (t.wallet === w.id) { if (t.type === 'income' || (t.dir || 0) > 0) i += t.amount; else o += t.amount + (+(t.fee || 0)) } if (t.type === 'transfer' && t.to === w.id) i += t.toAmount || 0 });
    return <Card key={w.id} style={{ borderTopWidth: 4, borderTopColor: w.color, gap: 8 }} onPress={() => router.push({ pathname: '/wallet', params: { id: w.id } })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><IcBox name={WTYPES[w.type]?.[1] || 'card'} color={w.color} /><View style={{ flex: 1 }}><T v="b">{w.name}</T><T v="tiny">{WTYPES[w.type]?.[0]} · {w.currency}{w.excluded ? ' · не в итоге' : ''}</T></View><IconBtn name="edit" onPress={() => router.push({ pathname: '/wallet', params: { id: w.id } })} /></View>
      <T v="big" style={{ fontSize: 24 }}>{fmt(bal[w.id], w.currency)}</T>
      {w.currency !== c.B ? <T v="tiny">≈ {fmt(c.conv(bal[w.id], w.currency, c.B), c.B)}</T> : null}
      <KV k="Поступления за месяц" v={fmt(i, w.currency, true)} color={theme.inc} /><KV k="Списания" v={fmt(-o, w.currency)} />
      {!w.archived ? <Btn small icon="swap" title="Перевести" style={{ alignSelf: 'flex-start' }} onPress={() => router.push({ pathname: '/tx', params: { type: 'transfer', wallet: w.id } })} /> : null}
    </Card> };
  return <View style={{ flex: 1, backgroundColor: theme.bg }}>
    <View style={{ paddingTop: ins.top + 6, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center' }}><IconBtn name="left" color={theme.ink} onPress={() => router.back()} /><T v="h1" style={{ flex: 1 }}>Счета</T><Btn small kind="pri" icon="plus" title="Счёт" onPress={() => router.push('/wallet')} style={{ marginRight: 6 }} /></View>
    <ScrollView contentContainerStyle={{ padding: 14, gap: 12, paddingBottom: ins.bottom + 24 }}>
      <Card><T v="small">Итого в {c.B}</T><T v="big">{fmt(c.totalBal(bal), c.B)}</T></Card>
      {act.map(card)}
      {arc.length ? <><T v="h2" style={{ marginTop: 8 }}>Архив</T>{arc.map(card)}</> : null}
    </ScrollView>
  </View>;
}
