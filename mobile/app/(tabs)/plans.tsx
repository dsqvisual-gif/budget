import React, { useState } from 'react';
import { View, ScrollView, Pressable, Alert } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../src/store';
import { T, Card, Btn, Bar, IcBox, KV, Empty, IconBtn, tap, Icon } from '../../src/ui';
import { fmt, plural, mRange, dShortNoY, MSHORT, parseD, removeTx, Plan } from '../../src/core';
import { BRAND, F } from '../../src/theme';

export default function Plans() {
  const { c, S, theme, commit } = useStore(); const ins = useSafeAreaInsets(); const [open, setOpen] = useState<Record<string, boolean>>({});
  if (!c || !S) return null;
  const act = S.plans.filter(p => !p.closed), cl = S.plans.filter(p => p.closed); const eom = mRange(new Date().getFullYear(), new Date().getMonth())[1];
  const dueNow = act.reduce((s, p) => s + c.schedule(p).filter(x => !x.pay && x.due <= eom).reduce((a, x) => a + c.conv(x.amount, p.currency, c.B), 0), 0);
  const left = act.reduce((s, p) => s + c.conv(Math.max(0, p.total - c.planPaid(p)), p.currency, c.B), 0);
  const nexts = act.map(p => ({ p, n: c.planNext(p) })).filter(x => x.n).sort((a, b) => a.n!.due.localeCompare(b.n!.due)); const nx = nexts[0]; const late = c.lateCount();
  const unpay = (p: Plan, n: number) => { const pay = p.payments.find(x => x.n === n); if (!pay) return; Alert.alert('Отменить оплату?', `Платёж ${n + 1} снова станет неоплаченным${pay.txId ? ', а списание удалится и деньги вернутся на счёт' : ''}.`, [{ text: 'Нет', style: 'cancel' }, { text: 'Отменить оплату', style: 'destructive', onPress: () => commit(s => { const pp = s.plans.find(x => x.id === p.id)!; if (pay.txId) removeTx(s, pay.txId); pp.payments = pp.payments.filter(x => x.n !== n); pp.closed = false }, { undo: true, toast: 'Оплата отменена' }) }]) };
  const card = (p: Plan) => {
    const sch = c.schedule(p), paidN = sch.filter(x => x.pay).length, lt = sch.filter(x => x.state === 'late').length, n = c.planNext(p), w = c.W(p.wallet); const col = lt ? theme.bad : p.closed ? theme.inc : BRAND.blue;
    return <Card key={p.id} style={{ borderTopWidth: 4, borderTopColor: col, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><IcBox name="cal" color={lt ? theme.bad : BRAND.blue} /><View style={{ flex: 1 }}><T v="b" n={1}>{p.name}</T><T v="tiny" n={1}>{fmt(p.total, p.currency)} · {sch.length} {plural(sch.length, 'месяц', 'месяца', 'месяцев')}{w ? ' · ' + w.name : ''}</T></View><IconBtn name="edit" onPress={() => router.push({ pathname: '/plan', params: { id: p.id } })} /></View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: (lt ? theme.bad : theme.inc) + '29' }}><T v="b" c={lt ? theme.bad : theme.dark ? BRAND.lime : BRAND.blue} style={{ fontSize: 13 }}>{p.closed ? 'Погашена' : lt ? `Просрочено: ${lt} ${plural(lt, 'платёж', 'платежа', 'платежей')}` : 'Без просрочек'}</T></View>
        <T v="small">Оплачено {paidN} из {sch.length}</T></View>
      <Bar p={sch.length ? paidN / sch.length * 100 : 0} color={lt ? theme.bad : theme.acc} />
      <KV k="Ежемесячно" v={fmt(p.monthly, p.currency)} bold /><KV k="Выплачено" v={fmt(c.planPaid(p), p.currency)} /><KV k="Осталось" v={fmt(Math.max(0, p.total - c.planPaid(p)), p.currency)} bold />
      {n ? <View style={{ borderRadius: 14, padding: 12, backgroundColor: n.state === 'late' ? theme.bad + '22' : theme.soft, flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}><T v="tiny" c={n.state === 'late' ? theme.bad : theme.mute}>{n.state === 'late' ? 'Просрочен платёж' : 'Следующий платёж'}</T><T v="b" c={n.state === 'late' ? theme.bad : theme.ink} style={{ fontSize: 15 }}>{n.state === 'late' ? 'был ' : ''}{dShortNoY(n.due)}</T></View>
        <T v="b" style={{ fontSize: 18 }}>{fmt(n.amount, p.currency)}</T></View> : null}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {n ? <Btn small kind="pri" icon="check" title="Оплатить" onPress={() => router.push({ pathname: '/pay', params: { id: p.id, n: String(n.n) } })} /> : null}
        <Btn small title={open[p.id] ? 'Скрыть график' : 'График платежей'} onPress={() => setOpen(o => ({ ...o, [p.id]: !o[p.id] }))} />
      </View>
      {open[p.id] ? <View style={{ borderTopWidth: 1, borderColor: theme.line }}>{sch.map(x => { const d = parseD(x.due);
        return <View key={x.n} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 7, borderBottomWidth: 1, borderColor: theme.line }}>
          <T v="tiny" style={{ width: 20, textAlign: 'center' }}>{x.n + 1}</T>
          <T v="small" c={x.state === 'late' ? theme.bad : x.pay ? theme.mute : theme.ink} style={{ flex: 1 }}>{d.getDate()} {MSHORT[d.getMonth()]}{d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}</T>
          <T v="small" c={x.pay ? theme.mute : theme.ink}>{fmt(x.amount, p.currency)}</T>
          <Pressable onPress={() => { tap(); x.pay ? unpay(p, x.n) : router.push({ pathname: '/pay', params: { id: p.id, n: String(x.n) } }) }} style={{ width: 104, alignItems: 'center', borderRadius: 999, paddingVertical: 6, backgroundColor: x.pay ? theme.inc + '29' : x.state === 'late' ? theme.bad + '29' : theme.soft }}>
            <T v="b" style={{ fontSize: 12.5 }} c={x.pay ? (theme.dark ? BRAND.lime : BRAND.blue) : x.state === 'late' ? theme.bad : theme.mute}>{x.pay ? '✓ Оплачен' : x.state === 'late' ? 'Просрочен' : 'Оплатить'}</T>
          </Pressable></View> })}</View> : null}
    </Card>;
  };
  const Fig = ({ l, v, sub, color }: { l: string; v: string; sub?: string; color?: string }) => <Card style={{ flexBasis: '48%', flexGrow: 1, padding: 14 }}><T v="small">{l}</T><T v="b" c={color} style={{ fontFamily: F.h, fontSize: 18, marginTop: 4 }} n={1} adjustsFontSizeToFit>{v}</T>{sub ? <T v="tiny" n={2}>{sub}</T> : null}</Card>;
  return <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={{ paddingTop: ins.top + 10, paddingHorizontal: 14, paddingBottom: 24, gap: 12 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><T v="h1">Рассрочки</T><Btn small kind="pri" icon="plus" title="Рассрочка" onPress={() => router.push('/plan')} /></View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      <Fig l="К оплате до конца месяца" v={fmt(dueNow, c.B)} /><Fig l="Осталось выплатить" v={fmt(left, c.B)} />
      <Fig l="Ближайший платёж" v={nx ? dShortNoY(nx.n!.due) : '—'} sub={nx ? `${nx.p.name} · ${fmt(nx.n!.amount, nx.p.currency)}` : undefined} />
      <Fig l="Просрочено" v={late ? `${late} ${plural(late, 'платёж', 'платежа', 'платежей')}` : 'нет'} color={late ? theme.bad : theme.inc} />
    </View>
    {act.length ? act.map(card) : <Card><Empty title="Рассрочек пока нет" text="Добавьте рассрочку или кредит: платёж, дату и срок. Приложение построит график и покажет, какие месяцы оплачены."><Btn kind="pri" title="Добавить рассрочку" onPress={() => router.push('/plan')} /></Empty></Card>}
    {cl.length ? <><T v="h2" style={{ marginTop: 8 }}>Погашенные</T>{cl.map(card)}</> : null}
  </ScrollView>;
}
