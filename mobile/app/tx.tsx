import React, { useMemo, useState } from 'react';
import { View, ScrollView, TextInput, Pressable, KeyboardAvoidingView, Platform, Alert, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../src/store';
import { T, Btn, Seg, Chip, Field, SheetHead, Icon, IcBox, tap, Empty } from '../src/ui';
import { calc, fmt, sym, today, iso, parseD, uid, mRange, inR, removeTx, Tx, dShort } from '../src/core';
import { F } from '../src/theme';

// Подпись блока формы
const Label = ({ children }: { children: React.ReactNode }) => <T v="label" style={{ marginBottom: 8 }}>{children}</T>;

export default function TxForm() {
  const p = useLocalSearchParams<{ id?: string; type?: string; wallet?: string; cat?: string; to?: string }>();
  const { S, c, theme, commit } = useStore(); const ins = useSafeAreaInsets();
  const orig = p.id ? S?.txs.find(x => x.id === p.id) : undefined;
  const ws = c ? c.activeW() : [];
  const firstW = orig?.wallet || p.wallet || ws[0]?.id || '';
  const [type, setType] = useState<string>(orig?.type || p.type || 'expense');
  const [wallet, setWallet] = useState<string>(firstW);
  const [to, setTo] = useState<string>(orig?.to || p.to || ws.find(w => w.id !== firstW)?.id || '');
  const [cat, setCat] = useState<string | null>(orig?.cat || p.cat || null);
  const [sub, setSub] = useState<string | null>(orig?.sub || null);
  const [amt, setAmt] = useState(orig ? String(orig.amount) : '');
  const [toAmt, setToAmt] = useState(orig?.toAmount != null ? String(orig.toAmount) : ''); const [toManual, setToManual] = useState(!!orig);
  const [fee, setFee] = useState(orig?.fee ? String(orig.fee) : ''); const [showFee, setShowFee] = useState(!!orig?.fee);
  const [date, setDate] = useState(orig?.date || today());
  const [note, setNote] = useState(orig?.note || ''); const [showNote, setShowNote] = useState(!!orig?.note);
  const [err, setErr] = useState('');
  const bal = useMemo(() => c ? c.balances() : {}, [c]);
  if (!S || !c) return null;

  // операции по целям и долгам создаются автоматически — их можно только удалить
  if (orig && (orig.type === 'goal' || orig.type === 'debt')) {
    const g = orig.type === 'goal' ? S.goals.find(x => x.id === orig.ref) : undefined; const d = orig.type === 'debt' ? S.debts.find(x => x.id === orig.ref) : undefined; const w = c.W(orig.wallet);
    return <View style={{ flex: 1, backgroundColor: theme.panel }}><SheetHead title={g ? 'Операция по цели' : 'Операция по долгу'} />
      <View style={{ padding: 20, gap: 12 }}>
        <T v="big">{fmt((orig.dir || 0) * orig.amount, w?.currency || c.B, true)}</T>
        <T v="small">{w?.name} · {dShort(orig.date)} · {g?.name || d?.person || 'удалено'}</T>
        <View style={{ backgroundColor: theme.soft, borderRadius: 12, padding: 12 }}><T v="small" c={theme.ink}>Эта операция создана автоматически. Чтобы изменить сумму, удалите её и запишите заново — {g ? 'прогресс цели' : 'остаток долга'} пересчитается.</T></View>
        <Btn kind="danger" icon="trash" title="Удалить операцию" onPress={() => { commit(s => removeTx(s, orig.id), { undo: true, toast: 'Операция удалена' }); router.back() }} />
      </View></View>;
  }
  if (!ws.length) return <View style={{ flex: 1, backgroundColor: theme.panel }}><SheetHead title="Новая операция" /><Empty title="Сначала добавьте счёт" text="Карта, наличные или вклад."><Btn kind="pri" title="Добавить счёт" onPress={() => router.replace('/wallet')} /></Empty></View>;

  const w = c.W(wallet), w2 = c.W(to), cur = w?.currency || c.B; const cross = type === 'transfer' && w && w2 && w.currency !== w2.currency;
  const a = calc(amt);
  const autoTo = (v: string, fw = w, tw = w2) => { if (!toManual && fw && tw) { const x = calc(v); setToAmt(x > 0 ? String(Math.round(c.conv(x, fw.currency, tw.currency) * 100) / 100) : '') } };
  const ca = c.Cat(cat); const kindCats = S.categories.filter(x => x.kind === type);
  let limNote = '', over = false;
  if (ca && ca.limit && type === 'expense') { const d = parseD(date); const r = mRange(d.getFullYear(), d.getMonth()); const sp = S.txs.filter(t => t.cat === ca.id && t.id !== orig?.id && inR(t, r)).reduce((s, t) => s + (t.base || 0), 0); const left = ca.limit - sp - (a > 0 && w ? c.conv(a, w.currency, c.B) : 0); over = left < 0; limNote = over ? `Перерасход лимита на ${fmt(-left, c.B)}` : `Останется по лимиту ${fmt(left, c.B)}` }

  const save = () => {
    setErr(''); if (!(a > 0)) return setErr('Введите сумму'); if (!w) return setErr('Выберите счёт');
    const t: Tx = { id: orig?.id || uid(), ts: orig?.ts || Date.now(), type: type as any, date, amount: a, wallet: w.id, note: note.trim() };
    if (orig?.inst) t.inst = orig.inst;
    if (type === 'transfer') { if (!w2 || w2.id === w.id) return setErr('Выберите, на какой счёт перевести'); const ta = w2.currency === w.currency ? a : calc(toAmt); if (!(ta > 0)) return setErr('Укажите сумму зачисления'); t.to = w2.id; t.toAmount = ta; const f = calc(fee); if (isNaN(f) || f < 0) return setErr('Проверьте комиссию'); if (f > 0) t.fee = f }
    else { if (!cat) return setErr('Выберите категорию'); t.cat = cat; t.sub = sub; t.base = c.conv(a, w.currency, c.B) }
    commit(s => { const i = s.txs.findIndex(x => x.id === t.id); if (i >= 0) s.txs[i] = t; else s.txs.push(t) }, { undo: true, toast: orig ? 'Операция сохранена' : type === 'transfer' ? 'Перевод записан' : 'Операция добавлена' });
    router.back();
  };
  const del = () => Alert.alert('Удалить операцию?', '', [{ text: 'Отмена', style: 'cancel' }, { text: 'Удалить', style: 'destructive', onPress: () => { commit(s => removeTx(s, orig!.id), { undo: true, toast: 'Операция удалена' }); router.back() } }]);

  const Wallets = ({ sel, onPick, dis }: { sel: string; onPick: (id: string) => void; dis?: string }) => <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
    {ws.map(x => { const on = x.id === sel; return <Pressable key={x.id} disabled={x.id === dis} onPress={() => { tap(); onPick(x.id) }} style={{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14, borderWidth: on ? 2 : 1, borderColor: on ? theme.ink : theme.line, backgroundColor: theme.panel, opacity: x.id === dis ? .35 : 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: x.color }} />
      <View><T v="b" style={{ fontSize: 14 }} n={1}>{x.name}</T><T v="tiny">{fmt(bal[x.id] || 0, x.currency)}</T></View></Pressable> })}
  </ScrollView>;

  const yst = iso(new Date(Date.now() - 864e5));
  const shiftDay = (d: number) => { const x = parseD(date); x.setDate(x.getDate() + d); setDate(iso(x)) };
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: theme.panel }}>
    <SheetHead title={orig ? 'Операция' : 'Новая операция'} />
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, gap: 22 }} keyboardShouldPersistTaps="handled">
      <Seg full items={[['expense', 'Расход'], ['income', 'Доход'], ['transfer', 'Перевод']]} value={type} onChange={v => { if (v !== type) { setType(v); setCat(null); setSub(null); if (v === 'transfer' && (!to || to === wallet)) setTo(ws.find(x => x.id !== wallet)?.id || '') } }} />

      {/* сумма: клавиатура открывается только по нажатию */}
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, borderBottomWidth: 2, borderColor: theme.line, paddingBottom: 6 }}>
        <TextInput value={amt} onChangeText={v => { setAmt(v); autoTo(v) }} placeholder="0" placeholderTextColor={theme.mute} keyboardType="decimal-pad" style={{ flex: 1, minWidth: 0, width: '100%', fontFamily: F.b, fontSize: 40, color: theme.ink, padding: 0 }} />
        <Text style={{ fontFamily: F.s, fontSize: 26, color: theme.mute }}>{sym(cur)}</Text>
      </View>

      {type === 'transfer' ? <>
        <View><Label>Откуда</Label><Wallets sel={wallet} onPick={id => { setWallet(id); const nt = id === to ? ws.find(x => x.id !== id)?.id || '' : to; setTo(nt); setToManual(false); autoTo(amt, c.W(id), c.W(nt)) }} /></View>
        <View><Label>Куда</Label><Wallets sel={to} dis={wallet} onPick={id => { setTo(id); setToManual(false); autoTo(amt, w, c.W(id)) }} /></View>
        {cross ? <View>
          <Label>Зачислится на «{w2!.name}»</Label>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, borderBottomWidth: 2, borderColor: theme.line }}><TextInput value={toAmt} onChangeText={v => { setToAmt(v); setToManual(true) }} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={theme.mute} style={{ flex: 1, minWidth: 0, width: '100%', fontFamily: F.b, fontSize: 26, color: theme.ink, padding: 0 }} /><Text style={{ fontFamily: F.s, fontSize: 18, color: theme.mute }}>{sym(w2!.currency)}</Text></View>
          <T v="tiny" style={{ marginTop: 6 }}>Курс: 1 {w!.currency} = {a > 0 && calc(toAmt) > 0 ? Math.round(calc(toAmt) / a * 10000) / 10000 : Math.round(c.conv(1, w!.currency, w2!.currency) * 10000) / 10000} {w2!.currency}</T>
        </View> : null}
        {showFee ? <Field label={`Комиссия, ${sym(cur)}`} value={fee} onChangeText={setFee} keyboardType="decimal-pad" placeholder="0" /> : null}
      </> : <>
        <View><Label>Категория</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 }}>
            {kindCats.map(x => { const on = x.id === cat; return <View key={x.id} style={{ width: '25%', padding: 4 }}><Pressable onPress={() => { tap(); setCat(on ? null : x.id); setSub(null) }} style={{ height: 78, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: on ? x.color + '24' : 'transparent', borderWidth: 1.5, borderColor: on ? x.color : 'transparent' }}>
              <IcBox name={x.icon} color={x.color} size={36} /><T v="tiny" c={theme.ink} n={1} style={{ textAlign: 'center', fontSize: 11.5, paddingHorizontal: 2 }} adjustsFontSizeToFit minimumFontScale={.75}>{x.name}</T></Pressable></View> })}
          </View></View>
        {ca && ca.subs.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, marginTop: -10 }} contentContainerStyle={{ gap: 6, paddingHorizontal: 20 }}>
          <Chip title="Без подкатегории" on={!sub} onPress={() => setSub(null)} />{ca.subs.map(s => <Chip key={s.id} title={s.name} on={s.id === sub} onPress={() => setSub(s.id)} />)}</ScrollView> : null}
        {limNote ? <T v="small" c={over ? theme.bad : theme.mute} style={{ marginTop: -10 }}>{limNote}</T> : null}
        <View><Label>{type === 'expense' ? 'Со счёта' : 'На счёт'}</Label><Wallets sel={wallet} onPick={setWallet} /></View>
      </>}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <Chip title="Сегодня" on={date === today()} onPress={() => setDate(today())} /><Chip title="Вчера" on={date === yst} onPress={() => setDate(yst)} />
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: theme.soft, borderRadius: 999, marginLeft: 'auto' }}>
          <Pressable hitSlop={6} onPress={() => shiftDay(-1)} style={{ padding: 8 }}><Icon name="left" size={16} color={theme.ink} /></Pressable>
          <T v="b" style={{ fontSize: 13.5 }}>{dShort(date)}</T>
          <Pressable hitSlop={6} onPress={() => shiftDay(1)} style={{ padding: 8 }}><Icon name="right" size={16} color={theme.ink} /></Pressable>
        </View>
      </View>
      {showNote ? <Field value={note} onChangeText={setNote} placeholder="Комментарий, например: обед с коллегами" maxLength={200} /> : null}
      {!showNote || (type === 'transfer' && !showFee) ? <View style={{ flexDirection: 'row', gap: 8 }}>
        {!showNote ? <Btn small icon="plus" title="Комментарий" onPress={() => setShowNote(true)} /> : null}
        {type === 'transfer' && !showFee ? <Btn small icon="plus" title="Комиссия" onPress={() => setShowFee(true)} /> : null}
      </View> : null}
      {err ? <T v="b" c={theme.bad} style={{ fontSize: 14 }}>{err}</T> : null}
    </ScrollView>
    <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 12, paddingBottom: ins.bottom + 12, borderTopWidth: 1, borderColor: theme.line }}>
      {orig ? <Btn kind="danger" icon="trash" onPress={del} /> : null}
      <Btn kind="pri" flex title={orig ? 'Сохранить' : 'Добавить'} onPress={save} />
    </View>
  </KeyboardAvoidingView>;
}
