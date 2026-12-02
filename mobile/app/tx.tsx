import React, { useMemo, useState } from 'react';
import { View, ScrollView, TextInput, Pressable, KeyboardAvoidingView, Platform, Alert, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../src/store';
import { T, Btn, Seg, Chip, Field, SheetHead, Icon, IcBox, tap, Empty } from '../src/ui';
import { calc, fmt, sym, today, iso, parseD, uid, mRange, inR, removeTx, Tx, dShort } from '../src/core';
import { F } from '../src/theme';

export default function TxForm() {
  const p = useLocalSearchParams<{ id?: string; type?: string; wallet?: string; cat?: string; to?: string }>();
  const { S, c, theme, commit } = useStore(); const ins = useSafeAreaInsets();
  const orig = p.id ? S?.txs.find(x => x.id === p.id) : undefined;
  const ws = c ? c.activeW() : [];
  const [type, setType] = useState<string>(orig?.type || p.type || 'expense');
  const [wallet, setWallet] = useState<string>(orig?.wallet || p.wallet || ws[0]?.id || '');
  const [to, setTo] = useState<string>(orig?.to || p.to || ws.find(w => w.id !== (orig?.wallet || p.wallet || ws[0]?.id))?.id || '');
  const [cat, setCat] = useState<string | null>(orig?.cat || p.cat || null);
  const [sub, setSub] = useState<string | null>(orig?.sub || null);
  const [amt, setAmt] = useState(orig ? String(orig.amount) : '');
  const [toAmt, setToAmt] = useState(orig?.toAmount != null ? String(orig.toAmount) : ''); const [toManual, setToManual] = useState(!!orig);
  const [fee, setFee] = useState(orig?.fee ? String(orig.fee) : '');
  const [date, setDate] = useState(orig?.date || today());
  const [note, setNote] = useState(orig?.note || '');
  const [err, setErr] = useState('');
  const bal = useMemo(() => c ? c.balances() : {}, [c]);
  if (!S || !c) return null;
  if (orig && (orig.type === 'goal' || orig.type === 'debt')) return <View style={{ flex: 1, backgroundColor: theme.panel }}><SheetHead title="Операция" /><Empty title="Операция по цели или долгу" text="Её можно удалить на сайте в разделе «Цели» или «Долги». Эти разделы скоро появятся и в приложении." /></View>;
  if (!ws.length) return <View style={{ flex: 1, backgroundColor: theme.panel }}><SheetHead title="Новая операция" /><Empty title="Сначала добавьте счёт" text="Карта, наличные или вклад."><Btn kind="pri" title="Добавить счёт" onPress={() => router.replace('/wallet')} /></Empty></View>;

  const w = c.W(wallet), w2 = c.W(to), cur = w?.currency || c.B; const cross = type === 'transfer' && w && w2 && w.currency !== w2.currency;
  const a = calc(amt);
  const autoTo = (v: string, fw = w, tw = w2) => { if (!toManual && fw && tw) { const x = calc(v); setToAmt(x > 0 ? String(Math.round(c.conv(x, fw.currency, tw.currency) * 100) / 100) : '') } };
  const ca = c.Cat(cat); const kindCats = S.categories.filter(x => x.kind === type);
  let limNote = '';
  if (ca && ca.limit && type === 'expense') { const d = parseD(date); const r = mRange(d.getFullYear(), d.getMonth()); const sp = S.txs.filter(t => t.cat === ca.id && t.id !== orig?.id && inR(t, r)).reduce((s, t) => s + (t.base || 0), 0); const left = ca.limit - sp; const v = a > 0 && w ? c.conv(a, w.currency, c.B) : 0; limNote = `Лимит «${ca.name}»: осталось ${fmt(left, c.B)} из ${fmt(ca.limit, c.B)}` + (v ? ` · после операции: ${left - v < 0 ? 'перерасход ' + fmt(v - left, c.B) : fmt(left - v, c.B)}` : '') }

  const save = () => {
    setErr(''); if (!(a > 0)) return setErr('Введите сумму больше нуля'); if (!w) return setErr('Выберите счёт');
    const t: Tx = { id: orig?.id || uid(), ts: orig?.ts || Date.now(), type: type as any, date, amount: a, wallet: w.id, note: note.trim() };
    if (orig?.inst) t.inst = orig.inst;
    if (type === 'transfer') { if (!w2 || w2.id === w.id) return setErr('Выберите другой счёт для зачисления'); const ta = w2.currency === w.currency ? a : calc(toAmt); if (!(ta > 0)) return setErr('Укажите сумму зачисления'); t.to = w2.id; t.toAmount = ta; const f = calc(fee); if (isNaN(f) || f < 0) return setErr('Проверьте комиссию'); if (f > 0) t.fee = f }
    else { if (!cat) return setErr('Выберите категорию'); t.cat = cat; t.sub = sub; t.base = c.conv(a, w.currency, c.B) }
    commit(s => { const i = s.txs.findIndex(x => x.id === t.id); if (i >= 0) s.txs[i] = t; else s.txs.push(t) }, { undo: true, toast: orig ? 'Операция сохранена' : type === 'transfer' ? 'Перевод записан' : 'Операция добавлена' });
    router.back();
  };
  const del = () => Alert.alert('Удалить операцию?', '', [{ text: 'Отмена', style: 'cancel' }, { text: 'Удалить', style: 'destructive', onPress: () => { commit(s => removeTx(s, orig!.id), { undo: true, toast: 'Операция удалена' }); router.back() } }]);

  const Wp = ({ sel, onPick, dis }: { sel: string; onPick: (id: string) => void; dis?: string }) => <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
    {ws.map(x => <Pressable key={x.id} disabled={x.id === dis} onPress={() => { tap(); onPick(x.id) }} style={{ minWidth: 132, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, borderWidth: x.id === sel ? 2 : 1.5, borderColor: x.id === sel ? theme.ink : theme.line, borderTopWidth: 4, borderTopColor: x.color, backgroundColor: theme.panel, opacity: x.id === dis ? .35 : 1 }}>
      <T v="b" style={{ fontSize: 14 }} n={1}>{x.name}</T><T v="tiny">{fmt(bal[x.id] || 0, x.currency)}</T></Pressable>)}
  </ScrollView>;

  const yst = iso(new Date(Date.now() - 864e5));
  const shiftDay = (d: number) => { const x = parseD(date); x.setDate(x.getDate() + d); setDate(iso(x)) };
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: theme.panel }}>
    <SheetHead title={orig ? 'Операция' : 'Новая операция'} />
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
      <Seg full items={[['expense', 'Расход'], ['income', 'Доход'], ['transfer', 'Перевод']]} value={type} onChange={v => { if (v !== type) { setType(v); setCat(null); setSub(null); if (v === 'transfer' && (!to || to === wallet)) setTo(ws.find(x => x.id !== wallet)?.id || '') } }} />
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, borderBottomWidth: 2, borderColor: theme.line, paddingBottom: 4 }}>
        <TextInput value={amt} onChangeText={v => { setAmt(v); autoTo(v) }} placeholder="0" placeholderTextColor={theme.mute} keyboardType="decimal-pad" autoFocus={!orig} style={{ flex: 1, minWidth: 0, width: '100%', fontFamily: F.b, fontSize: 40, color: theme.ink, padding: 0 }} />
        <Text style={{ fontFamily: F.s, fontSize: 26, color: theme.mute }}>{sym(cur)}</Text>
      </View>
      {type === 'transfer' ? <>
        <View style={{ gap: 6 }}><T v="label">Откуда</T><Wp sel={wallet} onPick={id => { setWallet(id); const nt = id === to ? ws.find(x => x.id !== id)?.id || '' : to; setTo(nt); setToManual(false); autoTo(amt, c.W(id), c.W(nt)) }} /></View>
        <View style={{ gap: 6 }}><T v="label">Куда</T><Wp sel={to} dis={wallet} onPick={id => { setTo(id); setToManual(false); autoTo(amt, w, c.W(id)) }} /></View>
        {cross ? <View style={{ gap: 6 }}>
          <T v="label">Зачислится на «{w2!.name}»</T>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, borderBottomWidth: 2, borderColor: theme.line }}><TextInput value={toAmt} onChangeText={v => { setToAmt(v); setToManual(true) }} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={theme.mute} style={{ flex: 1, minWidth: 0, width: '100%', fontFamily: F.b, fontSize: 26, color: theme.ink, padding: 0 }} /><Text style={{ fontFamily: F.s, fontSize: 18, color: theme.mute }}>{sym(w2!.currency)}</Text></View>
          <T v="tiny">{a > 0 && calc(toAmt) > 0 ? `Курс операции: 1 ${w!.currency} = ${Math.round(calc(toAmt) / a * 10000) / 10000} ${w2!.currency}` : `По текущему курсу: 1 ${w!.currency} = ${Math.round(c.conv(1, w!.currency, w2!.currency) * 10000) / 10000} ${w2!.currency}`}</T>
        </View> : null}
        <Field label={`Комиссия, ${sym(cur)} (спишется со счёта «${w?.name || ''}»)`} value={fee} onChangeText={setFee} keyboardType="decimal-pad" placeholder="0" />
      </> : <>
        <View style={{ gap: 6 }}><T v="label">{type === 'expense' ? 'Со счёта' : 'На счёт'}</T><Wp sel={wallet} onPick={setWallet} /></View>
        <View style={{ gap: 6 }}><T v="label">Категория</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {kindCats.map(x => { const on = x.id === cat; return <Pressable key={x.id} onPress={() => { tap(); setCat(on ? null : x.id); setSub(null) }} style={{ width: '23.5%', minHeight: 76, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 2, alignItems: 'center', gap: 4, backgroundColor: on ? x.color + '22' : theme.soft, borderWidth: 1.5, borderColor: on ? x.color : 'transparent' }}>
              <IcBox name={x.icon} color={x.color} size={32} /><T v="tiny" c={theme.ink} n={2} style={{ textAlign: 'center', fontSize: 11 }} adjustsFontSizeToFit minimumFontScale={.8}>{x.name}</T></Pressable> })}
          </View></View>
        {ca && ca.subs.length ? <View style={{ gap: 6 }}><T v="label">Подкатегория</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <Chip title="Без подкатегории" on={!sub} onPress={() => setSub(null)} />{ca.subs.map(s => <Chip key={s.id} title={s.name} on={s.id === sub} onPress={() => setSub(s.id)} />)}</View></View> : null}
        {limNote ? <View style={{ backgroundColor: theme.soft, borderRadius: 12, padding: 12 }}><T v="small" c={limNote.includes('перерасход') ? theme.bad : theme.ink}>{limNote}</T></View> : null}
      </>}
      <View style={{ gap: 6 }}><T v="label">Дата</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <Chip title="Сегодня" on={date === today()} onPress={() => setDate(today())} /><Chip title="Вчера" on={date === yst} onPress={() => setDate(yst)} />
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: theme.soft, borderRadius: 12, marginLeft: 'auto' }}>
            <Pressable hitSlop={6} onPress={() => shiftDay(-1)} style={{ padding: 8 }}><Icon name="left" size={16} color={theme.ink} /></Pressable>
            <T v="b" style={{ fontSize: 14 }}>{dShort(date)}</T>
            <Pressable hitSlop={6} onPress={() => shiftDay(1)} style={{ padding: 8 }}><Icon name="right" size={16} color={theme.ink} /></Pressable>
          </View>
        </View></View>
      <Field label="Комментарий" value={note} onChangeText={setNote} placeholder="Например: обед с коллегами" maxLength={200} />
      {err ? <T v="b" c={theme.bad} style={{ fontSize: 14 }}>{err}</T> : null}
    </ScrollView>
    <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 12, paddingBottom: ins.bottom + 12, borderTopWidth: 1, borderColor: theme.line }}>
      {orig ? <Btn kind="danger" icon="trash" title="Удалить" onPress={del} /> : null}
      <Btn kind="pri" flex title={orig ? 'Сохранить' : 'Добавить'} onPress={save} />
    </View>
  </KeyboardAvoidingView>;
}
