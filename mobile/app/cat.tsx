import React, { useState } from 'react';
import { View, ScrollView, Pressable, Alert, KeyboardAvoidingView, Platform, TextInput } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../src/store';
import { T, Btn, Seg, Field, SheetHead, Icon, IconBtn, tap } from '../src/ui';
import { calc, uid, COLORS, sym, Kind } from '../src/core';
import { F } from '../src/theme';

const ICONS = ['cal', 'cart', 'coffee', 'food', 'bus', 'car', 'home', 'bolt', 'health', 'sport', 'beauty', 'clothes', 'ticket', 'phone', 'gift', 'book', 'plane', 'paw', 'baby', 'tool', 'tax', 'salary', 'coins', 'bank', 'trend', 'piggy', 'card', 'dots'];

export default function CatForm() {
  const p = useLocalSearchParams<{ id?: string; kind?: string }>(); const { S, c, theme, commit } = useStore(); const ins = useSafeAreaInsets();
  const ca = p.id ? S?.categories.find(x => x.id === p.id) : undefined;
  const [kind, setKind] = useState<Kind>(ca?.kind || (p.kind === 'income' ? 'income' : 'expense'));
  const [name, setName] = useState(ca?.name || ''); const [icon, setIcon] = useState(ca?.icon || 'dots'); const [color, setColor] = useState(ca?.color || COLORS[1]);
  const [limit, setLimit] = useState(ca?.limit ? String(ca.limit) : ''); const [subs, setSubs] = useState(ca ? ca.subs.map(s => ({ ...s })) : [] as { id: string; name: string }[]);
  const [err, setErr] = useState(''); if (!S || !c) return null;
  const save = () => { if (!name.trim()) return setErr('Введите название'); const l = calc(limit); if (isNaN(l) || l < 0) return setErr('Проверьте лимит');
    const clean = subs.map(s => ({ id: s.id, name: s.name.trim() })).filter(s => s.name);
    commit(s => { let x = ca ? s.categories.find(q => q.id === ca.id) : undefined; if (!x) { x = { id: uid(), kind, name: '', icon, color, limit: 0, subs: [] }; s.categories.push(x) }
      const keep = new Set(clean.map(q => q.id)); s.txs.forEach(t => { if (t.cat === x!.id && t.sub && !keep.has(t.sub)) t.sub = null });
      Object.assign(x, { name: name.trim(), icon, color, limit: x.kind === 'expense' ? (l || 0) : 0, subs: clean }) }, { undo: true, toast: ca ? 'Категория сохранена' : 'Категория добавлена' });
    router.back() };
  const del = () => { const n = S.txs.filter(t => t.cat === ca!.id).length; Alert.alert(`Удалить «${ca!.name}»?`, n ? `Операции (${n}) останутся без категории.` : 'Операций нет.', [{ text: 'Отмена', style: 'cancel' }, { text: 'Удалить', style: 'destructive', onPress: () => { commit(s => { s.txs.forEach(t => { if (t.cat === ca!.id) { t.cat = null; t.sub = null } }); s.categories = s.categories.filter(x => x.id !== ca!.id) }, { undo: true, toast: 'Категория удалена' }); router.back() } }]) };
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: theme.panel }}>
    <SheetHead title={ca ? 'Категория' : 'Новая категория'} />
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, gap: 20, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
      {!ca ? <Seg full items={[['expense', 'Расход'], ['income', 'Доход']]} value={kind} onChange={v => setKind(v as Kind)} /> : null}
      <Field label="Название" value={name} onChangeText={setName} maxLength={40} placeholder="Например: Продукты" />
      {kind === 'expense' ? <Field label={`Лимит на месяц, ${sym(c.B)} (необязательно)`} value={limit} onChangeText={setLimit} keyboardType="decimal-pad" placeholder="Без лимита" /> : null}
      <View style={{ gap: 8 }}><T v="label">Иконка</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{ICONS.map(n => <Pressable key={n} onPress={() => { tap(); setIcon(n) }} style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: icon === n ? color + '2e' : theme.soft, borderWidth: 1.5, borderColor: icon === n ? color : 'transparent' }}><Icon name={n} color={icon === n ? color : theme.mute} /></Pressable>)}</View></View>
      <View style={{ gap: 8 }}><T v="label">Цвет</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{COLORS.map(x => <Pressable key={x} onPress={() => { tap(); setColor(x) }} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: x, borderWidth: 3, borderColor: color === x ? theme.ink : theme.panel }} />)}</View></View>
      <View style={{ gap: 8 }}><T v="label">Подкатегории</T>
        {subs.map((s, i) => <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <TextInput value={s.name} onChangeText={v => setSubs(a => a.map((q, j) => j === i ? { ...q, name: v } : q))} placeholder="Название" placeholderTextColor={theme.mute} style={{ flex: 1, minWidth: 0, minHeight: 44, borderRadius: 12, backgroundColor: theme.soft, paddingHorizontal: 12, fontFamily: F.r, fontSize: 15, color: theme.ink }} />
          <IconBtn name="x" onPress={() => setSubs(a => a.filter((_, j) => j !== i))} /></View>)}
        <Btn small icon="plus" title="Подкатегория" style={{ alignSelf: 'flex-start' }} onPress={() => setSubs(a => [...a, { id: uid(), name: '' }])} />
      </View>
      {err ? <T v="b" c={theme.bad}>{err}</T> : null}
    </ScrollView>
    <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 12, paddingBottom: ins.bottom + 12, borderTopWidth: 1, borderColor: theme.line }}>
      {ca ? <Btn kind="danger" icon="trash" onPress={del} /> : null}<Btn kind="pri" flex title="Сохранить" onPress={save} />
    </View>
  </KeyboardAvoidingView>;
}
