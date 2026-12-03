import React from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../src/store';
import { T, Card, Icon, tap } from '../../src/ui';
import { SyncBadge } from '../../src/parts';

const ITEMS: [string, string, string, string | null][] = [
  ['wallets', 'Счета', 'card', '/wallets'], ['cats', 'Категории', 'tag', '/cats'], ['goals', 'Цели', 'target', '/goals'],
  ['debts', 'Долги', 'hand', '/debts'], ['reports', 'Отчёты', 'pie', '/reports'], ['prefs', 'Настройки', 'prefs', '/prefs'],
];
export default function More() {
  const { theme, user, mode } = useStore(); const ins = useSafeAreaInsets();
  return <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={{ paddingTop: ins.top + 10, paddingHorizontal: 14, paddingBottom: 24, gap: 12 }}>
    <T v="h1">Ещё</T>
    <Card style={{ paddingVertical: 4 }}>
      {ITEMS.map(([k, l, ic, href], i) => <Pressable key={k} disabled={!href} onPress={() => { tap(); router.push(href as any) }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderBottomWidth: i < ITEMS.length - 1 ? 1 : 0, borderColor: theme.line, opacity: !href ? .45 : pressed ? .7 : 1 })}>
        <Icon name={ic} size={22} color={theme.ink} /><T v="b" style={{ flex: 1, fontSize: 17 }}>{l}</T>
        {href ? <Icon name="right" size={18} color={theme.mute} /> : <T v="tiny">скоро</T>}
      </Pressable>)}
    </Card>
    <View style={{ paddingHorizontal: 4, gap: 4 }}><SyncBadge />{mode === 'cloud' && user?.email ? <T v="tiny">{user.email}</T> : null}</View>
  </ScrollView>;
}
