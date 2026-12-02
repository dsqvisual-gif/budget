import React from 'react';
import { View, ScrollView, Pressable, Text } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../src/store';
import { T, Icon, IcBox, Bar, tap } from '../../src/ui';
import { MonthNav, SecHead } from '../../src/parts';
import { fmt, mRange, plural, WTYPES, Category } from '../../src/core';
import { F, BRAND } from '../../src/theme';

export default function Overview() {
  const { c, S, ui, theme } = useStore(); const ins = useSafeAreaInsets();
  if (!c || !S) return null;
  const r = mRange(ui.y, ui.m), st = c.stats(r), bal = c.balances(), tot = c.totalBal(bal);
  const ex = c.byCat(r, 'expense'), inc = c.byCat(r, 'income'); const ws = c.activeW(); const nWal = ws.filter(w => !w.excluded).length;
  const exp = S.categories.filter(x => x.kind === 'expense'); const cols: Category[][] = []; for (let i = 0; i < exp.length; i += 2) cols.push(exp.slice(i, i + 2));
  const newTx = (p: any) => { tap(); router.push({ pathname: '/tx', params: p }) };

  return <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={{ paddingTop: ins.top + 10, paddingHorizontal: 14, paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
    <MonthNav />
    {/* синяя карточка баланса */}
    <View style={{ marginTop: 10, backgroundColor: BRAND.blue, borderRadius: 20, padding: 16, paddingBottom: 12, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', right: -34, top: -34, width: 100, height: 100, borderRadius: 50, backgroundColor: BRAND.lime }} />
      <Text style={{ fontFamily: F.r, fontSize: 13, color: '#ffffffbf' }}>Всего на счетах</Text>
      <Text style={{ fontFamily: F.h, fontSize: 28, color: '#fff', letterSpacing: -0.6, marginTop: 2 }} numberOfLines={1} adjustsFontSizeToFit>{fmt(tot, c.B)}</Text>
      <Text style={{ fontFamily: F.r, fontSize: 12, color: '#ffffffa0' }}>{nWal} {plural(nWal, 'счёт', 'счёта', 'счетов')} · пересчёт в {c.B}</Text>
      <View style={{ flexDirection: 'row', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderColor: '#ffffff38', gap: 8 }}>
        {[['Доходы', fmt(st.inc, c.B, true), BRAND.lime], ['Расходы', fmt(-st.exp, c.B), '#fff'], ['Итог', fmt(st.net, c.B, true), '#fff']].map(([l, v, col]) =>
          <View key={l} style={{ flex: 1 }}><Text style={{ fontFamily: F.r, fontSize: 12, color: '#ffffffbf' }}>{l}</Text><Text style={{ fontFamily: F.b, fontSize: 14, color: col }} numberOfLines={1} adjustsFontSizeToFit>{v}</Text></View>)}
      </View>
    </View>

    <SecHead title="Счета" onEdit={() => router.push('/wallets')} />
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -14 }} contentContainerStyle={{ paddingHorizontal: 14, gap: 8 }}>
      {ws.map(w => <Pressable key={w.id} onPress={() => newTx({ wallet: w.id })} onLongPress={() => router.push({ pathname: '/wallet', params: { id: w.id } })}
        style={({ pressed }) => ({ width: 140, backgroundColor: theme.panel, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10, borderTopWidth: 3, borderTopColor: w.color, opacity: pressed ? .8 : 1 })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name={WTYPES[w.type]?.[1] || 'card'} size={16} color={w.color} /><T v="b" n={1} style={{ fontSize: 13.5, flex: 1 }}>{w.name}</T></View>
        <T v="b" n={1} style={{ fontSize: 16, marginTop: 2 }} adjustsFontSizeToFit>{fmt(bal[w.id], w.currency)}</T>
      </Pressable>)}
      <Pressable onPress={() => router.push('/wallet')} style={{ width: 58, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: theme.line, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" color={theme.mute} /></Pressable>
    </ScrollView>

    <SecHead title="Доходы" />
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -14 }} contentContainerStyle={{ paddingHorizontal: 14, gap: 8 }}>
      {S.categories.filter(x => x.kind === 'income').map(ca => <Pressable key={ca.id} onPress={() => newTx({ type: 'income', cat: ca.id })}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: theme.panel, borderRadius: 14, paddingVertical: 7, paddingLeft: 7, paddingRight: 12, opacity: pressed ? .8 : 1 })}>
        <IcBox name={ca.icon} color={ca.color} size={30} />
        <View><T v="label" c={theme.ink} style={{ fontSize: 12.5 }}>{ca.name}</T><T v="b" style={{ fontSize: 13 }}>{fmt(inc[ca.id]?.v || 0, c.B)}</T></View>
      </Pressable>)}
    </ScrollView>

    <SecHead title="Расходы" right={ex._ ? <T v="tiny">без категории: {fmt(ex._.v, c.B)}</T> : null} />
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -14 }} contentContainerStyle={{ paddingHorizontal: 14, gap: 6 }}>
      {cols.map((col, i) => <View key={i} style={{ gap: 6 }}>
        {col.map(ca => { const v = ex[ca.id]?.v || 0; const over = ca.limit > 0 && v > ca.limit;
          return <Pressable key={ca.id} onPress={() => newTx({ type: 'expense', cat: ca.id })}
            style={({ pressed }) => ({ width: 84, backgroundColor: theme.panel, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 4, alignItems: 'center', gap: 3, opacity: pressed ? .8 : 1 })}>
            <IcBox name={ca.icon} color={ca.color} size={30} />
            <T v="label" c={theme.ink} n={1} style={{ fontSize: 11.5 }}>{ca.name}</T>
            <T v="b" c={over ? theme.bad : theme.ink} n={1} style={{ fontSize: 12 }} adjustsFontSizeToFit>{fmt(v, c.B)}</T>
            {ca.limit ? <Bar p={v / ca.limit * 100} color={over ? theme.bad : ca.color} h={3} style={{ width: '80%' }} /> : <View style={{ height: 3 }} />}
          </Pressable> })}
      </View>)}
    </ScrollView>
  </ScrollView>;
}
