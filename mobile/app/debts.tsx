import React from 'react';
import { View, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../src/store';
import { T, Card, Btn, KV, Bar, Empty, IconBtn } from '../src/ui';
import { ScreenHead } from '../src/parts';
import { fmt, dShort, today, Debt, debtLeft } from '../src/core';
import { BRAND } from '../src/theme';

export default function Debts() {
  const { S, c, theme, commit } = useStore(); const ins = useSafeAreaInsets(); if (!S || !c) return null;
  const act = S.debts.filter(d => !d.closed), cl = S.debts.filter(d => d.closed);
  const sum = (k: string) => act.filter(d => d.kind === k).reduce((s, d) => s + c.conv(debtLeft(d), d.currency, c.B), 0);
  const card = (d: Debt) => { const left = debtLeft(d), p = d.amount ? (1 - left / d.amount) * 100 : 0, over = !!d.due && !d.closed && d.due < today();
    return <Card key={d.id} style={{ gap: 10, borderTopWidth: 4, borderTopColor: d.kind === 'lent' ? theme.inc : BRAND.blue }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: theme.ink, alignItems: 'center', justifyContent: 'center' }}><T v="b" c={theme.bg}>{(d.person || '?')[0].toUpperCase()}</T></View>
        <View style={{ flex: 1 }}><T v="b">{d.person}</T><T v="tiny">{d.kind === 'lent' ? 'Мне должны' : 'Я должен'} · с {dShort(d.date)}</T></View>
        <IconBtn name="edit" onPress={() => router.push({ pathname: '/debt', params: { id: d.id } })} /></View>
      <T v="big" style={{ fontSize: 24 }}>{fmt(left, d.currency)}</T>
      <Bar p={p} color={theme.ink} /><KV k="Всего" v={fmt(d.amount, d.currency)} />
      {d.due ? <KV k="Вернуть до" v={dShort(d.due) + (over ? ' · просрочен' : '')} color={over ? theme.bad : undefined} /> : null}
      {d.note ? <T v="small">{d.note}</T> : null}
      {d.closed ? <Btn small title="Открыть снова" style={{ alignSelf: 'flex-start' }} onPress={() => commit(s => { s.debts.find(x => x.id === d.id)!.closed = false })} />
        : <Btn small kind="pri" title={d.kind === 'lent' ? 'Мне вернули' : 'Я вернул'} style={{ alignSelf: 'flex-start' }} onPress={() => router.push({ pathname: '/debtpay', params: { id: d.id } })} />}
    </Card> };
  return <View style={{ flex: 1, backgroundColor: theme.bg }}>
    <ScreenHead title="Долги" right={<Btn small kind="pri" icon="plus" title="Долг" onPress={() => router.push('/debt')} />} />
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: ins.bottom + 24 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Card style={{ flex: 1, padding: 14 }}><T v="small">Мне должны</T><T v="b" c={theme.inc} style={{ fontSize: 18 }} n={1} adjustsFontSizeToFit>{fmt(sum('lent'), c.B)}</T></Card>
        <Card style={{ flex: 1, padding: 14 }}><T v="small">Я должен</T><T v="b" style={{ fontSize: 18 }} n={1} adjustsFontSizeToFit>{fmt(sum('borrowed'), c.B)}</T></Card>
      </View>
      {act.length ? act.map(card) : <Card><Empty title="Активных долгов нет" text="Записывайте, кому дали в долг и у кого заняли — с возвратами частями и сроками."><Btn kind="pri" title="Записать долг" onPress={() => router.push('/debt')} /></Empty></Card>}
      {cl.length ? <><T v="h2" style={{ marginTop: 8 }}>Закрытые</T>{cl.map(card)}</> : null}
    </ScrollView>
  </View>;
}
