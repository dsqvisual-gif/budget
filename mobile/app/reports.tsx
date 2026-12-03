import React, { useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Text as SText } from 'react-native-svg';
import { useStore } from '../src/store';
import { T, Card, Seg, IconBtn, Bar, tap, Empty } from '../src/ui';
import { ScreenHead, TxRow } from '../src/parts';
import { fmt, mRange, inR, MONTHS, MSHORT, parseD, today } from '../src/core';
import { F } from '../src/theme';

const short = (v: number) => v >= 1e6 ? (Math.round(v / 1e5) / 10 + ' млн') : v >= 1e3 ? Math.round(v / 1e3) + ' тыс' : String(Math.round(v));

export default function Reports() {
  const { S, c, theme } = useStore(); const ins = useSafeAreaInsets(); const now = new Date();
  const [kind, setKind] = useState<'month' | 'year' | 'all'>('month'); const [y, setY] = useState(now.getFullYear()); const [m, setM] = useState(now.getMonth());
  const [tab, setTab] = useState<'expense' | 'income'>('expense'); const [open, setOpen] = useState<Record<string, boolean>>({}); const [sel, setSel] = useState(11);
  if (!S || !c) return null;
  const r: [string, string] = kind === 'year' ? [`${y}-01-01`, `${y}-12-31`] : kind === 'all' ? ['0000-01-01', '9999-12-31'] : mRange(y, m);
  const st = c.stats(r); const by = c.byCat(r, tab);
  const items = Object.entries(by).map(([id, x]) => { const ca = c.Cat(id); return { id, name: ca ? ca.name : 'Без категории', color: ca ? ca.color : '#9a948c', v: x.v, subs: x.subs, ca } }).sort((a, b) => b.v - a.v);
  const tot = items.reduce((s, x) => s + x.v, 0);
  const first = kind === 'all' ? (S.txs.map(t => t.date).sort()[0] || today()) : r[0]; const last = r[1] > today() ? today() : r[1];
  const days = Math.max(1, Math.round((parseD(last).getTime() - parseD(first).getTime()) / 864e5) + 1);
  const endY = kind === 'month' ? y : kind === 'year' ? y : now.getFullYear(), endM = kind === 'month' ? m : kind === 'year' ? 11 : now.getMonth();
  const cols = Array.from({ length: 12 }, (_, i) => { const d = new Date(endY, endM - 11 + i, 1); return { y: d.getFullYear(), m: d.getMonth(), ...c.stats(mRange(d.getFullYear(), d.getMonth())) } });
  const mx = Math.max(1, ...cols.map(x => Math.max(x.inc, x.exp))); const sc = cols[sel] || cols[11];
  const big = S.txs.filter(t => t.type === 'expense' && inR(t, r)).sort((a, b) => (b.base || 0) - (a.base || 0)).slice(0, 5);
  const nav = (d: number) => { if (kind === 'year') setY(y + d); else { const x = new Date(y, m + d, 1); setY(x.getFullYear()); setM(x.getMonth()) } };
  const R = 64, C = 2 * Math.PI * R; let off = 0;
  const Fig = ({ l, v, col }: { l: string; v: string; col?: string }) => <Card style={{ flexBasis: '47%', flexGrow: 1, padding: 14 }}><T v="small">{l}</T><T v="b" c={col} style={{ fontFamily: F.h, fontSize: 17, marginTop: 4 }} n={1} adjustsFontSizeToFit>{v}</T></Card>;
  return <View style={{ flex: 1, backgroundColor: theme.bg }}>
    <ScreenHead title="Отчёты" />
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: ins.bottom + 24 }}>
      <Seg full items={[['month', 'Месяц'], ['year', 'Год'], ['all', 'Всё время']]} value={kind} onChange={v => { setKind(v as any); setSel(11) }} />
      {kind !== 'all' ? <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: theme.panel, borderRadius: 16, padding: 3 }}><IconBtn name="left" color={theme.ink} onPress={() => nav(-1)} /><T v="b" style={{ flex: 1, textAlign: 'center' }}>{kind === 'year' ? y : `${MONTHS[m]} ${y}`}</T><IconBtn name="right" color={theme.ink} onPress={() => nav(1)} /></View> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Fig l="Доходы" v={fmt(st.inc, c.B)} col={theme.inc} /><Fig l="Расходы" v={fmt(st.exp, c.B)} />
        <Fig l="Итог" v={fmt(st.net, c.B, true)} col={st.net >= 0 ? theme.inc : theme.bad} /><Fig l="Расход в день" v={fmt(Math.round(st.exp / days), c.B)} />
      </View>
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><T v="h2">Структура</T><Seg items={[['expense', 'Расходы'], ['income', 'Доходы']]} value={tab} onChange={v => setTab(v as any)} /></View>
        {items.length ? <>
          <View style={{ alignItems: 'center' }}><Svg width={180} height={180} viewBox="0 0 180 180">
            <Circle cx={90} cy={90} r={R} stroke={theme.soft} strokeWidth={26} fill="none" />
            {items.map(it => { const len = tot ? it.v / tot * C : 0; const el = <Circle key={it.id} cx={90} cy={90} r={R} stroke={it.color} strokeWidth={26} fill="none" strokeDasharray={`${Math.max(len - 1.2, .1)} ${C}`} strokeDashoffset={-off} transform="rotate(-90 90 90)" />; off += len; return el })}
            <SText x={90} y={84} textAnchor="middle" fontSize={12} fontFamily={F.r} fill={theme.mute}>Всего</SText>
            <SText x={90} y={106} textAnchor="middle" fontSize={17} fontFamily={F.b} fill={theme.ink}>{short(tot)} {c.B === 'KZT' ? '₸' : c.B}</SText>
          </Svg></View>
          {items.map(it => { const pc = tot ? it.v / tot * 100 : 0; return <View key={it.id}>
            <Pressable onPress={() => { tap(); setOpen(o => ({ ...o, [it.id]: !o[it.id] })) }} style={{ gap: 5, paddingVertical: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><View style={{ width: 12, height: 12, borderRadius: 4, backgroundColor: it.color }} /><T style={{ flex: 1, fontSize: 15 }} n={1}>{it.name}</T><T v="small">{pc < 1 ? '<1' : Math.round(pc)}%</T><T v="b" style={{ fontSize: 15 }}>{fmt(it.v, c.B)}</T></View>
              <Bar p={pc} color={it.color} h={4} style={{ marginLeft: 22 }} />
            </Pressable>
            {open[it.id] ? <View style={{ marginLeft: 22, marginBottom: 6, gap: 4 }}>{Object.entries(it.subs).sort((a, b) => b[1] - a[1]).map(([sid, v]) => <View key={sid} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T v="small">{c.Sub(it.ca, sid)?.name || 'Без подкатегории'}</T><T v="small">{fmt(v, c.B)}</T></View>)}</View> : null}
          </View> })}
          <T v="tiny">Нажмите на категорию, чтобы увидеть подкатегории.</T>
        </> : <Empty title="Нет данных" text={`За этот период нет ${tab === 'expense' ? 'расходов' : 'доходов'}.`} />}
      </Card>
      <Card style={{ gap: 10 }}>
        <T v="h2">Динамика за 12 месяцев</T>
        <View style={{ flexDirection: 'row', height: 160, alignItems: 'flex-end', gap: 3 }}>
          {cols.map((x, i) => <Pressable key={i} onPress={() => { tap(); setSel(i) }} style={{ flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end', gap: 4, borderRadius: 8, backgroundColor: i === sel ? theme.soft : 'transparent', paddingTop: 4 }}>
            <View style={{ flex: 1, width: '100%', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 2 }}>
              <View style={{ width: '32%', height: `${x.inc / mx * 100}%`, minHeight: 2, backgroundColor: theme.inc, borderTopLeftRadius: 3, borderTopRightRadius: 3 }} />
              <View style={{ width: '32%', height: `${x.exp / mx * 100}%`, minHeight: 2, backgroundColor: theme.expC, borderTopLeftRadius: 3, borderTopRightRadius: 3 }} />
            </View><T v="tiny" style={{ fontSize: 10 }}>{MSHORT[x.m]}</T></Pressable>)}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}><T v="b" style={{ fontSize: 14 }}>{MONTHS[sc.m]} {sc.y}</T><T v="small" c={theme.inc}>+{fmt(sc.inc, c.B)}</T><T v="small">−{fmt(sc.exp, c.B)}</T></View>
      </Card>
      <Card><T v="h2" style={{ marginBottom: 4 }}>Крупнейшие расходы</T>{big.length ? big.map((t, i) => <TxRow key={t.id} t={t} last={i === big.length - 1} />) : <T v="small">Нет расходов за период.</T>}</Card>
    </ScrollView>
  </View>;
}
