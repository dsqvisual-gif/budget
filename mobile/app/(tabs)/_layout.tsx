import React from 'react';
import { View, Pressable, Text } from 'react-native';
import { Tabs, Redirect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../src/store';
import { Icon, tap } from '../../src/ui';
import { F, BRAND } from '../../src/theme';

const ITEMS: [string, string, string][] = [['index', 'Обзор', 'grid'], ['ops', 'Операции', 'list'], ['+', '', 'plus'], ['plans', 'Рассрочки', 'cal'], ['more', 'Ещё', 'menu']];

function Bar({ state, navigation }: any) {
  const { theme, c } = useStore(); const ins = useSafeAreaInsets();
  const cur = state.routes[state.index]?.name; const late = c?.lateCount() || 0;
  return <View style={{ flexDirection: 'row', backgroundColor: theme.panel, borderTopWidth: 1, borderColor: theme.line, paddingTop: 6, paddingBottom: Math.max(ins.bottom, 8), paddingHorizontal: 6 }}>
    {ITEMS.map(([name, label, icon]) => {
      if (name === '+') return <View key="+" style={{ flex: 1, alignItems: 'center' }}><Pressable accessibilityLabel="Добавить операцию" onPress={() => { tap(); router.push('/tx') }} style={({ pressed }) => ({ width: 54, height: 54, borderRadius: 18, backgroundColor: BRAND.lime, alignItems: 'center', justifyContent: 'center', marginTop: -20, shadowColor: BRAND.blue, shadowOpacity: .5, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6, transform: [{ scale: pressed ? .94 : 1 }] })}><Icon name="plus" size={28} color={BRAND.black} sw={2.2} /></Pressable></View>;
      const on = cur === name;
      return <Pressable key={name} onPress={() => { tap(); navigation.navigate(name) }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 50, gap: 2 }}>
        <View><Icon name={icon} size={22} color={on ? theme.ink : theme.mute} />{name === 'plans' && late ? <View style={{ position: 'absolute', top: -6, right: -12, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: theme.bad, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}><Text style={{ color: '#fff', fontFamily: F.b, fontSize: 11 }}>{late}</Text></View> : null}</View>
        <Text style={{ fontFamily: F.m, fontSize: 11.5, color: on ? theme.ink : theme.mute }}>{label}</Text>
      </Pressable>;
    })}
  </View>;
}

export default function TabsLayout() {
  const { S, needsChoice } = useStore();
  if (needsChoice) return <Redirect href="/choose" />;
  if (!S) return <Redirect href="/login" />;
  return <Tabs tabBar={p => <Bar {...p} />} screenOptions={{ headerShown: false }}>
    <Tabs.Screen name="index" /><Tabs.Screen name="ops" /><Tabs.Screen name="plans" /><Tabs.Screen name="more" />
  </Tabs>;
}
