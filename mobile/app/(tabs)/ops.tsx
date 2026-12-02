import React, { useMemo, useState } from 'react';
import { View, SectionList, TextInput } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../src/store';
import { T, Seg, Card, Btn, Empty, Icon } from '../../src/ui';
import { MonthNav, TxRow } from '../../src/parts';
import { fmt, mRange, inR, sortTx, dayLabel, plural, Tx } from '../../src/core';
import { F } from '../../src/theme';

export default function Ops() {
  const { c, S, ui, theme } = useStore(); const ins = useSafeAreaInsets();
  const [type, setType] = useState(''); const [q, setQ] = useState('');
  const data = useMemo(() => {
    if (!c || !S) return { sections: [], inc: 0, exp: 0, n: 0 };
    const r = mRange(ui.y, ui.m); const qq = q.trim().toLowerCase();
    let list = S.txs.filter(t => inR(t, r) && (!type || (type === 'transfer' ? ['transfer', 'goal', 'debt'].includes(t.type) : t.type === type)));
    if (qq) list = list.filter(t => { const w = c.W(t.wallet), ca = c.Cat(t.cat), s = c.Sub(ca, t.sub); return [t.note, w?.name, ca?.name, s?.name, c.W(t.to)?.name, String(t.amount)].join(' ').toLowerCase().includes(qq) });
    list.sort(sortTx); let inc = 0, exp = 0; list.forEach(t => { if (t.type === 'income') inc += t.base || 0; if (t.type === 'expense') exp += t.base || 0 });
    const m: Record<string, Tx[]> = {}; list.forEach(t => (m[t.date] = m[t.date] || []).push(t));
    return { sections: Object.keys(m).map(d => ({ title: d, data: m[d] })), inc, exp, n: list.length };
  }, [c, S, ui, type, q]);
  if (!c) return null;
  return <View style={{ flex: 1, backgroundColor: theme.bg }}>
    <SectionList
      sections={data.sections} keyExtractor={t => t.id} stickySectionHeadersEnabled={false}
      contentContainerStyle={{ paddingTop: ins.top + 10, paddingHorizontal: 14, paddingBottom: 24 }}
      ListHeaderComponent={<View style={{ gap: 10, marginBottom: 6 }}>
        <T v="h1">Операции</T>
        <MonthNav />
        <Seg full items={[['', 'Все'], ['expense', 'Расходы'], ['income', 'Доходы'], ['transfer', 'Переводы']]} value={type} onChange={setType} />
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: theme.panel, borderRadius: 14, paddingHorizontal: 12, borderWidth: 1, borderColor: theme.line }}>
          <Icon name="search" size={18} color={theme.mute} />
          <TextInput value={q} onChangeText={setQ} placeholder="Поиск по комментарию, категории, сумме" placeholderTextColor={theme.mute} style={{ flex: 1, minWidth: 0, minHeight: 44, marginLeft: 8, fontFamily: F.r, fontSize: 15, color: theme.ink }} />
        </View>
        {data.n ? <View style={{ flexDirection: 'row', gap: 16, flexWrap: 'wrap', paddingHorizontal: 4 }}>
          <T v="small">{data.n} {plural(data.n, 'операция', 'операции', 'операций')}</T><T v="small" c={theme.inc}>доходы {fmt(data.inc, c.B)}</T><T v="small">расходы {fmt(data.exp, c.B)}</T>
        </View> : null}
      </View>}
      renderSectionHeader={({ section }) => { const dn = section.data.reduce((s, t) => s + (t.type === 'income' ? t.base || 0 : t.type === 'expense' ? -(t.base || 0) : 0), 0);
        return <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 16, paddingBottom: 4, paddingHorizontal: 4 }}><T v="small">{dayLabel(section.title)}</T><T v="small">{dn ? fmt(dn, c.B, true) : ''}</T></View> }}
      renderItem={({ item, index, section }) => <View style={{ backgroundColor: theme.panel, paddingHorizontal: 12, borderTopLeftRadius: index === 0 ? 16 : 0, borderTopRightRadius: index === 0 ? 16 : 0, borderBottomLeftRadius: index === section.data.length - 1 ? 16 : 0, borderBottomRightRadius: index === section.data.length - 1 ? 16 : 0 }}><TxRow t={item} last={index === section.data.length - 1} /></View>}
      ListEmptyComponent={<Card><Empty title="Ничего не найдено" text={S!.txs.length ? 'В этом месяце нет операций с такими условиями.' : 'Добавьте первую операцию — расход, доход или перевод.'}><Btn kind="pri" icon="plus" title="Добавить операцию" onPress={() => router.push('/tx')} /></Empty></Card>}
    />
  </View>;
}
