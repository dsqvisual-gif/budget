import React, { useState } from 'react';
import { View, ScrollView, Pressable, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../src/store';
import { T, Btn, Seg, Chip, Field, SheetHead, tap } from '../src/ui';
import { calc, uid, COLORS, CUR, iso, addMonths, dShort, fmt } from '../src/core';
import { monthsTo } from '../src/goalutil';

export default function GoalForm() {
  const { id } = useLocalSearchParams<{ id?: string }>(); const { S, c, theme, commit } = useStore(); const ins = useSafeAreaInsets();
  const g = id ? S?.goals.find(x => x.id === id) : undefined;
  const [name, setName] = useState(g?.name || ''); const [target, setTarget] = useState(g ? String(g.target) : ''); const [cur, setCur] = useState(g?.currency || S?.settings.base || 'KZT');
  const [dl, setDl] = useState(g?.deadline || iso(new Date(new Date().getFullYear() + 1, new Date().getMonth(), 1))); const [src, setSrc] = useState(g?.wallet ? 'wallet' : 'manual');
  const [start, setStart] = useState(g ? String(g.start || 0) : ''); const [wallet, setWallet] = useState(g?.wallet || c?.activeW()[0]?.id || ''); const [color, setColor] = useState(g?.color || COLORS[5]); const [err, setErr] = useState('');
  if (!S || !c) return null;
  const t = calc(target); const have = src === 'wallet' ? (c.W(wallet) ? c.conv(c.balances()[wallet] || 0, c.W(wallet)!.currency, cur) : 0) : (calc(start) || 0) + (g ? g.log.reduce((s, x) => s + x.amount, 0) : 0);
  const left = t - have, mo = monthsTo(dl);
  const save = () => { if (!name.trim()) return setErr('Введите название'); if (!(t > 0)) return setErr('Укажите сумму цели'); if (src === 'wallet' && !wallet) return setErr('Выберите счёт');
    commit(s => { let x = g ? s.goals.find(q => q.id === g.id) : undefined; if (!x) { x = { id: uid(), log: [] } as any; s.goals.push(x!) } Object.assign(x!, { name: name.trim(), target: t, currency: cur, deadline: dl, color, wallet: src === 'wallet' ? wallet : null, start: calc(start) || 0 }) }, { undo: true, toast: 'Цель сохранена' });
    router.back() };
  const del = () => Alert.alert(`Удалить цель «${g!.name}»?`, 'Пополнения со счетов будут отменены — деньги вернутся на счета.', [{ text: 'Отмена', style: 'cancel' }, { text: 'Удалить', style: 'destructive', onPress: () => { commit(s => { s.txs = s.txs.filter(x => !(x.type === 'goal' && x.ref === g!.id)); s.goals = s.goals.filter(x => x.id !== g!.id) }, { undo: true, toast: 'Цель удалена' }); router.back() } }]);
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: theme.panel }}>
    <SheetHead title={g ? 'Цель' : 'Новая цель'} />
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, gap: 18, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
      <Field label="Название" value={name} onChangeText={setName} placeholder="Например: Отпуск, Машина" maxLength={50} />
      <Field label="Сколько нужно" value={target} onChangeText={setTarget} keyboardType="decimal-pad" placeholder="0" />
      <View style={{ gap: 8 }}><T v="label">Валюта</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{[...new Set([S.settings.base, 'KZT', 'USD', 'EUR', 'RUB'])].map(x => <Chip key={x} title={`${x} ${CUR[x]}`} on={cur === x} onPress={() => setCur(x)} />)}</View></View>
      <View style={{ gap: 8 }}><T v="label">К какой дате</T><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Btn small icon="left" onPress={() => setDl(addMonths(dl, -1))} /><T v="b" style={{ flex: 1, textAlign: 'center' }}>{dShort(dl)}</T><Btn small icon="right" onPress={() => setDl(addMonths(dl, 1))} /></View></View>
      <View style={{ gap: 8 }}><T v="label">Как считать накопленное</T><Seg full items={[['manual', 'Пополнениями'], ['wallet', 'Баланс счёта']]} value={src} onChange={setSrc} /></View>
      {src === 'manual' ? <Field label="Уже накоплено" value={start} onChangeText={setStart} keyboardType="decimal-pad" placeholder="0" />
        : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{c.activeW().map(w => <Chip key={w.id} title={w.name} on={wallet === w.id} onPress={() => setWallet(w.id)} />)}</View>}
      <View style={{ gap: 8 }}><T v="label">Цвет</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{COLORS.map(x => <Pressable key={x} onPress={() => { tap(); setColor(x) }} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: x, borderWidth: 3, borderColor: color === x ? theme.ink : theme.panel }} />)}</View></View>
      <View style={{ backgroundColor: theme.soft, borderRadius: 12, padding: 12 }}><T v="small" c={theme.ink}>{!(t > 0) ? 'Укажите сумму — посчитаем, сколько откладывать в месяц.' : left <= 0 ? 'Сумма уже накоплена' : `Нужно откладывать ${fmt(Math.ceil(left / mo), cur)} в месяц · ${mo} мес. до срока`}</T></View>
      {err ? <T v="b" c={theme.bad}>{err}</T> : null}
    </ScrollView>
    <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 12, paddingBottom: ins.bottom + 12, borderTopWidth: 1, borderColor: theme.line }}>
      {g ? <Btn kind="danger" icon="trash" onPress={del} /> : null}<Btn kind="pri" flex title="Сохранить" onPress={save} />
    </View>
  </KeyboardAvoidingView>;
}
