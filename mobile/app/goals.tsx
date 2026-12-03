import React from 'react';
import { View, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Text as SText } from 'react-native-svg';
import { useStore } from '../src/store';
import { T, Card, Btn, KV, Empty, IconBtn } from '../src/ui';
import { ScreenHead } from '../src/parts';
import { fmt, dShort } from '../src/core';
import { monthsTo, goalSaved } from '../src/goalutil';
import { F } from '../src/theme';

function Ring({ p, color, ink, soft }: { p: number; color: string; ink: string; soft: string }) {
  const R = 26, C = 2 * Math.PI * R;
  return <Svg width={64} height={64} viewBox="0 0 64 64"><Circle cx={32} cy={32} r={R} stroke={soft} strokeWidth={7} fill="none" /><Circle cx={32} cy={32} r={R} stroke={color} strokeWidth={7} fill="none" strokeLinecap="round" strokeDasharray={`${C * p / 100} ${C}`} transform="rotate(-90 32 32)" />
    <SText x={32} y={37} textAnchor="middle" fontSize={14} fontFamily={F.b} fill={ink}>{Math.round(p)}%</SText></Svg>;
}
export default function Goals() {
  const { S, c, theme } = useStore(); const ins = useSafeAreaInsets(); if (!S || !c) return null;
  return <View style={{ flex: 1, backgroundColor: theme.bg }}>
    <ScreenHead title="Цели" right={<Btn small kind="pri" icon="plus" title="Цель" onPress={() => router.push('/goal')} />} />
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: ins.bottom + 24 }}>
      {S.goals.length ? S.goals.map(g => { const s = goalSaved(S, c, g), p = g.target ? Math.min(100, s / g.target * 100) : 0, left = Math.max(0, g.target - s), mo = monthsTo(g.deadline);
        return <Card key={g.id} style={{ gap: 10, borderTopWidth: 4, borderTopColor: g.color }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Ring p={p} color={g.color} ink={theme.ink} soft={theme.soft} /><View style={{ flex: 1 }}><T v="b" style={{ fontSize: 17 }}>{g.name}</T><T v="small">{fmt(s, g.currency)} из {fmt(g.target, g.currency)}</T></View><IconBtn name="edit" onPress={() => router.push({ pathname: '/goal', params: { id: g.id } })} /></View>
          {left > 0 ? <>{g.deadline ? <KV k="Срок" v={`${dShort(g.deadline)} · ${mo} мес.`} /> : null}<KV k="Осталось" v={fmt(left, g.currency)} bold />
            {g.deadline ? <View style={{ backgroundColor: theme.soft, borderRadius: 12, padding: 12 }}><T v="small" c={theme.ink}>Откладывайте <T v="b" style={{ fontSize: 14 }}>{fmt(Math.ceil(left / mo), g.currency)}</T> в месяц, чтобы успеть к сроку</T></View> : null}</>
            : <View style={{ backgroundColor: theme.soft, borderRadius: 12, padding: 12 }}><T v="b" c={theme.inc}>Цель достигнута!</T></View>}
          {g.wallet && c.W(g.wallet) ? <T v="tiny">Прогресс = баланс счёта «{c.W(g.wallet)!.name}»</T> : null}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Btn small kind="pri" icon="plus" title="Пополнить" onPress={() => g.wallet ? router.push({ pathname: '/tx', params: { type: 'transfer', to: g.wallet } }) : router.push({ pathname: '/goalmove', params: { id: g.id, dir: '1' } })} />
            {!g.wallet ? <Btn small title="Снять" onPress={() => router.push({ pathname: '/goalmove', params: { id: g.id, dir: '-1' } })} /> : null}
          </View>
        </Card> }) : <Card><Empty title="Целей пока нет" text="Отпуск, подушка безопасности, крупная покупка — приложение посчитает, сколько откладывать каждый месяц."><Btn kind="pri" title="Создать цель" onPress={() => router.push('/goal')} /></Empty></Card>}
    </ScrollView>
  </View>;
}
