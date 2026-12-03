import React, { useState } from 'react';
import { View, ScrollView, Pressable, Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../src/store';
import { T, Card, Btn, Seg, IcBox, IconBtn, Bar, tap, Empty } from '../src/ui';
import { ScreenHead } from '../src/parts';
import { fmt, mRange, MONTHS } from '../src/core';

export default function Cats() {
  const p = useLocalSearchParams<{ kind?: string }>(); const { S, c, theme, ui, commit } = useStore(); const ins = useSafeAreaInsets();
  const [kind, setKind] = useState(p.kind === 'income' ? 'income' : 'expense'); if (!S || !c) return null;
  const sp = c.byCat(mRange(ui.y, ui.m), kind as any); const list = S.categories.filter(x => x.kind === kind);
  const del = (id: string) => { const ca = c.Cat(id)!; const n = S.txs.filter(t => t.cat === id).length;
    Alert.alert(`Удалить «${ca.name}»?`, n ? `Операции этой категории (${n}) останутся без категории.` : 'Операций в этой категории нет.', [{ text: 'Отмена', style: 'cancel' }, { text: 'Удалить', style: 'destructive', onPress: () => commit(s => { s.txs.forEach(t => { if (t.cat === id) { t.cat = null; t.sub = null } }); s.categories = s.categories.filter(x => x.id !== id) }, { undo: true, toast: 'Категория удалена' }) }]) };
  return <View style={{ flex: 1, backgroundColor: theme.bg }}>
    <ScreenHead title="Категории" right={<Btn small kind="pri" icon="plus" title="Новая" onPress={() => router.push({ pathname: '/cat', params: { kind } })} />} />
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: ins.bottom + 24 }}>
      <Seg full items={[['expense', 'Расходы'], ['income', 'Доходы']]} value={kind} onChange={setKind} />
      <Card style={{ paddingVertical: 4 }}>
        {list.length ? list.map((ca, i) => { const v = sp[ca.id]?.v || 0, over = ca.limit > 0 && v > ca.limit;
          return <Pressable key={ca.id} onPress={() => { tap(); router.push({ pathname: '/cat', params: { id: ca.id } }) }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: i < list.length - 1 ? 1 : 0, borderColor: theme.line, opacity: pressed ? .7 : 1 })}>
            <IcBox name={ca.icon} color={ca.color} />
            <View style={{ flex: 1, gap: 2 }}><T v="b" n={1}>{ca.name}</T>
              <T v="tiny" n={1}>{ca.limit ? (over ? `перерасход ${fmt(v - ca.limit, c.B)}` : `${fmt(v, c.B)} из ${fmt(ca.limit, c.B)}`) : `${fmt(v, c.B)} за ${MONTHS[ui.m].toLowerCase()}`}{ca.subs.length ? ` · ${ca.subs.length} подкат.` : ''}</T>
              {ca.limit ? <Bar p={v / ca.limit * 100} color={over ? theme.bad : ca.color} h={4} style={{ marginTop: 4 }} /> : null}</View>
            <IconBtn name="trash" onPress={() => del(ca.id)} />
          </Pressable> }) : <Empty title="Категорий нет" text="Добавьте первую кнопкой «Новая»." />}
      </Card>
      <T v="tiny" style={{ paddingHorizontal: 4 }}>Лимиты — на месяц, в основной валюте ({c.B}). Нажмите на категорию, чтобы изменить название, иконку, цвет, лимит или подкатегории.</T>
    </ScrollView>
  </View>;
}
