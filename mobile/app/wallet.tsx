import React, { useState } from 'react';
import { View, ScrollView, Pressable, Switch, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../src/store';
import { T, Btn, Seg, Chip, Field, SheetHead, tap } from '../src/ui';
import { calc, uid, COLORS, WTYPES, CUR, removeTx } from '../src/core';

export default function WalletForm() {
  const { id } = useLocalSearchParams<{ id?: string }>(); const { S, c, theme, commit } = useStore(); const ins = useSafeAreaInsets();
  const w = id ? S?.wallets.find(x => x.id === id) : undefined; const curBal = w && c ? c.balances()[w.id] : 0;
  const used = !!w && !!S?.txs.some(t => t.wallet === w.id || t.to === w.id);
  const [name, setName] = useState(w?.name || ''); const [type, setType] = useState(w?.type || 'card'); const [cur, setCur] = useState(w?.currency || S?.settings.base || 'KZT');
  const [bal, setBal] = useState(w ? String(Math.round(curBal * 100) / 100) : ''); const [color, setColor] = useState(w?.color || COLORS[6]); const [ex, setEx] = useState(!!w?.excluded); const [err, setErr] = useState('');
  if (!S || !c) return null;
  const curs = [...new Set([S.settings.base, ...S.settings.curs, 'KZT', 'USD', 'EUR', 'RUB'])].filter(x => CUR[x]);
  const save = () => { if (!name.trim()) return setErr('Введите название'); const nb = calc(bal); if (isNaN(nb)) return setErr('Проверьте баланс');
    commit(s => { if (w) { const x = s.wallets.find(q => q.id === w.id)!; Object.assign(x, { name: name.trim(), type, color, excluded: ex }); if (!used) x.currency = cur; x.initial = (+x.initial || 0) + (nb - curBal) }
      else s.wallets.push({ id: uid(), name: name.trim(), type, currency: cur, initial: nb || 0, color, excluded: ex }); if (!s.settings.curs.includes(cur)) s.settings.curs.push(cur) }, { undo: true, toast: w ? 'Счёт сохранён' : 'Счёт добавлен' });
    router.back() };
  const archive = () => { commit(s => { s.wallets.find(q => q.id === w!.id)!.archived = !w!.archived }, { undo: true, toast: w!.archived ? 'Счёт возвращён' : 'Счёт перенесён в архив' }); router.back() };
  const remove = () => { const n = S.txs.filter(t => t.wallet === w!.id || t.to === w!.id).length;
    Alert.alert('Удалить счёт навсегда?', n ? `Вместе со счётом удалятся операции по нему (${n}).` : 'Операций по счёту нет.', [{ text: 'Отмена', style: 'cancel' }, { text: 'Удалить', style: 'destructive', onPress: () => { commit(s => { s.txs.filter(t => t.wallet === w!.id || t.to === w!.id).forEach(t => removeTx(s, t.id)); s.wallets = s.wallets.filter(x => x.id !== w!.id); s.goals.forEach(g => { if (g.wallet === w!.id) g.wallet = null }) }, { undo: true, toast: 'Счёт удалён' }); router.back() } }]) };
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: theme.panel }}>
    <SheetHead title={w ? 'Счёт' : 'Новый счёт'} />
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, gap: 16, paddingBottom: 20 }} keyboardShouldPersistTaps="handled">
      <Field label="Название" value={name} onChangeText={setName} placeholder="Например: Kaspi Gold, Наличные, Депозит" maxLength={40} />
      <View style={{ gap: 6 }}><T v="label">Тип</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{Object.entries(WTYPES).map(([k, [l]]) => <Chip key={k} title={l} on={type === k} onPress={() => setType(k)} />)}</View></View>
      <View style={{ gap: 6 }}><T v="label">Валюта{used ? ' — нельзя сменить: по счёту есть операции' : ''}</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, opacity: used ? .5 : 1 }}>{curs.map(x => <Chip key={x} title={`${x} ${CUR[x]}`} on={cur === x} onPress={() => !used && setCur(x)} />)}</View></View>
      <Field label={w ? 'Текущий баланс' : 'Начальный баланс'} value={bal} onChangeText={setBal} keyboardType="decimal-pad" placeholder="0" />
      {w ? <T v="tiny" style={{ marginTop: -8 }}>Если баланс не сходится с банком — впишите реальный, приложение скорректирует его без лишних операций.</T> : null}
      <View style={{ gap: 6 }}><T v="label">Цвет</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{COLORS.map(x => <Pressable key={x} onPress={() => { tap(); setColor(x) }} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: x, borderWidth: 3, borderColor: color === x ? theme.ink : theme.panel }} />)}</View></View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><T>Не учитывать в общем балансе</T><Switch value={ex} onValueChange={setEx} /></View>
      {err ? <T v="b" c={theme.bad}>{err}</T> : null}
    </ScrollView>
    <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingTop: 12, paddingBottom: ins.bottom + 12, borderTopWidth: 1, borderColor: theme.line }}>
      {w ? <><Btn kind="danger" icon="trash" onPress={remove} /><Btn title={w.archived ? 'Из архива' : 'В архив'} onPress={archive} /></> : null}<Btn kind="pri" flex title="Сохранить" onPress={save} />
    </View>
  </KeyboardAvoidingView>;
}
