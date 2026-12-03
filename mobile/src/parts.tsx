import React from 'react';
import { View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useStore } from './store';
import { T, Icon, IcBox, IconBtn, tap } from './ui';
import { Tx, fmt, MONTHS } from './core';

export function TxRow({ t, last }: { t: Tx; last?: boolean }) {
  const { c, theme, S } = useStore(); if (!c || !S) return null;
  const w = c.W(t.wallet); const cur = w?.currency || c.B; let icon = 'dots', col = '#7d776f', title = '', sub = w?.name || 'Счёт удалён', amt = '', inc = false;
  if (t.type === 'expense' || t.type === 'income') { const ca = c.Cat(t.cat), s = c.Sub(ca, t.sub); icon = ca?.icon || 'dots'; col = ca?.color || col; title = (ca ? ca.name : 'Без категории') + (s ? ` · ${s.name}` : ''); amt = fmt(t.type === 'expense' ? -t.amount : t.amount, cur, true); inc = t.type === 'income' }
  else if (t.type === 'transfer') { const w2 = c.W(t.to); icon = 'swap'; title = 'Перевод'; sub = `${w?.name || '—'} → ${w2?.name || '—'}`; amt = fmt(t.amount, cur) + (w2 && w2.currency !== cur ? ` → ${fmt(t.toAmount || 0, w2.currency)}` : ''); if (t.fee) sub += ` · комиссия ${fmt(t.fee, cur)}` }
  else if (t.type === 'goal') { const g = S.goals.find(x => x.id === t.ref); icon = 'target'; col = g?.color || '#2f6fc0'; title = (t.dir! < 0 ? 'В цель: ' : 'Из цели: ') + (g?.name || 'удалена'); amt = fmt((t.dir || 0) * t.amount, cur, true); inc = (t.dir || 0) > 0 }
  else { const d = S.debts.find(x => x.id === t.ref); icon = 'hand'; col = '#a0522d'; title = 'Долг · ' + (d?.person || '—'); amt = fmt((t.dir || 0) * t.amount, cur, true); inc = (t.dir || 0) > 0 }
  if (t.note) sub += ' · ' + t.note;
  return <Pressable onPress={() => { tap(); router.push({ pathname: '/tx', params: { id: t.id } }) }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderBottomWidth: last ? 0 : 1, borderColor: theme.line, opacity: pressed ? .7 : 1 })}>
    <IcBox name={icon} color={col} />
    <View style={{ flex: 1, minWidth: 0 }}><T v="b" n={1} style={{ fontSize: 15 }}>{title}</T><T v="tiny" n={1}>{sub}</T></View>
    <T v="b" style={{ fontSize: 15 }} c={inc ? theme.inc : theme.ink}>{amt}</T>
  </Pressable>;
}

export function MonthNav() {
  const { ui, setMonth, theme } = useStore();
  const go = (d: number) => { const x = new Date(ui.y, ui.m + d, 1); setMonth(x.getFullYear(), x.getMonth()) };
  return <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: theme.panel, borderRadius: 16, padding: 3 }}>
    <IconBtn name="left" onPress={() => go(-1)} color={theme.ink} />
    <T v="b" style={{ flex: 1, textAlign: 'center' }}>{MONTHS[ui.m]} {ui.y}</T>
    <IconBtn name="right" onPress={() => go(1)} color={theme.ink} />
  </View>;
}

export function SyncBadge() {
  const { mode, sync, theme } = useStore();
  const m = mode === 'cloud' ? ({ ok: [theme.inc, 'Синхронизировано'], saving: ['#d9a521', 'Сохраняю…'], err: [theme.bad, 'Нет связи с облаком'] } as any)[sync] || ['#d9a521', 'Подключение…'] : [theme.mute, 'Только на этом устройстве'];
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: m[0] }} /><T v="tiny">{m[1]}</T></View>;
}

export function SecHead({ title, onEdit, right }: { title: string; onEdit?: () => void; right?: React.ReactNode }) {
  const { theme } = useStore();
  return <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, marginBottom: 6 }}>
    <T v="h2" style={{ fontSize: 13.5 }}>{title}</T>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>{right}{onEdit ? <Pressable onPress={() => { tap(); onEdit() }} style={{ width: 28, height: 28, borderRadius: 9, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.panel, alignItems: 'center', justifyContent: 'center' }}><Icon name="edit" size={15} color={theme.ink} /></Pressable> : null}</View>
  </View>;
}

// Шапка обычного (не модального) экрана: назад + заголовок + действие справа
export function ScreenHead({ title, right }: { title: string; right?: React.ReactNode }) {
  const { theme } = useStore(); const { useSafeAreaInsets } = require('react-native-safe-area-context'); const ins = useSafeAreaInsets();
  return <View style={{ paddingTop: ins.top + 6, paddingHorizontal: 8, paddingBottom: 4, flexDirection: 'row', alignItems: 'center', backgroundColor: theme.bg }}>
    <IconBtn name="left" color={theme.ink} onPress={() => router.back()} /><T v="h1" style={{ flex: 1 }} n={1}>{title}</T>{right ? <View style={{ marginRight: 6 }}>{right}</View> : null}
  </View>;
}
